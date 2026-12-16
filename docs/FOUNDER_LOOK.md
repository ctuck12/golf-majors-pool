# Founder league look (switched off)

Since Dec 2026 the founder league (`golf-majors-pool`, "Golf Majors Pool") looks exactly like every
other league. The only things that still set it apart are money rules, which live on the server and
don't depend on the look:

- free for life (`leagues.plan = 'founder'`): no season pass to buy or renew, no member limit;
- no season pass is ever paid back from its pots (`loadPool` skips pass rows when `plan = 'founder'`).

## How to bring the founder look back

1. In `app/pool-data.tsx`, set `export const FOUNDER_LOOK = true;`.
2. That's it. Every founder-only visual reads `isFounderPool` (`app/pool-page-state.tsx`), which is
   `FOUNDER_LOOK && inFounderLeague && !(isAppAdmin && standardLook)`, and `FounderLeagueContext`
   (set from it in `app/page.tsx`). So the one switch brings back all of them: the full PLAYERS / OPEN
   tab logos, the navy pop-up headers, the "Admin" tab name, the founder trophy header, the contact
   card, the founder Masters emblem, and so on.
3. The app admin's "See it as other leagues do" switch (top of the founder league's Commish/Admin tab,
   `app/screens/commissioner-screen.tsx`) also comes back with the same constant: it's shown only when
   `FOUNDER_LOOK` is true. It's saved per device (`localStorage` key `gmp-standard-look`).
4. Update `docs/support/SUPPORT_GUIDE.md` §6 (the "founder league looks like every other league"
   bullet) to say the founder look is back, and run `npx tsc --noEmit -p .` and `npx eslint` on the
   changed files before merging.

**Not coming back with it (removed for good, Dec 2026):** the gold PGA seal that sat next to PGA club
professionals' names in the founder league's pop-ups (player info, scorecard, previous rounds,
golfer breakdown, missed-cut scorecard). The owner asked for it gone. Club pros keep the PGA pill on
the PGA leaderboard and pick list in every league.

The code for the founder look was left in place (not deleted) so this stays a one-line change. The
commit that switched it off is on main as "Founder league uses the standard look; one commissioner per
league" (Dec 2026); `git log --grep "FOUNDER_LOOK"` finds it.
