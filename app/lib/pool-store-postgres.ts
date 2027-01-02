import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { db, type Sql, type TxSql } from './db';
import { normalizeVenmoUsername } from './venmo';
import { normalizePhone } from './phone';
import { computePayouts, describeRule, ordinal, seasonPassShares, type PayoutPlan } from './payout-plan';
import type { PaymentStatus } from './pool-store-shared';
import { getTournamentMeta, latestStartedSeason, picksSeason, POOL_SEASONS } from './tournament-config';
import { eventName, eventStatus, eventsLockedAt, isExcluded, isSeasonEventStatus, type SeasonEvents, type SeasonEventStatus } from './season-events';
import { currentSeason, parsePassProduct, passPriceUsd, tierForLimit, tierInfo, type LeagueTier, type PassAction } from './league-passes';
import { fetchPassPurchases, purchasesConfigured } from './revenuecat';
import {
  canCreateLeagues,
  EMPTY_SESSION,
  isAppAdmin,
  hashPassword,
  maskRostersFor,
  maskTieBreaksFor,
  normalizeEmail,
  normalizeJoinCode,
  resolveRosterSubmittedAt,
  sanitizeRoster,
  SESSION_TTL_MS,
  TOURNAMENT_IDS,
  DEFAULT_POOL_ID,
  type LeagueRole,
  type LeagueSummary,
  type LeagueVenmo,
  type MemberUpdates,
  type PastSeasonPicks,
  type PayoutSent,
  type PublicPool,
  type PublicPoolEntry,
  type PublicUser,
  type SeasonPool,
  type SessionContext,
  type TournamentId,
  type TournamentPayouts,
  AlreadyMemberError,
} from './pool-store-shared';

// User data in Postgres (Supabase): users, sessions, leagues, league members with roles, and
// rosters per league. Returns the same shapes as the Redis backend so the API routes and UI
// don't change. A user's "active league" is the one the app shows; it falls back to the
// league they joined first.

type AnySql = Sql | TxSql;

type UserRow = {
  id: string;
  email: string;
  display_name: string;
  password_hash: string;
  password_salt: string;
  created_at: Date;
  venmo?: string | null;
  email_verified_at?: Date | null;
  venmo_declined?: boolean;
  phone?: string | null;
  phone_declined?: boolean;
  sms_opt_in_at?: Date | null;
  tips?: { off?: boolean; seen?: string[] } | null;
  league_deleted_notice?: string | null;
};

type LeagueRow = {
  id: string;
  name: string;
  join_code: string;
  plan: string;
  member_limit: number | null;
  paid_season: number | null;
  venmo_collector_id: string | null;
  venmo_enabled?: boolean;
  is_demo?: boolean;
  demo_salaries?: Record<string, Record<string, number>> | null;
  role: LeagueRole;
};

// league_phone: a number the commissioner filled in for a member who hasn't added their own.
type MemberRow = UserRow & { role: LeagueRole; league_phone?: string | null; joined_at?: Date };

type RosterData = {
  rosters: Partial<Record<TournamentId, number[]>>;
  tieBreaks: Partial<Record<TournamentId, number>>;
  rosterSubmittedAt: Partial<Record<TournamentId, string>>;
  commishEdits: Partial<Record<TournamentId, { at: string; by: string }>>;
  pastSeasons: PastSeasonPicks;
};

const PG_UNIQUE_VIOLATION = '23505';

// Session tokens are stored hashed, so a database read can't be turned into a login.
export function hashSessionToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function isTournamentId(value: string): value is TournamentId {
  return TOURNAMENT_IDS.includes(value as TournamentId);
}

function emptyRosterData(): RosterData {
  return { rosters: {}, tieBreaks: {}, rosterSubmittedAt: {}, commishEdits: {}, pastSeasons: {} };
}

// App tips ("hints"): which ones this member has seen, and whether they're turned off. Accounts made
// before tips existed start with them off (they already know the app); anyone can turn them on.
const TIPS_START = Date.parse('2026-12-04T00:00:00Z');
function tipsFor(user: UserRow) {
  const saved = user.tips ?? null;
  return {
    off: saved?.off ?? user.created_at.getTime() < TIPS_START,
    seen: Array.isArray(saved?.seen) ? saved.seen.slice(0, 100) : [],
  };
}

function toPublicUser(user: UserRow, poolIds: string[], data: RosterData): PublicUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.display_name,
    venmo: user.venmo ?? null,
    venmoDeclined: user.venmo_declined === true,
    // null = not added yet (the app asks for it); undefined when the row was read without it.
    ...(user.phone !== undefined ? { phone: user.phone } : {}),
    ...(user.phone_declined ? { phoneDeclined: true } : {}),
    ...(user.sms_opt_in_at ? { smsOptIn: true } : {}),
    ...(user.tips !== undefined ? { tips: tipsFor(user) } : {}),
    ...(user.league_deleted_notice ? { leagueDeletedNotice: user.league_deleted_notice } : {}),
    // Rows read without the column (e.g. right after sign-up) count as unconfirmed only when null.
    emailVerified: user.email_verified_at !== null,
    poolIds,
    rosters: data.rosters,
    tieBreaks: data.tieBreaks,
    ...(Object.keys(data.pastSeasons).length ? { pastSeasons: data.pastSeasons } : {}),
    rosterSubmittedAt: resolveRosterSubmittedAt({
      displayName: user.display_name,
      createdAt: user.created_at.toISOString(),
      rosters: data.rosters,
      rosterSubmittedAt: data.rosterSubmittedAt,
    }),
  };
}

// The app admin can open any league, member or not, and acts as its commissioner there (to
// diagnose and fix problems for any user). Their active league is simply the one they last opened.
// In a league they belong to, their real role applies (so handing over the commissioner role works).
async function findAdminViewedLeague(sql: AnySql, userId: string): Promise<LeagueRow | null | 'admin'> {
  const [user] = await sql<{ email: string; display_name: string; active_league_id: string | null }[]>`
    select email, display_name, active_league_id from users where id = ${userId}
  `;
  if (!user || !isAppAdmin({ email: user.email, displayName: user.display_name })) return null;
  if (!user.active_league_id) return 'admin';
  const [league] = await sql<LeagueRow[]>`
    select l.id, l.name, l.join_code, l.plan, l.member_limit, l.paid_season, l.venmo_collector_id, l.venmo_enabled, l.is_demo, l.demo_salaries,
      'commissioner'::text as role
    from leagues l where l.id = ${user.active_league_id}
      and not exists (select 1 from league_members m where m.league_id = l.id and m.user_id = ${userId})
  `;
  return league ?? 'admin';
}

// The league the user is viewing. The app admin has the commissioner's tools in every league,
// including ones they've joined as a regular member.
async function findActiveLeague(sql: AnySql, userId: string): Promise<LeagueRow | null> {
  const viewed = await findAdminViewedLeague(sql, userId);
  if (viewed && viewed !== 'admin') return viewed;
  const [league] = await sql<LeagueRow[]>`
    select l.id, l.name, l.join_code, l.plan, l.member_limit, l.paid_season, l.venmo_collector_id, l.venmo_enabled, l.is_demo, l.demo_salaries,
      m.role
    from league_members m
    join leagues l on l.id = m.league_id
    join users u on u.id = m.user_id
    where m.user_id = ${userId}
    order by (l.id = u.active_league_id) desc nulls last, m.joined_at asc, l.id asc
    limit 1
  `;
  if (league && viewed === 'admin') {
    league.role = 'commissioner';
  }
  return league ?? null;
}

async function requireActiveLeague(sql: AnySql, userId: string) {
  const [user] = await sql`select id from users where id = ${userId}`;
  if (!user) {
    throw new Error('User account was not found.');
  }
  const league = await findActiveLeague(sql, userId);
  if (!league) {
    throw new Error('Pool was not found.');
  }
  return league;
}

// The tournaments a league isn't playing, by season (see app/lib/season-events.ts).
async function loadSeasonEvents(sql: AnySql, leagueId: string): Promise<SeasonEvents> {
  const rows = await sql<{ season: number; tournament_id: string; status: string }[]>`
    select season, tournament_id, status from league_season_events where league_id = ${leagueId}
  `;
  const events: SeasonEvents = {};
  for (const row of rows) {
    if (!isTournamentId(row.tournament_id) || !isSeasonEventStatus(row.status)) continue;
    (events[row.season] ??= {})[row.tournament_id] = row.status;
  }
  return events;
}

// Stops anything being saved for an event the league isn't playing (picks, entry fees, reminders).
async function assertLeaguePlays(sql: AnySql, league: { id: string; name: string }, tournamentId: TournamentId, season: number) {
  const [row] = await sql<{ status: SeasonEventStatus }[]>`
    select status from league_season_events where league_id = ${league.id} and season = ${season} and tournament_id = ${tournamentId}
  `;
  if (!row) return;
  throw new Error(row.status === 'skipped'
    ? `${league.name} isn't playing ${eventName(tournamentId)} this season, so there are no picks or entry fees for it.`
    : `${league.name} started after ${eventName(tournamentId)} teed off, so it isn't part of your league's ${season} season.`);
}

async function loadPool(sql: AnySql, league: { id: string; name: string; join_code: string }): Promise<PublicPool> {
  // Every lookup below depends only on the league, so they run together (this is on the path of
  // every session refresh).
  const [rows, [planRow], seasonRows, seasonEvents, entrantRows, paymentRows, allPassRows] = await Promise.all([
    sql<{
      tournament_id: string;
      picks_open: boolean | null;
      lineup_locked: boolean | null;
      payout_first: number | null;
      payout_second: number | null;
      payout_third: number | null;
      winner_score: number | null;
      entry_fee: number | null;
      state_season: number | null;
      payouts_season: number | null;
    }[]>`
      select tournament_id, picks_open, lineup_locked, payout_first, payout_second, payout_third, winner_score, entry_fee, state_season, payouts_season
      from league_tournaments where league_id = ${league.id}
    `,
    sql<{ payout_plan: PayoutPlan | null; payment_note: string | null; plan: string | null }[]>`select payout_plan, payment_note, plan from leagues where id = ${league.id}`,
    sql<{ season: number; enabled: boolean; fee: number | null; plan: PayoutPlan | null }[]>`
      select season, enabled, fee, plan from league_season_pools where league_id = ${league.id}
    `,
    loadSeasonEvents(sql, league.id),
    // Members who have picks in, per tournament and season.
    sql<{ tournament_id: string; season: number; user_id: string }[]>`
      select r.tournament_id, r.season, r.user_id
      from rosters r
      join league_members m on m.league_id = r.league_id and m.user_id = r.user_id
      where r.league_id = ${league.id} and r.golfer_ids is not null and cardinality(r.golfer_ids) > 0
    `,
    sql<{ tournament_id: string; season: number; user_id: string; status: PaymentStatus; method: string | null }[]>`
      select tournament_id, season, user_id, status, method from league_entry_payments where league_id = ${league.id}
    `,
    sql<{ product_id: string; season: number | null; redeemed_at: Date }[]>`
      select product_id, season, redeemed_at from league_purchases
      where league_id = ${league.id} and redeemed_at is not null
    `,
  ]);
  const seasonPools: Record<number, SeasonPool> = {};
  for (const r of seasonRows) seasonPools[r.season] = { enabled: r.enabled, fee: r.fee, plan: r.plan };
  const poolSeason = currentSeason();
  const thisSeason = seasonPools[poolSeason];
  const payoutPlan = planRow?.payout_plan ?? null;
  // Entries per tournament and season.
  const countMap = new Map<string, number>();
  for (const r of entrantRows) countMap.set(`${r.tournament_id}:${r.season}`, (countMap.get(`${r.tournament_id}:${r.season}`) ?? 0) + 1);
  // Picks saved for an event the league later skipped are set aside (kept, in case it's un-skipped).
  const entriesFor = (tid: string, season: number) =>
    isExcluded(seasonEvents, tid, season) ? 0 : countMap.get(`${tid}:${season}`) ?? 0;
  const pool: PublicPool = {
    id: league.id,
    name: league.name,
    joinCode: league.join_code,
    lineupLocks: {},
    picksOpen: {},
    payouts: {},
    winnerScores: {},
    entryFees: {},
    payoutPlan,
    payoutInfo: {},
    entryPayments: {},
    entryPaymentMethods: {},
    seasonFee: thisSeason?.enabled ? thisSeason.fee : null,
    seasonPayoutPlan: thisSeason?.enabled ? thisSeason.plan : null,
    poolSeason,
    seasonPools,
    paymentNote: planRow?.payment_note ?? null,
    seasonEvents,
  };

  for (const row of rows) {
    if (!isTournamentId(row.tournament_id)) continue;
    const tid = row.tournament_id;
    // Picks open / lineup lock / winner score only count for the season they were set in.
    const currentState = (row.state_season ?? 2026) === picksSeason(tid);
    if (currentState && row.lineup_locked !== null) pool.lineupLocks[tid] = row.lineup_locked;
    if (currentState && row.picks_open !== null) pool.picksOpen[tid] = row.picks_open;
    if (currentState && row.winner_score !== null) pool.winnerScores[tid] = row.winner_score;
    if (row.entry_fee !== null && row.entry_fee > 0) pool.entryFees![tid] = row.entry_fee;
  }

  // The season pass the commissioner paid for comes back out of the pots (see seasonPassShares).
  // Founder leagues are free, so nothing comes out of theirs.
  const passRows = planRow?.plan === 'founder' ? [] : allPassRows;
  // Only the tournaments the league plays that season share the cost (skip The Players and the
  // pass is split over the other four), so the commissioner is always paid back in full.
  const playedIds = (season: number) => TOURNAMENT_IDS.filter((id) => !isExcluded(seasonEvents, id, season));
  const passesFor = (season: number) =>
    // Upgrades saved before they recorded a season count toward the season they were bought in.
    passRows
      .filter((r) => (r.season ?? currentSeason(r.redeemed_at)) === season)
      .map((r) => ({ usd: passPriceUsd(r.product_id), at: r.redeemed_at.getTime() }));
  const sharesBySeason = new Map<number, Partial<Record<TournamentId, number>>>();
  const passShareFor = (tid: TournamentId, season: number) => {
    if (!sharesBySeason.has(season)) {
      const passes = passesFor(season);
      const ids = playedIds(season);
      const events = ids.map((id) => {
        const lock = getTournamentMeta(id, season)?.lockAtUtc;
        return { lockAt: lock ? Date.parse(lock) : Infinity, pot: (pool.entryFees![id] ?? 0) * entriesFor(id, season) };
      });
      const shares = passes.length ? seasonPassShares(passes, events) : ids.map(() => 0);
      sharesBySeason.set(season, Object.fromEntries(ids.map((id, i) => [id, shares[i]])));
    }
    return sharesBySeason.get(season)![tid] ?? 0;
  };
  // The plan for this season, before any pot is known: what the pass cost and how much each
  // tournament the league plays pays back (shown to the commissioner on Entry Fees and Payouts).
  {
    const season = currentSeason();
    const passes = passesFor(season);
    if (passes.length) {
      const ids = playedIds(season);
      const events = ids.map((id) => {
        const lock = getTournamentMeta(id, season)?.lockAtUtc;
        return { lockAt: lock ? Date.parse(lock) : Infinity, pot: Infinity };
      });
      const planned = seasonPassShares(passes, events);
      pool.passPayback = {
        season,
        paid: Math.round(passes.reduce((sum, p) => sum + p.usd, 0) * 100) / 100,
        shares: Object.fromEntries(ids.map((id, i) => [id, planned[i]])),
        excluded: Object.fromEntries(
          TOURNAMENT_IDS.flatMap((id) => {
            const status = eventStatus(seasonEvents, id, season);
            return status ? [[id, status === 'skipped' ? 'skipped' : 'missed']] : [];
          }),
        ),
      };
    }
  }

  // Payouts for each tournament's event on show: amounts the commissioner typed in for that event,
  // else the league's plan applied to the pot (entry fee × entries), less the season pass share.
  for (const tid of TOURNAMENT_IDS) {
    const row = rows.find((r) => r.tournament_id === tid);
    const season = payoutDisplaySeason(tid, (s) => entriesFor(tid, s), (s) => isExcluded(seasonEvents, tid, s));
    const entries = entriesFor(tid, season);
    const fee = pool.entryFees![tid] ?? 0;
    const pot = fee * entries;
    const manual =
      !!row &&
      (row.payout_first !== null || row.payout_second !== null || row.payout_third !== null) &&
      (row.payouts_season ?? 2026) === season;
    if (manual) {
      pool.payouts[tid] = { first: row.payout_first ?? 0, second: row.payout_second ?? 0, third: row.payout_third ?? 0 };
    }
    const passShare = passShareFor(tid, season);
    if (!manual && payoutPlan) {
      const amounts = computePayouts(payoutPlan, pot - passShare, fee);
      if (amounts.first + amounts.second + amounts.third > 0) pool.payouts[tid] = amounts;
    }
    const excluded = isExcluded(seasonEvents, tid, season);
    if (excluded) delete pool.payouts[tid];
    const entrants = excluded ? [] : entrantRows.filter((r) => r.tournament_id === tid && r.season === season).map((r) => r.user_id);
    pool.payoutInfo![tid] = { season, entries, pot, manual, entrants, ...(passShare > 0 ? { passShare } : {}) };
    const payments: Record<string, PaymentStatus> = {};
    const methods: Record<string, string> = {};
    for (const r of paymentRows) {
      if (excluded || r.tournament_id !== tid || r.season !== season) continue;
      payments[r.user_id] = r.status;
      if (r.method) methods[r.user_id] = r.method;
    }
    pool.entryPayments![tid] = payments;
    pool.entryPaymentMethods![tid] = methods;
  }

  return pool;
}

