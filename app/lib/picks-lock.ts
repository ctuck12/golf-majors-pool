import { currentTournamentMeta, effectiveLockTime } from './tournament-config';
import { getLockTimeOverrides } from './lock-time-store';
import type { TournamentId } from './pool-store-shared';

// Whether picks for this event are locked: the league's manual lock, or the lock time (the app
// admin's override or the built-in schedule) having passed.
export async function picksLocked(pool: { lineupLocks?: Partial<Record<TournamentId, boolean>> } | null | undefined, tournamentId: TournamentId) {
  if (pool?.lineupLocks?.[tournamentId] === true) return true;
  const overrides = await getLockTimeOverrides().catch(() => ({} as Awaited<ReturnType<typeof getLockTimeOverrides>>));
  const lockAtIso = effectiveLockTime(overrides[tournamentId], currentTournamentMeta(tournamentId)?.lockAtUtc);
  return !!lockAtIso && Date.now() >= new Date(lockAtIso).getTime();
}
