export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';
import redis from '@/app/lib/redis';
import { legacyRowKey, legacyYears } from '@/app/lib/legacy-archive';
import { eventHasStarted } from '@/app/lib/tournament-config';
import { isExcluded } from '@/app/lib/season-events';
import { cookies } from 'next/headers';
import { DEFAULT_POOL_ID, getSessionContext, SESSION_COOKIE_NAME, archiveSeasonsFor, leagueEntriesFor, readStandingsArchive, saveStandingsArchive, userDataBackend } from '@/app/lib/pool-store';
import { getDynamicPlayers } from '@/app/lib/dynamic-pool-store';
import { PLAYER_POOL_WITH_PGA_IDS } from '@/app/lib/player-pool';
import { canonicalNameKey } from '@/app/lib/name-match';

// "Past Results": each league's final standings, one snapshot per (tournament, season), kept in
// Postgres. Standings are computed on the client, so a member's app posts the final table when a
// tournament is complete. The server checks what's posted against its own copy (every row is a
// real member, each member's points match their picks' points on the final leaderboard, payouts
// fit the pot), so nobody can post made-up results. The founder league's 2026 history was first saved in Redis (one shared
// set); it's read from there and copied into the database the first time it's opened.

const TOURNAMENT_IDS = new Set(['players', 'masters', 'pga', 'us-open', 'open']);

type ArchiveGolfer = { name: string; score: string; points: number; position: string; salary: number };
type ArchiveRow = { id?: string; place: number; name: string; points: number; holesRemaining: number; tieBreak: number; golfers?: ArchiveGolfer[] };
type ArchivePayouts = { first?: number; second?: number; third?: number };

async function currentLeague() {
  const cookieStore = await cookies();
  const session = await getSessionContext(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  return session.user && session.pool ? session.pool : null;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const tid = searchParams.get('tournamentId') ?? '';
  if (!TOURNAMENT_IDS.has(tid)) return Response.json({ error: 'unknown tournament' }, { status: 400 });
  if (userDataBackend() !== 'postgres') return Response.json({ tournamentId: tid, years: [] });
  const league = await currentLeague();
  if (!league) return Response.json({ error: 'Sign in to see past results.' }, { status: 401 });
  const isFounder = league.id === DEFAULT_POOL_ID;

  const yearParam = searchParams.get('year');
  if (!yearParam) {
    // List the saved seasons for this tournament.
    const years = new Set(await archiveSeasonsFor(league.id, tid));
    if (isFounder) for (const y of await legacyYears(tid)) years.add(y);
    return Response.json({ tournamentId: tid, years: [...years].filter((y) => eventHasStarted(tid, y) && !isExcluded(league.seasonEvents, tid, y)).sort((a, b) => b - a) });
  }
  const year = parseInt(yearParam, 10);
  if (isNaN(year)) return Response.json({ error: 'bad year' }, { status: 400 });
  try {
    const saved = await readStandingsArchive(league.id, tid, year);
    if (saved) return Response.json({ tournamentId: tid, year, available: true, ...saved });
    if (isFounder) {
      const raw = await redis.get(legacyRowKey(tid, year));
      if (raw) {
        const data = JSON.parse(raw as string) as { standings: ArchiveRow[]; savedAt: string; payouts?: ArchivePayouts };
        await saveStandingsArchive(league.id, tid, year, data.standings ?? [], data.payouts ?? null);
        return Response.json({ tournamentId: tid, year, available: true, standings: data.standings ?? [], payouts: data.payouts ?? null, savedAt: data.savedAt ?? null });
      }
    }
    return Response.json({ tournamentId: tid, year, available: false, standings: [] });
  } catch {
    return Response.json({ tournamentId: tid, year, available: false, standings: [] });
  }
}

export async function POST(req: NextRequest) {
  if (userDataBackend() !== 'postgres') return Response.json({ ok: true, skipped: 'no database' });
  const league = await currentLeague();
  if (!league) return Response.json({ error: 'Sign in first.' }, { status: 401 });
  let body: { tournamentId?: string; year?: number; standings?: ArchiveRow[]; payouts?: ArchivePayouts };
  try { body = await req.json(); } catch { return Response.json({ error: 'bad body' }, { status: 400 }); }

  const tid = body.tournamentId ?? '';
  const year = Number(body.year);
  const standings = Array.isArray(body.standings) ? body.standings : [];
  if (!TOURNAMENT_IDS.has(tid)) return Response.json({ error: 'unknown tournament' }, { status: 400 });
  if (isNaN(year) || year < 2000 || year > 2100) return Response.json({ error: 'bad year' }, { status: 400 });
  // Results can only be final for an event that has been played.
  if (!eventHasStarted(tid, year)) return Response.json({ ok: true, skipped: 'not played yet' });
  // Nothing is saved for an event the league skipped or started after.
  if (isExcluded(league.seasonEvents, tid, year)) return Response.json({ ok: true, skipped: 'not played by this league' });
  // Require a real, non-trivial standings payload so a partial/empty client render can't clobber a
  // good archive.
  if (standings.length < 1) return Response.json({ error: 'empty standings' }, { status: 400 });

  const clean: ArchiveRow[] = standings.slice(0, 500).map((r) => ({
    ...(typeof r.id === 'string' && r.id ? { id: r.id.slice(0, 80) } : {}),
    place: Number(r.place) || 0,
    name: String(r.name ?? '').slice(0, 80),
    points: Number(r.points) || 0,
    holesRemaining: Number(r.holesRemaining) || 0,
    tieBreak: Number(r.tieBreak) || 0,
    golfers: Array.isArray(r.golfers) ? r.golfers.slice(0, 12).map((g) => ({
      name: String(g?.name ?? '').slice(0, 80),
      score: String(g?.score ?? ''),
      points: Number(g?.points) || 0,
      position: String(g?.position ?? ''),
      salary: Number(g?.salary) || 0,
    })) : [],
  }));

  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined);
  let payouts: ArchivePayouts | undefined = body.payouts
    ? { first: num(body.payouts.first), second: num(body.payouts.second), third: num(body.payouts.third) }
    : undefined;

  // Check the rows against the server's own picks and the final leaderboard.
  const checked = await checkStandings(league.id, tid, year, clean);
  if (checked.skip) return Response.json({ ok: true, skipped: checked.skip });
  if (checked.error) return Response.json({ error: checked.error }, { status: 400 });
  const rows = checked.rows!;
  // Payouts can't be more than the pot: entry fee x entries, or the amounts the commissioner typed in.
  if (payouts) {
    const manual = league.payouts?.[tid as keyof NonNullable<typeof league.payouts>];
    const manualTotal = manual ? (manual.first ?? 0) + (manual.second ?? 0) + (manual.third ?? 0) : 0;
    const fee = league.entryFees?.[tid as keyof NonNullable<typeof league.entryFees>] ?? 0;
    const pot = Math.max(fee * checked.entrants!, manualTotal);
    const total = (payouts.first ?? 0) + (payouts.second ?? 0) + (payouts.third ?? 0);
    if (total > pot + 15) payouts = undefined;
  }

  try {
    // A smaller (partly loaded) snapshot never replaces a larger one.
    const saved = await saveStandingsArchive(league.id, tid, year, rows, payouts ?? null);
    if (!saved) return Response.json({ ok: true, skipped: 'existing archive is larger' });
  } catch {
    return Response.json({ error: 'store failed' }, { status: 500 });
  }
  return Response.json({ ok: true, count: rows.length });
}