async function loadRosterData(sql: AnySql, leagueId: string, userIds: string[]) {
  const byUser = new Map<string, RosterData>(userIds.map((id) => [id, emptyRosterData()]));
  if (userIds.length === 0) return byUser;

  const [rows, seasonEvents] = await Promise.all([sql<{
    user_id: string;
    tournament_id: string;
    season: number;
    golfer_ids: number[] | null;
    tie_break: number | null;
    submitted_at: Date | null;
    commish_edited_at: Date | null;
    commish_edited_by: string | null;
  }[]>`
    select r.user_id, r.tournament_id, r.season, r.golfer_ids, r.tie_break, r.submitted_at, r.commish_edited_at, u.display_name as commish_edited_by
    from rosters r left join users u on u.id = r.commish_edited_by
    where r.league_id = ${leagueId} and r.user_id in ${sql(userIds)}
  `, loadSeasonEvents(sql, leagueId)]);

  const now = new Date();
  for (const row of rows) {
    const data = byUser.get(row.user_id);
    if (!data || !isTournamentId(row.tournament_id)) continue;
    // Picks for an event the league isn't playing don't count anywhere (kept for an un-skip).
    if (isExcluded(seasonEvents, row.tournament_id, row.season)) continue;
    const tid = row.tournament_id;
    if (row.season !== picksSeason(tid, now)) {
      const past = (data.pastSeasons[row.season] ??= { rosters: {}, tieBreaks: {} });
      if (row.golfer_ids !== null) past.rosters[tid] = row.golfer_ids;
      if (row.tie_break !== null) past.tieBreaks[tid] = row.tie_break;
      continue;
    }
    if (row.golfer_ids !== null) data.rosters[tid] = row.golfer_ids;
    if (row.tie_break !== null) data.tieBreaks[tid] = row.tie_break;
    if (row.submitted_at !== null) data.rosterSubmittedAt[tid] = row.submitted_at.toISOString();
    if (row.commish_edited_at !== null) data.commishEdits[tid] = { at: row.commish_edited_at.toISOString(), by: row.commish_edited_by ?? 'The commissioner' };
  }

  return byUser;
}

async function loadPoolIds(sql: AnySql, userIds: string[]) {
  const byUser = new Map<string, string[]>(userIds.map((id) => [id, []]));
  if (userIds.length === 0) return byUser;

  const rows = await sql<{ user_id: string; league_id: string }[]>`
    select user_id, league_id from league_members
    where user_id in ${sql(userIds)}
    order by joined_at asc, league_id asc
  `;
  for (const row of rows) byUser.get(row.user_id)?.push(row.league_id);
  return byUser;
}

async function loadLeagueMembers(sql: AnySql, leagueId: string) {
  return sql<MemberRow[]>`
    select u.id, u.email, u.display_name, u.password_hash, u.password_salt, u.created_at, u.venmo, u.email_verified_at, u.venmo_declined, u.phone, u.phone_declined, u.sms_opt_in_at, u.tips, m.role,
      m.phone as league_phone, m.joined_at
    from league_members m
    join users u on u.id = m.user_id
    where m.league_id = ${leagueId}
    order by u.created_at asc, u.id asc
  `;
}

// The user as the given league sees them (their picks there).
async function publicUserInLeague(sql: AnySql, user: UserRow, leagueId: string | null) {
  const poolIds = (await loadPoolIds(sql, [user.id])).get(user.id) ?? [];
  const data = leagueId
    ? (await loadRosterData(sql, leagueId, [user.id])).get(user.id) ?? emptyRosterData()
    : emptyRosterData();
  return toPublicUser(user, poolIds, data);
}

// Founder leagues never expire; every other league needs a pass for the current season.
function seasonExpired(league: { plan: string; paid_season: number | null }) {
  return league.plan !== 'founder' && (league.paid_season ?? 0) < currentSeason();
}

async function assertLeagueHasRoom(
  sql: AnySql,
  league: { id: string; plan: string; member_limit: number | null; paid_season: number | null },
) {
  if (seasonExpired(league)) {
    throw new Error("This league's season pass has expired. Ask your commissioner to renew it.");
  }
  if (league.member_limit === null) return;
  const [{ count }] = await sql<{ count: number }[]>`
    select count(*)::int as count from league_members where league_id = ${league.id}
  `;
  if (count >= league.member_limit) {
    throw new Error('This league is full. Ask your commissioner to upgrade their plan.');
  }
}

function setPasswordFields(password: string) {
  const passwordSalt = randomBytes(16).toString('hex');
  return { password_salt: passwordSalt, password_hash: hashPassword(password, passwordSalt) };
}

export async function registerUser(input: {
  displayName?: string;
  firstName?: string;
  lastName?: string;
  email: string;
  password: string;
  joinCode?: string;
  phone?: string;
  // A commissioner adding a member may not know their number: the member is asked for it at sign-in.
  phoneOptional?: boolean;
  // They ticked "Text me league reminders" with their own number (never set for a member a
  // commissioner adds: only the member can agree to texts).
  smsOptIn?: boolean;
}) {
  // New sign-ups give a first and last name; the name shown in the pool is both together.
  const firstName = (input.firstName ?? '').trim();
  const lastName = (input.lastName ?? '').trim();
  if (input.firstName !== undefined || input.lastName !== undefined) {
    if (!firstName || !lastName) {
      throw new Error('Enter your first and last name.');
    }
  }
  const displayName = (firstName || lastName ? `${firstName} ${lastName}` : input.displayName ?? '').trim().replace(/\s+/g, ' ');
  const email = normalizeEmail(input.email);
  const password = input.password;
  const joinCode = input.joinCode ? normalizeJoinCode(input.joinCode) : '';

  if (displayName.length < 2) {
    throw new Error('Enter your name (at least 2 characters).');
  }

  if (!email.includes('@')) {
    throw new Error('Enter a valid email address.');
  }

  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters.');
  }
  // A mobile number is optional (Apple doesn't allow requiring data the app can work without).
  const phone = !(input.phone ?? '').trim() ? null : normalizePhone(input.phone);
  // Left blank on their own sign-up form (marked optional): don't ask again. An account a
  // commissioner adds (phoneOptional) still gets asked once, the first time they open the app.
  const phoneDeclined = !phone && !input.phoneOptional;

  try {
    return await db().begin(async (sql) => {
      const [existing] = await sql`select id from users where email = ${email}`;
      if (existing) {
        throw new Error('An account with that email already exists.');
      }

      // A league code is optional: without one the account starts in no league, and the app asks
      // them to join one with a code or invite link (or create one, where allowed).
      const [league] = joinCode
        ? await sql<LeagueRow[]>`select id, name, join_code, plan, member_limit, paid_season from leagues where join_code = ${joinCode}`
        : [];

      if (joinCode && !league) {
        throw new Error('We couldn’t find a league with that code. Check it with your commissioner, or leave it blank and join later.');
      }

      if (league) {
        await assertLeagueHasRoom(sql, league);
      }

      const id = randomBytes(12).toString('hex');
      const { password_hash, password_salt } = setPasswordFields(password);
      const [user] = await sql<UserRow[]>`
        insert into users (id, email, display_name, password_hash, password_salt, active_league_id, phone, phone_declined, sms_opt_in_at)
        values (${id}, ${email}, ${displayName}, ${password_hash}, ${password_salt}, ${league?.id ?? null}, ${phone}, ${phoneDeclined}, ${phone && input.smsOptIn && !input.phoneOptional ? new Date() : null})
        returning id, email, display_name, password_hash, password_salt, created_at, venmo, email_verified_at, venmo_declined, phone, phone_declined, sms_opt_in_at, tips
      `;
      if (league) {
        await sql`insert into league_members (league_id, user_id) values (${league.id}, ${id})`;
      }

      return toPublicUser(user, league ? [league.id] : [], emptyRosterData());
    });
  } catch (error) {
    if ((error as { code?: string }).code === PG_UNIQUE_VIOLATION) {
      throw new Error('An account with that email already exists.');
    }
    throw error;
  }
}

export async function loginUser(input: { email: string; password: string }) {
  const sql = db();
  const email = normalizeEmail(input.email);
  const [user] = await sql<UserRow[]>`
    select id, email, display_name, password_hash, password_salt, created_at, venmo, email_verified_at, venmo_declined, phone, phone_declined, sms_opt_in_at, tips from users where email = ${email}
  `;

  if (!user) {
    throw new Error('Email or password is incorrect.');
  }

  const expectedHash = Buffer.from(user.password_hash, 'hex');
  const receivedHash = Buffer.from(hashPassword(input.password, user.password_salt), 'hex');

  if (expectedHash.length !== receivedHash.length || !timingSafeEqual(expectedHash, receivedHash)) {
    throw new Error('Email or password is incorrect.');
  }

  const league = await findActiveLeague(sql, user.id);
  return publicUserInLeague(sql, user, league?.id ?? null);
}

export async function createSession(userId: string) {
  const sql = db();
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await sql`
    insert into sessions (token_hash, user_id, expires_at)
    values (${hashSessionToken(token)}, ${userId}, ${expiresAt})
  `;
  await sql`update users set last_sign_in_at = now() where id = ${userId}`;
  await sql`delete from sessions where user_id = ${userId} and expires_at <= now()`;
  return token;
}

export async function removeSession(token: string) {
  await db()`delete from sessions where token_hash = ${hashSessionToken(token)}`;
}

// A session in use renews itself: once a week of its 30 days has gone, opening the app pushes the
// expiry back out to 30 days. So someone who plays stays signed in, and only a session left unused
// for a month ends. Returns whether it renewed (the caller re-sets the cookie when it did).
export async function renewSession(token: string): Promise<boolean> {
  const renewAfter = new Date(Date.now() + SESSION_TTL_MS - 7 * 24 * 60 * 60 * 1000);
  const rows = await db()`
    update sessions set expires_at = ${new Date(Date.now() + SESSION_TTL_MS)}
    where token_hash = ${hashSessionToken(token)} and expires_at > now() and expires_at < ${renewAfter}
    returning 1
  `;
  return rows.length > 0;
}

// Turns Venmo on or off for the commissioner's current league.
export async function setLeagueVenmoEnabled(userId: string, enabled: boolean) {
  await db().begin(async (sql) => {
    const league = await requireActiveLeague(sql, userId);
    if (league.role !== 'commissioner') throw new Error('Only the commissioner can change this.');
    await sql`update leagues set venmo_enabled = ${enabled} where id = ${league.id}`;
  });
}

// Who members pay entry fees to: the league's commissioner, once they've added their Venmo.
function leagueVenmo(members: MemberRow[]): LeagueVenmo | null {
  const commissioner = members.find((member) => member.role === 'commissioner' && member.venmo);
  return commissioner ? { userId: commissioner.id, name: commissioner.display_name, handle: commissioner.venmo! } : null;
}

// Winners are paid for a tournament's most recent event that has started.
function payoutSeason(tournamentId: string) {
  return latestStartedSeason(tournamentId) ?? picksSeason(tournamentId);
}

// The event whose payouts show for a tournament: the upcoming one once anyone has picks in for it,
// else the most recent one (so winners can still be paid after it ends).
// An event the league didn't play (skipped, or before it started) is never the one on show.
function payoutDisplaySeason(tournamentId: string, entriesIn: (season: number) => number, excluded: (season: number) => boolean = () => false) {
  const upcoming = picksSeason(tournamentId);
  const latest = payoutSeason(tournamentId);
  return entriesIn(upcoming) > 0 || excluded(latest) ? upcoming : latest;
}

async function loadPayoutsSent(sql: AnySql, leagueId: string) {
  const rows = await sql<{ tournament_id: string; season: number; place: number; user_id: string | null; amount: number; sent_at: Date }[]>`
    select tournament_id, season, place, user_id, amount, sent_at from league_payouts_sent
    where league_id = ${leagueId}
    order by place asc
  `;
  const byTournament: Partial<Record<TournamentId, PayoutSent[]>> = {};
  for (const row of rows) {
    if (!isTournamentId(row.tournament_id) || row.season !== payoutSeason(row.tournament_id)) continue;
    (byTournament[row.tournament_id] ??= []).push({
      place: row.place,
      userId: row.user_id,
      amount: row.amount,
      sentAt: row.sent_at.toISOString(),
    });
  }
  return byTournament;
}

export async function getSessionContext(token: string | undefined): Promise<SessionContext> {
  if (!token) {
    return EMPTY_SESSION;
  }

  const sql = db();
  const [user] = await sql<UserRow[]>`
    select u.id, u.email, u.display_name, u.password_hash, u.password_salt, u.created_at, u.venmo, u.email_verified_at, u.venmo_declined, u.phone, u.phone_declined, u.sms_opt_in_at, u.tips, u.league_deleted_notice
    from sessions s
    join users u on u.id = s.user_id
    where s.token_hash = ${hashSessionToken(token)} and s.expires_at > now()
  `;

  if (!user) {
    return EMPTY_SESSION;
  }

  const [league, leagues, poolIds] = await Promise.all([findActiveLeague(sql, user.id), loadLeagueSummaries(sql, user.id), loadPoolIds(sql, [user.id])]);
  // The app admin viewing a league they aren't in: list it so it shows as the one being viewed.
  if (league && !leagues.some((l) => l.id === league.id)) {
    leagues.push({ id: league.id, name: league.name, role: 'commissioner', adminView: true });
  }
  const userFlags = {
    leagues,
    isAppAdmin: isAppAdmin({ email: user.email, displayName: user.display_name }),
    canCreateLeague: canCreateLeagues({ email: user.email, displayName: user.display_name }),
  };

  if (!league) {
    return { user: await publicUserInLeague(sql, user, null), pool: null, entries: [], ...userFlags };
  }

  const isCommissioner = league.role === 'commissioner';
  const [pool, members, payoutsSent, announcement] = await Promise.all([
    loadPool(sql, league),
    loadLeagueMembers(sql, league.id),
    isCommissioner ? loadPayoutsSent(sql, league.id) : Promise.resolve(undefined),
    loadUnseenAnnouncement(sql, league.id, user.id),
  ]);
  const memberIds = members.map((member) => member.id);
  const rosterData = await loadRosterData(sql, league.id, memberIds);

  const maskRosters = maskRostersFor(pool, isCommissioner);
  const maskTieBreaks = maskTieBreaksFor(pool, isCommissioner);
  const entries: PublicPoolEntry[] = members.map((member) => {
    const data = rosterData.get(member.id) ?? emptyRosterData();
    return {
      id: member.id,
      name: member.display_name,
      rosters: maskRosters(data.rosters, member.id === user.id),
      tieBreaks: maskTieBreaks(data.tieBreaks, member.id === user.id),
      ...(Object.keys(data.commishEdits).length ? { commishEdits: data.commishEdits } : {}),
      ...(Object.keys(data.pastSeasons).length ? { pastSeasons: data.pastSeasons } : {}),
      ...(isCommissioner ? { venmo: member.venmo ?? null, phone: member.phone ?? member.league_phone ?? null } : {}),
      // When they joined this league: events that locked before then show "Joined after this event".
      ...(member.joined_at ? { joinedAt: member.joined_at.toISOString() } : {}),
      rosterSubmittedAt: resolveRosterSubmittedAt({
        displayName: member.display_name,
        createdAt: member.created_at.toISOString(),
        rosters: data.rosters,
        rosterSubmittedAt: data.rosterSubmittedAt,
      }),
    };
  });

  return {
    user: toPublicUser(user, poolIds.get(user.id) ?? [], rosterData.get(user.id) ?? emptyRosterData()),
    pool: {
      id: pool.id,
      name: pool.name,
      joinCode: pool.joinCode,
      lineupLocks: pool.lineupLocks,
      picksOpen: pool.picksOpen,
      payouts: pool.payouts,
      payoutPlan: pool.payoutPlan ?? null,
      payoutInfo: pool.payoutInfo,
      paymentNote: pool.paymentNote ?? null,
      seasonFee: pool.seasonFee ?? null,
      seasonPayoutPlan: pool.seasonPayoutPlan ?? null,
      poolSeason: pool.poolSeason,
      seasonPools: pool.seasonPools ?? {},
      seasonEvents: pool.seasonEvents ?? {},
      // Members see only their own entry fee status; the commissioner sees everyone's.
      entryPayments: isCommissioner
        ? pool.entryPayments
        : Object.fromEntries(
            Object.entries(pool.entryPayments ?? {}).map(([tid, byUser]) => [tid, byUser[user.id] ? { [user.id]: byUser[user.id] } : {}]),
          ),
      entryPaymentMethods: isCommissioner
        ? pool.entryPaymentMethods
        : Object.fromEntries(
            Object.entries(pool.entryPaymentMethods ?? {}).map(([tid, byUser]) => [tid, byUser[user.id] ? { [user.id]: byUser[user.id] } : {}]),
          ),
      entryFees: pool.entryFees,
      role: league.role,
      plan: league.plan,
      memberLimit: league.member_limit,
      paidSeason: league.paid_season,
      seasonExpired: seasonExpired(league),
      memberCount: members.length,
      commissioners: members
        .filter((member) => member.role === 'commissioner')
        .map((member) => ({ id: member.id, name: member.display_name, email: member.email, venmo: member.venmo ?? null })),
      // A league that doesn't use Venmo has no Venmo to pay: every Venmo feature keys off this.
      venmoEnabled: league.venmo_enabled !== false,
      isDemo: league.is_demo === true,
      demoSalaries: league.is_demo ? league.demo_salaries ?? null : null,
      venmo: league.venmo_enabled !== false ? leagueVenmo(members) : null,
      payoutsSent,
      // What the season pass cost and how it's paid back: the commissioner's business only.
      passPayback: isCommissioner ? pool.passPayback : undefined,
      announcement,
    },
    entries,
    ...userFlags,
  };
}

async function loadLeagueSummaries(sql: AnySql, userId: string): Promise<LeagueSummary[]> {
  return sql<LeagueSummary[]>`
    select l.id, l.name, m.role
    from league_members m join leagues l on l.id = m.league_id
    where m.user_id = ${userId}
    order by m.joined_at asc, l.id asc
  `;
}

export async function joinPoolForUser(userId: string, joinCode: string) {
  const normalizedCode = normalizeJoinCode(joinCode);

  if (!normalizedCode) {
    throw new Error('Enter a pool join code.');
  }

  return db().begin(async (sql) => {
    const [user] = await sql`select id from users where id = ${userId}`;
    if (!user) {
      throw new Error('User account was not found.');
    }

    const [league] = await sql<LeagueRow[]>`
      select id, name, join_code, plan, member_limit, paid_season from leagues where join_code = ${normalizedCode}
    `;
    if (!league) {
      throw new Error('We couldn’t find a league with that code. Check it with your commissioner.');
    }

    const [membership] = await sql`
      select 1 from league_members where league_id = ${league.id} and user_id = ${userId}
    `;
    if (membership) throw new AlreadyMemberError(league.id, league.name);
    await assertLeagueHasRoom(sql, league);
    await sql`insert into league_members (league_id, user_id) values (${league.id}, ${userId})`;
    await sql`update users set active_league_id = ${league.id} where id = ${userId}`;

    return loadPool(sql, league);
  });
}

