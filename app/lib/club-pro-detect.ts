import redis from './redis';
import { canonicalNameKey } from './name-match';
import { applyNameAlias } from './name-aliases';
import { POOL_SEASONS, getTournamentMeta } from './tournament-config';

// PGA Championship club professionals, found automatically each year from the PGA Tour field.
//
// Every PGA Championship field holds 20 PGA of America club professionals (the top 20 from the PGA
// Professional Championship). The PGA Tour feeds don't label them, but they are the only players
// in the field who have no world ranking, aren't amateurs, have never won on the PGA Tour and have
// under 200 PGA Tour starts. Unranked past champions (Daly, Yang, Micheel, Kaymer, Walker...) all
// have PGA Tour wins and hundreds of starts. Checked against 2024, 2025 and 2026: exactly 20 each.
//
// The cron (warm-stat-caches) calls refreshClubProsIfDue: from 30 days before the PGA Championship
// until a few days after, it re-checks the field every 6 hours and stores that year's list at
// player-tags:clubpro:<season>. getPlayerTags (player-tags-store.ts) adds every stored year to the
// club-pro flags, so the "PGA" pill shows with no manual step. The commissioner "PGA
// Professionals" upload still adds names by hand if the feed ever misses someone.

const PGA_GQL = 'https://orchestrator.pgatour.com/graphql';
const PGA_API_KEY = 'da2-gsrx5bibzbb4njvhl7t37pzxpq';
const HEADERS = { 'Content-Type': 'application/json', 'x-api-key': PGA_API_KEY, Referer: 'https://www.pgatour.com/', Origin: 'https://www.pgatour.com' };
const DAY = 24 * 60 * 60 * 1000;
const MAX_STARTS = 200;

export const clubProSeasonKey = (season: number) => `player-tags:clubpro:${season}`;
export type StoredClubPros = { season: number; names: string[]; keys: string[]; fieldSize: number; updatedAt: string };

async function gql<T>(query: string, variables: Record<string, unknown>): Promise<T | null> {
  try {
    const res = await fetch(PGA_GQL, { method: 'POST', headers: HEADERS, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    const json = await res.json() as { data?: T; errors?: unknown[] };
    return json.errors?.length ? null : json.data ?? null;
  } catch { return null; }
}

type FieldPlayer = { id: string; firstName: string; lastName: string; owgr: string | null; amateur: boolean };

// PGA Tour career starts and wins (tourCode R). null when the lookup fails.
async function career(playerId: string): Promise<{ starts: number; wins: number } | null> {
  const data = await gql<{ playerProfileTournamentResults?: { tournaments?: Array<{ overviewInfo?: { events?: number; wins?: number } }> } }>(
    'query R($id: ID!) { playerProfileTournamentResults(playerId: $id, tourCode: R) { tournaments { overviewInfo { events wins } } } }',
    { id: playerId },
  );
  if (!data) return null;
  const groups = data.playerProfileTournamentResults?.tournaments ?? [];
  return {
    starts: groups.reduce((s, g) => s + (g.overviewInfo?.events ?? 0), 0),
    wins: groups.reduce((s, g) => s + (g.overviewInfo?.wins ?? 0), 0),
  };
}

// The club pros in one season's PGA Championship field. null when the field isn't out yet or a
// lookup failed (so a bad run never replaces a good list).
export async function detectClubPros(season: number): Promise<{ names: string[]; fieldSize: number } | null> {
  const meta = getTournamentMeta('pga', season);
  if (!meta) return null;
  const data = await gql<{ field?: { players?: FieldPlayer[] } }>(
    'query F($id: ID!) { field(id: $id) { players { id firstName lastName owgr amateur } } }',
    { id: `R${season}${meta.pgaTournCode}` },
  );
  const players = data?.field?.players ?? [];
  if (players.length < 100) return null; // field not published yet
  const unranked = players.filter((p) => !p.amateur && (p.owgr == null || p.owgr === '' || Number(p.owgr) > 2000));
  const names: string[] = [];
  for (let i = 0; i < unranked.length; i += 4) {
    const batch = unranked.slice(i, i + 4);
    const results = await Promise.all(batch.map((p) => career(p.id)));
    for (let k = 0; k < batch.length; k++) {
      const c = results[k];
      if (!c) return null;
      if (c.wins === 0 && c.starts < MAX_STARTS) names.push(`${batch[k].firstName} ${batch[k].lastName}`.trim());
    }
  }
  return { names, fieldSize: players.length };
}

// Called by the cron every few minutes; does real work at most every 6 hours per season, and only
// around PGA Championship week (or once for a past season with no list yet).
export async function refreshClubProsIfDue(now = new Date()): Promise<string | null> {
  for (const season of POOL_SEASONS) {
    const meta = getTournamentMeta('pga', season);
    if (!meta) continue;
    const start = Date.parse(`${meta.startDate}T00:00:00Z`);
    const inWindow = now.getTime() >= start - 30 * DAY && now.getTime() <= start + 5 * DAY;
    // A past event with no stored list (e.g. the season this shipped in) is filled in once.
    const missingPast = now.getTime() > start + 5 * DAY && !(await redis.exists(clubProSeasonKey(season)).catch(() => 1));
    if (!inWindow && !missingPast) continue;
    const gate = await redis.set(`club-pros:checked:${season}`, '1', 'EX', 6 * 60 * 60, 'NX').catch(() => null);
    if (gate === null) continue;
    const found = await detectClubPros(season);
    if (!found) return `club pros ${season}: field not ready`;
    // About 20 every year. A count far off means the feed changed: keep the last good list.
    if (found.names.length < 10 || found.names.length > 30) {
      console.warn(`club pros ${season}: ${found.names.length} found, not saved`, found.names);
      return `club pros ${season}: ${found.names.length} found, not saved`;
    }
    const stored: StoredClubPros = {
      season,
      names: found.names,
      keys: found.names.map((n) => canonicalNameKey(applyNameAlias(n))).filter(Boolean),
      fieldSize: found.fieldSize,
      updatedAt: now.toISOString(),
    };
    await redis.set(clubProSeasonKey(season), JSON.stringify(stored));
    return `club pros ${season}: ${found.names.length} saved`;
  }
  return null;
}

// Every stored season's club-pro keys.
export async function storedClubProKeys(): Promise<string[]> {
  const out: string[] = [];
  for (const season of POOL_SEASONS) {
    try {
      const raw = await redis.get(clubProSeasonKey(season));
      if (raw) out.push(...((JSON.parse(raw as string) as StoredClubPros).keys ?? []));
    } catch { /* skip */ }
  }
  return out;
}
