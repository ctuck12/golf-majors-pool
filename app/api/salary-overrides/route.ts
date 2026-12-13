export const dynamic = 'force-dynamic';

import { getAllManualSalaries } from '@/app/lib/salary-overrides-store';
import { getDynamicPlayers } from '@/app/lib/dynamic-pool-store';
import { PLAYER_POOL_WITH_PGA_IDS } from '@/app/lib/player-pool';
import { canonicalNameKey } from '@/app/lib/name-match';
import { dynamicIdRemap, salaryMaps } from '@/app/lib/roster-salary';
import { applyNameAlias } from '@/app/lib/name-aliases';
import { ALL_TOURNAMENT_IDS, getHeaderTournament } from '@/app/lib/tournament-logo';
import { POOL_SEASONS } from '@/app/lib/tournament-config';

// Public read of the commissioner's uploaded pick lists, consumed by the pick sheet + standings.
// Salary lists are stored PER TOURNAMENT, so this returns a byTournament map (id -> {salaries,
// worldRanks}) covering every event with an uploaded list — the client uses the current tournament's
// map to build the pick sheet and each viewed tournament's map to show historical standings salaries.
// For backward compatibility it also returns the CURRENT tournament's salaries/worldRanks flat.
// Also returns any auto-added dynamic players (from salary uploads whose names weren't in the static
// pool). Dynamic players since backfilled into the static pool are dropped here (matched by name).
export async function GET() {
  // Current picks season's lists, plus every scheduled season's (past standings and Reports show
  // the salaries golfers had at that year's event).
  const [byTid, dynamicRaw, ...seasonLists] = await Promise.all([
    getAllManualSalaries(ALL_TOURNAMENT_IDS),
    getDynamicPlayers(),
    ...POOL_SEASONS.map((season) => getAllManualSalaries(ALL_TOURNAMENT_IDS, () => season)),
  ]);

  const idRemap = dynamicIdRemap(dynamicRaw);

  type SalaryMaps = { salaries: Record<number, number>; worldRanks: Record<number, number>; updatedAt: string | null };
  const toMaps = (lists: typeof byTid) => {
    const byTournament: Record<string, SalaryMaps> = {};
    for (const [tid, list] of Object.entries(lists)) {
      byTournament[tid] = { ...salaryMaps(list, idRemap), updatedAt: list.updatedAt };
    }
    return byTournament;
  };
  const byTournament = toMaps(byTid);
  const bySeason = Object.fromEntries(POOL_SEASONS.map((season, i) => [season, toMaps(seasonLists[i])]));

  const currentId = getHeaderTournament().id;
  const current = byTournament[currentId];

  // Drop dynamic players that are really a static pool player under an alias (e.g. a prior upload added
  // "Benjamin James" before the alias existed — it maps to "Ben James", so hide the duplicate).
  const staticCanon = new Set(PLAYER_POOL_WITH_PGA_IDS.map((p) => canonicalNameKey(p.name)));
  const dynamicPlayers = dynamicRaw
    .filter((p) => !staticCanon.has(canonicalNameKey(applyNameAlias(p.name))))
    .map((p) => ({ id: p.id, name: p.name, pgaTourId: p.pgaTourId, worldRank: p.worldRank, defaultOdds: p.defaultOdds, ...(p.espnId ? { espnId: p.espnId } : {}) }));

  return Response.json({
    active: !!current,
    byTournament,
    bySeason,
    currentTournamentId: currentId,
    salaries: current?.salaries ?? {},   // back-compat: current tournament's flat maps
    worldRanks: current?.worldRanks ?? {},
    dynamicPlayers,
    updatedAt: current?.updatedAt ?? null,
  }, {
    // Same for everyone, and every app reads it on open: let the edge serve it for 15s so a crowd
    // opening the app at once costs one Redis read per edge region. A new upload shows within ~15s.
    headers: { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=60' },
  });
}