// Picks belong to members: the app admin viewing a league they aren't in can't save their own team
// there (they enter a member's picks through Member Management instead).
async function requireMemberOf(sql: AnySql, leagueId: string, userId: string) {
  const [member] = await sql`select 1 from league_members where league_id = ${leagueId} and user_id = ${userId}`;
  if (!member) {
    throw new Error("You're viewing this league as the app admin. Use Member Management to enter a member's picks.");
  }
}

export async function saveRosterForUser(userId: string, tournamentId: TournamentId, roster: unknown) {
  if (!TOURNAMENT_IDS.includes(tournamentId)) {
    throw new Error('Unknown tournament.');
  }

  const sql = db();
  const league = await requireActiveLeague(sql, userId);
  await requireMemberOf(sql, league.id, userId);
  const sanitizedRoster = sanitizeRoster(roster);

  await assertLeaguePlays(sql, league, tournamentId, picksSeason(tournamentId));
  if (sanitizedRoster.length !== 6) {
    throw new Error('Roster must include exactly 6 valid golfers.');
  }

  // Stamp the first complete submission only, so later edits keep the original order.
  await sql`
    insert into rosters (league_id, user_id, tournament_id, season, golfer_ids, submitted_at)
    values (${league.id}, ${userId}, ${tournamentId}, ${picksSeason(tournamentId)}, ${sql.array(sanitizedRoster, 23)}, now())
    on conflict (league_id, user_id, tournament_id, season) do update set
      golfer_ids = excluded.golfer_ids,
      submitted_at = coalesce(rosters.submitted_at, excluded.submitted_at),
      updated_at = now()
  `;

  return sanitizedRoster;
}

export async function saveTieBreakForUser(userId: string, tournamentId: TournamentId, tieBreak: number) {
  const sql = db();
  const league = await requireActiveLeague(sql, userId);
  await requireMemberOf(sql, league.id, userId);
  await assertLeaguePlays(sql, league, tournamentId, picksSeason(tournamentId));
  await sql`
    insert into rosters (league_id, user_id, tournament_id, season, tie_break)
    values (${league.id}, ${userId}, ${tournamentId}, ${picksSeason(tournamentId)}, ${tieBreak})
    on conflict (league_id, user_id, tournament_id, season) do update set
      tie_break = excluded.tie_break,
      updated_at = now()
  `;
}

export async function findUserByEmail(email: string) {
  const [user] = await db()<{ id: string; email: string; display_name: string }[]>`
    select id, email, display_name from users where email = ${normalizeEmail(email)}
  `;
  return user ? { id: user.id, email: user.email, displayName: user.display_name } : null;
}

// Sets a new password and signs the account out of every session.
export async function setPasswordAndEndSessions(userId: string, newPassword: string) {
  return db().begin(async (sql) => {
    const { password_hash, password_salt } = setPasswordFields(newPassword);
    const [user] = await sql<UserRow[]>`
      update users set password_hash = ${password_hash}, password_salt = ${password_salt}
      where id = ${userId}
      returning id, email, display_name, password_hash, password_salt, created_at
    `;
    if (!user) {
      throw new Error('User account was not found.');
    }
    await sql`delete from sessions where user_id = ${userId}`;
    const league = await findActiveLeague(sql, userId);
    return publicUserInLeague(sql, user, league?.id ?? null);
  });
}

export async function updateUserAccount(
  userId: string,
  updates: {
    password?: string;
    currentPassword?: string;
    displayName?: string;
    // The session that made the change stays signed in; every other device is signed out.
    keepSessionToken?: string;
  },
) {
  return db().begin(async (sql) => {
    const [existing] = await sql<{ id: string; password_hash: string; password_salt: string }[]>`
      select id, password_hash, password_salt from users where id = ${userId}
    `;
    if (!existing) {
      throw new Error('User account was not found.');
    }

    if (typeof updates.displayName === 'string') {
      const displayName = updates.displayName.trim();
      if (displayName.length < 2) {
        throw new Error('Display name must be at least 2 characters.');
      }
      await sql`update users set display_name = ${displayName} where id = ${userId}`;
    }

    if (typeof updates.password === 'string' && updates.password.length > 0) {
      if (updates.password.length < 8) {
        throw new Error('Password must be at least 8 characters.');
      }
      const expected = Buffer.from(existing.password_hash, 'hex');
      const given = Buffer.from(hashPassword(updates.currentPassword ?? '', existing.password_salt), 'hex');
      if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
        throw new Error('Your current password is incorrect.');
      }
      const { password_hash, password_salt } = setPasswordFields(updates.password);
      await sql`update users set password_hash = ${password_hash}, password_salt = ${password_salt} where id = ${userId}`;
      const keep = updates.keepSessionToken ? hashSessionToken(updates.keepSessionToken) : '';
      await sql`delete from sessions where user_id = ${userId} and token_hash <> ${keep}`;
    }

    const [user] = await sql<UserRow[]>`
      select id, email, display_name, password_hash, password_salt, created_at, venmo, email_verified_at, venmo_declined, phone, phone_declined, sms_opt_in_at, tips from users where id = ${userId}
    `;
    const league = await findActiveLeague(sql, userId);
    return publicUserInLeague(sql, user, league?.id ?? null);
  });
}

export async function listPoolMembers(userId: string) {
  const sql = db();
  const [user] = await sql`select id from users where id = ${userId}`;
  if (!user) {
    throw new Error('User account was not found.');
  }

  const league = await findActiveLeague(sql, userId);
  if (!league) {
    return [];
  }

  const members = await loadLeagueMembers(sql, league.id);
  const memberIds = members.map((member) => member.id);
  const [rosterData, poolIds] = await Promise.all([
    loadRosterData(sql, league.id, memberIds),
    loadPoolIds(sql, memberIds),
  ]);

  return members.map((member) =>
    toPublicUser(member, poolIds.get(member.id) ?? [], rosterData.get(member.id) ?? emptyRosterData()),
  );
}

export async function updatePoolMember(requestingUserId: string, memberId: string, updates: MemberUpdates) {
  try {
    return await db().begin(async (sql) => {
      const [requester] = await sql`select id from users where id = ${requestingUserId}`;
      if (!requester) {
        throw new Error('User account was not found.');
      }

      const league = await findActiveLeague(sql, requestingUserId);
      const [membership] = league
        ? await sql`select 1 from league_members where league_id = ${league.id} and user_id = ${memberId}`
        : [];
      if (!league || !membership) {
        throw new Error('Pool member was not found.');
      }

      if (typeof updates.displayName === 'string') {
        const displayName = updates.displayName.trim();
        if (displayName.length < 2) {
          throw new Error('Display name must be at least 2 characters.');
        }
        await sql`update users set display_name = ${displayName} where id = ${memberId}`;
      }

      if (typeof updates.email === 'string') {
        const email = normalizeEmail(updates.email);
        if (!email.includes('@')) {
          throw new Error('Enter a valid email address.');
        }
        const [existing] = await sql`select id from users where email = ${email} and id <> ${memberId}`;
        if (existing) {
          throw new Error('An account with that email already exists.');
        }
        await sql`update users set email = ${email} where id = ${memberId}`;
      }

      if (updates.venmo !== undefined) {
        const venmo = normalizeVenmoUsername(updates.venmo);
        const [current] = await sql<{ venmo: string | null; display_name: string }[]>`select venmo, display_name from users where id = ${memberId}`;
        if (!updates.venmoAnyway && memberId !== requestingUserId && current?.venmo && current.venmo !== venmo) {
          throw new Error(`${current.display_name.split(' ')[0]} added their own Venmo, so only they can change it (in their account menu). It's used in every league they're in.`);
        }
        await sql`
          update users set venmo = ${venmo}, venmo_declined = case when ${venmo}::text is null then venmo_declined else false end
          where id = ${memberId}
        `;
      }

      if (typeof updates.password === 'string' && updates.password.trim().length > 0) {
        if (updates.password.length < 8) {
          throw new Error('Password must be at least 8 characters.');
        }
        const { password_hash, password_salt } = setPasswordFields(updates.password);
        await sql`update users set password_hash = ${password_hash}, password_salt = ${password_salt} where id = ${memberId}`;
      }

      if (updates.rosters) {
        for (const tournamentId of TOURNAMENT_IDS) {
          if (!Object.prototype.hasOwnProperty.call(updates.rosters, tournamentId)) continue;
          await assertLeaguePlays(sql, league, tournamentId, picksSeason(tournamentId));
          const roster = sanitizeRoster(updates.rosters[tournamentId]);
          // Only a complete roster gets a submission stamp; an existing stamp is kept either way.
          const stamp = roster.length === 6 ? new Date() : null;
          const afterLock = updates.editedAfterLock?.includes(tournamentId) ?? false;
          await sql`
            insert into rosters (league_id, user_id, tournament_id, season, golfer_ids, submitted_at, commish_edited_at, commish_edited_by)
            values (${league.id}, ${memberId}, ${tournamentId}, ${picksSeason(tournamentId)}, ${sql.array(roster, 23)}, ${stamp}, ${afterLock ? new Date() : null}, ${afterLock ? requestingUserId : null})
            on conflict (league_id, user_id, tournament_id, season) do update set
              golfer_ids = excluded.golfer_ids,
              submitted_at = coalesce(rosters.submitted_at, excluded.submitted_at),
              commish_edited_at = coalesce(excluded.commish_edited_at, rosters.commish_edited_at),
              commish_edited_by = coalesce(excluded.commish_edited_by, rosters.commish_edited_by),
              updated_at = now()
          `;
        }
      }

      if (updates.tieBreaks) {
        for (const tournamentId of TOURNAMENT_IDS) {
          if (!Object.prototype.hasOwnProperty.call(updates.tieBreaks, tournamentId)) continue;
          const value = updates.tieBreaks[tournamentId];
          if (value !== null && typeof value !== 'number') continue;
          await assertLeaguePlays(sql, league, tournamentId, picksSeason(tournamentId));
          await sql`
            insert into rosters (league_id, user_id, tournament_id, season, tie_break)
            values (${league.id}, ${memberId}, ${tournamentId}, ${picksSeason(tournamentId)}, ${value})
            on conflict (league_id, user_id, tournament_id, season) do update set
              tie_break = excluded.tie_break,
              updated_at = now()
          `;
        }
      }

      const [member] = await sql<UserRow[]>`
        select id, email, display_name, password_hash, password_salt, created_at, venmo, email_verified_at, venmo_declined, phone, phone_declined, sms_opt_in_at, tips from users where id = ${memberId}
      `;
      return publicUserInLeague(sql, member, league.id);
    });
  } catch (error) {
    if ((error as { code?: string }).code === PG_UNIQUE_VIOLATION) {
      throw new Error('An account with that email already exists.');
    }
    throw error;
  }
}

// Removes the member from the requester's league (and their picks in it). An account left in no
// league at all is deleted, which matches the old single-pool behavior.
// Removing the league's only commissioner (yourself, or anyone when the app admin does it) asks
// first whether to delete the league too: `deleteLeague` deletes it for everyone (the other members
// are signed out and told the next time they sign in); otherwise the longest-standing other member
// becomes commissioner (a league with no one else in it is left empty).
// Returns the email of an account that was deleted, if one was.
export async function deletePoolMember(
  requestingUserId: string,
  memberId: string,
  options: { deleteLeague?: boolean; asAdmin?: boolean } = {},
) {
  return db().begin(async (sql) => {
    const [requester] = await sql`select id from users where id = ${requestingUserId}`;
    if (!requester) {
      throw new Error('User account was not found.');
    }

    const league = await findActiveLeague(sql, requestingUserId);
    const [membership] = league
      ? await sql`select 1 from league_members where league_id = ${league.id} and user_id = ${memberId}`
      : [];
    if (!league || !membership) {
      throw new Error('Pool member was not found.');
    }

    const [{ commissioners, memberIsCommissioner }] = await sql<{ commissioners: number; memberIsCommissioner: boolean }[]>`
      select
        (select count(*)::int from league_members where league_id = ${league.id} and role = 'commissioner') as commissioners,
        exists (select 1 from league_members where league_id = ${league.id} and user_id = ${memberId} and role = 'commissioner') as "memberIsCommissioner"
    `;
    const soleCommissioner = memberIsCommissioner && commissioners <= 1;

    if (soleCommissioner && options.deleteLeague) {
      if (league.id === ORIGINAL_LEAGUE_ID || (!options.asAdmin && league.is_demo)) {
        throw new Error(`${league.name} can't be deleted. Make another member commissioner first.`);
      }
      await removeLeague(sql, league.id, requestingUserId);
    } else {
      if (soleCommissioner) {
        const [next] = await sql<{ user_id: string }[]>`
          select user_id from league_members
          where league_id = ${league.id} and user_id <> ${memberId}
          order by joined_at asc, user_id asc
          limit 1
        `;
        if (next) {
          await sql`update league_members set role = 'commissioner', co_commissioner = false where league_id = ${league.id} and user_id = ${next.user_id}`;
        }
      }
      await sql`delete from league_members where league_id = ${league.id} and user_id = ${memberId}`;
    }

    const [deleted] = await sql<{ email: string }[]>`
      delete from users where id = ${memberId}
        and not exists (select 1 from league_members where user_id = ${memberId})
      returning email
    `;
    return { deletedEmail: deleted?.email ?? null };
  });
}

async function updateLeagueTournament(
  requestingUserId: string,
  tournamentId: TournamentId,
  apply: (sql: TxSql, leagueId: string) => Promise<unknown>,
) {
  return db().begin(async (sql) => {
    const league = await requireActiveLeague(sql, requestingUserId);
    const season = picksSeason(tournamentId);
    await sql`
      insert into league_tournaments (league_id, tournament_id, state_season) values (${league.id}, ${tournamentId}, ${season})
      on conflict do nothing
    `;
    // A new season's event starts with picks closed, unlocked and no winner score.
    await sql`
      update league_tournaments set picks_open = null, lineup_locked = null, winner_score = null, state_season = ${season}
      where league_id = ${league.id} and tournament_id = ${tournamentId} and coalesce(state_season, 2026) <> ${season}
    `;
    await apply(sql, league.id);
    return loadPool(sql, league);
  });
}

export async function updatePoolLineupLock(requestingUserId: string, tournamentId: TournamentId, locked: boolean) {
  return updateLeagueTournament(requestingUserId, tournamentId, (sql, leagueId) => sql`
    update league_tournaments set lineup_locked = ${locked}
    where league_id = ${leagueId} and tournament_id = ${tournamentId}
  `);
}

export async function updatePoolPicksOpen(requestingUserId: string, tournamentId: TournamentId, open: boolean) {
  // Opening picks begins a fresh pick window: clear any stale lineup lock from the previous cycle so
  // members can edit AND so other members' new picks stay masked (getSessionContext hides rosters
  // while picks are open and unlocked; the auto-lock cron re-locks — and re-reveals — at first tee).
  return updateLeagueTournament(requestingUserId, tournamentId, (sql, leagueId) => open
    ? sql`
        update league_tournaments set picks_open = true, lineup_locked = false
        where league_id = ${leagueId} and tournament_id = ${tournamentId}
      `
    : sql`
        update league_tournaments set picks_open = false
        where league_id = ${leagueId} and tournament_id = ${tournamentId}
      `);
}

// The app admin opens or closes picks, and locks or unlocks lineups, for every league at once
// (every league plays the same field on the same schedule). Opening picks starts a fresh pick
// window, so it also clears a stale lineup lock. Returns the admin's own league as it is now.
export async function setTournamentStateEverywhere(
  requestingUserId: string,
  tournamentId: TournamentId,
  change: { picksOpen?: boolean; locked?: boolean },
) {
  const season = picksSeason(tournamentId);
  await db().begin(async (sql) => {
    // A new season's event starts clean (picks closed, unlocked, no winner score).
    await sql`
      insert into league_tournaments (league_id, tournament_id, state_season)
      select id, ${tournamentId}, ${season} from leagues
      on conflict (league_id, tournament_id) do update set
        picks_open = case when coalesce(league_tournaments.state_season, 2026) = ${season} then league_tournaments.picks_open else null end,
        lineup_locked = case when coalesce(league_tournaments.state_season, 2026) = ${season} then league_tournaments.lineup_locked else null end,
        winner_score = case when coalesce(league_tournaments.state_season, 2026) = ${season} then league_tournaments.winner_score else null end,
        state_season = ${season}
    `;
    if (change.picksOpen !== undefined) {
      await (change.picksOpen
        ? sql`update league_tournaments set picks_open = true, lineup_locked = false where tournament_id = ${tournamentId}`
        : sql`update league_tournaments set picks_open = false where tournament_id = ${tournamentId}`);
    }
    if (change.locked !== undefined) {
      await sql`update league_tournaments set lineup_locked = ${change.locked} where tournament_id = ${tournamentId}`;
    }
  });
  const league = await requireActiveLeague(db(), requestingUserId);
  return loadPool(db(), league);
}

// SQL condition: the league (league_id of `alias`) plays this event (see league_season_events).
function leaguePlaysSql(sql: AnySql, alias: string, tournamentId: string, season: number) {
  return sql`not exists (
    select 1 from league_season_events e
    where e.league_id = ${sql(alias)}.league_id and e.season = ${season} and e.tournament_id = ${tournamentId}
  )`;
}

// Everyone in any league (for the "picks are open" notification): with an event, only leagues playing it.
export async function allLeagueMemberIds(event?: { tournamentId: TournamentId; season: number }) {
  const sql = db();
  const rows = await sql<{ user_id: string }[]>`
    select distinct m.user_id from league_members m
    where ${event ? leaguePlaysSql(sql, 'm', event.tournamentId, event.season) : sql`true`}
  `;
  return rows.map((row) => row.user_id);
}

