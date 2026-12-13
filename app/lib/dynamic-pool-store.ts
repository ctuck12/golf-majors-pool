import redis from './redis';
import { canonicalNameKey } from './name-match';
import { db, ensureSchema } from './db';
import { PLAYER_POOL_WITH_PGA_IDS } from './player-pool';

// Auto-added pool players.
//
// The draft pool (player-pool.ts) is a static list. When the commissioner uploads a salary pick list
// (see salary-overrides-store.ts), any name NOT already in the static pool used to be dropped — so
// club pros / amateurs / new field players never appeared on the pick sheet. This store fixes that:
// unmatched names are auto-added here, given a stable high ID, and merged into the pool everywhere the
// pick sheet is built.
//
// Stored twice: Redis "dynamic-pool:v1" (fast, read on every leaderboard/pick-sheet request) and the
// Postgres table pool_players (permanent). Every save writes both; if the Redis copy is ever missing
// it's rebuilt from Postgres. Players are never deleted (saved rosters hold their ids); their PGA
// Tour id, ESPN id and rank are filled in and updated in place, by uploads and by the
// warm-stat-caches cron (resolveMissingPlayerIds). Bio/photo still resolve by name via ESPN; PGA-specific
// stats fill in once a pgaTourId is known (0 = not yet resolved, same convention as the static pool).

export type DynamicPlayer = {
  id: number;
  name: string;
  pgaTourId: number;   // 0 until resolved
  worldRank: number;
  defaultOdds: string; // placeholder; real salary/rank come from the commissioner's uploaded list
  espnId?: string;     // resolved by name at add time, for the headshot
};

const STORE_KEY = 'dynamic-pool:v1';
const META_KEY = 'dynamic-pool-meta:v1'; // last field-upload timestamp
// High base so auto-assigned IDs never collide with static pool IDs (1–~283, next 284) or the
// retired IDs, and stay stable across re-uploads (saved rosters reference IDs by number).
const ID_BASE = 500000;
// Promoted players keep their 500000+ ids in the static list, so new ids must start above those too.
const STATIC_MAX_ID = PLAYER_POOL_WITH_PGA_IDS.reduce((m, p) => Math.max(m, p.id), 0);
const hasPostgres = () => !!process.env.DATABASE_URL;

type PlayerRow = { id: number; name: string; pga_tour_id: number; espn_id: string | null; world_rank: number | null };

async function loadFromPostgres(): Promise<DynamicPlayer[]> {
  if (!hasPostgres()) return [];
  await ensureSchema();
  const rows = await db()<PlayerRow[]>`select id, name, pga_tour_id, espn_id, world_rank from pool_players order by id`;
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    pgaTourId: r.pga_tour_id,
    worldRank: r.world_rank ?? 9999,
    defaultOdds: '+100000',
    ...(r.espn_id ? { espnId: r.espn_id } : {}),
  }));
}

// Upsert into the permanent table. Never deletes; an id already stored keeps its row and gets the
// newer details (a known PGA/ESPN id is never replaced by "unknown").
async function saveToPostgres(players: DynamicPlayer[]): Promise<void> {
  if (!hasPostgres() || players.length === 0) return;
  // One row per id (a repeated id in a single upsert is an error).
  players = [...new Map(players.map((p) => [p.id, p])).values()];
  await ensureSchema();
  await db()`
    insert into pool_players (id, name, canon, pga_tour_id, espn_id, world_rank, updated_at)
    select t.*, now() from unnest(
      ${players.map((p) => p.id)}::int[], ${players.map((p) => p.name)}::text[],
      ${players.map((p) => canonicalNameKey(p.name))}::text[], ${players.map((p) => p.pgaTourId || 0)}::int[],
      ${players.map((p) => p.espnId ?? null) as string[]}::text[], ${players.map((p) => p.worldRank ?? null) as number[]}::int[]
    ) as t(id, name, canon, pga_tour_id, espn_id, world_rank)
    on conflict (id) do update set
      name = excluded.name,
      pga_tour_id = case when excluded.pga_tour_id > 0 then excluded.pga_tour_id else pool_players.pga_tour_id end,
      espn_id = coalesce(excluded.espn_id, pool_players.espn_id),
      world_rank = coalesce(excluded.world_rank, pool_players.world_rank),
      updated_at = now()
  `;
}

