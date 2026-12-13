# Load test (hammer test) — December 2026

How it was run: a production build (`next build` + `next start`) on one 4-core machine with
Postgres and Redis on the same machine, so one Node process stands in for **one** Vercel function
instance. Vercel adds instances as traffic grows, and its edge cache answers repeat requests for
cached routes, so real capacity is a multiple of these numbers. The test database was loaded with
3,000 leagues, 60,000 users and 600,000 rosters to find slow queries. Tool: autocannon
(`scripts/load-test.cjs`); never run it against production.

## Results (one instance)

| Endpoint | Before | After | Notes |
|---|---|---|---|
| `/api/leaderboard` (full field), 200 at once | 140 req/s, p50 1.3s | 690 req/s, p50 0.19s | 5-second reuse + one build at a time per instance |
| `/api/leaderboard`, 1,000 at once | 140 req/s | 900 req/s, p50 0.63s | |
| `/api/leaderboard` (other tournament), 200 at once | 230 req/s | 880 req/s, p50 0.12s | |
| `/api/auth/session` (60,000 different users), 100 at once | 250 req/s, p50 0.37s | same | ~10 queries, about 4ms of database time each; no slow queries at 60k users |
| `/api/salary-overrides`, 200 at once | 300 req/s | 380 req/s | now also edge-cached for 15s |

At 1,000 simultaneous connections a single instance queues (as expected); on Vercel that is when
more instances start.

## What protects the app under a crowd

- **Edge cache:** the leaderboard (25s) and the pick-list salaries (15s) are the same for everyone,
  so Vercel's edge serves repeats without touching the server. Checked on production: the edge
  serves a cached copy even when the app asks for a fresh one.
- **Per-instance reuse:** leaderboard responses are reused for 5 seconds and identical requests
  wait for one build; the uploaded-player list is read from Redis at most every 5 seconds.
- **Live scores:** ESPN is read once a minute by one cron job, never by users' requests, so 10 or
  100,000 viewers cost ESPN the same one request a minute.
- **Database:** per user, the app asks for league data once a minute while it's open and in front
  (paused in the background). Postgres uses Supabase's transaction pooler, 5 connections per
  instance. The only missing index found (`league_purchases.league_id`) was added.
- **Upstream outages:** the live scoreboard fetch gives up after 15s (the next minute retries);
  ESPN searches after 8s; a failed country-flag refresh waits 5 minutes before retrying instead of
  retrying on every request.

## Score refresh and Postgres

Live scores never touch Postgres: the cron reads ESPN once a minute and writes Redis, and the
leaderboard reads Redis (behind the edge cache). The same cron also runs notification checks that do
read Postgres across all leagues, so those are limited regardless of how often scores refresh:
- lineup auto-lock: at the lock, then at most every 10 minutes (was every run, all season);
- evening-before reminders: only in the 48 hours before a lock, at most every 5 minutes;
- 2-hour warning, final results, new solo leader: skipped once already sent;
- in/out-of-the-money alerts: at most every 2 minutes per tournament.

## Rough capacity

Session refreshes are the main per-user cost: 10,000 people with the app open during a round is about
170 requests a second, roughly 0.7 of a database core. If the app ever grows far past that, the next
steps are a bigger Supabase compute tier and, if needed, a short per-league cache of the league data.
