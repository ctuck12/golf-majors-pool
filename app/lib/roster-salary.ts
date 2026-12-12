import { getManualSalaries, type ManualSalaries } from './salary-overrides-store';
import { getDynamicPlayers, type DynamicPlayer } from './dynamic-pool-store';
import { PLAYER_POOL_WITH_PGA_IDS } from './player-pool';
import { canonicalNameKey } from './name-match';
import { applyNameAlias } from './name-aliases';

// The salary cap and pick list, checked on the server (the pick sheet checks them too, but a
// roster sent straight to the API skipped those checks).

export const SALARY_CAP = 50000;

// A prior upload may have saved salaries under a dynamic duplicate id ("Benjamin James") instead of
// the real pool player ("Ben James"): dynamic id -> pool id. The pick sheet uses the pool id.
export function dynamicIdRemap(dynamicRaw: DynamicPlayer[]) {
  const poolIdByCanon = new Map(PLAYER_POOL_WITH_PGA_IDS.map((p) => [canonicalNameKey(p.name), p.id]));
  const idRemap = new Map<number, number>();
  for (const dp of dynamicRaw) {
    const poolId = poolIdByCanon.get(canonicalNameKey(applyNameAlias(dp.name)));
    if (poolId != null && poolId !== dp.id) idRemap.set(dp.id, poolId);
  }
  return idRemap;
}

// One uploaded list as the pick sheet sees it: player id -> salary (and world rank).
export function salaryMaps(list: ManualSalaries, idRemap: Map<number, number>) {
  const salaries: Record<number, number> = {};
  const worldRanks: Record<number, number> = {};
  for (const [id, entry] of Object.entries(list.map)) {
    const numId = Number(id);
    let realId = numId;
    if (idRemap.has(numId)) {
      const poolId = idRemap.get(numId)!;
      if (String(poolId) in list.map) continue; // the pool id has its own entry: keep that one
      realId = poolId;
    }
    salaries[realId] = entry.salary;
    if (typeof entry.worldRank === 'number' && entry.worldRank > 0) worldRanks[realId] = entry.worldRank;
  }
  return { salaries, worldRanks };
}

// Why this roster can't be saved for this week's tournament, or null if it's fine. With no pick
// list uploaded yet there's nothing to check against (the pick sheet doesn't open then anyway).
export async function rosterSalaryError(tournamentId: string, roster: number[]): Promise<string | null> {
  if (roster.length === 0) return null;
  const list = await getManualSalaries(tournamentId);
  if (!list) return null;
  const { salaries } = salaryMaps(list, dynamicIdRemap(await getDynamicPlayers()));
  let total = 0;
  for (const id of roster) {
    const salary = salaries[id];
    if (!salary) return 'One of those golfers isn’t in this week’s field. Refresh and pick again.';
    total += salary;
  }
  if (total > SALARY_CAP) {
    return `Those picks add up to $${total.toLocaleString('en-US')}, over the $${SALARY_CAP.toLocaleString('en-US')} cap.`;
  }
  return null;
}
