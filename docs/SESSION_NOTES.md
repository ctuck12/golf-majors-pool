# Session handoff notes

Read this at the start of a new Claude Code session. It carries over how the owner likes to work and
what recent sessions changed. The repo is public, so no emails, passwords, keys or customer details
go in here. Update it at the end of a long session.

## How we work

- Work on a feature branch. **Create the branch before committing.** After a merge you're on `main`,
  so make a new branch first.
- Test, lint the changed files, commit, and push the branch. Don't open PRs unless asked.
- Merge to `main` **only when the owner says "Merge"**. "Make sure everything gets merged" also means merge.
- Before merging, lint the changed files with `npx eslint <files>` and run `npx tsc --noEmit -p .`.
  CI fails on lint errors; warnings are fine.
- Merge with a `--no-ff` merge commit made in a worktree from `origin/main`:
  ```
  br=<branch>; git fetch -q origin main $br
  git worktree add -q /tmp/mw origin/main && cd /tmp/mw
  git merge -q --no-ff origin/$br -m "Merge $br: <summary>"   # plus the commit trailers
  ln -s <repo>/node_modules node_modules && npx tsc --noEmit -p . && npx eslint app | grep problems
  rm -f node_modules; git push -q origin HEAD:main
  cd <repo> && git worktree remove --force /tmp/mw && git checkout -q main && git pull -q
  ```