// When was the tournament field last registered (for the commissioner tool's "Last updated" line).
export async function getFieldMeta(): Promise<{ updatedAt: string | null }> {
  try {
    const raw = await redis.get(META_KEY);
    if (!raw) return { updatedAt: null };
    const parsed = JSON.parse(raw as string) as { updatedAt?: unknown };
    return { updatedAt: typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : null };
  } catch {
    return { updatedAt: null };
  }
}

export async function setFieldUpdatedAt(updatedAt: string): Promise<void> {
  await redis.set(META_KEY, JSON.stringify({ updatedAt }));
}

// "Clear field": forgets that a field was registered (the timestamp). Uploaded players are kept for
// good: saved rosters reference their ids, and the next upload reuses them (they only show on a pick
// sheet when the tournament's salary list includes them).
export async function clearDynamicPlayers(): Promise<void> {
  await redis.del(META_KEY);
}

// Each server instance keeps the list for a few seconds, so a burst of requests reads Redis once.
let memo: { at: number; players: DynamicPlayer[] } | null = null;
const MEMO_MS = 5_000;

export async function getDynamicPlayers(): Promise<DynamicPlayer[]> {
  if (memo && Date.now() - memo.at < MEMO_MS) return memo.players;
  let players: DynamicPlayer[] | null = null;
  try {
    const raw = await redis.get(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw as string) as DynamicPlayer[];
      if (Array.isArray(parsed)) players = parsed;
    }
  } catch {
    players = null;
  }
  if (!players) {
    // Redis copy missing (expired, flushed, failed over): rebuild it from the permanent table.
    try {
      players = await loadFromPostgres();
      if (players.length) await redis.set(STORE_KEY, JSON.stringify(players)).catch(() => undefined);
    } catch (error) {
      console.error('pool_players load failed', error);
      players = [];
    }
  }
  memo = { at: Date.now(), players };
  return players;
}

async function saveDynamicPlayers(players: DynamicPlayer[]): Promise<void> {
  memo = null;
  await saveToPostgres(players);
  await redis.set(STORE_KEY, JSON.stringify(players));
}

// Fresh read for writers (skips the memo) that also folds in anything only Postgres has.
async function loadForWrite(): Promise<DynamicPlayer[]> {
  memo = null;
  const fromRedis = await getDynamicPlayers();
  memo = null;
  const fromPg = await loadFromPostgres().catch(() => [] as DynamicPlayer[]);
  const byId = new Map(fromRedis.map((p) => [p.id, p]));
  for (const p of fromPg) {
    const r = byId.get(p.id);
    if (!r) byId.set(p.id, p);
    else {
      if (!r.pgaTourId && p.pgaTourId) r.pgaTourId = p.pgaTourId;
      if (!r.espnId && p.espnId) r.espnId = p.espnId;
    }
  }
  return [...byId.values()].sort((a, b) => a.id - b.id);
}