// The posted table, checked: only the event's final results, only real members (their names as the
// server has them), and each member's points equal to their picks' points on the final leaderboard.
// The founder league's history includes entries from before accounts existed, so it's only
// checked for the event being final.
async function checkStandings(leagueId: string, tid: string, year: number, rows: ArchiveRow[]): Promise<{ rows?: ArchiveRow[]; entrants?: number; error?: string; skip?: string }> {
  const { GET } = await import('../leaderboard/route');
  const res = await GET(new NextRequest(`http://internal/api/leaderboard?tournamentId=${tid}`));
  const feed = (await res.json().catch(() => ({}))) as { season?: number; tournamentComplete?: boolean; players?: { canonicalName?: string; scoreBreakdown?: { totalPoints?: number } }[] };
  if (feed.season !== year || !feed.tournamentComplete) return { skip: 'results are not final yet' };
  const entries = await leagueEntriesFor(leagueId, tid, year);
  const entrants = entries.filter((e) => (e.golfer_ids?.length ?? 0) > 0).length;
  if (leagueId === DEFAULT_POOL_ID) return { rows, entrants };

  const dynamic = await getDynamicPlayers().catch(() => []);
  const idByName = new Map([...PLAYER_POOL_WITH_PGA_IDS, ...dynamic].map((p) => [canonicalNameKey(p.name), p.id]));
  const pointsByGolfer = new Map<number, number>();
  for (const row of feed.players ?? []) {
    const id = idByName.get(canonicalNameKey(row.canonicalName ?? ''));
    if (id != null) pointsByGolfer.set(id, row.scoreBreakdown?.totalPoints ?? 0);
  }
  const byId = new Map(entries.map((e) => [e.user_id, e]));
  const out: ArchiveRow[] = [];
  for (const row of rows) {
    const entry = row.id ? byId.get(row.id) : undefined;
    if (!entry) continue; // not a member of this league
    const expected = Math.round((entry.golfer_ids ?? []).reduce((sum, id) => sum + (pointsByGolfer.get(id) ?? 0), 0) * 10) / 10;
    if (Math.abs(expected - row.points) > 0.15) {
      console.warn('standings-archive: points mismatch', { leagueId, tid, year, userId: entry.user_id, posted: row.points, expected });
      return { error: 'Those results don’t match the final scores.' };
    }
    out.push({ ...row, name: entry.display_name });
  }
  if (out.length === 0) return { error: 'empty standings' };
  return { rows: out, entrants };
}