// Everyone who runs a league (for the commissioner's own "picks are open" notification).
// The commissioners of one league.
export async function leagueCommissionerIds(leagueId: string) {
  const rows = await db()<{ user_id: string }[]>`select user_id from league_members where league_id = ${leagueId} and role = 'commissioner'`;
  return rows.map((row) => row.user_id);
}

export async function allCommissionerIds(event?: { tournamentId: TournamentId; season: number }) {
  const sql = db();
  const rows = await sql<{ user_id: string }[]>`
    select distinct m.user_id from league_members m
    where m.role = 'commissioner' and ${event ? leaguePlaysSql(sql, 'm', event.tournamentId, event.season) : sql`true`}
  `;
  return rows.map((row) => row.user_id);
}

// Locks this tournament's lineups in every league (tee times are the same for everyone).
export async function autoLockPoolLineup(tournamentId: TournamentId): Promise<void> {
  const season = picksSeason(tournamentId);
  await db()`
    insert into league_tournaments (league_id, tournament_id, lineup_locked, state_season)
    select id, ${tournamentId}, true, ${season} from leagues
    on conflict (league_id, tournament_id) do update set
      lineup_locked = true,
      picks_open = case when coalesce(league_tournaments.state_season, 2026) = ${season} then league_tournaments.picks_open else null end,
      winner_score = case when coalesce(league_tournaments.state_season, 2026) = ${season} then league_tournaments.winner_score else null end,
      state_season = ${season}
    where league_tournaments.lineup_locked is distinct from true
      or coalesce(league_tournaments.state_season, 2026) <> ${season}
  `;
}

export async function getSelectedPlayerIdsForTournament(tournamentId: TournamentId): Promise<Set<number>> {
  const rows = await db()<{ id: number }[]>`
    select distinct unnest(golfer_ids) as id from rosters
    where tournament_id = ${tournamentId} and season = ${picksSeason(tournamentId)} and golfer_ids is not null
  `;
  return new Set(rows.map((row) => row.id));
}

export async function updatePoolPayouts(requestingUserId: string, tournamentId: TournamentId, payouts: TournamentPayouts) {
  return updateLeagueTournament(requestingUserId, tournamentId, async (sql, leagueId) => sql`
    update league_tournaments
    set payout_first = ${payouts.first}, payout_second = ${payouts.second}, payout_third = ${payouts.third},
      payouts_season = ${await overrideSeason(sql, leagueId, tournamentId)}
    where league_id = ${leagueId} and tournament_id = ${tournamentId}
  `);
}

// Typed-in amounts are for the event currently shown (see payoutDisplaySeason).
async function overrideSeason(sql: AnySql, leagueId: string, tournamentId: TournamentId) {
  const upcoming = picksSeason(tournamentId);
  const [row] = await sql<{ n: number }[]>`
    select count(*)::int as n from rosters
    where league_id = ${leagueId} and tournament_id = ${tournamentId} and season = ${upcoming}
      and golfer_ids is not null and cardinality(golfer_ids) > 0
  `;
  if ((row?.n ?? 0) > 0) return upcoming;
  const latest = payoutSeason(tournamentId);
  const [excluded] = await sql`
    select 1 from league_season_events where league_id = ${leagueId} and season = ${latest} and tournament_id = ${tournamentId}
  `;
  return excluded ? upcoming : latest;
}

// Go back to the league's payout plan for this tournament.
export async function clearPoolPayouts(requestingUserId: string, tournamentId: TournamentId) {
  return updateLeagueTournament(requestingUserId, tournamentId, (sql, leagueId) => sql`
    update league_tournaments set payout_first = null, payout_second = null, payout_third = null, payouts_season = null
    where league_id = ${leagueId} and tournament_id = ${tournamentId}
  `);
}

// Save (or, with null, remove) the league's payout plan. Commissioner of the current league only.
export async function setLeaguePayoutPlan(requestingUserId: string, plan: PayoutPlan | null) {
  return db().begin(async (sql) => {
    const league = await requireActiveLeague(sql, requestingUserId);
    if (league.role !== 'commissioner') throw new Error('Only the commissioner can change payouts.');
    await sql`update leagues set payout_plan = ${plan ? sql.json(plan as never) : null} where id = ${league.id}`;
    return loadPool(sql, league);
  });
}

// App admin only (the route checks): the winner's total strokes for this season's event, set for
// every league at once (the demo league keeps its own made-up results).
export async function updatePoolWinnerScore(requestingUserId: string, tournamentId: TournamentId, score: number) {
  return updateLeagueTournament(requestingUserId, tournamentId, async (sql) => {
    const season = picksSeason(tournamentId);
    await sql`
      insert into league_tournaments (league_id, tournament_id, state_season)
      select id, ${tournamentId}, ${season} from leagues where coalesce(is_demo, false) = false
      on conflict do nothing
    `;
    await sql`
      update league_tournaments set picks_open = null, lineup_locked = null, winner_score = null, state_season = ${season}
      where tournament_id = ${tournamentId} and coalesce(state_season, 2026) <> ${season}
        and league_id in (select id from leagues where coalesce(is_demo, false) = false)
    `;
    await sql`
      update league_tournaments set winner_score = ${score}
      where tournament_id = ${tournamentId}
        and league_id in (select id from leagues where coalesce(is_demo, false) = false)
    `;
  });
}

// League join codes: 6 characters with no look-alikes (0/O, 1/I/L), so they're easy to read out.
const JOIN_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function randomJoinCode() {
  const bytes = randomBytes(6);
  return Array.from(bytes, (byte) => JOIN_CODE_ALPHABET[byte % JOIN_CODE_ALPHABET.length]).join('');
}

function validLeagueName(input: string) {
  const name = input.trim();
  if (name.length < 3 || name.length > 60) {
    throw new Error('League name must be 3 to 60 characters.');
  }
  return name;
}

// League names are unique across the app, ignoring case and extra spaces ("Smith Family Pool" and
// "smith  family pool" clash), so members and support never mix two leagues up.
async function assertLeagueNameFree(sql: AnySql, name: string) {
  const [taken] = await sql`
    select 1 from leagues
    where lower(regexp_replace(btrim(name), '\\s+', ' ', 'g')) = lower(regexp_replace(btrim(${name}), '\\s+', ' ', 'g'))
    limit 1
  `;
  if (taken) {
    throw new Error('A league with that name already exists. Please choose a different name.');
  }
}

// Creates a league with the user as its commissioner and makes it their active league.
export async function createLeague(
  userId: string,
  input: { name: string; plan: string; memberLimit: number | null; paidSeason?: number | null; venmoEnabled?: boolean },
) {
  const name = validLeagueName(input.name);
  return db().begin((sql) => createLeagueTx(sql, userId, { ...input, name }));
}

async function createLeagueTx(
  sql: TxSql,
  userId: string,
  input: { name: string; plan: string; memberLimit: number | null; paidSeason?: number | null; venmoEnabled?: boolean },
) {
  const name = input.name;
  {
    const [user] = await sql`select id from users where id = ${userId}`;
    if (!user) {
      throw new Error('User account was not found.');
    }

    // Two people creating the same name at the same moment: the second waits, then sees it taken.
    await sql`select pg_advisory_xact_lock(hashtext(${'league-name:' + name.trim().replace(/\s+/g, ' ').toLowerCase()}))`;
    await assertLeagueNameFree(sql, name);

    let joinCode = randomJoinCode();
    for (let attempt = 0; attempt < 5; attempt++) {
      const [taken] = await sql`select 1 from leagues where upper(join_code) = ${joinCode}`;
      if (!taken) break;
      joinCode = randomJoinCode();
    }

    const id = randomBytes(12).toString('hex');
    await sql`
      insert into leagues (id, name, join_code, plan, member_limit, paid_season, created_by, venmo_enabled)
      values (${id}, ${name}, ${joinCode}, ${input.plan}, ${input.memberLimit}, ${input.paidSeason ?? null}, ${userId}, ${input.venmoEnabled !== false})
    `;
    await sql`insert into league_members (league_id, user_id, role) values (${id}, ${userId}, 'commissioner')`;
    await sql`update users set active_league_id = ${id} where id = ${userId}`;
    // Picks open / lineup lock are set by the app admin for every league at once: a new league
    // starts where the others are (the founder league always has the admin's settings).
    await sql`
      insert into league_tournaments (league_id, tournament_id, picks_open, lineup_locked, state_season)
      select ${id}, tournament_id, picks_open, lineup_locked, state_season from league_tournaments
      where league_id = ${DEFAULT_POOL_ID}
      on conflict do nothing
    `;
    // A league created after some of this season's events teed off starts with the next one.
    // (Events that teed off before the league existed aren't part of its seasons.)
    for (const event of eventsLockedAt(new Date())) {
      await sql`
        insert into league_season_events (league_id, season, tournament_id, status)
        values (${id}, ${event.season}, ${event.tournamentId}, 'before_start')
        on conflict do nothing
      `;
    }
    return { id, name, joinCode };
  }
}

export async function switchActiveLeague(userId: string, leagueId: string) {
  const sql = db();
  const [membership] = await sql`
    select 1 from league_members where league_id = ${leagueId} and user_id = ${userId}
  `;
  if (!membership) {
    // The app admin can open any league.
    const [user] = await sql<{ email: string; display_name: string }[]>`select email, display_name from users where id = ${userId}`;
    const [league] = await sql`select 1 from leagues where id = ${leagueId}`;
    if (!league || !isAppAdmin(user ? { email: user.email, displayName: user.display_name } : null)) {
      throw new Error('You are not a member of that league.');
    }
  }
  await sql`update users set active_league_id = ${leagueId} where id = ${userId}`;
}

// Promotes or demotes a member of the requester's active league. A league always keeps at
// least one commissioner.
export async function setMemberRole(requestingUserId: string, memberId: string, role: LeagueRole) {
  if (role !== 'member' && role !== 'commissioner') {
    throw new Error('Unknown role.');
  }
  if (role === 'member') {
    throw new Error('Every league has one commissioner. Hand the role to another member instead.');
  }
  await db().begin(async (sql) => {
    const league = await requireActiveLeague(sql, requestingUserId);
    if (league.role !== 'commissioner') {
      throw new Error('Only the commissioner can hand over the role.');
    }
    await transferCommissionerTx(sql, league.id, memberId);
  });
}

// Each league has exactly one commissioner: this makes `memberId` the commissioner and everyone
// else (the previous commissioner included) a member.
async function transferCommissionerTx(sql: TxSql, leagueId: string, memberId: string) {
  const [membership] = await sql`
    select 1 from league_members where league_id = ${leagueId} and user_id = ${memberId} for update
  `;
  if (!membership) {
    throw new Error('That person is not in this league.');
  }
  await sql`update league_members set role = 'member' where league_id = ${leagueId} and role = 'commissioner' and user_id <> ${memberId}`;
  await sql`update league_members set role = 'commissioner', co_commissioner = false where league_id = ${leagueId} and user_id = ${memberId}`;
}

// Leagues the user is the only commissioner of, with how many members each has. Deleting the
// account deletes the ones where they're the only member, and is refused while any has others.
// The original Golf Majors Pool league: never deleted. (Other free-for-life leagues can be.)
const ORIGINAL_LEAGUE_ID = 'golf-majors-pool';

async function soleCommissionerLeagues(sql: AnySql, userId: string) {
  return sql<{ id: string; name: string; members: number; protected: boolean }[]>`
    select l.id, l.name,
      (select count(*)::int from league_members x where x.league_id = l.id) as members,
      (l.id = ${ORIGINAL_LEAGUE_ID} or coalesce(l.is_demo, false)) as protected
    from league_members m
    join leagues l on l.id = m.league_id
    where m.user_id = ${userId} and m.role = 'commissioner'
      and not exists (
        select 1 from league_members o
        where o.league_id = l.id and o.role = 'commissioner' and o.user_id <> ${userId}
      )
  `;
}

// What deleting the account would do, without doing it (same rules as deleteOwnAccount): the league
// that blocks it until they hand over, or the leagues that would be deleted with it.
export async function accountDeletionCheck(userId: string) {
  const leagues = await soleCommissionerLeagues(db(), userId);
  return {
    blockingLeague: leagues.find((league) => league.members > 1)?.name ?? null,
    leaguesDeletedWithIt: leagues.filter((league) => league.members <= 1).map((league) => league.name),
  };
}

// Changes the address an account signs in with, once the new address has shown it gets our mail
// (a support confirm link, or the code from Settings → Email), marks it confirmed, and signs the
// account out everywhere, as a password reset does (except `keepSessionToken`, the device that made
// the change itself). Returns the old and new addresses.
export async function changeSignInEmail(userId: string, newEmailInput: string, options: { keepSessionToken?: string } = {}) {
  const newEmail = normalizeEmail(newEmailInput);
  return db().begin(async (sql) => {
    const [user] = await sql<{ email: string }[]>`select email from users where id = ${userId} for update`;
    if (!user) throw new Error('User account was not found.');
    const [taken] = await sql`select 1 from users where email = ${newEmail} and id <> ${userId}`;
    if (taken) throw new Error('An account with that email already exists.');
    await sql`update users set email = ${newEmail}, email_verified_at = now() where id = ${userId}`;
    const keep = options.keepSessionToken ? hashSessionToken(options.keepSessionToken) : '';
    await sql`delete from sessions where user_id = ${userId} and token_hash <> ${keep}`;
    return { oldEmail: user.email, newEmail };
  });
}

// Deletes the user's account (Apple requires this in-app). A league they run alone (only member)
// goes with it. A league they run that has other members blocks it, unless `deleteLeagues` is set:
// then those leagues are deleted for everyone too (never the original Golf Majors Pool league or the
// App Review demo league). The email is free for a new account straight away. Returns the email.
async function deleteAccountTx(sql: AnySql, userId: string, options: { deleteLeagues?: boolean } = {}) {
  const [user] = await sql<{ email: string }[]>`select email from users where id = ${userId} for update`;
  if (!user) throw new Error('User account was not found.');
  const soleLeagues = await soleCommissionerLeagues(sql, userId);

  const blocking = soleLeagues.find((league) => league.members > 1 && (!options.deleteLeagues || league.protected));
  if (blocking) {
    throw new Error(
      blocking.protected
        ? `You're the commissioner of ${blocking.name}, which can't be deleted. Make another member commissioner first.`
        : `You're the commissioner of ${blocking.name}. Delete the league too, or make another member commissioner first.`,
    );
  }

  for (const league of soleLeagues) {
    await removeLeague(sql, league.id, userId);
  }
  // Their text history goes too (a STOP stays on sms_opt_outs: it's about the number, not the account).
  await sql`delete from sms_messages where user_id = ${userId}`;
  await sql`delete from users where id = ${userId}`;
  return user.email;
}

export async function deleteOwnAccount(userId: string, options: { deleteLeagues?: boolean } = {}) {
  return db().begin((sql) => deleteAccountTx(sql, userId, options));
}

// What the Delete account screen needs to say: leagues the user runs alone (deleted with the
// account) and leagues they run that have other members (deleted only if they choose to).
// Each shared league lists its other members, so the screen can hand the league over in place.
export async function ownAccountDeletionPreview(userId: string) {
  const leagues = await soleCommissionerLeagues(db(), userId);
  const shared = leagues.filter((league) => league.members > 1);
  const others = shared.length
    ? await db()<{ league_id: string; id: string; name: string }[]>`
        select m.league_id, u.id, u.display_name as name
        from league_members m join users u on u.id = m.user_id
        where m.league_id = any(${shared.map((league) => league.id)}) and m.user_id <> ${userId}
        order by lower(u.display_name)
      `
    : [];
  return {
    soloLeagues: leagues.filter((league) => league.members <= 1).map((league) => league.name),
    sharedLeagues: shared.map((league) => ({
      id: league.id,
      name: league.name,
      members: league.members,
      canDelete: !league.protected,
      otherMembers: others.filter((m) => m.league_id === league.id).map((m) => ({ id: m.id, name: m.name })),
    })),
  };
}

// From the Delete account screen: the commissioner makes another member commissioner of one of
// their leagues (any league they run, not only the one they're viewing), so the account can go.
export async function handOverOwnLeague(userId: string, leagueId: string, memberId: string) {
  if (memberId === userId) throw new Error('Pick another member.');
  await db().begin(async (sql) => {
    const [me] = await sql<{ role: LeagueRole }[]>`
      select role from league_members where league_id = ${leagueId} and user_id = ${userId} for update
    `;
    if (!me || me.role !== 'commissioner') throw new Error("You're not the commissioner of that league.");
    await transferCommissionerTx(sql, leagueId, memberId);
  });
}

// Deletes a league and everything in it (picks, standings, payouts, messages: all cascade).
// Members keep their accounts; anyone who was viewing it moves to another league they're in.
// Everyone in it except the person deleting it is signed out, and told the next time they sign in
// that the league was deleted (and to join another one if it was their only league).
async function removeLeague(sql: AnySql, leagueId: string, deletedByUserId: string) {
  const [league] = await sql<{ name: string }[]>`select name from leagues where id = ${leagueId}`;
  const members = await sql<{ user_id: string }[]>`select user_id from league_members where league_id = ${leagueId}`;
  await sql`delete from leagues where id = ${leagueId}`;
  const others = members.map((m) => m.user_id).filter((id) => id !== deletedByUserId);
  if (league && others.length > 0) {
    await sql`update users set league_deleted_notice = ${league.name} where id = any(${others})`;
    await sql`delete from sessions where user_id = any(${others})`;
  }
  const ids = members.map((m) => m.user_id);
  if (ids.length > 0) {
    await sql`
      update users u set active_league_id = (
        select league_id from league_members where user_id = u.id order by joined_at asc limit 1
      )
      where u.id = any(${ids}) and u.active_league_id is null
    `;
  }
}