- After a merge, wait about 7 minutes, then check CI with
  `gh api repos/ctuck12/golf-majors-pool/commits/<sha>/check-runs --jq '.check_runs[]|[.name,.status,.conclusion]|@tsv'`.
  Expect `upload` and `checks` to be success. Then tell the owner:
  - the website deploys through Vercel's Git integration;
  - the iOS app updates through Capgo (that's the `upload` check).
- Foreground `sleep` is blocked. Wait with `python3 -c "import time;time.sleep(115)"`; each call has a
  120s limit.
- GitHub works only through `gh api` (REST). `gh pr` and other porcelain commands fail.
- No model names in commits, PRs or code.
- The owner talks in plain language and sends screenshots. Make UI tweaks (size, position, wording)
  in small steps and show a screenshot back when you can.

## Rules that stay in force

- `CLAUDE.md` rules: keep `docs/support/SUPPORT_GUIDE.md` current with Q&A pairs. Update
  `docs/support/AGENT.md` for support API changes. Put league settings in `supportLeagueReport` and
  guide §15. When a help-shot screen changes, re-run the help shots or mark the row *(out of date)*.
- Founder league id is `golf-majors-pool`. `FOUNDER_LOOK = false` (see `docs/FOUNDER_LOOK.md`).
- One commissioner per league. Co-commissioners are gone, so the app says "commissioner" (singular)
  everywhere.
- Support or escalation emails never name the owner personally.
- Never repeat the App Store reviewer demo password anywhere.

## Recently shipped (Dec 2026)

- **Landing "Everything, live" panel** (`app/landing-page.tsx`, FEATURES): six silent recordings of the
  real app (`public/landing/live/*.mp4` + `.jpg` posters, 600×1300) in a real-iPhone frame: Pick your
  roster (through Submit & pay and "Now opening Venmo", recorded from a member's login because Venmo
  doesn't open for the commissioner), Live pool standings, Your roster (ends with Josh Patel's roster open,
  so it flows seamlessly into) How every point was scored (+ Bonus Points and Points System), Live
  leaderboard (ends on a golfer's ⓘ profile), Final results (medals, Pay Winners). Clicking an item keeps
  the progress bar and the auto-cycle. Recorded at 430×932 with an injected 9:41 status bar and tap
  pointer; player stats route-faked. Local demo DB only: Wyndham Clark swapped onto Josh Patel's US Open
  roster; member Mike Dalton has venmo_declined=false.
- **Landing How it works / Your league, your rules**: plain steps with real app screens
  (`public/landing/how-*.jpg`) and a settings list beside the Entry Fees screen (`rules-fees.jpg`), replacing
  the icon cards that looked AI-made. Hero has only the App Store badge and a "Coming soon to Google Play" badge.
- **iPhone app sign-in** uses the website's AuthScreen (no Home button in the app); phones get a
  "What you get" card.
- **Promo video v4** (`public/videos/promo.mp4`, 1:45): energetic narration, opening of tournament
  row + "GOLF'S BIGGEST TOURNAMENTS", then "EVERY SHOT.", then "YOUR WHOLE GROUP.", then the logo; real-iPhone
  phones; end card with App Store + "Coming soon to Google Play" + web. The build files (scene page,
  timeline, voice lines) lived in the session scratchpad and are not in the repo.
- **Sign-up screen**: no App Store link; Terms/Privacy/Help and Powered by sit near the bottom.

- **Change sign-in email** (Settings → Email):
  - The user types a new email and taps Send code, then answers an "Is this email right?" popup.
  - A 6-digit code goes to the new address and is entered in six boxes (`app/code-boxes.tsx`). The
    code lasts 30 minutes, allows 5 tries, and can be resent once a minute.
  - Then an "Email updated" screen appears. This device stays signed in, other devices are signed
    out, and a notice goes to the old address.
  - No password is needed.
  - Code: `app/api/account/email/route.ts`, `requestEmailChange`/`confirmEmailChange` in
    `app/lib/pool-store.ts`, and `EmailForm` in `app/league-panel.tsx`.
- **First and last name** replace "Display name" when signing up, in Settings → Name, in My Entry
  rename, and in the commissioner's Member Management (edit and Add member). They're joined into the
  display name on the client.
- "Commissioners" became "commissioner" across the app and the privacy page.
- The **PGA pill and seal** were removed from the player info, scorecard, previous rounds, breakdown
  and cut-scorecard popups. The PGA tag still shows on the leaderboard and the pick list.
- **Pick sheet**: tournament art sits to the right of the search box on phones (`PickSheetSearchArt`
  in `app/pool-data.tsx`; per-tournament sizes are in `v`). The heading reads "Players Championship"
  (no "The").
- The account menu header shows **COMMISSIONER** above the name for commissioners.
- Tournament tab names are slightly bigger (`TournamentTabName` in `app/page.tsx`).

- **Texting through Twilio** (merged Dec 20, 2026): members tick "Text me league reminders" (sign-up,
  add-your-mobile step, Settings → Mobile number); commissioners get "Send texts for me" in Message Your
  Pool. Off until `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_MESSAGING_SERVICE_SID` are set in Vercel
  (add them only after Twilio approves the toll-free number). STOP/START webhook: `/api/sms/inbound`.
  Guide §15.13. Twilio setup (Dec 20): one Twilio account, business profile approved; toll-free number
  888-807-9341 in Messaging Service "Golf Majors Pool" (webhook set, Advanced Opt-Out on, branded
  STOP/START/HELP replies). RoundLink uses the same account with its own number and Messaging Service.
  **Toll-Free Verification submitted Dec 20, 2026 for both numbers (In Review).** Golf Majors Pool:
  Account Notifications, web-form opt-in, proof page `public/sms-opt-in.html` (sign-up, Settings and the
  one-tap card `SmsPrompt` in `app/sms-opt-in.tsx`, shown while picks are open). RoundLink (888-755-5423):
  proof page `client/public/sms-opt-in.html` in that repo. Both list tuckerappstudio.com as the business
  website. Both Messaging Services' HELP replies match the registered text. **Next:** when Twilio approves a number, add the three Vercel env vars to that app and redeploy. If rejected, read
  the reason in Twilio and fix the registration rather than changing the app's opt-in.
  **Jan 1, 2027:** both numbers were rejected ("End Business Details Must Be Accurate and Complete"; RoundLink's
  second try: "DBA Name Must Be Accurately Provided"). Both resubmitted with: legal name Tucker App Studio LLC (matches
  IRS CP575G and the Texas filing; address as on the IRS letter), a first sentence tying the app to the LLC, formation
  and EIN dates in Additional information (LLC is new, so databases may not list it), opt-in keyword START only.
  RoundLink went in with DBA "RoundLink"; Golf Majors Pool went in WITHOUT a DBA (if it bounces for DBA, add
  "Golf Majors Pool" and resubmit). Texas Assumed Name Certificates (Form 503) for both names were filed Jan 1
  through SOSPortal (one already filed, one pending the Jan 4 reopening).

## Branches not to merge

- `co-commish-money`: superseded by the one-commissioner change. **Never merge it.**
- Older leftover branches such as `reset-close`, `tab-name-fonts`, the June/July probes and
  `backup/*`: leave them alone unless the owner asks.

## Still open

- **App Store 1.1 (build 3) was approved Dec 20, 2026** (new name/subtitle/keywords, phone + iPad
  screenshots, the native `@capacitor-community/in-app-review` plugin). Phone updates ship on their own
  again: the App update workflow runs after Checks pass on main (its automatic runs succeeded from
  Dec 20). No more manual `native_build_installed` runs needed unless a future change adds a plugin.
- Rating prompt, Smart App Banner and iPad screenshots are done (see `docs/marketing/APP_STORE_LISTING.md`).
- Once the new in-app purchase sizes buy fine, remind the owner to take the old 6/12/25 IAPs
  **off sale** in App Store Connect. They should not be deleted.

- **Website league passes by card (Stripe), branch `claude/web-create-league`** (Dec 22): "Create a
  league", Upgrade and Renew on the website open Stripe Checkout; the iPhone app keeps Apple. Payments
  land in `league_purchases` (id `stripe:<checkout id>`, store `stripe`, `paid_cents`), so payback,
  unused passes and support tools work unchanged. To switch on: Stripe account → Vercel env
  `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` (webhook to `/api/stripe/webhook` for
  `checkout.session.completed` and `checkout.session.async_payment_succeeded`). Without the key the
  website shows the old "bought in the iPhone app" note. No Stripe promo codes (payback assumes full price).
  Local test: `STRIPE_API_BASE` points at a stand-in server.
- **Website redesign (built Dec 2026):** front page `app/landing-page.tsx`; website sign-in /
  create-account screen `app/auth-screen.tsx` (wraps the page's usual form; the iPhone app keeps its old
  card); "You're in" join-or-start screen (`LeagueGate` in `app/league-panel.tsx`); full-screen
  3-step "Create a league" (`app/create-league-flow.tsx`, used by `PaywallModal` for mode 'create' in the
  app and on the web; upgrade/renew keep the pop-up). Stripe's return URL carries `pass_kind` so a new
  league gets the invite screen (`LeagueReady`). Mockups: canvas artifact "Golf Majors Pool: website and
  sign-up mockups".
## Local testing tips (cloud container)

- Start Postgres (port 5433) and Redis (port 6380) with the services script kept in the session
  scratchpad. If it's gone, start them by hand.
- Run a dev server on a spare port with its own database and Redis db number.
  - Use `FAKE_NOW=<iso date>` with a fake-date preload to show a tournament week.
  - Set `RESEND_API_KEY=test` and add a preload that captures outgoing mail to a log file.
- Demo league `demo-video` in the store-shots DB: `scripts/store-shots/live-uso.mts` turns the
  final US Open into live round 2 (`restore` puts final back). Demo members have Venmo names set locally.
- After killing dev servers, delete `.next/dev`. Stale route types break `tsc`.
- Take screenshots with Playwright, which is pre-installed: `require('playwright')`.