// One writer at a time (two uploads at once would otherwise both pick the same new id).
async function withWriteLock<T>(fn: () => Promise<T>): Promise<T> {
  const key = `${STORE_KEY}:lock`;
  for (let i = 0; i < 50; i++) {
    const ok = await redis.set(key, '1', 'PX', 30_000, 'NX').catch(() => 'OK');
    if (ok) {
      try { return await fn(); } finally { await redis.del(key).catch(() => undefined); }
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  return fn();
}

// Ensure each entry exists in the dynamic pool (matched by order-independent canonical name). Existing
// players keep their ID (updating rank/espnId if newly known); new ones get the next high ID. Returns
// the full list plus a canonicalNameKey -> id map covering every ensured entry.
export async function ensureDynamicPlayers(
  entries: Array<{ name: string; worldRank: number | null; espnId?: string }>,
  resolvePgaId?: (name: string) => number | null,
): Promise<{ all: DynamicPlayer[]; idByCanon: Record<string, number>; added: DynamicPlayer[] }> {
  return withWriteLock(() => ensureDynamicPlayersLocked(entries, resolvePgaId));
}

async function ensureDynamicPlayersLocked(
  entries: Array<{ name: string; worldRank: number | null; espnId?: string }>,
  resolvePgaId?: (name: string) => number | null,
): Promise<{ all: DynamicPlayer[]; idByCanon: Record<string, number>; added: DynamicPlayer[] }> {
  const all = await loadForWrite();
  const byCanon = new Map(all.map((p) => [canonicalNameKey(p.name), p]));
  let nextId = all.reduce((m, p) => Math.max(m, p.id), Math.max(ID_BASE - 1, STATIC_MAX_ID)) + 1;
  const idByCanon: Record<string, number> = {};
  const added: DynamicPlayer[] = [];
  let changed = false;
  for (const e of entries) {
    const ck = canonicalNameKey(e.name);
    const existing = byCanon.get(ck);
    if (existing) {
      idByCanon[ck] = existing.id;
      if (e.worldRank != null && existing.worldRank !== e.worldRank) { existing.worldRank = e.worldRank; changed = true; }
      if (e.espnId && existing.espnId !== e.espnId) { existing.espnId = e.espnId; changed = true; }
      // Retry PGA Tour id resolution for players previously left unresolved.
      if (!existing.pgaTourId && resolvePgaId) {
        const rid = resolvePgaId(existing.name);
        if (rid) { existing.pgaTourId = rid; changed = true; }
      }
      continue;
    }
    const player: DynamicPlayer = {
      id: nextId++,
      name: e.name,
      pgaTourId: resolvePgaId?.(e.name) ?? 0,
      worldRank: e.worldRank ?? 9999,
      defaultOdds: '+100000',
      espnId: e.espnId,
    };
    all.push(player);
    byCanon.set(ck, player);
    idByCanon[ck] = player.id;
    added.push(player);
    changed = true;
  }
  if (changed) await saveDynamicPlayers(all);
  return { all, idByCanon, added };
}

// Also re-resolve pgaTourId for ALL still-unresolved dynamic players (used opportunistically on every
// upload so anyone who wasn't yet in the PGA directory gets filled in on a later attempt).
export async function backfillDynamicPgaIds(resolvePgaId: (name: string) => number | null): Promise<number> {
  return withWriteLock(async () => {
    const all = await loadForWrite();
    let filled = 0;
    for (const p of all) {
      if (!p.pgaTourId) {
        const rid = resolvePgaId(p.name);
        if (rid) { p.pgaTourId = rid; filled++; }
      }
    }
    if (filled > 0) await saveDynamicPlayers(all);
    return filled;
  });
}

// Fill in missing PGA Tour / ESPN ids for uploaded players (run by the warm-stat-caches cron, so a
// player whose id couldn't be found at upload time, e.g. a directory outage or a brand-new pro, gets
// photos and stats as soon as the source lists them). Also makes sure Postgres has every player.
export async function resolveMissingPlayerIds(
  resolvePgaId: (name: string) => number | null,
  resolveEspnId: (name: string) => Promise<string | null>,
  maxEspnLookups = 15,
): Promise<{ total: number; pgaFilled: number; espnFilled: number }> {
  return withWriteLock(async () => {
    const all = await loadForWrite();
    let pgaFilled = 0;
    let espnFilled = 0;
    let lookups = 0;
    for (const p of all) {
      if (!p.pgaTourId) {
        const rid = resolvePgaId(p.name);
        if (rid) { p.pgaTourId = rid; pgaFilled++; }
      }
      if (!p.espnId && lookups < maxEspnLookups) {
        // A name ESPN doesn't know is tried again once a day, not every run.
        const missKey = `${STORE_KEY}:espn-miss:${canonicalNameKey(p.name)}`;
        if (await redis.exists(missKey).catch(() => 0)) continue;
        lookups++;
        const eid = await resolveEspnId(p.name).catch(() => null);
        if (eid) { p.espnId = eid; espnFilled++; }
        else await redis.set(missKey, '1', 'EX', 86_400).catch(() => undefined);
      }
    }
    // Always save: keeps the permanent table in step even when nothing new was found.
    await saveDynamicPlayers(all);
    return { total: all.length, pgaFilled, espnFilled };
  });
}