// The commissioner deletes their league for everyone (Leagues panel → Delete League). The app
// admin can delete any league (`asAdmin`), the demo league included. The original Golf Majors
// Pool league is never deleted. With `deleteAccount`, a member deleting it also deletes their own
// account in the same step (same rules as Delete account). Returns that account's email, if deleted.
export async function deleteLeague(userId: string, leagueId: string, options: { asAdmin?: boolean; deleteAccount?: boolean } = {}) {
  return db().begin(async (sql) => {
    const [league] = await sql<{ name: string; is_demo: boolean | null; role: LeagueRole | null }[]>`
      select l.name, l.is_demo,
        (select m.role from league_members m where m.league_id = l.id and m.user_id = ${userId}) as role
      from leagues l
      where l.id = ${leagueId}
      for update of l
    `;
    if (!league || (!options.asAdmin && !league.role)) {
      throw new Error('That league was not found.');
    }
    if (!options.asAdmin && league.role !== 'commissioner') {
      throw new Error('Only the commissioner can delete a league.');
    }
    if (leagueId === ORIGINAL_LEAGUE_ID || (!options.asAdmin && league.is_demo)) {
      throw new Error(`${league.name} can't be deleted.`);
    }
    await removeLeague(sql, leagueId, userId);
    if (options.deleteAccount) {
      if (!league.role) throw new Error("You're not in that league, so there's no account of yours to delete with it.");
      return { deletedEmail: await deleteAccountTx(sql, userId) };
    }
    return { deletedEmail: null as string | null };
  });
}

// App admin: find an account by email, with the leagues it's in (for Delete account).
export async function adminFindAccount(emailInput: string) {
  const email = normalizeEmail(emailInput);
  const [user] = await db()<{ id: string; name: string; email: string }[]>`
    select id, display_name as name, email from users where email = ${email}
  `;
  if (!user) return null;
  const leagues = await db()<{ id: string; name: string; role: LeagueRole; members: number }[]>`
    select l.id, l.name, m.role,
      (select count(*)::int from league_members x where x.league_id = l.id) as members
    from league_members m join leagues l on l.id = m.league_id
    where m.user_id = ${user.id}
    order by l.name
  `;
  return { ...user, leagues };
}

// App admin: deletes any account (not their own; that's Settings → Delete account). Leagues the
// account runs alone go with it. A league it runs that has other members must get a new
// commissioner (or be deleted) first, so no league is left without one.
export async function adminDeleteAccount(adminUserId: string, targetUserId: string) {
  if (adminUserId === targetUserId) {
    throw new Error('To delete your own account, use Settings → Delete account.');
  }
  return db().begin(async (sql) => {
    const [user] = await sql<{ email: string }[]>`select email from users where id = ${targetUserId} for update`;
    if (!user) throw new Error('That account was not found.');
    const soleLeagues = await soleCommissionerLeagues(sql, targetUserId);
    const blocking = soleLeagues.find((league) => league.members > 1);
    if (blocking) {
      throw new Error(`${user.email} is the commissioner of ${blocking.name} (${blocking.members} members). Make another member commissioner, or delete the league, first.`);
    }
    for (const league of soleLeagues) {
      if (league.protected) throw new Error(`${user.email} runs ${league.name}, which can't be deleted.`);
      await removeLeague(sql, league.id, targetUserId);
    }
    await sql`delete from sms_messages where user_id = ${targetUserId}`;
    await sql`delete from users where id = ${targetUserId}`;
    return user.email;
  });
}

// The "<league> was deleted" notice has been shown: clear it.
export async function clearLeagueDeletedNotice(userId: string) {
  await db()`update users set league_deleted_notice = null where id = ${userId}`;
}

// Gives the requester's active league a fresh join code: one they typed (`customCode`, 6–12 letters
// and numbers) or a random one. No two leagues ever share a code (also enforced by the database).
// The old code and any invite links built from it stop working; people already in the league are unaffected.
export async function regenerateJoinCode(requestingUserId: string, customCode?: string) {
  return db().begin(async (sql) => {
    const league = await requireActiveLeague(sql, requestingUserId);
    if (customCode !== undefined) {
      const joinCode = normalizeJoinCode(customCode);
      if (!/^[A-Z0-9]{6,12}$/.test(joinCode)) {
        throw new Error('Use 6 to 12 letters and numbers, with no spaces.');
      }
      if (joinCode === normalizeJoinCode(league.join_code)) {
        throw new Error("That's already your league's code.");
      }
      const [taken] = await sql`select 1 from leagues where upper(join_code) = ${joinCode} and id <> ${league.id}`;
      if (taken) throw new Error('That code is taken by another league. Try a different one.');
      try {
        await sql`update leagues set join_code = ${joinCode} where id = ${league.id}`;
      } catch (error) {
        if ((error as { code?: string }).code === PG_UNIQUE_VIOLATION) {
          throw new Error('That code is taken by another league. Try a different one.');
        }
        throw error;
      }
      return joinCode;
    }
    for (let attempt = 0; attempt < 5; attempt++) {
      const joinCode = randomJoinCode();
      const [taken] = await sql`select 1 from leagues where upper(join_code) = ${joinCode}`;
      if (taken) continue;
      await sql`update leagues set join_code = ${joinCode} where id = ${league.id}`;
      return joinCode;
    }
    throw new Error('Could not generate a new code. Please try again.');
  });
}

// ── League season passes ────────────────────────────────────────────────────
// A purchase only counts once RevenueCat confirms it for this user. Each confirmed purchase is
// recorded as a credit and spent once (create / upgrade / renew a league). A purchase whose
// redemption didn't go through (lost signal, app closed) stays as an unused credit.

type PassPlan =
  | { kind: 'create'; name: string; tier: LeagueTier; season: number; venmoEnabled: boolean }
  | { kind: 'upgrade'; leagueId: string; tier: LeagueTier }
  | { kind: 'renew'; leagueId: string; tier: LeagueTier; season: number };

// The same rules run before the user pays (check) and when the pass is spent (redeem).
async function validatePassAction(sql: AnySql, userId: string, productId: string, action: PassAction): Promise<PassPlan> {
  const product = parsePassProduct(productId);
  if (!product) {
    throw new Error('That pass was not recognized.');
  }
  const season = currentSeason();

  if (action.type === 'create') {
    if (product.kind !== 'season') {
      throw new Error('Choose a season pass to create a league.');
    }
    const name = validLeagueName(action.name ?? '');
    await assertLeagueNameFree(sql, name);
    return { kind: 'create', name, tier: product.tier, season, venmoEnabled: action.venmoEnabled !== false };
  }

  const [league] = await sql<(LeagueRow & { members: number })[]>`
    select l.id, l.name, l.join_code, l.plan, l.member_limit, l.paid_season, m.role,
      (select count(*)::int from league_members x where x.league_id = l.id) as members
    from leagues l
    join league_members m on m.league_id = l.id and m.user_id = ${userId}
    where l.id = ${action.leagueId}
    for update of l
  `;
  if (!league) {
    throw new Error('League was not found.');
  }
  if (league.role !== 'commissioner') {
    throw new Error('Only a commissioner can buy passes for this league.');
  }
  if (league.plan === 'founder') {
    throw new Error('This is a founder league: it is free and has no member limit.');
  }

  if (action.type === 'upgrade') {
    if (product.kind !== 'upgrade') {
      throw new Error('Choose an upgrade to change the member limit.');
    }
    if (seasonExpired(league)) {
      throw new Error(`This league's pass has expired. Renew it for the ${season} season instead.`);
    }
    const currentTier = tierForLimit(league.member_limit);
    if (currentTier !== product.from) {
      throw new Error(`This league is on the ${currentTier ? tierInfo(currentTier).label.toLowerCase() : 'current'} plan; choose an upgrade from that plan.`);
    }
    return { kind: 'upgrade', leagueId: league.id, tier: product.to };
  }

  if (product.kind !== 'season') {
    throw new Error('Choose a season pass to renew this league.');
  }
  if (!seasonExpired(league)) {
    throw new Error(`This league is already paid for the ${season} season.`);
  }
  if (product.tier < league.members) {
    throw new Error(`This league has ${league.members} members; choose a pass for at least that many.`);
  }
  return { kind: 'renew', leagueId: league.id, tier: product.tier, season };
}

// Before buying: throws with a message the app can show if the pass can't be used for this.
export async function checkPassAction(userId: string, productId: string, action: PassAction) {
  await validatePassAction(db(), userId, productId, action);
}

async function recordPurchases(sql: AnySql, userId: string, purchases: Awaited<ReturnType<typeof fetchPassPurchases>>) {
  for (const purchase of purchases) {
    await sql`
      insert into league_purchases (id, user_id, product_id, store, is_sandbox, purchased_at)
      values (${purchase.id}, ${userId}, ${purchase.productId}, ${purchase.store}, ${purchase.isSandbox},
        ${purchase.purchasedAt ? new Date(purchase.purchasedAt) : null})
      on conflict (id) do nothing
    `;
  }
}

// Passes this user bought that haven't been used yet.
export async function listUnusedPasses(userId: string) {
  const purchases = purchasesConfigured() ? await fetchPassPurchases(userId) : [];
  const sql = db();
  await recordPurchases(sql, userId, purchases);
  return sql<{ id: string; product_id: string; purchased_at: Date | null }[]>`
    select id, product_id, purchased_at from league_purchases
    where user_id = ${userId} and redeemed_at is null
    order by purchased_at asc nulls last, recorded_at asc
  `;
}

// Spends one confirmed, unused purchase of this product on the action. Returns the league id.
export async function redeemPass(userId: string, productId: string, action: PassAction) {
  const purchases = purchasesConfigured() ? await fetchPassPurchases(userId) : [];

  return db().begin(async (sql) => {
    await recordPurchases(sql, userId, purchases);
    const plan = await validatePassAction(sql, userId, productId, action);

    const [credit] = await sql<{ id: string }[]>`
      select id from league_purchases
      where user_id = ${userId} and product_id = ${productId} and redeemed_at is null
      order by purchased_at asc nulls last, recorded_at asc
      limit 1
      for update skip locked
    `;
    if (!credit) {
      throw new Error("We couldn't confirm that purchase yet. Wait a moment and try again; you won't be charged twice.");
    }

    return applyPassPlan(sql, userId, plan, credit.id);
  });
}

// Puts a validated plan into effect and marks the credit spent. Returns the league id.
async function applyPassPlan(sql: TxSql, userId: string, plan: PassPlan, creditId: string) {
  let leagueId: string;
  let season: number | null = null;
  if (plan.kind === 'create') {
    const league = await createLeagueTx(sql, userId, {
      name: plan.name,
      plan: tierInfo(plan.tier).plan,
      memberLimit: plan.tier,
      paidSeason: plan.season,
      venmoEnabled: plan.venmoEnabled,
    });
    leagueId = league.id;
    season = plan.season;
  } else if (plan.kind === 'upgrade') {
    leagueId = plan.leagueId;
    season = currentSeason();
    await sql`
      update leagues set plan = ${tierInfo(plan.tier).plan}, member_limit = ${plan.tier} where id = ${leagueId}
    `;
  } else {
    leagueId = plan.leagueId;
    season = plan.season;
    await sql`
      update leagues set plan = ${tierInfo(plan.tier).plan}, member_limit = ${plan.tier}, paid_season = ${season}
      where id = ${leagueId}
    `;
  }

  await sql`update users set active_league_id = ${leagueId} where id = ${userId}`;
  await sql`
    update league_purchases
    set league_id = ${leagueId}, action = ${plan.kind}, season = ${season}, redeemed_at = now()
    where id = ${creditId}
  `;
  return leagueId;
}

// A card payment made on the website (Stripe Checkout), confirmed with Stripe by the caller.
// Records it as a credit and, unless it was already used (the browser and Stripe's webhook can
// both get here), spends it on the action chosen before paying. If the action can no longer be
// done (say the league name was taken in the meantime), the credit stays unused: the person can
// apply it from the same screen, and support can see it.
export async function redeemWebPurchase(
  userId: string,
  purchase: { id: string; productId: string; isSandbox: boolean; purchasedAt: Date | null; amountCents: number | null },
  action: PassAction,
) {
  const sql = db();
  await sql`
    insert into league_purchases (id, user_id, product_id, store, is_sandbox, purchased_at, paid_cents)
    values (${purchase.id}, ${userId}, ${purchase.productId}, 'stripe', ${purchase.isSandbox}, ${purchase.purchasedAt}, ${purchase.amountCents})
    on conflict (id) do nothing
  `;
  return sql.begin(async (tx) => {
    const [credit] = await tx<{ id: string; user_id: string; product_id: string; league_id: string | null; redeemed_at: Date | null }[]>`
      select id, user_id, product_id, league_id, redeemed_at from league_purchases where id = ${purchase.id} for update
    `;
    if (!credit || credit.user_id !== userId || credit.product_id !== purchase.productId) {
      throw new Error('That payment belongs to a different account.');
    }
    if (credit.redeemed_at) return { leagueId: credit.league_id, alreadyApplied: true };
    const plan = await validatePassAction(tx, userId, purchase.productId, action);
    return { leagueId: await applyPassPlan(tx, userId, plan, credit.id), alreadyApplied: false };
  });
}

// ── Venmo payments ───────────────────────────────────────────────────────────

// Saves the user's own mobile number.
export async function updateUserPhone(userId: string, phoneInput: unknown, smsOptIn?: boolean) {
  // "" removes it (and the app doesn't ask again: it's optional). Texts from the app stop too.
  if (typeof phoneInput === 'string' && phoneInput.trim() === '') {
    await db()`update users set phone = null, phone_declined = true, sms_opt_in_at = null where id = ${userId}`;
    return;
  }
  const phone = normalizePhone(phoneInput);
  // "Text me league reminders": true turns it on (now), false off. Left out, it stays as it was,
  // unless the number changed: agreeing to texts was for the old number.
  if (smsOptIn === true) {
    await db()`update users set phone = ${phone}, phone_declined = false, sms_opt_in_at = coalesce(case when phone = ${phone} then sms_opt_in_at end, now()) where id = ${userId}`;
  } else if (smsOptIn === false) {
    await db()`update users set phone = ${phone}, phone_declined = false, sms_opt_in_at = null where id = ${userId}`;
  } else {
    await db()`update users set phone = ${phone}, phone_declined = false, sms_opt_in_at = case when phone = ${phone} then sms_opt_in_at end where id = ${userId}`;
  }
}

// Whether this number replied STOP to the app's texts (then texts stay off until they reply START).
export async function phoneOptedOut(phone: string | null | undefined) {
  if (!phone) return false;
  const rows = await db()`select 1 from sms_opt_outs where phone = ${phone}`;
  return rows.length > 0;
}

// A STOP or START reply to the app's number (from /api/sms/inbound).
export async function recordSmsReply(phone: string, stop: boolean) {
  if (stop) await db()`insert into sms_opt_outs (phone) values (${phone}) on conflict (phone) do nothing`;
  else await db()`delete from sms_opt_outs where phone = ${phone}`;
}

// "Skip" on the add-your-mobile prompt: a number is optional, so the app stops asking.
export async function declineUserPhone(userId: string) {
  await db()`update users set phone_declined = true where id = ${userId}`;
}

// A commissioner fills in (or clears, with "") a number for a member who hasn't added their own.
// It's saved on the league membership and, when the member has none, on their account too.
export async function setMemberPhone(userId: string, memberId: string, phoneInput: unknown) {
  const sql = db();
  const league = await findActiveLeague(sql, userId);
  if (!league || league.role !== 'commissioner') throw new Error('Only the commissioner can do that.');
  const phone = typeof phoneInput === 'string' && phoneInput.trim() === '' ? null : normalizePhone(phoneInput);
  const rows = await sql`update league_members set phone = ${phone} where league_id = ${league.id} and user_id = ${memberId} returning user_id`;
  if (rows.length === 0) throw new Error('That member is not in your league.');
  // Also put it on their account if they don't have one yet, so they stop being asked for it.
  // A number they saved themselves is never overwritten, and clearing here leaves their account alone.
  if (phone) await sql`update users set phone = ${phone} where id = ${memberId} and phone is null`;
}

// Saves (or clears, with null / "") the user's own Venmo username.
export async function updateUserVenmo(userId: string, venmoInput: unknown) {
  const venmo = normalizeVenmoUsername(venmoInput);
  const sql = db();
  const [user] = await sql<UserRow[]>`
    update users set venmo = ${venmo}, venmo_declined = case when ${venmo}::text is null then venmo_declined else false end where id = ${userId}
    returning id, email, display_name, password_hash, password_salt, created_at, venmo, email_verified_at, venmo_declined, phone, phone_declined, sms_opt_in_at, tips
  `;
  if (!user) {
    throw new Error('User account was not found.');
  }
  const league = await findActiveLeague(sql, userId);
  return publicUserInLeague(sql, user, league?.id ?? null);
}

async function requireCommissionerLeague(sql: AnySql, userId: string) {
  const league = await requireActiveLeague(sql, userId);
  if (league.role !== 'commissioner') {
    throw new Error('Only a commissioner can change this.');
  }
  return league;
}

// Entry fee per tournament (0 / null clears it, so members just submit without paying).
export async function updateEntryFees(requestingUserId: string, fees: Partial<Record<TournamentId, number | null>>) {
  await db().begin(async (sql) => {
    const league = await requireCommissionerLeague(sql, requestingUserId);
    for (const tid of TOURNAMENT_IDS) {
      if (!(tid in fees)) continue;
      const raw = fees[tid];
      const fee = raw === null || raw === undefined ? null : Number(raw);
      if (fee !== null && (!Number.isFinite(fee) || fee < 0 || fee > 10000)) {
        throw new Error('Enter entry fees between $0 and $10,000.');
      }
      const value = fee ? Math.round(fee * 100) / 100 : null;
      await sql`
        insert into league_tournaments (league_id, tournament_id, entry_fee) values (${league.id}, ${tid}, ${value})
        on conflict (league_id, tournament_id) do update set entry_fee = excluded.entry_fee
      `;
    }
  });
}

