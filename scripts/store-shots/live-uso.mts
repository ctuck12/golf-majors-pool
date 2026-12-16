import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import redisMod from '@/app/lib/redis';
const redis = ((redisMod as unknown as { default?: typeof redisMod }).default ?? redisMod);
import { readLeaderboardCache, writeLeaderboardCache, getScorecardCache, saveScorecardCache, type StoredPlayerScorecards } from '@/app/lib/scorecard-store';
const BK = new URL('./usopen-final-backup.json', import.meta.url).pathname;
const KEYS = ['leaderboard-cache:us-open', 'scorecard-cache:us-open', 'round-leaders', 'low-rounds'];
if (process.argv[2] === 'restore') {
  const raw = JSON.parse(readFileSync(BK, 'utf8'));
  for (const k of KEYS) if (raw[k] != null) await redis.set(k, raw[k]);
  console.log('restored'); process.exit(0);
}
if (!existsSync(BK)) { const raw: Record<string, string | null> = {}; for (const k of KEYS) raw[k] = await redis.get(k); writeFileSync(BK, JSON.stringify(raw)); }
else { const raw = JSON.parse(readFileSync(BK, 'utf8')); for (const k of KEYS) if (raw[k] != null) await redis.set(k, raw[k]); }
const lb = (await readLeaderboardCache('us-open'))!; const sc = (await getScorecardCache('us-open'))!;
const toPar = (n: number) => (n === 0 ? 'E' : n > 0 ? '+' + n : String(n));
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const players: Record<string, StoredPlayerScorecards> = {};
const rows = lb.leaderboard.map((row) => {
  const card = sc.players[String(row.playerId)];
  const r1 = card?.rounds.find((r) => r.roundId === 1);
  const r2 = card?.rounds.find((r) => r.roundId === 2);
  const h = hash(String(row.playerId));
  let thruN = 18; if (h % 10 >= 4 && h % 10 < 8) thruN = 4 + (h % 13); else if (h % 10 >= 8) thruN = 0;
  if (!r2) thruN = 0;
  const r2holes = r2 ? [...r2.holes].sort((a, b) => a.holeNumber - b.holeNumber).slice(0, thruN) : [];
  const r1Par = r1 ? r1.holes.reduce((s, x) => s + x.score - x.par, 0) : 0;
  const r2Par = r2holes.reduce((s, x) => s + x.score - x.par, 0);
  const r1Strokes = r1 ? r1.holes.reduce((s, x) => s + x.score, 0) : 0;
  if (card) players[String(row.playerId)] = { ...card, rounds: [r1, ...(thruN ? [{ roundId: 2, holes: r2holes }] : [])].filter(Boolean) as StoredPlayerScorecards['rounds'] };
  const total = r1Par + r2Par;
  return { ...row, status: 'active', position: '', total: toPar(total), _t: total,
    thru: thruN === 18 ? 'F' : thruN ? String(thruN) : '', currentRound: 2, roundComplete: false,
    totalStrokesFromCompletedRounds: String(r1Strokes),
    rounds: [{ roundId: 1, scoreToPar: toPar(r1Par), strokes: r1Strokes }, ...(thruN ? [{ roundId: 2, scoreToPar: toPar(r2Par), strokes: r2holes.reduce((s, x) => s + x.score, 0) }] : [])],
    teeTime: thruN ? null : '2026-06-19T13:' + String(10 + (h % 50)).padStart(2, '0') + ':00Z' };
}).filter((r) => r.rounds[0].strokes > 0);
rows.sort((a, b) => a._t - b._t);
rows.forEach((r) => { const tie = rows.filter((x) => x._t === r._t).length > 1; const pos = rows.findIndex((x) => x._t === r._t) + 1; r.position = (tie ? 'T' : '') + pos; });
const cutScore = rows[69]._t;
await writeLeaderboardCache('us-open', { cachedAt: new Date().toISOString(), leaderboard: rows.map(({ _t, ...r }) => r) as never, currentRound: 2, roundStatus: 'Round 2 - In Progress', projectedCut: toPar(cutScore), tournamentComplete: false });
await saveScorecardCache('us-open', players, 1);
const store = JSON.parse((await redis.get('round-leaders')) ?? '{}'); if (store['us-open']) for (const k of Object.keys(store['us-open'])) if (k !== '1') delete store['us-open'][k]; await redis.set('round-leaders', JSON.stringify(store));
const low = JSON.parse((await redis.get('low-rounds')) ?? '{}'); if (low['us-open']) for (const k of Object.keys(low['us-open'])) if (k !== '1') delete low['us-open'][k]; await redis.set('low-rounds', JSON.stringify(low));
console.log('live', rows.length, 'cut', toPar(cutScore), rows.slice(0, 5).map((r) => r.firstName + ' ' + r.lastName + ' ' + r.position + ' ' + r.total + ' ' + r.thru).join(' | '));
process.exit(0);
