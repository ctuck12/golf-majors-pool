import { createHash } from 'node:crypto';
import postgres from 'postgres';
import { SCHEMA_SQL } from './db-schema';

// Server-only Postgres client for user data (Supabase). DATABASE_URL should be Supabase's
// transaction pooler URL (port 6543), which doesn't support prepared statements, hence
// prepare: false. One small pool per server instance.
let client: ReturnType<typeof postgres> | null = null;

export function db() {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error('DATABASE_URL is not set.');
    }
    client = postgres(url, {
      prepare: false,
      max: 5,
      idle_timeout: 20,
      connect_timeout: 10,
      onnotice: () => {}, // schema "already exists, skipping" notices are noise in the logs
    });
  }
  return client;
}

export type Sql = ReturnType<typeof db>;
export type TxSql = postgres.TransactionSql;

// Brings the user-data tables up to date, so a deploy that adds a table or column works without a
// manual step. SCHEMA_SQL takes strong table locks (RLS toggles, constraints, indexes), so running it
// on every new server instance caused deadlocks and timeouts on live traffic. Now:
// - a cheap marker check (the schema's hash in app_migrations) skips it once this version is applied;
// - only one instance applies it at a time (advisory lock), and it gives up after 5s of waiting on a
//   lock instead of queueing in front of normal queries;
// - after a failure it waits 30s before trying again rather than retrying on every request.
let schemaReady: Promise<void> | null = null;
let schemaRetryAt = 0;
const SCHEMA_MARKER = `schema:${createHash('sha1').update(SCHEMA_SQL).digest('hex').slice(0, 16)}`;
const SCHEMA_LOCK_KEY = 74210931;

async function schemaApplied(sql: Sql | TxSql): Promise<boolean> {
  // Checking to_regclass first keeps this safe on a brand-new database (no app_migrations yet)
  // without raising an error, which would abort the surrounding transaction.
  const [table] = await sql<{ t: string | null }[]>`select to_regclass('public.app_migrations')::text as t`;
  if (!table?.t) return false;
  const rows = await sql<{ done: boolean }[]>`
    select exists(select 1 from app_migrations where name = ${SCHEMA_MARKER}) as done`;
  return rows[0]?.done === true;
}

async function applySchema() {
  const sql = db();
  if (await schemaApplied(sql)) return;
  await sql.begin(async (tx) => {
    await tx`set local lock_timeout = '5s'`;
    await tx`select pg_advisory_xact_lock(${SCHEMA_LOCK_KEY})`;
    if (await schemaApplied(tx)) return; // another instance finished while we waited
    await tx.unsafe(SCHEMA_SQL);
    await tx`insert into app_migrations (name) values (${SCHEMA_MARKER}) on conflict do nothing`;
  });
}

export function ensureSchema() {
  if (!schemaReady) {
    if (Date.now() < schemaRetryAt) return Promise.resolve();
    schemaReady = applySchema().catch((error) => {
      schemaReady = null;
      schemaRetryAt = Date.now() + 30_000;
      console.error('Schema check failed', error);
    });
  }
  return schemaReady;
}