// This season's season-long pool: whether the league runs one, and its buy-in and payout plan
// (both required when it does). Commissioner only.
export async function setSeasonSettings(requestingUserId: string, enabled: boolean, fee: number | null, plan: PayoutPlan | null) {
  if (enabled) {
    if (fee === null || !Number.isFinite(fee) || fee <= 0 || fee > 10000) throw new Error('Enter a season buy-in between $1 and $10,000.');
    if (!plan) throw new Error('Set how the season pot is paid out.');
  }
  const season = currentSeason();
  return db().begin(async (sql) => {
    const league = await requireCommissionerLeague(sql, requestingUserId);
    const keptFee = enabled && fee ? Math.round(fee * 100) / 100 : null;
    await sql`
      insert into league_season_pools (league_id, season, enabled, fee, plan, updated_at)
      values (${league.id}, ${season}, ${enabled}, ${keptFee}, ${enabled && plan ? sql.json(plan as never) : null}, now())
      on conflict (league_id, season) do update set enabled = excluded.enabled, fee = excluded.fee, plan = excluded.plan, updated_at = now()
    `;
    return loadPool(sql, league);
  });
}

// Every finished tournament this league has saved, without the golfer detail (for the season
// standings and the Hall of Champions).
export async function readLeagueHistory(leagueId: string) {
  return db()<{ tournament_id: string; season: number; standings: { id?: string; name: string; place: number; points: number }[]; payouts: unknown }[]>`
    select tournament_id, season,
      coalesce((select jsonb_agg(jsonb_build_object('id', e->'id', 'name', e->'name', 'place', e->'place', 'points', e->'points'))
        from jsonb_array_elements(standings) e), '[]'::jsonb) as standings,
      payouts
    from league_standings_archive a
    where league_id = ${leagueId}
      -- Not events the league skipped or started after (they don't count toward the season).
      and not exists (select 1 from league_season_events e where e.league_id = a.league_id and e.season = a.season and e.tournament_id = a.tournament_id)
    order by season desc, tournament_id
  `;
}

// ── Tournaments this season (skip / un-skip) ─────────────────────────────────

// The commissioner skips one of the season's tournaments, or brings it back. Only before that
// event's picks lock (lockAtMs: its lock time, with any lock-time override); after that it's fixed.
// An event from before the league started can't be brought back. The app admin can change either
// at any time (to fix a mistake). Picks already saved for a skipped event are kept but don't count,
// and come back if it's un-skipped.
export async function setSeasonEvent(
  requestingUserId: string,
  input: { tournamentId: TournamentId; season: number; skipped: boolean; lockAtMs: number | null; asAppAdmin: boolean },
) {
  const { tournamentId, season, skipped } = input;
  if (!isTournamentId(tournamentId)) throw new Error('Unknown tournament.');
  // A scheduled season, or the one under way / next (before its dates are added to the schedule).
  if (!POOL_SEASONS.includes(season) && (season < currentSeason() || season > currentSeason() + 1)) {
    throw new Error('That season is not on the schedule.');
  }
  return db().begin(async (sql) => {
    const league = await requireActiveLeague(sql, requestingUserId);
    if (league.role !== 'commissioner') throw new Error('Only the commissioner can choose which tournaments the league plays.');
    const name = eventName(tournamentId, true);
    if (!input.asAppAdmin) {
      if (season < currentSeason()) throw new Error(`The ${season} season is over, so its tournaments can't be changed.`);
      const [state] = await sql<{ lineup_locked: boolean | null; state_season: number | null }[]>`
        select lineup_locked, state_season from league_tournaments where league_id = ${league.id} and tournament_id = ${tournamentId}
      `;
      const lockedByHand = state?.lineup_locked === true && (state.state_season ?? 2026) === season;
      if (lockedByHand || (input.lockAtMs !== null && Date.now() >= input.lockAtMs)) {
        throw new Error(`${name} picks have already locked for ${season}, so it can't be ${skipped ? 'skipped' : 'un-skipped'} now.`);
      }
    }
    const [current] = await sql<{ status: SeasonEventStatus }[]>`
      select status from league_season_events where league_id = ${league.id} and season = ${season} and tournament_id = ${tournamentId}
    `;
    if (skipped) {
      if (current?.status === 'before_start') throw new Error(`${name} was before your league started, so it isn't part of your ${season} season already.`);
      await sql`
        insert into league_season_events (league_id, season, tournament_id, status, set_by)
        values (${league.id}, ${season}, ${tournamentId}, 'skipped', ${requestingUserId})
        on conflict (league_id, season, tournament_id) do update set status = 'skipped', set_by = excluded.set_by, updated_at = now()
      `;
    } else {
      if (current?.status === 'before_start' && !input.asAppAdmin) {
        throw new Error(`${name} teed off before your league started, so it can't be added to your ${season} season.`);
      }
      await sql`delete from league_season_events where league_id = ${league.id} and season = ${season} and tournament_id = ${tournamentId}`;
    }
    return loadPool(sql, league);
  });
}

// ── Push notification tokens and audiences ──────────────────────────────────

export async function savePushToken(userId: string, token: string, platform: string) {
  await db()`
    insert into push_tokens (token, user_id, platform) values (${token}, ${userId}, ${platform})
    on conflict (token) do update set user_id = excluded.user_id, platform = excluded.platform, updated_at = now()
  `;
}

export async function removePushToken(userId: string, token: string) {
  await db()`delete from push_tokens where token = ${token} and user_id = ${userId}`;
}

export async function deletePushTokens(tokens: string[]) {
  if (tokens.length) await db()`delete from push_tokens where token in ${db()(tokens)}`;
}

export async function pushTokensFor(userIds: string[]) {
  if (userIds.length === 0) return [];
  const rows = await db()<{ token: string }[]>`select token from push_tokens where user_id in ${db()(userIds)}`;
  return rows.map((row) => row.token);
}

// Everyone in a league except one person (e.g. the commissioner who opened picks).
export async function leagueMemberIds(leagueId: string, exceptUserId?: string) {
  const rows = await db()<{ user_id: string }[]>`select user_id from league_members where league_id = ${leagueId}`;
  return rows.map((row) => row.user_id).filter((id) => id !== exceptUserId);
}

// Every member of each league with picks open for an event: their role, time zone and whether
// they've saved any picks (for the evening-before reminders).
export async function leaguePickStatus(tournamentId: TournamentId, season: number) {
  const sql = db();
  return sql<{ league_id: string; league_name: string; user_id: string; role: string; time_zone: string | null; picked: boolean }[]>`
    select l.id as league_id, l.name as league_name, m.user_id, m.role, u.time_zone,
      exists (
        select 1 from rosters r
        where r.league_id = m.league_id and r.user_id = m.user_id and r.tournament_id = lt.tournament_id
          and r.season = ${season} and r.golfer_ids is not null and cardinality(r.golfer_ids) > 0
      ) as picked
    from league_tournaments lt
    join leagues l on l.id = lt.league_id
    join league_members m on m.league_id = lt.league_id
    join users u on u.id = m.user_id
    where lt.tournament_id = ${tournamentId} and lt.picks_open = true and coalesce(lt.state_season, 2026) = ${season}
      and ${leaguePlaysSql(sql, 'lt', tournamentId, season)}
  `;
}

// The time zone the member's phone reports (e.g. "America/Denver"), for evening reminders.
export async function setUserTimeZone(userId: string, zone: string) {
  await db()`update users set time_zone = ${zone} where id = ${userId} and time_zone is distinct from ${zone}`;
}

// Members of leagues with picks open for an event who haven't made picks yet.
export async function membersMissingPicks(tournamentId: TournamentId, season: number) {
  const sql = db();
  const rows = await sql<{ user_id: string }[]>`
    select distinct m.user_id
    from league_tournaments lt
    join league_members m on m.league_id = lt.league_id
    left join rosters r on r.league_id = m.league_id and r.user_id = m.user_id and r.tournament_id = lt.tournament_id
      and r.season = ${season} and r.golfer_ids is not null and cardinality(r.golfer_ids) > 0
    where lt.tournament_id = ${tournamentId} and lt.picks_open = true and coalesce(lt.state_season, 2026) = ${season}
      and r.user_id is null
      and ${leaguePlaysSql(sql, 'lt', tournamentId, season)}
  `;
  return rows.map((row) => row.user_id);
}

// Members (in any league) who picked a golfer for an event.
export async function membersWhoPicked(tournamentId: TournamentId, season: number, golferId: number) {
  const sql = db();
  const rows = await sql<{ user_id: string }[]>`
    select distinct r.user_id from rosters r
    where r.tournament_id = ${tournamentId} and r.season = ${season} and ${golferId} = any(r.golfer_ids)
      and ${leaguePlaysSql(sql, 'r', tournamentId, season)}
  `;
  return rows.map((row) => row.user_id);
}

// For "in the money" alerts: every league with picks in for an event, how many places it pays
// (its typed-in amounts for this event, else its payout plan), and each entry's golfers.
export async function leaguesForPlacingAlerts(tournamentId: TournamentId, season: number) {
  const sql = db();
  const leagues = await sql<{
    id: string;
    name: string;
    payout_plan: PayoutPlan | null;
    payout_first: number | null;
    payout_second: number | null;
    payout_third: number | null;
    payouts_season: number | null;
  }[]>`
    select l.id, l.name, l.payout_plan, lt.payout_first, lt.payout_second, lt.payout_third, lt.payouts_season
    from leagues l
    left join league_tournaments lt on lt.league_id = l.id and lt.tournament_id = ${tournamentId}
    where exists (select 1 from rosters r where r.league_id = l.id and r.tournament_id = ${tournamentId} and r.season = ${season})
      and not exists (select 1 from league_season_events e where e.league_id = l.id and e.season = ${season} and e.tournament_id = ${tournamentId})
  `;
  const rosters = await sql<{ league_id: string; user_id: string; golfer_ids: number[] }[]>`
    select r.league_id, r.user_id, r.golfer_ids
    from rosters r
    join league_members m on m.league_id = r.league_id and m.user_id = r.user_id
    where r.tournament_id = ${tournamentId} and r.season = ${season} and r.golfer_ids is not null and cardinality(r.golfer_ids) > 0
  `;
  return leagues.map((l) => {
    const manual = (l.payout_first !== null || l.payout_second !== null || l.payout_third !== null) && (l.payouts_season ?? 2026) === season;
    const places = manual
      ? [l.payout_first, l.payout_second, l.payout_third].filter((amount) => (amount ?? 0) > 0).length
      : l.payout_plan?.places.length ?? 0;
    return {
      id: l.id,
      name: l.name,
      places,
      entries: rosters.filter((r) => r.league_id === l.id).map((r) => ({ userId: r.user_id, golferIds: r.golfer_ids })),
    };
  });
}

export async function pushTokensByUser(userIds: string[]) {
  if (userIds.length === 0) return new Map<string, string[]>();
  const rows = await db()<{ user_id: string; token: string }[]>`select user_id, token from push_tokens where user_id in ${db()(userIds)}`;
  const byUser = new Map<string, string[]>();
  for (const row of rows) byUser.set(row.user_id, [...(byUser.get(row.user_id) ?? []), row.token]);
  return byUser;
}

// Everyone with picks in for an event, in any league.
export async function membersWithPicks(tournamentId: TournamentId, season: number) {
  const sql = db();
  const rows = await sql<{ user_id: string }[]>`
    select distinct r.user_id from rosters r
    join league_members m on m.league_id = r.league_id and m.user_id = r.user_id
    where r.tournament_id = ${tournamentId} and r.season = ${season} and r.golfer_ids is not null and cardinality(r.golfer_ids) > 0
      and ${leaguePlaysSql(sql, 'r', tournamentId, season)}
  `;
  return rows.map((row) => row.user_id);
}

// How members pay when it isn't through the commissioner's Venmo (null clears it).
export async function setPaymentNote(requestingUserId: string, note: string | null) {
  const clean = note?.trim().slice(0, 200) || null;
  await db().begin(async (sql) => {
    const league = await requireCommissionerLeague(sql, requestingUserId);
    await sql`update leagues set payment_note = ${clean} where id = ${league.id}`;
  });
}

// A member says they paid (or takes it back). A confirmed payment stays confirmed.
// `method`: how they paid (one of PAYMENT_METHODS), when they said.
export async function reportEntryPayment(userId: string, tournamentId: TournamentId, paid: boolean, method: string | null = null) {
  await db().begin(async (sql) => {
    const league = await requireActiveLeague(sql, userId);
    const season = await overrideSeason(sql, league.id, tournamentId);
    if (paid) await assertLeaguePlays(sql, league, tournamentId, season);
    if (paid) {
      await sql`
        insert into league_entry_payments (league_id, tournament_id, season, user_id, status, method)
        values (${league.id}, ${tournamentId}, ${season}, ${userId}, 'reported', ${method})
        on conflict (league_id, tournament_id, season, user_id) do update set method = coalesce(excluded.method, league_entry_payments.method), updated_at = now()
          where league_entry_payments.status = 'reported'
      `;
    } else {
      await sql`
        delete from league_entry_payments
        where league_id = ${league.id} and tournament_id = ${tournamentId} and season = ${season} and user_id = ${userId} and status = 'reported'
      `;
    }
  });
}

// The commissioner marks a member paid (confirmed), back to "says paid", or not paid (null).
export async function setEntryPaymentStatus(requestingUserId: string, tournamentId: TournamentId, memberId: string, status: PaymentStatus | null) {
  return db().begin(async (sql) => {
    const league = await requireCommissionerLeague(sql, requestingUserId);
    const [member] = await sql`select 1 from league_members where league_id = ${league.id} and user_id = ${memberId}`;
    if (!member) throw new Error('That member is not in your league.');
    const season = await overrideSeason(sql, league.id, tournamentId);
    if (status) await assertLeaguePlays(sql, league, tournamentId, season);
    if (status) {
      await sql`
        insert into league_entry_payments (league_id, tournament_id, season, user_id, status)
        values (${league.id}, ${tournamentId}, ${season}, ${memberId}, ${status})
        on conflict (league_id, tournament_id, season, user_id) do update set status = excluded.status, updated_at = now()
      `;
    } else {
      await sql`
        delete from league_entry_payments
        where league_id = ${league.id} and tournament_id = ${tournamentId} and season = ${season} and user_id = ${memberId}
      `;
    }
    return loadPool(sql, league);
  });
}

export const REMINDER_COOLDOWN_HOURS = 6;

// Who a reminder goes to: 'pay' = members with picks in who haven't paid; 'picks' = members
// without picks. Never the commissioner. Claims the send (one per kind every few hours), so it
// throws if one went out recently.
export async function claimReminder(requestingUserId: string, tournamentId: TournamentId, kind: 'pay' | 'picks') {
  return db().begin(async (sql) => {
    const league = await requireCommissionerLeague(sql, requestingUserId);
    const season = kind === 'picks' ? picksSeason(tournamentId) : await overrideSeason(sql, league.id, tournamentId);
    await assertLeaguePlays(sql, league, tournamentId, season);
    const claimed = await sql`
      insert into league_reminders_sent (league_id, tournament_id, season, kind) values (${league.id}, ${tournamentId}, ${season}, ${kind})
      on conflict (league_id, tournament_id, season, kind) do update set sent_at = now()
        where league_reminders_sent.sent_at < now() - make_interval(hours => ${REMINDER_COOLDOWN_HOURS})
      returning 1
    `;
    if (claimed.length === 0) throw new Error(`A reminder went out in the last ${REMINDER_COOLDOWN_HOURS} hours. Try again later.`);
    const recipients = await sql<{ email: string; display_name: string }[]>`
      select u.email, u.display_name
      from league_members m
      join users u on u.id = m.user_id
      left join rosters r on r.league_id = m.league_id and r.user_id = m.user_id and r.tournament_id = ${tournamentId}
        and r.season = ${season} and r.golfer_ids is not null and cardinality(r.golfer_ids) > 0
      left join league_entry_payments p on p.league_id = m.league_id and p.user_id = m.user_id and p.tournament_id = ${tournamentId} and p.season = ${season}
      where m.league_id = ${league.id} and m.role <> 'commissioner'
        and ${kind === 'picks' ? sql`r.user_id is null` : sql`r.user_id is not null and p.user_id is null`}
    `;
    const [fee] = await sql<{ entry_fee: number | null }[]>`select entry_fee from league_tournaments where league_id = ${league.id} and tournament_id = ${tournamentId}`;
    return { leagueName: league.name, entryFee: fee?.entry_fee ?? 0, recipients };
  });
}

// Records that the commissioner paid a winner through Venmo this season (or undoes it).
export async function setPayoutSent(
  requestingUserId: string,
  input: { tournamentId: TournamentId; place: number; userId: string | null; amount: number; sent: boolean },
) {
  if (!Number.isInteger(input.place) || input.place < 1 || input.place > 3) {
    throw new Error('Unknown place.');
  }
  await db().begin(async (sql) => {
    const league = await requireCommissionerLeague(sql, requestingUserId);
    const season = payoutSeason(input.tournamentId);
    if (!input.sent) {
      await sql`
        delete from league_payouts_sent
        where league_id = ${league.id} and tournament_id = ${input.tournamentId} and season = ${season} and place = ${input.place}
      `;
      return;
    }
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw new Error('Enter a valid amount.');
    }
    if (input.userId) {
      const [member] = await sql`
        select 1 from league_members where league_id = ${league.id} and user_id = ${input.userId}
      `;
      if (!member) {
        throw new Error('That person is not in this league.');
      }
    }
    await sql`
      insert into league_payouts_sent (league_id, tournament_id, season, place, user_id, amount, sent_by)
      values (${league.id}, ${input.tournamentId}, ${season}, ${input.place}, ${input.userId}, ${input.amount}, ${requestingUserId})
      on conflict (league_id, tournament_id, season, place) do update
        set user_id = excluded.user_id, amount = excluded.amount, sent_by = excluded.sent_by, sent_at = now()
    `;
  });
}

// The user says they don't use Venmo: stop asking them to add it.
export async function declineVenmo(userId: string) {
  await db()`update users set venmo_declined = true where id = ${userId}`;
}

export async function markEmailVerified(userId: string) {
  await db()`update users set email_verified_at = coalesce(email_verified_at, now()) where id = ${userId}`;
}

// Whether the account has confirmed its email (accounts from before codes existed count as confirmed).
export async function isEmailVerified(userId: string) {
  const [row] = await db()<{ verified: boolean }[]>`select email_verified_at is not null as verified from users where id = ${userId}`;
  return row?.verified ?? false;
}

// ── App admin: every league ──────────────────────────────────────────────────

