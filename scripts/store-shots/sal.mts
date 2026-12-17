import { PLAYER_POOL_WITH_PGA_IDS } from '../../app/lib/player-pool';
import redisMod from '../../app/lib/redis';
const redis = ((redisMod as unknown as { default?: typeof redisMod }).default ?? redisMod);
const map: Record<number, { salary: number; worldRank: number | null }> = {};
for (const p of PLAYER_POOL_WITH_PGA_IDS as readonly { id: number; worldRank?: number }[]) {
  if (!p.worldRank || p.worldRank > 120) continue;
  map[p.id] = { salary: Math.max(5000, Math.round((12500 - 70 * (p.worldRank - 1)) / 100) * 100), worldRank: p.worldRank };
}
await redis.set('salary-overrides:v3:players:2027', JSON.stringify({ map, updatedAt: '2027-03-08T15:00:00Z', count: Object.keys(map).length }));
console.log(Object.keys(map).length); process.exit(0);
