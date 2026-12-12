import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  getSessionContext,
  saveRosterForUser,
  saveTieBreakForUser,
  SESSION_COOKIE_NAME,
  TOURNAMENT_IDS,
  type TournamentId,
} from '../../lib/pool-store';
import { picksSeason } from '../../lib/tournament-config';
import { picksLocked } from '../../lib/picks-lock';
import { rosterSalaryError } from '../../lib/roster-salary';
import { sanitizeRoster } from '../../lib/pool-store-shared';
import { pushPicksSubmitted } from '../../lib/push-triggers';
import { eventName, eventStatus, type SeasonEventStatus } from '../../lib/season-events';

function excludedPicksError(status: SeasonEventStatus, leagueName: string, tournamentId: TournamentId) {
  return status === 'skipped'
    ? `${leagueName} isn't playing ${eventName(tournamentId)} this season, so there are no picks to make for it.`
    : `${leagueName} started after ${eventName(tournamentId)} teed off, so it isn't part of your league's season.`;
}
function isTournamentId(value: string): value is TournamentId {
  return TOURNAMENT_IDS.includes(value as TournamentId);
}

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await getSessionContext(token);

  if (!session.user) {
    return NextResponse.json({ error: 'Sign in to view a saved roster.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const tournamentId = searchParams.get('tournamentId');

  if (!tournamentId || !isTournamentId(tournamentId)) {
    return NextResponse.json({ error: 'Unknown tournament.' }, { status: 400 });
  }

  return NextResponse.json({ roster: session.user.rosters[tournamentId] ?? [] });
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await getSessionContext(token);

  if (!session.user) {
    return NextResponse.json({ error: 'Sign in to save a roster.' }, { status: 401 });
  }
  if (session.user.emailVerified === false) {
    return NextResponse.json({ error: 'Confirm your email first. Enter the code we emailed you.' }, { status: 403 });
  }

  try {
    const body = (await request.json()) as { tournamentId?: string; roster?: unknown; tieBreak?: unknown };

    if (!body.tournamentId || !isTournamentId(body.tournamentId)) {
      return NextResponse.json({ error: 'Unknown tournament.' }, { status: 400 });
    }

    // Server-side lock: the commissioner's manual toggle, or the pool lock time
    // (manual override or the built-in schedule) having passed.
    const tournamentId = body.tournamentId;
    if (session.pool?.seasonExpired) {
      return NextResponse.json(
        { error: "This league's season pass has expired. Your commissioner can renew it in the app." },
        { status: 403 },
      );
    }
    // A tournament the league skipped (or that teed off before the league started) has no picks.
    const excluded = eventStatus(session.pool?.seasonEvents, tournamentId, picksSeason(tournamentId));
    if (excluded && session.pool) {
      return NextResponse.json({ error: excludedPicksError(excluded, session.pool.name, tournamentId) }, { status: 403 });
    }
    if (await picksLocked(session.pool, tournamentId)) {
      return NextResponse.json({ error: 'Picks are locked for this tournament.' }, { status: 403 });
    }

    // The pick sheet checks the cap and the field too; this catches a roster sent straight to the API.
    const capError = await rosterSalaryError(tournamentId, sanitizeRoster(body.roster));
    if (capError) return NextResponse.json({ error: capError }, { status: 400 });

    const roster = await saveRosterForUser(session.user.id, tournamentId, body.roster);

    const tieBreakNum = typeof body.tieBreak === 'number' ? body.tieBreak : parseInt(String(body.tieBreak ?? ''), 10);
    if (!Number.isNaN(tieBreakNum) && tieBreakNum >= 100 && tieBreakNum <= 999) {
      await saveTieBreakForUser(session.user.id, tournamentId, tieBreakNum);
    }
    const refreshedSession = await getSessionContext(token);
    if (session.pool && roster.length > 0) {
      await pushPicksSubmitted({
        leagueId: session.pool.id,
        userId: session.user.id,
        memberName: session.user.displayName,
        tournamentId,
        season: picksSeason(tournamentId),
        entryFee: session.pool.entryFees?.[tournamentId] ?? 0,
      }).catch((error) => console.error('Picks submitted push failed', error));
    }

    return NextResponse.json({
      roster,
      user: refreshedSession.user,
      pool: refreshedSession.pool,
      entries: refreshedSession.entries,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to save roster.' },
      { status: 400 },
    );
  }
}