export type AdminLeagueRow = {
  id: string;
  name: string;
  joinCode: string;
  plan: string;
  memberLimit: number | null;
  paidSeason: number | null;
  seasonExpired: boolean;
  memberCount: number;
  createdAt: string;
  commissioner: { id: string; name: string; email: string; venmo: string | null } | null;
};

export async function adminListLeagues(): Promise<AdminLeagueRow[]> {
  const rows = await db()<{
    id: string; name: string; join_code: string; plan: string; member_limit: number | null; paid_season: number | null;
    created_at: Date; member_count: number; c_id: string | null; c_name: string | null; c_email: string | null; c_venmo: string | null;
  }[]>`
    select l.id, l.name, l.join_code, l.plan, l.member_limit, l.paid_season, l.created_at,
      (select count(*)::int from league_members x where x.league_id = l.id) as member_count,
      u.id as c_id, u.display_name as c_name, u.email as c_email, u.venmo as c_venmo
    from leagues l
    left join league_members m on m.league_id = l.id and m.role = 'commissioner'
    left join users u on u.id = m.user_id
    order by (l.plan = 'founder') desc, l.created_at asc
  `;
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    joinCode: row.join_code,
    plan: row.plan,
    memberLimit: row.member_limit,
    paidSeason: row.paid_season,
    seasonExpired: seasonExpired(row),
    memberCount: row.member_count,
    createdAt: row.created_at.toISOString(),
    commissioner: row.c_id ? { id: row.c_id, name: row.c_name ?? '', email: row.c_email ?? '', venmo: row.c_venmo } : null,
  }));
}

export async function adminListLeagueMembers(leagueId: string) {
  return db()<{ id: string; name: string; email: string; role: LeagueRole }[]>`
    select u.id, u.display_name as name, u.email, m.role
    from league_members m join users u on u.id = m.user_id
    where m.league_id = ${leagueId}
    order by (m.role = 'commissioner') desc, u.display_name asc
  `;
}

// The app admin can make any member of any league its commissioner.
export async function adminSetCommissioner(leagueId: string, memberId: string) {
  await db().begin(async (sql) => {
    await transferCommissionerTx(sql, leagueId, memberId);
  });
}

// Gives a paid league the current season free (a comp from the app admin), keeping its size.
export async function adminGrantFreeSeason(leagueId: string) {
  const season = currentSeason();
  const [league] = await db()<{ plan: string; paid_season: number | null }[]>`
    select plan, paid_season from leagues where id = ${leagueId}
  `;
  if (!league) throw new Error('League not found.');
  if (league.plan === 'founder') throw new Error('This league is already free for life.');
  if ((league.paid_season ?? 0) >= season) throw new Error(`This league already has the ${season} season.`);
  await db()`update leagues set paid_season = ${season} where id = ${leagueId}`;
}

// ── Past Results (each league's final standings) ─────────────────────────────

export async function archiveSeasonsFor(leagueId: string, tournamentId: string): Promise<number[]> {
  const rows = await db()<{ season: number }[]>`
    select season from league_standings_archive
    where league_id = ${leagueId} and tournament_id = ${tournamentId}
    order by season desc
  `;
  return rows.map((row) => row.season);
}

// Every member of a league and their picks for one event (the server's own copy, to check the
// standings a member's app posts to Past Results).
export async function leagueEntriesFor(leagueId: string, tournamentId: string, season: number) {
  return db()<{ user_id: string; display_name: string; golfer_ids: number[] | null }[]>`
    select m.user_id, u.display_name, r.golfer_ids
    from league_members m
    join users u on u.id = m.user_id
    left join rosters r on r.league_id = m.league_id and r.user_id = m.user_id and r.tournament_id = ${tournamentId} and r.season = ${season}
    where m.league_id = ${leagueId}
  `;
}

export async function readStandingsArchive(leagueId: string, tournamentId: string, season: number) {
  const [row] = await db()<{ standings: unknown[]; payouts: unknown; saved_at: Date }[]>`
    select standings, payouts, saved_at from league_standings_archive
    where league_id = ${leagueId} and tournament_id = ${tournamentId} and season = ${season}
  `;
  return row ? { standings: row.standings, payouts: row.payouts ?? null, savedAt: row.saved_at.toISOString() } : null;
}

// Saves a league's final standings unless a larger snapshot is already saved (a partly loaded
// screen must never replace a complete one). Returns false when skipped.
export async function saveStandingsArchive(
  leagueId: string,
  tournamentId: string,
  season: number,
  standings: unknown[],
  payouts: unknown,
): Promise<boolean> {
  const rows = await db()`
    insert into league_standings_archive (league_id, tournament_id, season, standings, payouts)
    values (${leagueId}, ${tournamentId}, ${season}, ${db().json(standings as never)}, ${payouts === undefined || payouts === null ? null : db().json(payouts as never)})
    on conflict (league_id, tournament_id, season) do update set
      standings = excluded.standings, payouts = excluded.payouts, saved_at = now()
    where jsonb_array_length(league_standings_archive.standings) <= jsonb_array_length(excluded.standings)
    returning 1
  `;
  return rows.length > 0;
}

// A member leaves a league (their picks there go with them). The commissioner hands the role to
// another member first. If it was the league they were viewing, the app switches to another one.
export async function leaveLeague(userId: string, leagueId: string) {
  await db().begin(async (sql) => {
    const [membership] = await sql<{ role: LeagueRole; name: string }[]>`
      select m.role, l.name from league_members m join leagues l on l.id = m.league_id
      where m.league_id = ${leagueId} and m.user_id = ${userId} for update
    `;
    if (!membership) {
      throw new Error("You're not in that league.");
    }
    if (membership.role === 'commissioner') {
      throw new Error(`You're the commissioner of ${membership.name}. Make another member commissioner before leaving.`);
    }
    await sql`delete from league_members where league_id = ${leagueId} and user_id = ${userId}`;
    await sql`
      update users set active_league_id = (
        select league_id from league_members where user_id = ${userId} order by joined_at asc limit 1
      )
      where id = ${userId} and (active_league_id = ${leagueId} or active_league_id is null)
    `;
  });
}

// ── Message Your Pool: app notifications and texts ───────────────────────────
// Everything is per league, tournament and season. Apple gives no delivery or read receipts, so a
// member counts as "opened" once they open the app (or tap the notification) after it was sent.

// canSms: the app can text them itself (their own number, texts turned on, never replied STOP).
// smsAt: when the app texted them this message.
export type OutreachMember = { id: string; name: string; email: string; phone: string | null; signedIn: boolean; canPush: boolean; picked: boolean; textedAt: string | null; openedAt: string | null; canSms: boolean; smsAt: string | null };
// Which text: 'open' (picks are open) or 'last-call' (picks lock soon). Tracked separately.
export type OutreachKind = 'open' | 'last-call';
export type OutreachStatus = {
  tournamentId: string;
  kind: OutreachKind;
  pushConfigured: boolean;
  members: OutreachMember[];
  push: { sentAt: string; recipients: number } | null;
  groupTextedAt: string | null;
  // The app can send texts itself (Twilio is set up), and what the last "Send texts" did.
  smsConfigured: boolean;
  smsResult?: { sent: number; failed: number; stopped: number };
};

// Each member (but the commissioner), whether the app can notify them, and whether they've
// already made their picks for this tournament (they don't need the message).
async function outreachMembers(sql: AnySql, leagueId: string, exceptUserId: string, tournamentId: string, season: number) {
  return sql<{ id: string; display_name: string; email: string; phone: string | null; league_phone: string | null; signed_in: boolean; can_push: boolean; picked: boolean; can_sms: boolean; time_zone: string | null }[]>`
    select u.id, u.display_name, u.email, u.phone, m.phone as league_phone,
      u.last_sign_in_at is not null as signed_in, u.time_zone,
      (u.phone is not null and u.sms_opt_in_at is not null
        and not exists (select 1 from sms_opt_outs o where o.phone = u.phone)) as can_sms,
      exists (select 1 from push_tokens p where p.user_id = u.id) as can_push,
      exists (
        select 1 from rosters r
        where r.league_id = m.league_id and r.user_id = u.id and r.tournament_id = ${tournamentId} and r.season = ${season}
          and r.golfer_ids is not null and cardinality(r.golfer_ids) > 0
      ) as picked
    from league_members m join users u on u.id = m.user_id
    where m.league_id = ${leagueId} and m.user_id <> ${exceptUserId}
    order by lower(u.display_name) asc
  `;
}

export async function getOutreachStatus(userId: string, tournamentId: string, kind: OutreachKind = 'open'): Promise<OutreachStatus> {
  const sql = db();
  const league = await requireCommissionerLeague(sql, userId);
  const season = picksSeason(tournamentId);
  const members = await outreachMembers(sql, league.id, userId, tournamentId, season);
  const [send] = await sql<{ id: string; sent_at: Date; recipients: string[] }[]>`
    select id, sent_at, recipients from league_push_sends
    where league_id = ${league.id} and tournament_id = ${tournamentId} and season = ${season}
    order by sent_at desc limit 1
  `;
  const opens = send
    ? await sql<{ user_id: string; opened_at: Date }[]>`select user_id, opened_at from league_push_opens where send_id = ${send.id}`
    : [];
  const openedAt = new Map(opens.map((o) => [o.user_id, o.opened_at.toISOString()]));
  const texts = await sql<{ user_id: string | null; texted_at: Date }[]>`
    select user_id, max(texted_at) as texted_at from league_texts
    where league_id = ${league.id} and tournament_id = ${tournamentId} and season = ${season} and kind = ${kind}
    group by user_id
  `;
  const textedAt = new Map(texts.filter((t) => t.user_id).map((t) => [t.user_id!, t.texted_at.toISOString()]));
  const group = texts.find((t) => t.user_id === null);
  const smsRows = await sql<{ user_id: string; sent_at: Date }[]>`
    select user_id, max(sent_at) as sent_at from sms_messages
    where league_id = ${league.id} and tournament_id = ${tournamentId} and season = ${season} and kind = ${kind} and status = 'sent' and user_id is not null
    group by user_id
  `;
  const smsAt = new Map(smsRows.map((r) => [r.user_id, r.sent_at.toISOString()]));
  const { isPushConfigured } = await import('./push');
  const { isSmsConfigured } = await import('./sms');
  return {
    tournamentId,
    kind,
    pushConfigured: isPushConfigured(),
    members: members.map((m) => ({
      id: m.id,
      name: m.display_name,
      email: m.email,
      phone: m.phone ?? m.league_phone ?? null,
      signedIn: m.signed_in,
      canPush: m.can_push,
      picked: m.picked,
      textedAt: textedAt.get(m.id) ?? null,
      openedAt: openedAt.get(m.id) ?? null,
      canSms: m.can_sms,
      smsAt: smsAt.get(m.id) ?? null,
    })),
    smsConfigured: isSmsConfigured(),
    push: send ? { sentAt: send.sent_at.toISOString(), recipients: send.recipients.length } : null,
    groupTextedAt: group ? group.texted_at.toISOString() : null,
  };
}

// Sends the app notification to every member who can get one and records who it went to.
export async function sendOutreachPush(userId: string, tournamentId: string, message: { title: string; body: string }) {
  const sql = db();
  const league = await requireCommissionerLeague(sql, userId);
  const season = picksSeason(tournamentId);
  await assertLeaguePlays(sql, league, tournamentId as TournamentId, season);
  const members = await outreachMembers(sql, league.id, userId, tournamentId, season);
  // Members who already made their picks don't get it.
  const needed = members.filter((m) => !m.picked);
  const recipients = needed.filter((m) => m.can_push).map((m) => m.id);
  const unreachable = needed.filter((m) => !m.can_push).map((m) => m.id);
  if (recipients.length === 0) throw new Error(needed.length ? 'No one who still needs to pick can get app notifications. Text them instead.' : 'Everyone has already made their picks.');
  const id = randomBytes(12).toString('hex');
  await sql`
    insert into league_push_sends (id, league_id, tournament_id, season, sent_by, recipients, unreachable)
    values (${id}, ${league.id}, ${tournamentId}, ${season}, ${userId}, ${recipients}, ${unreachable})
  `;
  const { sendPushToUsers } = await import('./push');
  await sendPushToUsers(recipients, { title: message.title.slice(0, 120), body: message.body.slice(0, 400), data: { tab: 'My Entries', sendId: id } }).catch(() => 0);
  return id;
}

// "Send texts for me": the app texts, one at a time, every member who still needs to pick, turned on
// texts themselves and hasn't had this message from the app yet. Each one sent also counts as texted
// (league_texts), so the commissioner's own Group text / One by one leaves them out.
export async function sendOutreachSms(userId: string, tournamentId: string, kind: OutreachKind = 'open') {
  const { isSmsConfigured, sendSms, autoTextBody } = await import('./sms');
  if (!isSmsConfigured()) throw new Error('Texting from the app isn’t turned on yet. Send texts from your phone instead.');
  const sql = db();
  const league = await requireCommissionerLeague(sql, userId);
  const season = picksSeason(tournamentId);
  await assertLeaguePlays(sql, league, tournamentId as TournamentId, season);
  const { getLockTimeOverrides } = await import('./lock-time-store');
  const { currentTournamentMeta, effectiveLockTime } = await import('./tournament-config');
  const lockAt = effectiveLockTime((await getLockTimeOverrides())[tournamentId as TournamentId], currentTournamentMeta(tournamentId as TournamentId)?.lockAtUtc) ?? null;
  if (lockAt && Date.now() >= new Date(lockAt).getTime()) throw new Error('Picks are already locked for this tournament.');
  const members = await outreachMembers(sql, league.id, userId, tournamentId, season);
  const already = new Set((await sql<{ user_id: string }[]>`
    select distinct user_id from sms_messages
    where league_id = ${league.id} and tournament_id = ${tournamentId} and season = ${season} and kind = ${kind} and status = 'sent' and user_id is not null
  `).map((r) => r.user_id));
  const targets = members.filter((m) => !m.picked && m.can_sms && m.phone && !already.has(m.id)).slice(0, 200);
  if (targets.length === 0) throw new Error('No one is left for the app to text. Members have to turn on texts themselves in Settings.');
  const { MESSAGE_TOURNAMENT_NAMES, DOWNLOAD_LINK } = await import('./pool-message');
  const tournamentName = MESSAGE_TOURNAMENT_NAMES[tournamentId] ?? tournamentId;
  const result = { sent: 0, failed: 0, stopped: 0 };
  // One at a time, so each member gets their own text (no group thread, replies come to the app).
  for (const m of targets) {
    const body = autoTextBody({ kind, tournamentName, leagueName: league.name, lockAt, timeZone: m.time_zone, link: DOWNLOAD_LINK });
    const sent = await sendSms(m.phone!, body);
    await sql`
      insert into sms_messages (league_id, tournament_id, season, kind, user_id, to_phone, body, status, provider_id, error)
      values (${league.id}, ${tournamentId}, ${season}, ${kind}, ${m.id}, ${m.phone}, ${body}, ${sent.status}, ${sent.providerId ?? null}, ${sent.error ?? null})
    `;
    if (sent.status === 'sent') {
      result.sent++;
      await sql`insert into league_texts (league_id, tournament_id, season, user_id, kind) values (${league.id}, ${tournamentId}, ${season}, ${m.id}, ${kind})`;
    } else if (sent.status === 'opted_out') {
      result.stopped++;
      await sql`insert into sms_opt_outs (phone) values (${m.phone}) on conflict (phone) do nothing`;
    } else {
      result.failed++;
    }
  }
  return result;
}

// The commissioner opened a text from the app: one member, or (memberId null) the group text.
export async function recordOutreachText(userId: string, tournamentId: string, memberIds: (string | null)[], kind: OutreachKind = 'open') {
  const sql = db();
  const league = await requireCommissionerLeague(sql, userId);
  const season = picksSeason(tournamentId);
  await assertLeaguePlays(sql, league, tournamentId as TournamentId, season);
  for (const memberId of memberIds) {
    await sql`insert into league_texts (league_id, tournament_id, season, user_id, kind) values (${league.id}, ${tournamentId}, ${season}, ${memberId}, ${kind})`;
  }
}

// "Undo": these members go back to not texted (the text was opened but never sent).
export async function undoOutreachTexts(userId: string, tournamentId: string, memberIds: string[], kind: OutreachKind = 'open') {
  const sql = db();
  const league = await requireCommissionerLeague(sql, userId);
  await sql`delete from league_texts where league_id = ${league.id} and tournament_id = ${tournamentId} and season = ${picksSeason(tournamentId)} and kind = ${kind} and user_id = any(${memberIds})`;
}

// "Start over" on the one-by-one list.
export async function clearOutreachTexts(userId: string, tournamentId: string, kind: OutreachKind = 'open') {
  const sql = db();
  const league = await requireCommissionerLeague(sql, userId);
  await sql`delete from league_texts where league_id = ${league.id} and tournament_id = ${tournamentId} and season = ${picksSeason(tournamentId)} and kind = ${kind} and user_id is not null`;
}

// A member opened the app (or tapped the notification): mark the commissioner's recent
// notifications to them as opened.
export async function markOutreachOpened(userId: string) {
  const sql = db();
  await sql`
    insert into league_push_opens (send_id, user_id)
    select s.id, ${userId} from league_push_sends s
    where ${userId} = any(s.recipients) and s.sent_at > now() - interval '10 days'
    on conflict do nothing
  `;
}

// Tips: mark some seen, turn them on or off, or start over ("Show tips again").
export async function updateUserTips(userId: string, input: { seen?: unknown; off?: unknown; reset?: unknown }) {
  // One at a time per account (row lock), so two quick taps (e.g. "Next" then "Skip tour") both stick.
  return db().begin(async (sql) => {
    const [user] = await sql<UserRow[]>`select id, created_at, tips from users where id = ${userId} for update`;
    if (!user) throw new Error('User account was not found.');
    const current = tipsFor(user);
    const add = Array.isArray(input.seen) ? input.seen.filter((id): id is string => typeof id === 'string' && /^[a-z0-9-]{1,40}$/.test(id)) : [];
    const next = input.reset === true
      ? { off: false, seen: [] as string[] }
      : { off: typeof input.off === 'boolean' ? input.off : current.off, seen: [...new Set([...current.seen, ...add])].slice(0, 100) };
    await sql`update users set tips = ${sql.json(next as never)} where id = ${userId}`;
    return next;
  });
}

