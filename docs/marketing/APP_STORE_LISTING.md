# App Store listing: text to paste into App Store Connect

Everything here is public listing text, so it's fine in this public repo. Character limits are
Apple's. Keep tournament names (Masters, PGA, U.S. Open, The Open, The Players) **out of the name,
subtitle and keywords**: Apple can reject listings that use other companies' trademarks.

Where: App Store Connect → the app → **Distribution**. Create the new version first (blue **+** next to
**iOS App**): the Name stays locked until there is one. Name and Subtitle are under **App Information**;
Keywords, Promotional Text, Description, What's New and screenshots are on the version page. All of it
goes live when Apple approves that version (Promotional Text alone can change any time).

## Name (30 max)

```
Golf Majors Pool: Fantasy Golf
```

Words in the name count most for search. "Golf", "Pool" and "Fantasy Golf" are what people type.

## Subtitle (30 max)

```
Live Scores, Picks & Payouts
```

The subtitle shows under the name in search and counts for search. It adds words the name doesn't
have (live, scores, picks, payouts) instead of repeating "golf" and "pool", and says what sets the app
apart. Friendlier option: `Run Your Pool, Live Every Shot`.

## Keywords (100 max, commas, no spaces)

```
league,pickem,salary,cap,draft,tournament,leaderboard,commissioner,group,dfs,office,friends,contest
```

Apple puts the name, subtitle and keywords in one pool and matches any combination, so "golf pool",
"fantasy golf picks" and "golf office pool" all match already. Don't repeat words from the name or
subtitle (golf, majors, pool, fantasy, live, scores, picks, payouts), don't add plurals or phrases, and
no tournament names. `dfs` = daily fantasy sports (salary-cap picks per event, like this app).

## Promotional text (170 max, changes any time without review)

```
Picks open before every major. Start a free-to-join pool, invite your group with one link, and watch live standings and payouts move with every shot.
```

Change it before each event, for example: `The next major is almost here. Start your pool in 2 minutes and invite your group with one link.`

## Description (4,000 max)

```
The easiest way to run a golf pool with your friends, family or office.

Each member picks 6 golfers under a salary cap for golf's biggest tournaments. Every birdie, bonus and finishing position earns points, and the standings update live, shot by shot, all week long.

LIVE EVERY SHOT
• Live league standings with points, holes remaining and tiebreakers
• The full tournament leaderboard built in, showing how many in your pool picked each golfer
• Tap any member to see their team, each golfer's live points and where they stand
• Hole-by-hole scorecards for every round
• A points breakdown for every golfer: birdies, bonuses and finish
• Player info for every golfer in the field: bio, stats and career results

PICK YOUR TEAM
• Real fields and salaries for every event
• Pick 6 golfers under the cap, plus a tiebreaker guess
• Simple, clear scoring: every stroke, streak and finish counts

BUILT FOR COMMISSIONERS
• Create a league in minutes and invite everyone with one link or code
• Set an entry fee and a payout plan once, and every pot splits itself
• Entry Fee Tracker shows who has paid; members can pay you on Venmo in one tap
• Ready-to-send group texts with the lock time, fee and link
• Announcements and reminders so nobody misses the pick deadline
• Season standings and a Hall of Champions across every event

HOW IT WORKS
1. A commissioner creates a league and shares the invite link.
2. Members join free and make their picks before the tournament starts.
3. Everyone follows the live standings until a champion is crowned.

PRICING
Joining a league is free. A commissioner buys a one-time season pass for their league (priced by league size); it never renews automatically, and the app can pay it back to the commissioner from the league's pots.

Golf Majors Pool never holds or sends prize money. Members pay the commissioner directly.

Golf Majors Pool is an independent app. It is not affiliated with, endorsed by or sponsored by the PGA TOUR, Augusta National Golf Club, the PGA of America, the USGA, The R&A or any tournament, player or broadcaster.

Questions? support@golfmajorspool.com
```

## What's New (4,000 max, for the next version)

```
• Invite links now open the app and take friends straight to joining your league
• Shorter, cleaner texts to your pool from Message Your Pool
• Helpful tips for the standings, the leaderboard and every pop-up
• A sharper header logo and a fresh look for player stats and stat leaderboards
• Change your sign-in email in Settings, and first and last names for every member
• Lots of small fixes and polish
```

## Other fields

- **Primary category:** Sports. **Secondary:** Entertainment.
- **Support URL:** `https://golfmajorspool.com` (or a page with the support email).
- **Marketing URL:** `https://golfmajorspool.com`.
- **In-App Events** (free cards that show in search): make one titled "Start your 2027 golf pool"
  about two weeks before each big event (mid-March, early April, May, June, July).
- **Ratings:** the app asks for a rating (Apple's own prompt) a few seconds after you see the final
  results of a tournament you played, at most once per 60 days. It's in the code but only works
  from the next App Store build (it adds a native plugin, which Capgo updates can't deliver).
- **Smart App Banner:** golfmajorspool.com shows "Get the app" to iPhone visitors in Safari (live now).

## Screenshots

The 10 iPhone 6.9" screenshots (1290×2796) are made by `scripts/store-shots/` (see its README). Upload
them in order: the first three show in search results.

| # | Headline | Subtitle | Screen |
|---|---|---|---|
| 1 | Your golf pool, live every shot | Standings and payouts move with the leaders | League standings |
| 2 | The full leaderboard, built in | See how many in your pool picked each golfer | Tournament leaderboard |
| 3 | Run your league in minutes | Payouts, fees, invites and reminders built in | Commish screen |
| 4 | Tap anyone to see their team | Every golfer, salary and live point total | Roster pop-up |
| 5 | Hole-by-hole scorecards | Every birdie and bogey as it happens | Scorecard pop-up |
| 6 | Know where every point comes from | Birdies, bonuses and finish, broken down | Points breakdown |
| 7 | Bios, stats and career results | For every golfer in the field | Player info pop-up |
| 8 | Simple scoring, every shot counts | Birdies, bonuses and finishing position | Scoring System (Details) |
| 9 | Pick 6 under the salary cap | Real fields and salaries for every event | Your Roster (pick list) |
| 10 | Payouts worked out for you | Set your plan once, every pot splits itself | Payout Plan pop-up |