// ── Pool announcements ───────────────────────────────────────────────────────

const ANNOUNCE_LIMIT = 3; // per league, per 7 days, so members don't tune them out
const ANNOUNCE_WINDOW = "7 days";

// The newest announcement this member was sent in the last week and hasn't seen yet.
async function loadUnseenAnnouncement(sql: AnySql, leagueId: string, userId: string) {
  const [row] = await sql<{ id: string; title: string; body: string; sent_at: Date; sender_name: string | null }[]>`
    select a.id, a.title, a.body, a.sent_at, a.sender_name from league_announcements a
    where a.league_id = ${leagueId} and ${userId} = any(a.recipients) and a.sent_at > now() - interval '7 days'
      and not exists (select 1 from league_announcement_seen s where s.announcement_id = a.id and s.user_id = ${userId})
    order by a.sent_at desc limit 1
  `.catch(() => []);
  return row ? { id: row.id, title: row.title, body: row.body, sentAt: row.sent_at.toISOString(), fromName: row.sender_name } : null;
}

export async function getAnnouncementStatus(userId: string) {
  const sql = db();
  const league = await requireCommissionerLeague(sql, userId);
  const [{ count }] = await sql<{ count: number }[]>`select count(*)::int as count from league_members where league_id = ${league.id} and user_id <> ${userId}`;
  const recent = await sql<{ id: string; title: string; body: string; sent_at: Date; recipients: string[]; seen: number }[]>`
    select a.id, a.title, a.body, a.sent_at, a.recipients,
      (select count(*)::int from league_announcement_seen s where s.announcement_id = a.id) as seen
    from league_announcements a where a.league_id = ${league.id} and a.sent_at > now() - interval '30 days'
    order by a.sent_at desc limit 5
  `;
  // This week's, counted by the database's clock (the same one the send limit uses).
  const [week] = await sql<{ used: number; oldest: Date | null }[]>`
    select count(*)::int as used, min(sent_at) as oldest from league_announcements
    where league_id = ${league.id} and sent_at > now() - ${ANNOUNCE_WINDOW}::interval
  `;
  return {
    memberCount: count,
    limit: ANNOUNCE_LIMIT,
    left: Math.max(0, ANNOUNCE_LIMIT - week.used),
    // When another one frees up, once the limit is reached.
    nextAt: week.used >= ANNOUNCE_LIMIT && week.oldest ? new Date(week.oldest.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString() : null,
    recent: recent.map((a) => ({ id: a.id, title: a.title, body: a.body, sentAt: a.sent_at.toISOString(), recipients: a.recipients.length, seen: a.seen })),
  };
}

// Sends it: an app notification to everyone who has one on, and a pop-up for every member the next
// time they open the app.
export async function sendAnnouncement(userId: string, input: { title: string; body: string }) {
  const sql = db();
  const league = await requireCommissionerLeague(sql, userId);
  const title = input.title.trim().slice(0, 60);
  const body = input.body.trim().slice(0, 400);
  if (!title || !body) throw new Error('Add a title and a message.');
  const [{ used }] = await sql<{ used: number }[]>`
    select count(*)::int as used from league_announcements where league_id = ${league.id} and sent_at > now() - ${ANNOUNCE_WINDOW}::interval
  `;
  if (used >= ANNOUNCE_LIMIT) throw new Error(`You can send ${ANNOUNCE_LIMIT} announcements a week. Try again in a few days.`);
  const members = await sql<{ user_id: string }[]>`select user_id from league_members where league_id = ${league.id} and user_id <> ${userId}`;
  const recipients = members.map((m) => m.user_id);
  if (recipients.length === 0) throw new Error('No one else is in your league yet.');
  const [sender] = await sql<{ display_name: string }[]>`select display_name from users where id = ${userId}`;
  const id = randomBytes(12).toString('hex');
  await sql`
    insert into league_announcements (id, league_id, sent_by, sender_name, title, body, recipients)
    values (${id}, ${league.id}, ${userId}, ${sender?.display_name ?? null}, ${title}, ${body}, ${recipients})
  `;
  const { sendPushToUsers } = await import('./push');
  await sendPushToUsers(recipients, { title, body: body.slice(0, 180), data: { tab: 'Standings' } }).catch(() => 0);
  return id;
}

export async function markAnnouncementSeen(userId: string, announcementId: string) {
  await db()`
    insert into league_announcement_seen (announcement_id, user_id)
    select id, ${userId} from league_announcements where id = ${announcementId} and ${userId} = any(recipients)
    on conflict do nothing
  `;
}

// ── Support: one league as its commissioner (and the app admin) sees it ─────────────────────
// For the support agent's lookup (app/lib/support-ref.ts). Built from loadPool, so the pot,
// season-pass share and payouts are exactly what the app shows. `checks` lists what's missing or
// worth knowing, in words the agent can pass on. Members are listed by name only (no emails or
// phone numbers); who has paid is commissioner-level detail (see docs/support/AGENT.md).
function describePlanForSupport(plan: PayoutPlan | null | undefined) {
  if (!plan?.places?.length) return null;
  const hasFixed = plan.places.some((p) => p.mode === 'fixed' || p.mode === 'fee');
  return `${plan.places.map((p, i) => `${ordinal(i + 1)}: ${describeRule(p, hasFixed)}`).join(', ')}; rounded to the nearest $${plan.roundTo}`;
}

export async function supportLeagueReport(leagueId: string) {
  const sql = db();
  const [league] = await sql<{
    id: string; name: string; join_code: string; plan: string; member_limit: number | null;
    paid_season: number | null; venmo_enabled: boolean; created_at: Date;
  }[]>`
    select id, name, join_code, plan, member_limit, paid_season, venmo_enabled, created_at from leagues where id = ${leagueId}
  `;
  if (!league) return null;
  const [pool, members, sent, archives, announcements, rosterRows] = await Promise.all([
    loadPool(sql, league),
    loadLeagueMembers(sql, leagueId),
    loadPayoutsSent(sql, leagueId),
    sql<{ tournament_id: string; season: number; standings: { place: number; name: string; points: number; tieBreak?: number | null }[] }[]>`
      select tournament_id, season, standings from league_standings_archive where league_id = ${leagueId}
    `,
    sql<{ title: string; sent_at: Date; recipients: string[]; seen: number }[]>`
      select a.title, a.sent_at, a.recipients,
        (select count(*)::int from league_announcement_seen s where s.announcement_id = a.id) as seen
      from league_announcements a where a.league_id = ${leagueId} order by a.sent_at desc limit 3
    `,
    sql<{ user_id: string; tournament_id: string; season: number }[]>`
      select user_id, tournament_id, season from rosters
      where league_id = ${leagueId} and golfer_ids is not null and cardinality(golfer_ids) > 0
    `,
  ]);
  const season = currentSeason();
  const nameOf = new Map(members.map((m) => [m.id, m.display_name]));
  const names = (ids: string[]) => ids.map((id) => nameOf.get(id) ?? '(left the league)');
  const commissioner = members.find((m) => m.role === 'commissioner') ?? null;
  const venmoOn = league.venmo_enabled;
  const founder = league.plan === 'founder';
  const expired = !founder && (league.paid_season ?? 0) < season;
  const now = Date.now();
  const checks: string[] = [];
  const { isSmsConfigured } = await import('./sms');
  const [smsMembers] = await sql<{ on: number; stopped: number }[]>`
    select count(*) filter (where u.phone is not null and u.sms_opt_in_at is not null)::int as on,
      count(*) filter (where u.phone is not null and exists (select 1 from sms_opt_outs o where o.phone = u.phone))::int as stopped
    from league_members m join users u on u.id = m.user_id where m.league_id = ${leagueId}
  `;
  const smsSends = await sql<{ tournament_id: string; season: number; kind: string; status: string; n: number; last: Date }[]>`
    select tournament_id, season, kind, status, count(*)::int as n, max(sent_at) as last
    from sms_messages where league_id = ${leagueId} group by 1, 2, 3, 4 order by max(sent_at) desc limit 12
  `;
  const smsReport = {
    switchedOn: isSmsConfigured(),
    membersWithTextsOn: smsMembers?.on ?? 0,
    membersWhoRepliedStop: smsMembers?.stopped ?? 0,
    sent: smsSends.map((r) => ({ tournament: r.tournament_id, season: r.season, message: r.kind, status: r.status, count: r.n, last: r.last.toISOString() })),
  };
  if (smsReport.switchedOn && members.length > 1 && smsReport.membersWithTextsOn === 0) {
    checks.push('Texting from the app is on, but no member has turned on "Text me league reminders" (Settings → Mobile number), so "Send texts for me" has no one to text.');
  }
  if (expired) {
    checks.push(`The season pass covers ${league.paid_season ?? 'no'} season, not ${season}: members can't make picks or join until the commissioner renews (Commish → "Leagues" → "Renew for this season").`);
  }
  if (!founder && league.member_limit && members.length >= league.member_limit) {
    checks.push(`The league is full (${members.length} of ${league.member_limit}): nobody new can join until the commissioner upgrades (Commish → "Leagues" → "Upgrade").`);
  }
  if (pool.seasonPools?.[season] === undefined) {
    checks.push(`The commissioner hasn't answered "Season-long pool?" for ${season} (the Get ready checklist on the Commish tab).`);
  }
  const fees = Object.values(pool.entryFees ?? {}).filter((n): n is number => !!n && n > 0);
  if (fees.length) {
    if (venmoOn && !commissioner?.venmo) {
      checks.push('Entry fees are paid on Venmo but the commissioner has no Venmo added, so "Pay on Venmo" has nowhere to go (Commish → "Entry Fees & Venmo" → "Add Venmo").');
    }
    if (!venmoOn && !pool.paymentNote?.trim()) {
      checks.push('Venmo is off and there is no note telling members how to pay (Commish → "Entry Fees").');
    }
    if (!pool.payoutPlan) {
      checks.push('Entry fees are set but there is no payout plan, so amounts only show where the commissioner typed exact amounts for a tournament (Commish → "Payouts").');
    }
  }
  const tournaments = TOURNAMENT_IDS.map((tid) => {
    const info = pool.payoutInfo?.[tid];
    const shownSeason = info?.season ?? picksSeason(tid);
    const status = pool.seasonEvents?.[shownSeason]?.[tid] ?? 'played';
    const lock = getTournamentMeta(tid, shownSeason)?.lockAtUtc ?? null;
    const lockMs = lock ? Date.parse(lock) : null;
    const locked = pool.lineupLocks[tid] === true || (lockMs !== null && lockMs <= now);
    const fee = pool.entryFees?.[tid] ?? 0;
    const pot = info?.pot ?? 0;
    const passShare = info?.passShare ?? 0;
    const payouts = pool.payouts[tid] ?? null;
    const withPicks = new Set(rosterRows.filter((r) => r.tournament_id === tid && r.season === shownSeason).map((r) => r.user_id));
    const payments = pool.entryPayments?.[tid] ?? {};
    const entrants = info?.entrants ?? [];
    // The commissioner collects the fees, so their own entry counts in the pot but never owes anything.
    const owing = entrants.filter((id) => id !== commissioner?.id);
    const unpaid = owing.filter((id) => !payments[id]);
    const paidOut = sent[tid] ?? [];
    const archive = archives.find((a) => a.tournament_id === tid && a.season === shownSeason);
    const name = `${eventName(tid, true)} ${shownSeason}`;
    if (status === 'played' && fee > 0) {
      if (!payouts && entrants.length) {
        checks.push(`${name}: no payout amounts (no payout plan and no exact amounts, or the pot after the season-pass share is too small to pay anyone).`);
      }
      if (info?.manual && payouts && payouts.first + payouts.second + payouts.third > Math.max(0, pot - passShare)) {
        checks.push(`${name}: the exact amounts typed in add up to $${payouts.first + payouts.second + payouts.third}, more than the $${Math.max(0, pot - passShare)} in the pot after the season-pass share (Commish → "Payouts").`);
      }
      if (locked && unpaid.length) {
        checks.push(`${name}: ${unpaid.length} of ${owing.length} entries that owe a fee aren't marked paid in the Entry Fee Tracker (the commissioner's own entry doesn't owe one).`);
      }
      if (archive && payouts && paidOut.length === 0) {
        checks.push(`${name} has final results but no winners are marked paid (Standings → that tournament's tab → "Pay Winners").`);
      }
    }
    return {
      tournament: tid,
      name,
      // 'played', 'skipped' (the commissioner isn't playing it) or 'before_start' (the league began after it locked).
      leagueStatus: status,
      lockAtUtc: lock,
      picksOpen: pool.picksOpen[tid] ?? false,
      locked,
      entryFee: fee,
      membersWithPicks: withPicks.size,
      membersWithoutPicks: members.filter((m) => !withPicks.has(m.id)).map((m) => m.display_name),
      // pot = entry fee × members with picks in (the commissioner included), paid or not. The season-pass share comes out first,
      // then the payouts are worked out from what's left.
      pot,
      seasonPassShare: passShare,
      potAfterPass: Math.max(0, pot - passShare),
      payoutsFrom: info?.manual ? 'exact amounts the commissioner typed in' : pool.payoutPlan ? 'the payout plan' : 'none set',
      payouts,
      entryFees: fee > 0
        ? {
          confirmedPaid: names(entrants.filter((id) => payments[id] === 'confirmed')),
          saysPaid: names(entrants.filter((id) => payments[id] === 'reported')),
          notMarked: names(unpaid),
          commissionerEntered: commissioner ? entrants.includes(commissioner.id) : false,
        }
        : null,
      winnersPaid: paidOut.map((p) => ({ place: p.place, to: p.userId ? nameOf.get(p.userId) ?? '(left the league)' : null, amount: p.amount, at: p.sentAt })),
      winnerScore: pool.winnerScores[tid] ?? null,
      finalResults: archive
        ? archive.standings.slice(0, 5).map((s) => ({ place: s.place, name: s.name, points: s.points, tieBreak: s.tieBreak ?? null }))
        : null,
    };
  });
  // Passes spent on this league: where each was bought (the iPhone app through Apple, or the
  // website by card through Stripe) and what it did.
  const passRows = await db()<{ product_id: string; store: string | null; action: string | null; season: number | null; redeemed_at: Date; purchased_at: Date | null; paid_cents: number | null; is_sandbox: boolean }[]>`
    select product_id, store, action, season, redeemed_at, purchased_at, paid_cents, is_sandbox from league_purchases
    where league_id = ${leagueId} and redeemed_at is not null order by redeemed_at
  `;
  // Website (Stripe) passes: refundable in full within 14 days of buying if no tournament's picks have
  // locked for this league since the pass was applied (Terms → "Refunds"; guide §10). App Store passes: Apple's call.
  const REFUND_DAYS = 14;
  const refundNote = (r: (typeof passRows)[number]) => {
    if (r.store !== 'stripe') return 'App Store purchase: refunds are requested from Apple';
    const bought = (r.purchased_at ?? r.redeemed_at).getTime();
    const until = bought + REFUND_DAYS * 86_400_000;
    if (now > until) return `no: more than ${REFUND_DAYS} days since it was bought (window ended ${new Date(until).toISOString().slice(0, 10)})`;
    const played = tournaments.find((t) => t.leagueStatus === 'played' && t.lockAtUtc && Date.parse(t.lockAtUtc) > r.redeemed_at.getTime() && Date.parse(t.lockAtUtc) <= now);
    if (played) return `no: ${played.name} picks locked after the pass was applied`;
    return `yes, full refund if asked by ${new Date(until).toISOString().slice(0, 10)} and before the next tournament's picks lock (only Clayton refunds, in Stripe)`;
  };
  const seasonPool = pool.seasonPools?.[season];
  return {
    name: league.name,
    createdAt: league.created_at.toISOString(),
    commissioner: commissioner ? { name: commissioner.display_name, hasVenmo: !!commissioner.venmo } : null,
    // Members the commissioner gave the commissioner tools (not the league itself; see §15).
    plan: founder ? 'Free for life' : `Up to ${league.member_limit ?? '?'} members`,
    passPaidForSeason: founder ? null : league.paid_season,
    passExpired: expired,
    members: members.length,
    memberLimit: founder ? null : league.member_limit,
    // This season's pass cost and the planned payback from each tournament the league plays.
    seasonPassPayback: pool.passPayback ?? null,
    passPurchases: passRows.map((r) => ({
      pass: r.product_id,
      boughtIn: r.store === 'stripe' ? 'website (card payment through Stripe)' : 'iPhone app (Apple)',
      usedTo: r.action,
      season: r.season,
      at: r.redeemed_at.toISOString(),
      ...(r.paid_cents !== null ? { charged: `$${(r.paid_cents / 100).toFixed(2)}` } : {}),
      ...(r.is_sandbox ? { test: true } : {}),
      refund: refundNote(r),
    })),
    venmo: venmoOn ? "on (entry fees go to the commissioner's Venmo)" : 'off',
    paymentNote: venmoOn ? null : pool.paymentNote ?? null,
    payoutPlan: describePlanForSupport(pool.payoutPlan),
    seasonPool: seasonPool === undefined
      ? 'not decided yet'
      : seasonPool.enabled
        ? { buyIn: seasonPool.fee, payoutPlan: describePlanForSupport(seasonPool.plan) }
        : 'no season pool this season',
    tournamentsPlayedThisSeason: TOURNAMENT_IDS.filter((tid) => !isExcluded(pool.seasonEvents, tid, season)),
    tournaments,
    recentAnnouncements: announcements.map((a) => ({ title: a.title, sentAt: a.sent_at.toISOString(), seenBy: `${a.seen} of ${a.recipients.length}` })),
    // Texts from Golf Majors Pool (Message Your Pool → "Send texts for me"; see §15.13).
    texts: smsReport,
    memberList: members.map((m) => ({
      name: m.display_name,
      role: m.role,
      joinedAt: m.joined_at?.toISOString() ?? null,
      hasVenmo: !!m.venmo,
      hasMobileNumber: !!(m.phone || m.league_phone),
      emailVerified: m.email_verified_at !== null,
    })),
    checks,
  };
}
