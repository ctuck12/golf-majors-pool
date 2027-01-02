# Golf Majors Pool — Support Guide
<!-- guide-synced-through: efda26c 2027-01-02 -->

This is the playbook the support agent reads before drafting any reply. It describes what the app
actually does today. **When the app changes, update this file in the same change.** A nightly sync
(`GUIDE_SYNC.md`) catches anything missed; the marker above is the last commit it checked.

Support inbox: hello@, help@ and support@golfmajorspool.com all arrive in Clayton's Gmail. Replies go out
from the address the customer wrote to, with that address's Golf Majors Pool signature (added
automatically — never write a signature or sign-off name in the reply).

---

## 1. How the agent works

The step-by-step run instructions are in `docs/support/AGENT.md`. In short: the agent answers
on its own when this guide covers the question, fixes the few things it safely can (§17), and hands
everything in §4 to Clayton.

## 2. Categories

| Category | Examples |
|---|---|
| Account | can't sign in, sign-in paused, reset password, verification code, change email/phone, delete account |
| Joining | join code doesn't work, league full, pass expired, can't find league, switch leagues, leave |
| Picks | how picks work, deadline, edit picks, missed deadline, withdrawn golfer, tiebreaker |
| Scoring | points look wrong, tiebreaks, leaderboard not updating, round leader bonus |
| Payments | entry fees, Venmo, "I don't use Venmo", who holds the money, paying winners |
| Season pass | buying, price, upgrade, promo code, refund, "unused pass" |
| App | download, Android, notifications, app not updating, crash |
| Commissioner | running a league, transferring commissioner, invites, payouts, season pool, messaging |
| Reports | Season Standings, Hall of Champions, Past Results, pick history |
| Feedback | feature requests, praise, complaints |
| Spam | sales pitches, SEO offers, unrelated — label only, no draft |

## 3. Tone

- Friendly, short, plain English. Golf buddies, not a bank. 3–6 sentences is usually right.
- Answer the actual question first, then any steps as a short numbered list.
- Use the app's real button names in quotes ("Join a league", "Forgot password?").
- Thank people for bug reports and feature ideas; never promise a date for a fix or feature.
- Write as "we" — the Golf Majors Pool team. End with a short closing line ("Hope that helps!") and
  no name; the signature is added automatically.
- Start with "Hi <first name>," when the customer's name is clear, otherwise "Hi there,".
- Several questions in one email: answer each one, in the order asked, with a short bold lead-in
  ("<b>Your picks:</b> …") so nothing gets lost.

## 4. Always escalate to Clayton (never auto-send)

- Refunds only when the customer is angry, claims fraud or an unauthorized charge, or paid some way
  other than the App Store. Ordinary App Store refund requests get the Apple answer in §10. **Every refund of a
  pass paid by card on the website (Stripe) goes to Clayton**: only he can refund those (check the
  14-day rule in §10 first and say in the escalation whether it's met).
- Money disputes between members or with a commissioner (the app never holds money — see §9).
- Account deletion, an email change, a commissioner hand-over or applying a pass asked by someone
  who isn't a verified sender, or refused by the agent's action twice (§17).
- An email change when they can no longer get into the old inbox (the confirm link goes there).
- A league whose commissioner is missing or not answering, when a member wants the role.
- Requests to move picks, scores, standings, payouts or entry-fee marks on someone's say-so (the
  commissioner or Clayton decides; see AGENT.md "What the agent never does").
- A season pass that still didn't apply after "Use" and the agent's purchase check (§10, §17).
- Anything that looks suspicious (pressure, a story that doesn't match the lookup, asks to send a
  link somewhere else).
- Anything legal, privacy/data requests, press, partnerships, or threats.
- Scoring that looks genuinely wrong for a live tournament (possible data issue).
- Anyone angry, or a third email in the same thread without resolution.
- A sign-in pause that support already lifted twice in 24 hours (the action refuses a third time).
- Anything this guide doesn't cover.

**What the customer gets when it's escalated** (sent by the Gmail script `docs/support/gmail-escalation.gs`,
from the address they wrote to; the agent doesn't write these):
- These emails never name Clayton; neither should the agent. Say "our team" or "the app's designer and
  lead developer".
- **Right away:** thanks, an apology for the trouble, and that support couldn't fully diagnose or fix
  it, so it went to the app's designer and lead developer, who will reach out **within the
  hour** (8am–8pm Central) or **first thing in the morning** (overnight), with a fix or to say it's
  resolved, and with next steps if it isn't. For a **request** (a club or sales question, press,
  something only Clayton can grant; label **Support/Request**) it's a thank-you instead: "we've passed
  your message along… he'll get back to you personally within the hour". Legal, threats, privacy or
  data requests and anything suspicious (label **Support/No auto-reply**) get no automatic email.
- **Away:** while Clayton is away (the script's AWAY_UNTIL setting), the first email says he's away and
  gives the date he'll reply by, and there's no one-hour follow-up.
- **An hour later**, if Clayton hasn't emailed them (in the thread or a new email): we're still on it, they'll hear back **by the end of the
  day** (late in the day: by tomorrow morning).
- **After that, nothing more** goes to the customer until Clayton emails them himself (Clayton keeps
  getting reminders).
- **After Clayton has replied**, if they write again and he hasn't answered within the hour: one
  "our team has your message" note, with "by the end of the day".
- Clayton gets a reminder email at each of those points and at 5pm for anyone still waiting.
- If they write back after Clayton marked the thread **Support/Resolved**, it goes back to the agent
  like a new email (read Clayton's replies first; escalate again if it needs him).
- It stops when Clayton replies, labels the thread **Support/Resolved**, or hands it back with
  **Support/Agent can answer** (the agent then answers as the team).

**Q:** I got an email saying my issue was escalated. When will I hear back? **A:** The app's designer and
lead developer has it and replies within the hour during the day (8am–8pm Central), or
first thing the next morning (if he's away, the email gives the date). If it takes longer, you'll get
an update an hour later saying when to expect him.
**Q:** I sent a screenshot of the error. Did you get it? **A:** Yes: the agent opens attached
screenshots and PDFs, and on an escalated thread adds them to the notes for the developer.
**Q:** I replied and haven't heard back. **A:** Your reply is with the app's designer and lead developer; you'll hear back by
the end of the day. (Agent: the thread is Clayton's; don't answer it, see AGENT.md "Threads Clayton
owns".)

## 5. Account

**The website's front page:** signed out, golfmajorspool.com (in any browser, phone or computer) opens
a front page that explains the game, the commissioner tools, Venmo, notifications, scoring (the full points table: strokes, bonuses, round leaders, every finishing position down to missed cut −10, the same as the Details tab's Scoring System), league options and the
pass prices, with a narrated promo video of under two minutes (what the app does, not a step-by-step lesson: league setup, Venmo entry fees, golfer research, live scoring, alerts, paying winners) and questions at the bottom. The full step-by-step "How to play" video is in the app, on the Details tab. Its buttons lead to the
sign-in screen (below): **Sign in** (top right), **Create account** (top right) / **Create a free account**, and **Start your league** / **Start a league as commissioner** (these open Create
account; once signed up, the new member starts a league as usual). Under the headline sit the **App Store**
badge and a **Google Play** badge marked "Coming soon" (the Android app isn't out yet, so it doesn't open anything). On a phone the links sit behind the
menu button (three lines, top right) and a bar at the bottom keeps **Get the app** and **Create a free
account** in reach (so the top of the page has no big App Store or Create buttons on a phone; **Sign in**
is top right, and the top shows a shorter line and the app screens right under the headline). The "Everything, live" section plays short silent recordings of the real app on a
phone, one per item, in this order: **Pick your roster** (the pick sheet, a golfer's ⓘ profile with bio, season
stats, season results and record at the event, adding golfers and searching the field, the remaining salary and
average left per spot, the tiebreaker, **Submit roster**, the Confirm Your Roster pop-up, **Submit & pay** and
"Now opening Venmo", the Venmo payment screen with the amount and note filled in and a tap on Pay, then
back on My Entry with the $30 entry pending), **Live pool standings**
(scrolling, the projected cut), **Your roster and everyone else's** (an entry's roster,
a round scorecard, swiping across the holes, Previous Rounds), **How every point was scored** (picks up from that
roster: one golfer's full points breakdown, then a weaker one's, then the Bonus Points pop-up and its
**Points System**), **Live leaderboard** (full field / picked only, searching for a golfer, tapping him to see
who picked him, then a golfer's ⓘ profile and its tabs) and **Final results** (the medals
and "Final Results" once a tournament is final, then the commissioner's Pay Winners, paying each winner on
Venmo). The clips use a demo league. On a computer there is one phone beside the list: each clip
plays once and the next item starts, with a bar showing how far along it is; clicking an item jumps to its
clip (bar included) and the cycle carries on from there. On a phone the items are cards to swipe through, and the card on screen plays its clip. **‹ Home** on the sign-in screen comes back here. Invite links (/?join=CODE) and
password-reset links skip the front page and open the sign-in screen directly. The iPhone app has no
front page: it opens straight to sign-in.

**Q:** Where's the Android app? I see a Google Play button.
**A:** It's coming soon to Google Play, which is why the button says "Coming soon" and doesn't open anything yet. Until then you can play on golfmajorspool.com in any browser on your Android phone: everything works there, including making picks and paying on Venmo.

**Q:** The video on the front page doesn't show me how to make picks.
**A:** That short promo video (under two minutes) is a quick look at what the app does. The full step-by-step "How to play"
video is in the app: open the **Details** tab and tap **Watch the How-To Video**.

**Q:** I went to golfmajorspool.com and don't see where to log in.
**A:** Tap **Sign in** at the top right of the page (on a phone it's next to the menu button). It opens the
sign-in screen, where you can also tap "Forgot password?".

**Q:** Can I start a league from the website?
**A:** Yes. On golfmajorspool.com tap **Start your league** (or **Create a free account**), create your
account and confirm your email, then start your league and pay for its pass by card.

**The app's first screen** (iPhone app, for someone who has never signed in on that phone): the welcome screen:
the flag-circle logo with "GOLF MAJORS POOL" centered under it, "GOLF'S BIGGEST TOURNAMENTS" just above the five
tournament names drifting past in a strip (each with its trophy, the Masters with an azalea), three gold icons side by
side ("Pick six golfers", "Follow every shot live", "Win your league"), and two buttons, **Create account** and **Sign in**, which open those tabs of the sign-in screen. "Free to join. Got a league
code? Create an account." sits under them. On the sign-in screen, "Home" goes back to it. Someone who has signed in on
that phone before, or who opens an invite link, skips it and goes straight to the sign-in screen.

**Q:** I opened the app for the first time. Where do I enter my league code?
**A:** Tap **Create account**; the last box is "League code (optional)". Already have an account? Tap **Sign in**,
then join with the code from the "You're in" screen or the Leagues panel.

**The sign-in screen** (website and iPhone app alike): a navy panel on the left ("Your seat at the majors
is one minute away."; for Sign in, "Welcome back." on a phone or computer that has been signed in before, otherwise
"Sign in to your league.") and the form on the right, with two tabs at the top:
**Create account** and **Sign in**. On a phone it's the same look stacked, and the whole screen fits without
scrolling: the navy header (a larger logo and the headline; on Sign in also "See your standings, make picks, run your
league." and the app's screens with the "You're in the money" notification; on Create account one app screen peeks in
beside the headline), then the white card on its own with its title and the form (on a small phone like the iPhone SE, Create account
drops the card title so the form fits). On a computer only, a line sits under the form:
"Secure sign-in · Free to join · Web and iPhone". Then Terms · Privacy · Help and "Powered by Tucker App
Studio" near the bottom of the screen (there is no App Store button on this screen; the front page has it). Warnings (a missing box, a wrong password) show in a red box
(on a phone, floating near the bottom of the screen) and go away after about 4 seconds, or as soon as they clear
everything they typed.
"‹ Home" goes back to the front page. Invite links say "You're
invited to <league>." The iPhone app shows the same screen without "‹ Home" (the app has no front page),
with the navy header as a rounded card below the clock.

**Q:** It said "Welcome back" but it's my first time. / Why doesn't it say Welcome back?
**A:** The Sign in heading says "Welcome back." only on a phone or computer where someone has signed in before;
otherwise it says "Sign in to your league." Either way, sign in with the email and password you made your account with.

**Q:** Do I have to sign in every time I open the app?
**A:** No. You stay signed in until you tap Sign out. Each time you open the app your sign-in is renewed; it only
ends on its own if the app goes unused for 30 days.

**Q:** The app's sign-in screen looks different since the update. Is that right?
**A:** Yes. The iPhone app now uses the same sign-in and create-account screen as the website: tap **Create
account** or **Sign in** at the top of the form. Your account and password are unchanged.

**After sign-up, with no league yet** (website and app): "You're in, <first name>." with two cards: **Join a
league** (enter the code → "Join league") and **Start a league** (→ **Set up my league**, which opens Create a
league; see §10). "Sign out" is under them.

**Signing up:** "Create account" (the **Create account** tab at the top of the form, on the website and in the app): first and last name, email,
a password of 8+ characters ("Password (8+ characters)"; iPhone can suggest a strong one), and a mobile number (optional: "Mobile number (optional)"). The league code ("League code (optional)"; an invite link fills it in)
can be entered here or later. We email a 6-digit verification code; a new code can be requested once a
minute. Email must be verified before saving picks, joining a league with a code after sign-up (a code
entered on the sign-up form itself works straight away), creating a league, or buying or using a season
pass ("Confirm your email first. Enter the code we emailed you."). By signing up they accept the
Terms and Privacy Policy and confirm they're 18 or older.

**The "Check your email" screen** (after sign-up, or when signing in to an unconfirmed account):
enter the 6-digit code and tap "Verify email". "Resend code" sends a new one (once a minute). The code
is good for 30 minutes and allows 5 wrong tries. "Use a different email" signs out so they can start
over with another address. An account a commissioner created for someone (Member Management → "Add
member") gets its code the first time that person signs in. The welcome popup and tips wait until the
email is confirmed.

**Can't sign in:**
- Check the email address for typos. Passwords are at least 8 characters.
- "Email or password is incorrect." covers both a wrong password and an email with no account. If
  they're sure of the address, it's the password: use "Forgot password?". If they may have signed up
  with another address, ask them to try it.
- After 10 failed attempts in 15 minutes for one email (or 30 from one network), sign-in is paused:
  "Too many sign-in attempts. Wait 15 minutes, or use "Forgot password" to reset it." Waiting 15
  minutes always works. The agent can also lift the pause (§17) if the sender owns the account.
- Sessions last 30 days and renew while you use the app.

**Forgot password:** on the sign-in screen tap "Forgot password?", enter the email, tap "Continue".
We email a 6-digit code and a link, both good for 1 hour. On the "Check your inbox" screen they type
the code and tap "Continue" (or tap the link in the email), then enter a new password (8+ characters)
and tap "Update password"; they're signed in and signed out everywhere else. "Resend email" (after a
short countdown) sends a fresh code — only the newest code works. Check spam/promotions if it doesn't
arrive. We send the same message whether or not the account exists, so if nothing arrives they may
have signed up with a different email ("try another address"). The agent can send the reset email to
the account's own address (§17).

**Changing details (signed in):** tap the person icon in the header to open the account menu. Members
have it at the right end of the tab row; commissioners (in a league they run) have it just above the
divider line at the top right, over the "Commish" tab. Same menu for both; at the top it shows their initials, name and sign-in email, and the commissioner of the league they're viewing also sees a small "COMMISSIONER" label above their name (it follows the league they have open).
- "Leagues" and "Venmo" in the account menu open their own pop-ups; opened from there, each has a
  "‹ Account" button at the top that goes back to the account menu (opened from anywhere else, e.g. the
  Commish hub or Entry Fees, there's no button: close it with ×).
- "Settings" → "Change password" ("Current password", then the new one, 8+ characters, "Save password").
  Saving signs them out on their other devices ("Password updated. Other devices were signed out.").
  Wrong current password: "Your current password is incorrect." Don't know it: sign out and use
  "Forgot password?" on the sign-in screen. "Name" ("First name" and "Last name" boxes, both
  required, then "Save name"; shown together as their name in every league, the same as at sign-up;
  missing one: "Enter your first and last name."), "Email" (the address they sign in with, below), "Mobile number" or
  "Delete account".
- "Venmo" → their Venmo username (only shown when their league uses Venmo).
- "Leagues" → switch, join, leave. Members don't see the league code or an invite button; only the
  commissioner does. A member who wants to invite a friend asks the commissioner for the code or link.
- "Contact us" → opens an email to support with their support reference.
- "Privacy Policy", "Terms of Use" and "Disclaimer" links sit under "Sign out". "Disclaimer" opens the Terms of Use at the statement that the app is not affiliated with or endorsed by the PGA TOUR, Augusta National (the Masters), the PGA of America, the USGA or The R&A (under "Scores and data"). If someone asks whether we're official or connected to a tour or tournament: no, it's an independent app.
  (Until Dec 2026 it was also in small gray text at the bottom of the Details tab; that was removed.)
  - **Q:** "Is this app run by the PGA or the Masters?" **A:** No. Golf Majors Pool is an independent
    app, not affiliated with or endorsed by any tour or tournament. It says so in the Terms of Use
    (Disclaimer link under Sign out).
- Mobile number: optional. Entered at sign-up, or later in account menu → "Settings" → "Mobile number"
  (add, change or "Remove"). Accounts a commissioner added without one see the "Add your mobile number"
  screen once ("Skip for now" stops it). Only their league's commissioner sees it (the screen says "Only your commissioner can see it.").
- **"Text me league reminders"** (texts from Golf Majors Pool itself): a checkbox, off until they tick it,
  under the mobile number at sign-up (shows once a number is typed), on the "Add your mobile number"
  screen, and in "Settings" → "Mobile number" (there the box saves as soon as it's tapped). With it on, the
  app may text them when their commissioner taps "Send texts for me" (picks open / last call, about 2 per
  tournament). Changing or removing the number turns it off. Reply STOP to any text stops them (Settings
  then says "This number replied STOP to our texts. To get them again, reply START to any text from Golf
  Majors Pool."); START turns them back on; HELP gets Twilio's help reply. Only the member can turn this on
  (a number a commissioner typed in never gets these texts). See §12 "Send texts for me" and §15.12.
- **"Get a text when picks open?" card**: while a tournament's picks are open, members who haven't turned
  texts on see this card on the main screen (under "Turn on notifications"). It shows the same wording
  ("By tapping Yes, you agree…", rates, STOP/HELP, Terms · Privacy); members without a number type it in
  the card. "Yes, text me" turns texts on (and saves the number); "Not now" hides it for that tournament,
  and after two "Not now"s it stops asking. Not shown to a number that replied STOP. Remembered per phone/
  browser, so it can show once more on a new device.
  - **Q:** What's this "Get a text when picks open?" box? **A:** An optional reminder text from Golf
    Majors Pool when your league's picks open and before they lock. Tap "Yes, text me" to get them or
    "Not now" to hide it; you can change it anytime in Settings → Mobile number.
  - **Q:** How do I stop the texts? **A:** Reply STOP to any of them, or untick "Text me league
    reminders" in Settings → Mobile number.
  - **Q:** I turned texts on but my commissioner says I didn't get one. **A:** Texts only go out when the
    commissioner taps "Send texts for me", only to members who haven't picked yet, and not to a number that
    replied STOP (reply START to fix that). Texting from the app may also not be switched on yet.
- **Changing the sign-in email (anyone, in the app):** account menu → "Settings" → "Email". It shows the
  address they sign in with now ("Current sign-in email", with a green "Verified" badge). They type the
  new address under "New email" → "Send code" → a pop-up "Is this email
  right?" shows the address to check → "Yes, send code" ("Cancel" to fix it). No password is asked.
  We email a 6-digit code to the **new** address (subject "<code> is your Golf Majors Pool code");
  a "Check your email" screen has six boxes, one per digit (like sign-up); it confirms by itself once
  all six are in (or tap "Confirm new email"). Nothing changes until the code is entered; then an
  "Email updated" screen shows the new address, with "Done". Then: they sign in
  with the new address from now on (same password), it counts as confirmed, this device stays signed
  in, every other device is signed out, and the **old** address gets "Your Golf Majors Pool email was
  changed" (with our support address, in case it wasn't them). The code lasts 30 minutes; "Resend
  code" sends another (once a minute); "Use a different email" starts over. Closing the screen keeps the
  code waiting: reopening "Email" goes straight back to the code box. Errors: "An account with that email already exists." (the new address has its own account,
  maybe they signed up twice; it can't be merged), "That's already your email.", "That code isn't
  right…", "That code has expired. Send a new one.", "Too many tries. Send a new code." (5 wrong
  codes).
  - **Q:** "How do I change the email I log in with?" **A:** Tap the person icon → Settings → Email,
    type the new address, tap Send code, check it in the pop-up and tap Yes, send code, then enter the 6-digit code we email to the
    new address and tap Confirm new email. From then on you sign in with the new address.
  - **Q:** "How do I change my name in the pool?" **A:** Tap the person icon → Settings → Name, fix your
    first and last name, and tap Save name. It changes in every league you're in.
  - **Q:** "I changed my email but never got the code." **A:** Check spam at the **new** address and
    that it's typed right ("Use a different email" to fix it), then tap "Resend code". Your old email still
    works until the code is entered.
  - **Q:** "I got an email saying my email was changed and it wasn't me." → escalate (Clayton checks the
    account), and tell them to reset their password from the sign-in screen if they can still get in.
- **If they ask us to change it instead:** if they write from the address they sign in with, the agent
  can start it (`request-email-change`, §17), but first point them to Settings → Email, which is quicker.
  The emailed way: a link to their **current** address; they open it and tap "Email me the code"; we
  send a 6-digit code to the **new** address; they enter it on the same page and tap "Change my email".
  That way signs them out on **every** device (they sign in again with the new address). The link
  lasts 24 hours, the code 30 minutes. **Can't get into the old inbox any more** → they can still do it
  in the app if they're signed in or know their password (the code goes to the new address); otherwise
  escalate (Clayton checks who they are first).

**Commissioners: where your account things are.** Commissioners have the same person icon and account
menu as members (Leagues, Settings: name, email, password, mobile, delete account; Venmo; Contact us; Sign out;
Privacy/Terms). In a league they run it sits at the top right of the header, just above the divider
line over the "Commish" tab (members have it at the end of the tab row). Other ways to the same things:
- Leagues (switch, join, invite, plan, "Delete league"): also Commish → "Members" → "Invites", or the
  "Leagues" button on the "Viewing league" card.
- Their own Venmo: also Commish → "Entry Fees" (or "Entry Fees & Venmo") → "Add Venmo", or "Change" next
  to their @name.
- Delete account: account menu → "Settings" → "Delete account". Each league they run that has other
  members gets a box there: pick a member under "Make someone else commissioner" → "Make commissioner"
  (the league carries on; a green note confirms it), or tick "Or delete <league> for all N members".
  "Delete forever" stays off until every such league is handed over or ticked. The agent's emailed link
  (§17) never deletes a league with other members.
- Contact us / Sign out: also the buttons at the bottom of the Commish tab.

**Delete account (members):** account menu → "Settings" → "Delete account" → type DELETE → "Delete forever" →
a "Delete your account?" pop-up → "Delete forever". This removes the account and its picks in every
league. A league where they're the only member is deleted with the account (the screen names it). If
they're the only commissioner of a league that has other members, the screen shows a box for that
league: "Make someone else commissioner" (pick a member → "Make commissioner"; a green "<name> is now the
commissioner of <league>." confirms it and the box goes away) and, below, a checkbox "Or delete
<league> for all N members". "Delete forever" stays off until every such league is handed over or
ticked. (Member Management → the member → "Make commissioner" still works too.) The original Golf Majors Pool league and the App Review demo league can't
be deleted this way: there they must hand over the role. (Other "Free for life" leagues can be deleted.)
Once an account is deleted, its email is free: they (or anyone) can create a new account with it
straight away. If they ask us to do it instead and write from the address they sign in with, the agent sends
a confirmation link (`request-account-deletion`, §17): they open it and tap "Delete my account" within
24 hours. The emailed link never deletes a league with other members: the commissioner hands over
first (the agent can send a hand-over link, §12) or deletes the account in the app, where they can
choose to delete the league too.

**Signing out:** every "Sign out" button asks first ("Sign out?" → "Sign out"). Signing out always
lands on the Sign in screen (not Create account).

**Support page:** golfmajorspool.com/support.html (common questions + the support email).

**Commissioner Hub footer buttons:** the "Contact us" and "Sign out" buttons at the bottom of the Commissioner Hub have black words, and their round icons match the main header color of the upcoming/current tournament (the same color as the Hub's card icons). The founder league keeps navy.

**Emails from the app:** the "Contact us" button (members' account menu, and the bottom of the Commissioner Hub)
opens an email with the subject "Golf Majors Pool Help" ending in one line, `Support Reference: GMP-XXXXXX`.
That code is the person's account; AGENT.md explains how to look it up.

**Didn't get the verification code:** check spam/promotions, then tap "Resend code" (once a minute).
The agent can also send a new code to the account's own address (§17).

## 6. Joining a league

- Join by entering the code under account menu → "Leagues" (commissioners: Commish → "Leagues") → "Join a league" (a tile under "More
  leagues", "Have a code?") → "Join league", or by opening the invite link the commissioner sent
  (`golfmajorspool.com/download?join=CODE&league=<league name>`). New users can enter the code while creating their account.
- **The invite link** ("Share invite" in the Leagues panel), wherever it's sent (Messages, email…):
  - iPhone **with the app**: opens the app. Signed out → the sign-in screen headed "You're invited to
    <league>." with the **Create account** and **Sign in** tabs (Create account has the League code filled in). Signed in (right away, or once
    they sign in) → the Leagues panel opens on "Join a league" with "You're invited to <league>. Tap Join
    league to join." and the code filled in; they tap **"Join league"**.
  - iPhone **without the app**: goes to the App Store. A new install can't carry the link through, so
    after installing they open the app, create an account and type the League Code from the message.
  - Computer / Android: the website's sign-in screen, headed "You're invited to <league>.", with the
    **Create account** and **Sign in** tabs and the code filled in (or sign in, then the Leagues panel opens on Join as above).
  - The invite is remembered for 24 hours (so it survives signing up, the email code, or closing the app),
    until they join or close the Leagues panel. Links sent before Dec 2026 have no league name; they still
    fill in the code. Some email apps (e.g. Gmail) open links in their own browser, which goes to the App
    Store instead of the app; opening the link from Safari or Apple Mail, or typing the code, works.
  - Code: `app/app-links.tsx` (reads the link), `inviteLinkFor` in `app/league-panel.tsx`, `app/download/route.ts`.
- **"You're already in <league>."** — they joined with the code of a league they're already in (often
  the invite link opened again). Nothing changes. If it isn't the league they're viewing, a **"Go to
  <league>"** button switches to it; otherwise it adds "It's the league you're viewing now." (Before Dec
  2026 this quietly switched to the league instead.)
- **Q:** I tapped the invite link but it just opened the App Store / the app with no league. **A:** If you
  just installed the app, open it, create your account, and type the League Code from the message (or tap
  the link again now that the app is installed). If your email app opened the link in its own browser, open
  it in Safari or Apple Mail instead.
- **Q:** It says "You're already in Golf Majors Pool." **A:** You're already a member, so there's nothing to
  join. Tap "Go to …" to switch to that league, or close the panel.
- **"We couldn’t find a league with that code. Check it with your commissioner."** (on sign-up it adds ", or leave it blank and join later"; older app versions said "That pool join code was not recognized.") — the code is wrong or the commissioner made a new
  one (old codes stop working). Ask the commissioner for the current code or link.
- **"Enter a pool join code."** — the box was empty.
- **"This league is full. Ask your commissioner to upgrade their plan."** — the commissioner needs to
  upgrade the league's season pass ("Upgrade" in the Leagues panel's "This league's plan" box).
- **"This league's season pass has expired. Ask your commissioner to renew it."** — the commissioner
  needs to renew it.
- You can be in several leagues. Account menu → "Leagues" (commissioners: the "Leagues" button on
  the Commish tab, see §5) lists "Your leagues" with "Switch" next to each; the app shows one league at a time.
- Leaving: account menu → "Leagues" → "Leave league" at the bottom → a "Leave <league>?" pop-up →
  "Leave league". Their picks in
  that league are removed; they can rejoin with the code. A commissioner must hand off the role
  first ("You're the commissioner of <league>. Make another member commissioner before leaving.").
- **Deleting a league (commissioners):** Commish → the "Leagues" button on the "Viewing league" card
  (commissioners have no account menu in a league they run, §5) → "Delete league", the red button at the bottom of the panel → a "Delete this league?" pop-up that
  names the league being viewed → "Delete league". The pop-up has a checkbox, "Also delete my account"
  (not shown in the app admin's view of someone else's league): ticked, their account is deleted in the
  same step and they land on Sign in. It deletes the
  league for everyone: every pick, standing, payout and message in it. Members keep their accounts, but
  are signed out straight away (an open app goes to Sign in within about a minute). The next time they
  sign in, a "Your league was deleted" pop-up names the league; they move to another league they're in,
  or see the join/create screen if they have none. A paid season
  pass is not refunded. The original Golf Majors Pool league can't be deleted, and the App Review demo
  league can only be deleted by the app admin; any other league can, "Free for life" ones included.
- **Deleting the only commissioner in Member Management** (themselves, or anyone when the app admin
  does it): the "Delete <name>?" (or "Remove yourself from <league>?") pop-up has a checkbox, "Also
  delete <league> for all N members" (ticked to start with when they're the only member). Ticked, the
  red button says "Delete league" and the league is deleted as above. Not ticked, the league stays and
  the member who's been in it longest becomes commissioner (a league with no one left in it stays
  empty). Either way, an account that's in no other league is deleted; someone who removes themselves
  that way is signed out.
- **App admin (Clayton):** Commish → App admin tools → "All Leagues". Each league, when opened, has
  "Delete <league>" at the bottom (any league but the original Golf Majors Pool league), and each member
  in its list has a trash can that deletes that person's account. "Delete an account" at the top finds
  any account by email. Every delete asks in a pop-up first. An account that is the only commissioner
  of a league with other members can't be deleted until that league gets a new commissioner ("Make
  commissioner" in the same card) or is deleted. A league only that person is in goes with the account.
  The admin can also delete a league they've opened from the Leagues panel, like a commissioner. In
  whatever league the admin is viewing, they get every commissioner tool, even in a league they've
  joined as a regular member (so they also see members' picks before the lock there, as a commissioner does).
- **The founder league looks like every other league (since Dec 2026).** Its own look (its logos, navy
  pop-ups, "Admin" tab name, contact card, etc.) is switched off, and the app admin's "See it as other
  leagues do" switch is gone with it. Wherever this guide says "the founder league shows…" for a look or
  layout, it now shows what every other league shows. What still sets it apart is money only: free for
  life, no season pass, nothing paid back from its pots. (Code switch: `FOUNDER_LOOK` in
  `app/pool-data.tsx`; see `docs/FOUNDER_LOOK.md`.)
- Can't find their league after signing in: they may have used a different email for it, or they
  were removed by the commissioner. Look them up (AGENT.md) before answering.

## 7. Picks

- Tournaments: The Players, the Masters, PGA Championship, U.S. Open and The Open.
- Pick **6 golfers under a $50,000 salary cap**. Salaries are based on odds to win. All 6 count. You
  can pick the same golfer in more than one tournament.
- **Where:** the "My Entry" tab → "Manage Entry" → "Make picks" (or "Edit picks" once submitted).
  The pick sheet is headed "<tournament> Tournament Field" in every league, without a leading "The"
  (Players Championship, Masters Tournament, PGA Championship, The U.S. Open, Open Championship), with
  the tournament's art on the right (the founder league shows its own logos instead: the Players trophy,
  the yellow Masters map, the 2027 PGA Frisco logo, the 127th U.S. Open Pebble Beach logo and the 155th
  Open St. Andrews logo). The PGA's
  course shows as "PGA Frisco" there.
  Tap the plus sign to add a golfer and the minus sign to remove one; "Remaining Salary" shows what's
  left. Enter the tiebreaker (a 3-digit number: the winner's 4-round total strokes, e.g. 278; the box
  shows the course par as a hint), then "Submit roster" → "Confirm Your Roster" → "Submit" (or
  "Submit & pay" in Venmo leagues with an entry fee, which then opens Venmo). "Submit roster" stays
  greyed out until there are exactly 6 golfers within the cap and a 3-digit tiebreaker, so "the button
  won't work" usually means one of those is missing. Tapping it while it's greyed out says what's
  missing, e.g. "To submit, pick 2 more golfers (you need all 6), and enter your tiebreak: the winner's
  4-round total strokes, 3 digits (e.g. 278)." "View pick history" shows earlier submissions;
  "Rename entry" ("First name" / "Last name", "Save entry name") changes their name, which is the name
  shown on the standings in every league they're in (the same as "Name" in Settings).
- Not signed in yet? The Standings tab lets them build a roster as a guest ("Guest mode until you sign
  in"); the button reads "Sign in to save", and nothing is saved until they sign in.
- Picks open Monday of tournament week, once the field and salaries are set (before that the Standings
  card says picks can't be entered until the field is finalized). They lock at the **first Round 1
  tee time on Thursday**. The lock time is the same for every league; commissioners can't change it
  (only Golf Majors Pool can, e.g. for a weather delay). Don't tell customers to ask their commissioner
  about the lock time. For dates and times, read `app/lib/tournament-config.ts` (lockAtUtc) and
  convert to Eastern time.
- While picks are open, the Standings card adds the time left after the deadline, e.g. "(1d 21h left)",
  in red in the last 24 hours. Their own entry in the standings has a thin colored bar on the left edge of the row, and the same bar marks their own golfers on the tournament leaderboard below (each member sees only their own golfers marked; nobody else's roster shows). The first time each bar shows, a one-time tip explains it ("The stripe on the left marks your entry…" / "…marks your golfers. Only you see it."). No picks for that tournament = no golfers marked.
- **Who's in a tournament's standings:** only members who submitted all 6 picks for it. Someone who never submitted isn't listed (and isn't in the pot). Same rule for all five tournaments, in every league (`app/pool-page-state.tsx`, the standings filter). The founder league didn't play The Players in 2026, so that tab is marked skipped there ("isn't playing" card; left out of season standings and reports), set once by the `founder-skipped-players-2026` migration in `app/lib/db-schema.ts`.
**Q:** Why am I not in the standings? **A:** You didn't submit 6 picks for that tournament before it locked, so you aren't in it; you'll show up in the next one you make picks for.
**Q:** What's the colored line next to some golfers on the leaderboard? **A:** Those are your golfers: the stripe marks the players on your roster for that tournament so you can spot them fast. Only you see your own.
**Q:** What's the bar next to my name in the standings? **A:** It marks your entry, so you can always find yourself.
- Picks can be changed as often as you like until they lock. Before the week's field and salaries are
  set, saved picks stay on screen but "Edit picks" is greyed out, with "You can change these once this
  week's field and salaries are set, usually by late Monday morning."
- The cap is checked when picks are saved, too: "Those picks add up to $X, over the $50,000 cap." or
  "One of those golfers isn't in this week's field. Refresh and pick again." (the field changed since
  they opened the pick sheet; reopen it and pick again).
- "Loading this week's field…" in the pick sheet means the app can't reach us right now (not that the
  field isn't set). There's no error or Retry button: it tries again every 10 seconds and fills in the
  list on its own once they have signal. If it stays, check their connection.
- Other members can't see your picks until the tournament starts ("Picks are hidden until this
  tournament begins."). The league's commissioner can see everyone's picks before the lock (Commish →
  "Pick Submissions" and "Pick Popularity").
- **Missed the deadline:** the app can't accept picks after the lock ("Picks are locked for this
  tournament."), but the commissioner can enter them for you (Member Management → the member →
  "Manage or submit picks", works after the lock too, but only for the current tournament: from picks
  opening through the Monday after it ends). Point them to their commissioner. Fixes to an earlier
  tournament after that: escalate. The agent
  never enters or changes picks. Picks a commissioner changes after the lock show a note in that
  member's entry popup on the standings: "Picks changed after the lock by <name> · <date>", so the
  league can see it. A commissioner can't change their **own** picks after the lock ("Your own picks are
  locked like everyone else's. Another commissioner (or support) can fix them."). A league has only
  one commissioner, so escalate (only Golf Majors Pool can change them).
- **Which tournaments a league plays:** every league plays all five unless:
  - **Started mid-season:** a league created after a tournament's picks locked doesn't play that
    tournament that season (or anything in an earlier season). Its tab keeps its normal colors (only
    skipped tournaments are dimmed); tapped, it shows "Not part of <League>'s <year> season" ("Your
    league started with <first event>, after <event> had already teed off. Season standings count from
    <first event> on."), and those events show "—" in Season
    Standings. This is fixed; it can't be added back by the commissioner.
  - **Skipped:** every tournament is "Playing" by default. The commissioner can switch one to
    "Skipped" for the season (Commish → Tournaments This Season, also the "Tournaments this season"
    row of the Get ready checklist), and back, any time **before its picks lock**. After the lock
    it's fixed. A skipped tournament's tab is dimmed and shows a "Skipped" card when tapped; the app
    opens on the next tournament the league plays instead. Until the lock, the commissioner also sees
    "Play it after all" on that card to bring it back.
  - The card's badge reads "Skipped · <year>" or "Missed · <year>" (started mid-season).
  - A skipped / missed tournament has no picks ("<League> isn't playing <event> this season, so
    there are no picks to make for it." or "<League> started after <event> teed off, so it isn't part
    of your league's season." when someone tries), no entry fee, no reminders or notifications for that league, and doesn't
    count in Season Standings, the season championship or the Hall of Champions. The season is
    complete after the last tournament the league plays.
  - Picks saved before a tournament was skipped are kept but don't count; they come back if it's
    un-skipped before the lock.
  - Wrong tournament skipped after the lock, or a league wants an earlier event added back: escalate
    (only Golf Majors Pool can change it after the lock).
- **Joined mid-season:** a member who joined after a tournament's picks locked shows "—" ("Joined
  after this event") for it in Season Standings, not a 0; their season total is just what they played.
  They still count toward the season pool's pot like everyone else in the standings.
- **Withdrawn / disqualified golfer:** no substitutions after the lock. The golfer keeps the points
  they earned before withdrawing; the missed-cut penalty (−10) does not apply to a withdrawal.

**Errors when saving picks:**
- "Confirm your email first. Enter the code we emailed you." → verify the email (§5); the agent can
  resend the code.
- "This league's season pass has expired. Your commissioner can renew it in the app." → §10.
- "Picks are locked for this tournament." → past the lock; see "Missed the deadline".
- "Roster must include exactly 6 valid golfers." → they have fewer than 6 (or a golfer not in this
  week's field).
- "You're viewing this league as the app admin…" → only Clayton sees this.

## 8. Scoring

Per hole: triple bogey or worse −5, double bogey −3, bogey −1, par +0.5, birdie +3, eagle +8,
hole-in-one +10, albatross +13.

Bonuses: 3 birdies in a row +4, bogey-free round +5, low round of the tournament +6, leader after
Round 1, 2 or 3 +5 each. Birdie streaks: only birdies count (an eagle or anything else starts the count
over) and streaks don't overlap, so 6 birdies in a row is 2 bonuses. Everyone tied for the low round
gets the +6, and co-leaders after a round each get the +5.

Finish: 1st 40, 2nd 25, 3rd 20, 4th 18, 5th 16, 6th 14, 7th 12, 8th 10, 9th 9, 10th 8, 11–15th 7,
16–20th 6, 21–25th 5, 26–30th 3, 31–40th 1. Missed cut −10. Golfers tied at a position each get that
position's full points (two golfers T2 both get 25). Finish points count during play too, based on the
golfer's current position, so they move as the leaderboard moves.

Ties, in order: (1) closest prediction of the champion's 4-round total, (2) had the champion,
(3) fewest missed cuts, (4) compare best golfer, then second best, and so on. During play, entries tied
on points are listed by fewest holes left before any of these. An entry with no tiebreak guess loses
step (1). ("Tiebreaker Rules" on the Details tab explains each step. On Standings, once results are final, an
orange * by an entry's points means it won a tie on points for a place that pays; tapping it opens the
same rules with the deciding step highlighted. The why and examples are in §15.4.)

The full scoring table is on the Details tab in the app ("Scoring System"); "Bonus Points" and "Final
Results" on the Standings tab break points down. Scores update automatically during play; the leaderboard
can switch between "Picked Only" and "Full Leaderboard". During and after the event, the Standings card shows
the payouts as "1st / 2nd / 3rd" bubbles (only the places that get paid); a tournament with no entry fee
and no payouts shows no bubbles, and the top 3 still get medals when it's final. Cut lines (the ⓘ next to "Leaderboard"): The Players top 65
& ties, the Masters top 50 & ties, PGA Championship top 70 & ties, U.S. Open top 60 & ties, The Open
top 70 & ties. The commissioner has the final say on their league's standings, tiebreaks and payouts.

If someone says a score is wrong: ask which golfer, which hole/round, and what they expected. If it
looks like a real data problem, escalate. Round leader bonuses and player WD/DQ status are fixed by
Golf Majors Pool for every league at once, not by commissioners.

## 9. Entry fees & Venmo

- **Golf Majors Pool never holds or moves money.** Entry fees and winnings go directly between members
  and the commissioner. We can't refund or chase entry fees — that's between members and the commissioner.
- Each league chooses Venmo or "Another way" to collect fees (commissioners can change it in the
  Commish tab → "Entry Fees", the "Use Venmo in this league" switch).
- In "Entry Fees", the switch flips right away. With Venmo on, the "How members pay you" box is
  cleared and grayed out (turn Venmo off to type in it). The "Entry fees & how members pay" setup step
  counts as done only when: Venmo on → the commissioner has added their Venmo; Venmo off → they've
  typed how members pay and tapped Save. The popup shows a yellow reminder until then.
- With Venmo on, "Submit & pay" opens Venmo with the fee filled in. The commissioner confirms it came
  through in the "Entry Fee Tracker".
- **Sign-up Venmo step:** only members of a league that uses Venmo are asked for their Venmo after
  confirming their email ("Add your Venmo", with "Open my Venmo to find it"). Members of other leagues,
  or of no league yet, aren't asked; they're asked later if they join a Venmo league.
- No Venmo? Tap "I don't use Venmo" — they won't be asked again, and can tap "I paid" once
  they've paid the commissioner another way (it asks "How did you pay?"). "Undo" takes it back.
- **Entry fee card** (My Entry, under the picks and Edit picks, centered): one compact row, e.g.
  "$30 entry" with a pill (Unpaid / Pending / Paid) and the tournament name under it. On the right:
  - Venmo league: **Pay on Venmo**, with a small "Already paid another way?" link under the row.
  - Non-Venmo league (or a member who doesn't use Venmo): **I paid**, with "How to pay: <note> (paid to your
    commissioner)" under the row when the commissioner wrote one.
  - Either one that reports a payment opens "How did you pay?" (Venmo, Zelle, Cash App, Cash, Other)
    → **Confirm payment** or Cancel. Then the pill reads Pending ("<method> · waiting for your
    commissioner") with **Undo** on the right.
  - Once the commissioner confirms the payment, the card goes away.
  - Its buttons, selected choice and Pending pill use the tournament's color (Venmo button stays Venmo blue).
  - On a phone, once picks are submitted, the entry's options button, labeled **··· Options**, always sits
    beside **Edit picks** (View pick history, Rename entry are in it), and the picks box runs the full width (as wide as the card). On a computer it's in
    the "Options" column, centered on the picks box.
  - The tournament name above the picks (in its tab lettering) is larger in every league but the founder league.
- **"Entry fee" reminder pop-up:** a member who has submitted picks for the current tournament, has an
  unpaid entry fee and hasn't reported paying (e.g. they submitted on a computer and never tapped "Submit &
  pay") gets an "Entry fee" pop-up a moment after opening the app, or coming back to it after 10+
  minutes away. It shows the tournament, "Your picks are in · $<fee> entry unpaid" and asks "Have you
  paid your entry fee yet?":
  - Venmo league: **Not yet: pay $<fee> on venmo** opens Venmo to the commissioner with the amount and
    note filled in, exactly like "Submit & pay" (the tracker shows "Sent on Venmo").
  - Other leagues: the commissioner's "How to pay" note instead.
  - **Yes, I already paid** → "How did you pay?" → **Confirm payment** (same as "I paid").
  - **Not now** (or ✕ / tapping outside) hides it for 12 hours. It stops once they report a payment or
    the commissioner marks them paid. Not shown in leagues with no entry fee, or to the commissioner
    for their own fee.
  **Q:** Why does the app keep asking if I paid? **A:** Your picks are in but your entry fee isn't marked
  as paid yet. Tap "Not yet" to pay on Venmo, or "Yes, I already paid" to tell your commissioner; it
  stops asking after that.
  **Q:** I made my picks on my computer, how do I pay? **A:** Open the app; it'll ask whether you've paid
  and give you a Venmo button with everything filled in. You can also use "Pay on Venmo" on My Entry.
- The Details tab shows each tournament's entry fee, how the pot is paid, and how to pay ("How to pay:
  <the commissioner's note> (paid to your commissioner)" in non-Venmo leagues).
  **Q:** Who do I pay? **A:** Your league's commissioner. The Details tab shows how they take it (for
  example "How to pay: Cash (paid to your commissioner)"); Golf Majors Pool never collects entry fees.
- Entry fee labels a commissioner sees in the tracker: "Paid" (or "Paid · <method>"), "Sent on Venmo", "Says paid · <method>",
  "No Venmo · collect", "Not paid yet". Only the commissioner can confirm a payment; a member's "I
  paid" can't undo a confirmation.
- Venmo username errors: "That doesn't look like a Venmo username. It's the @name on your Venmo profile,
  like @Jane-Smith-12." → in Venmo tap "Me"; the @name is under their photo.
- Winnings: the commissioner pays from "Pay Winners" on the Standings tab (Venmo leagues) or marks
  winners paid ("Mark Winners Paid"). Members get a "You've been paid 💸" notification.

## 10. League season pass (commissioners)

- A one-time purchase per league per season, bought either in the iPhone app (Apple In-App Purchase)
  or on the website by card (Stripe's secure checkout page: card, Apple Pay or Google Pay). Same sizes,
  same prices, same payback either way, and a pass bought in one works in the other (it belongs to the
  league). **Nothing renews automatically.** (Until Dec 2026 the website couldn't sell passes and said
  "New league passes are bought in the Golf Majors Pool iPhone app"; it still says that if card
  payments are ever switched off.)
- **Creating a league is a full screen, "Create a league", with three steps** (same on the website and
  in the iPhone app; on a computer a side column shows "You'll be the commissioner", "Included with
  every pass" and, on step 2, "Your order" with the payback; on a phone those sit under the steps).
  It opens from **Set up my league** (the screen new members see, below), or from Account → Leagues →
  "Create a league". "Close" (top right) leaves without paying.
  1. **Start your league** — "League name" (3+ letters) and "How will members pay entry fees?" ("Use
     Venmo" (Recommended) or "Another way"). Both are needed before **Continue to league size**. The
     choice sets the league's Venmo switch (changeable any time in Commish → Entry Fees).
  2. **Choose your league size** — five size cards (price and cost per member each; 30 is marked "Most
     popular"), the green "You get it back" box with how much comes back from each tournament pot
     (one box per tournament with its amount, e.g. $5 each for a 15-member pass), then **Pay $price and create league**. The back arrow
     (top left) returns to step 1. Unused passes ("You have an unused pass" → "Use") and, in the app,
     "Have a promo code?" are on this step.
  3. **<league> is ready** — "League created and paid", the league code in big letter boxes, the invite
     link with **Copy link** (on a phone: **Share**), the next steps (set the entry fee, choose a payout plan, season race on
     or off) and **Go to my league**, which opens the Commish tab (a Venmo league then asks for the
     commissioner's Venmo username: "Add your Venmo").
- **On the website** step 2's button opens Stripe's checkout page (it says "Opening secure checkout…"
  for a moment). After paying they come back to the site, see "Finishing your payment…" and then the
  "<league> is ready" screen above. Backing out of Stripe's page shows "Payment cancelled — You weren't
  charged." Upgrade and Renew keep their pop-up and work the same way on the website ("Pay and upgrade" /
  "Pay and renew" open Stripe's page; afterwards a short "<league> is ready" dialog with **Go to my
  league**). The fine print under the pay button says "Card, Apple Pay or Google Pay on Stripe's secure
  checkout page, for this league and season only. A pass bought here works in the iPhone app too. Promo
  codes are redeemed in the iPhone app." Stripe shows the charge as "League season pass · up to N
  members" (or "League upgrade · A to B members").
- If the league name is already taken, step 2 says "A league with that name already exists. Please
  choose a different name." before anything is charged: tap the back arrow and rename.
- If they close the tab right after paying, the league is still set up (Stripe tells our server
  directly). If the league name was taken by someone else while they paid, the payment is saved as an
  unused pass: they reopen "Create a league", type another name and tap "Use".
- Prices by league size: up to 8 members $9.99 · 15 $24.99 · 30 $44.99 · 50 $79.99 · 100 $99.99.
  Upgrading to a bigger size costs only the difference. (Until December 2026 the sizes were 6 $8.99,
  12 $24.99 and 25 $49.99. Leagues on those were moved up to 8, 15 and 30 members for free, and an
  old pass bought but not yet used gives the new size: 6 → 8, 12 → 15, 25 → 30.)
  100 members is the largest size: there's no bigger pass, and the "Upgrade" button doesn't show on a 100-member league.
- Buying or using a pass needs a confirmed email ("Confirm your email first. Enter the code we emailed
  you."), §5.
- **The commissioner gets the pass cost back** (leagues with entry fees): it comes out of the
  tournament pots in equal shares, before winners are paid, split over only the tournaments the
  league plays this season (skip The Players → split 4 ways, not 5). The price is rounded up to whole
  dollars first, and each share is rounded up to whole dollars too: $44.99 → $45 → $9 from each of 5
  tournaments, or $12 from each of 4 ($11.25 rounded up, $48 in all). Every payout
  amount already takes it out. If a pot is too small for its share, the rest comes out of the next
  tournament. A pass bought mid-season is split over the tournaments that haven't locked yet.
  Commissioners see the plan in Commish → "Entry Fees" (the "Your season pass is paid back to you" box,
  with each tournament's share) and, in one line, at the top of "Payouts" ("$X season pass is paid back: $Y from each pot"
  with a small underlined **Details** link that opens "Season Pass": what was paid, a row per tournament
  in its tab lettering with the amount taken out, or "Skipped" (the commissioner skipped it) / "Missed"
  (the league started after its picks locked) where nothing comes out (the current tournament's row is
  highlighted), the total, and the rules), and the purchase screen says so before they buy. It's
  automatic (the commissioner doesn't choose it), and members see it too: the Details tab says "$X from
  each pot pays your commissioner back for the league's season pass, split evenly across the
  tournaments your league plays.", and the tournament-week text shows the payouts "(after $X for the
  season pass)".
- A season runs from The Players through The Open; a new season starts September 1 (a pass bought in
  September or later covers the next season).
- If it expires, members can't make picks or join until it's renewed. Members see "<league>'s season
  pass has expired. Your commissioner can renew it in the app."; the commissioner sees a "Renew" button.
  Reminders go out by push and email.
- Where: Commish → the "Leagues" button on the "Viewing league" card → "This league's plan" → "Renew for
  this season" (when expired) or "Upgrade", then "Pay and renew" / "Pay and upgrade". Also the Commish
  tab "Get ready" checklist → "Renew for <season>" row → "Renew", or the red expired banner's "Renew".
- Promo codes: "Have a promo code?" on the purchase screen in the iPhone app (App Store offer codes).
  Once Apple confirms it, the pass appears above; tap "Use". The website has no promo codes (the link
  isn't shown there).
- **"I paid but it didn't apply":** reopen the purchase screen (signed in as the account that paid), in
  the app or on the website — an interrupted purchase (Apple or card) is saved under "You have an
  unused pass"; tap "Use". The agent can check what
  the account has paid for (§17). If it still won't apply, escalate.
- **Pass errors, explained:**
  - "We couldn't confirm that purchase yet. Wait a moment and try again; you won't be charged twice." → wait a minute and tap "Use" again.
  - "Your purchase went through, but we couldn't finish setting it up (…). It's saved as an unused pass: reopen this screen in a minute and tap "Use"." → the money isn't lost; reopen the purchase screen and tap "Use" on the unused pass. Still stuck → `check-purchases` (§17).
  - "This league is already paid for the <season> season." → nothing to do; to grow it use "Upgrade".
  - "This league has N members; choose a pass for at least that many." → pick a bigger size.
  - "This league's pass has expired. Renew it for the <season> season instead." → renew, not upgrade.
  - "This league is on the <size> plan; choose an upgrade from that plan." → pick the upgrade that starts from their current size.
  - "Only a commissioner can buy passes for this league." → only the commissioner buys.
  - "This is a founder league: it is free and has no member limit." → nothing to buy.
  - "In-app purchases aren't set up yet." → escalate (server problem).
  - "Give your league a name (3+ letters)." → type a league name before paying.
  - Website only: "Card payments on the website aren't switched on yet. Buy the pass in the iPhone app for now." → card payments are off on the server; buy in the app, or escalate if they can't.
  - Website only: "That payment hasn't gone through yet. If you were charged, it will finish on its own in a few minutes." → wait; it applies itself once Stripe confirms. Still nothing after an hour → `check-purchases`, then escalate.
  - Website only: "That payment was made from a different account. Sign in with that account to use it." → they paid while signed in as another account; sign in as that one.
  - Website only: "Sign in to finish setting up your pass." → they came back from paying signed out (or in another browser); sign in as the account that paid. The league is set up anyway once Stripe tells us, or the pass is waiting as an unused pass ("Use").
  - "In the iPhone app, passes are bought through the App Store." → card payment is website only; in the app, buy with Apple.
  - Website only: "Your pass isn't set up yet" (after paying) → the message under it says why; the payment is saved as an unused pass: reopen the purchase screen and tap "Use".
- **Applying an unused pass for them:** if the commissioner would rather we do it, the agent sends a
  confirmation link (`request-apply-pass`, §17) to renew or upgrade their league with the unused pass;
  they open it and tap "Use the pass". If they run several leagues or have several passes, ask which
  one first. Using a pass to **create** a new league is only done by them (app or website).
- **Refunds of App Store passes:** a pass bought in the iPhone app is paid to Apple, and **Apple decides refunds**, not us: we
  can't see their card or issue money back. Answer (don't escalate) with: request it at
  reportaproblem.apple.com → sign in with their Apple ID → "I'd like to" → "Request a refund" → pick
  the Golf Majors Pool purchase and a reason; Apple usually replies within a day or two (by email).
  If they haven't used the pass, mention they can still use it instead ("Use" on the purchase screen).
  Escalate only if they're angry, say the charge was fraud or not theirs, or paid some way other than
  the App Store.
- **Refunds of passes paid by card on the website (Stripe):** the Terms promise a **full refund if they
  email within 14 days of buying and the league hasn't played a tournament with the pass yet** (no
  tournament's picks have locked since the pass was applied; an unused pass always qualifies within 14 days).
  The league report works it out: each pass in `passPurchases` has a `refund` line ("yes, full refund if
  asked by <date>…", "no: more than 14 days…" or "no: <tournament> picks locked after the pass was applied").
  Then escalate to Clayton, quoting that line; don't promise the refund yourself. Clayton refunds in the Stripe dashboard
  (Payments → the payment → Refund) and then has the pass taken off the league: a Stripe refund does
  **not** remove the pass by itself. Past 14 days, or after a tournament was played, the answer is a
  polite no unless Clayton decides otherwise (billing mistakes, double charges and fraud are always his call).
- **Q:** I bought a pass on the website by mistake. Can I get my money back? **A:** Yes, if it's within
  14 days of buying and your league hasn't played a tournament with it yet. Reply with the league name and
  we'll refund it in full to the card you used (it usually shows up in 5 to 10 business days). The league
  will then need a pass again before its next tournament.
- **Q:** I bought the pass in the iPhone app. Can you refund it? **A:** App Store purchases are refunded by
  Apple, not us: go to reportaproblem.apple.com, sign in with your Apple ID, choose "Request a refund" and
  pick the Golf Majors Pool purchase.
- **Q:** Can I start a league on the website instead of the app? **A:** Yes. Sign in at
  golfmajorspool.com and tap **Set up my league** (or open Account → Leagues → "Create a league"), name it,
  pick a size and pay by card, Apple Pay or Google Pay on the secure checkout page. Your league is ready as
  soon as you come back, with your invite link to copy, and it works in the iPhone app too.
- **Q:** Where's my invite link after I made the league? **A:** It's on the "<league> is ready" screen
  right after you pay (**Copy link**, or **Share** on a phone). Later: Commish → "Members" → "Invites".
- **Q:** I paid on the website but closed the page. Did it go through? **A:** Yes: the league is set up
  either way. Sign in again and it's there. If the name you picked was taken meanwhile, open
  "Create a league", type a new name and tap "Use" on your unused pass.

## 11. The app

- iPhone app plus the website golfmajorspool.com (works the same in any browser, including Android).
- **No Android app yet** — Android users should use golfmajorspool.com in their browser.
- **How often it updates:** live scores are pulled from ESPN every minute and the app checks every
  30 seconds while a tournament's rounds are under way (league info every minute), and every 15
  minutes (league info every 5) the rest of the time. A score can trail the TV by a minute or two. Reopening the app or
  switching back to it always refreshes right away. "My score is behind" on a live day: close and
  reopen the app.
- Pop-ups close with the Escape key on a computer (or a tap outside them).
- **No connection:** the app quietly keeps showing what it last loaded; there is no offline message or
  Retry button. It tries again every 15 seconds and as soon as the connection comes back. If it has
  nothing saved yet it stays on "Loading your pool..." and keeps trying (it never sends them to the
  sign-in screen for this). Scores that look stuck usually mean no connection: check signal or Wi-Fi.
  It never means they were signed out or lost picks.
  **Q:** My scores aren't updating. **A:** The app shows the last scores it loaded while your phone
  has no connection and updates by itself within seconds of getting signal back.
- The tournament leaderboard (under the standings) scrolls up and down only; every column fits the
  screen, so it doesn't slide sideways.
- On an iPad (or a narrow browser window) the Standings, My Entry and Commish screens show one column
  (the standings, then the leaderboard below) instead of two side by side.
- Tabs: "Standings", "My Entry", "Details", "Reports", and for commissioners "Commish" (the
  Commissioner Hub; the app admin's own account sees it as "Admin").
- Tournament names (the tournament tabs, the "[Tournament] Leaderboard" heading in Standings, the name
  above Make/Edit picks, Commish "Pick Submissions", the entry-fee line in Details, the tournament
  picked in a report's Tournament box and the event titles in Pool Member Pick History, the My Entry "Pick History" list, Season Standings,
  Hall of Champions and the popups) all use the same lettering as the tournament tabs, in each major's
  colour (THE PLAYERS, USOPEN, THE OPEN; MASTERS and PGA as our own drawn lettering in green and gold;
  inside a sentence THE OPEN is on one line) in every league except the founder
  league, which shows the official lettering. Nothing is missing if a member sees text instead of logos.
- The header shows the same Golf Majors Pool logo (no trophies) in every league, the founder league included,
  and the account button takes the header's tournament color. The founder league only: its tournament tabs show The Players and The Open as their full logos (the golfer between THE and PLAYERS, the
  Claret Jug inside the O). The app admin's "Standings view" switches use those two full logos too, in the founder league only: with "See it as other leagues do" on, or in any other league, they show the plain names like the other leagues' tabs, and the app admin tool pop-ups and the Salary Pick List page show the Golf Majors Pool badge instead of official lettering.
- The Standings card for each tournament shows that major's trophy (from the Golf Majors Pool logo; for
  the Masters it shows the pink azalea from its pre-tournament card instead) in every league except the founder league, which shows the original
  tournament emblems (except for The Open, where it shows the same Claret Jug as every other league). Before The Players, its card (and the art beside its pick sheet) shows an all-gold
  golfer trophy, the same golfer that sits in the Standings header during the event; the founder league
  instead shows the official Players trophy with "THE PLAYERS" lettering on the base.
- **Player info pop-up loading:** tapping a golfer's ⓘ opens their pop-up (Bio, Season Stats, Season
  Results and a tournament-history tab such as "USOPEN"). Results come from ESPN and can take a few
  seconds the first time, so each tab shows a small spinner with "Loading player info", "Loading
  stats", "Loading season results" or "Loading career results" until they arrive. Tapping the ⓘ next to
  "PGA Tour Wins" or "Major Wins" lists each win by year.
  **Q:** "The open history tab is blank, is it broken?" **A:** No, it's still loading; you'll see
  "Loading career results" at the top. Give it a few seconds; there's no need to close the pop-up.
- **PGA club professionals:** at the PGA Championship, the 20 PGA of America club pros in the field
  get a small gold **PGA** pill (white PGA lettering) right after their name on the PGA leaderboard and
  after the ⓘ in the PGA pick sheet. The player info pop-up (tap their name) doesn't show the pill
  next to their name (since Dec 2026); it still has its "PGA" tab. Nobody has to mark them: from a month before the PGA Championship the
  app checks the PGA Tour field every 6 hours and picks out the players with no world ranking, no PGA
  Tour win and under 200 PGA Tour starts (exactly the 20 club pros in 2024, 2025 and 2026; unranked past
  champions like John Daly have wins). Code: `app/lib/club-pro-detect.ts`, run by the
  `warm-stat-caches` cron. If one is ever missed, the app admin adds the name on the Salary Pick List
  page ("PGA Professionals", PGA Championship only).
  - **Q:** What does the gold PGA tag next to a golfer mean? **A:** He's a PGA club professional (a
    golf pro who works at a club and qualified through the PGA Professional Championship), not a
    touring pro.
  - **Q:** A club pro is missing the PGA tag. **A:** The list fills in automatically once the PGA
    Tour posts the field; tell us the name and we'll add it.
- The first time someone opens the app (after confirming their email, and in a Venmo league after the
  Venmo step) they see a "Welcome to GMP!" popup
  offering the video and the tips.
- The how-to video (Details tab, "Watch the How-To Video") matches the league's setup for the
  tournament selected: Venmo leagues see "Submit & pay" and Venmo; other leagues see the entry fee
  card and "I paid". The payout bubbles, medals and Details screen match how many places get paid
  (winner takes all, top 2 or top 3). A tournament with no entry fee and no payouts gets a version
  with no fee or payout steps ("bragging rights only"). If the commissioner changes Venmo, the
  entry fee or the payout plan, members get the matching version next time the app refreshes
  (coming back to it, or within a few minutes); no update needed. The video lives on the website,
  so it works in the app without an app update.
  - **Q:** Our league is free, but the video talks about paying an entry fee. **A:** The video
    follows the entry fee for the tournament you have selected. Once the commissioner sets that
    tournament's entry fee to $0 (and no payouts), the video drops the fee steps. Refresh the app.
  - **Q:** We only pay 1st place, but the video showed 2nd and 3rd. **A:** The video follows the
    league's payouts. Check Commish tab → Payouts → Payout Plan card; with "winner takes all"
    the video shows just the 1st place payout and a gold medal.
- **Tips** are small pop-ups pointing at a feature the first time it's on screen, one at a time ("Got
  it" or "Turn off tips"; tapping the button the tip points at also counts as "Got it", so it won't
  come back). In a member's roster pop-up (tap a member in the standings) the tips follow one another:
  tap the card for the points breakdown, the picture for player info, the "Round X:" score for the
  scorecard, and Missed Cut for the two rounds; tapping the picture or round score while the card tip
  is up counts for that feature, and the card tip stays for later. On the Standings tab, a tip says to
  tap a member for their roster (live, and before or after a tournament), and the tournament
  leaderboard below has its own tips, one after another once it's scrolled to: tap a picked golfer to
  highlight who picked them, tap the score for the scorecard, tap ⓘ for player info, "Picked Only",
  the stripe on your golfers, and (during a tournament) tap "Total" to sort by today's round. A tip sits next to its button and scrolls with the page; it never dims, covers or
  locks the screen, so the app works normally while it's up (inside a pop-up that's scrolling, it
  steps aside until the scrolling stops). On the Details tab, "Turn off app tips" / "Show app tips again" (shown once tips are off)
  switches them; "Show app tips again" starts every tip over.
  - **Q:** I turned tips back on but never got the tip about tapping the picture or "Round 4:".
    **A:** They show in a member's roster pop-up, one after another, the next time it's opened. If
    they still don't appear, the app is on an old version: fully close and reopen it.
- **Commissioner tour:** the first time a commissioner opens the Commish tab, tips for their main
  tools (Message Your Pool, the Leagues button, Entry Fees, Entry Fee Tracker, Payouts, Commissioner
  Guide) show one at a time with "x of N", "Next" (scrolls to the next one) and "Skip tour". Like all
  tips, they never dim or lock the screen. "Skip tour" ends the tour for good, and so do "Turn off
  tips", "No thanks" on the welcome card, and "Turn off app tips" (Details). "Show app tips again"
  brings everything back. If a commissioner says their screen froze or went dark with a tip, they're
  on an old version: fully close and reopen the app.
- **Rating prompt (iPhone app):** Apple's "Enjoying Golf Majors Pool?" star prompt can show a few
  seconds after a member opens the Standings of a finished tournament they played in. At most once per
  tournament on that phone and never within 60 days of the last time; Apple also limits it to about 3
  times a year and sometimes shows nothing. It needs the new app version from the App
  Store (a background update can't add it). Code: `app/rating-prompt.ts`.
  - **Q:** How do I turn off the pop-up asking me to rate the app? **A:** It's Apple's, and it shows
    rarely. To stop it entirely: iPhone Settings → App Store → turn off "In-App Ratings & Reviews".
- **App Store banner (website):** on an iPhone, Safari shows a "Golf Majors Pool" banner at the top of
  golfmajorspool.com with "View" (App Store) or "Open" (if the app is installed). Tapping its ✕ hides it.
  - **Q:** What's the bar at the top of the website asking me to open the app? **A:** It's Apple's App
    Store banner for our iPhone app. Tap it to get the app, or tap ✕ to close it.
- Updates to the app arrive automatically in the background. If the newest version finishes downloading
  in the first few seconds after the app opens, the app switches to it right away (the screen reloads
  once); otherwise it applies the next time the app is reopened. A fresh install from the App Store
  starts on the screens in that App Store version and updates the same way. If something looks out of
  date, fully close the app and reopen it (once or twice).
- **Notifications (iPhone):** the first time someone is in the app after confirming their email, a
  "Stay in the loop" pop-up (GMP logo top right) asks: "Turn on notifications" shows iPhone's Allow prompt, "Not now"
  skips it (the welcome pop-up comes after). Anyone who skipped sees a "Turn on notifications" card
  on the main screen ("Turn on"). Apple shows its Allow prompt only once, so if they tapped "Don't
  Allow" or dismissed the card, turn them on in iPhone Settings →
  Notifications → Golf Majors Pool. To turn them off, same place. Notifications we send: picks open
  (Monday), a reminder at 7 PM (their own time zone) the evening before lock if they haven't picked,
  "picks lock soon" about 2 hours before the lock (if they still haven't), your golfer takes the solo
  lead, you're in / out of the money, tournament final, you've been paid, messages from your
  commissioner (Pool Announcement). Commissioners also get "picks are open: tell your pool", "[member]
  submitted their picks" and, at 8 PM their time the evening before lock, a "<tournament> last call ⏰"
  with how many still need picks (tapping it opens Message Your Pool on the Last call text). A
  commissioner who hasn't made their own picks also gets the 7 PM and "picks lock soon" reminders like
  any member, their "picks are open" push ends "and make your own 6 picks too", and the 8 PM last call
  adds "Your own picks aren't in yet either!". The lookup's `notificationDevices` says how many iPhones are registered for the
  account (0 = notifications aren't on for any device).
- Website: no push notifications; email is used for codes, resets, and renewal and setup reminders.
- **Season reminders for commissioners (push + email, mid-morning US time):**
  - *Renew:* a league that hasn't renewed its season pass gets reminders about
    3 weeks before The Players (or the league's first tournament), and the week of each major still
    to come. Nothing is sent in the fall.
  - *Set up your pool:* a league that is active for the season (renewed, or free founder league) but
    whose "Get ready" checklist in Commish isn't done: season-long pool yes/no for this season, entry
    fees plus how members pay (Venmo on with their Venmo added, or Venmo off with a payment note), and a payout plan. A league with no entry
    fees counts as a free league: only the season-long pool question is needed. Sent about 4 weeks before
    The Players, again in the last 10 days before it, and once in the week before the next major for a
    league still not set up after The Players. At most three a season, never more than one reminder
    a day per commissioner (renewal goes first), and they stop as soon as the checklist is done. The
    message names exactly what's left. A league with no other members that didn't play last season
    gets a single email a season and no push. There's no separate opt-out: finishing setup stops
    them (push can be turned off in iPhone Settings). Escalate anyone who wants the emails stopped.
- Crash or bug: ask for iPhone model, iOS version, what they tapped, and a screenshot. Draft a thank-you
  and investigate (AGENT.md "Bug reports").

## 12. Commissioners

Point commissioners to the "Commissioner Guide" tile at the top of the Commish tab. Their account menu
is the person icon at the top right of the header, above the "Commish" tab (§5 "Commissioners: where
your account things are"). The Commish tab, top to bottom: "Viewing league" card, "Commissioner Guide", the "Get ready for <season>"
setup card (only until every required step is done), then the tools grouped by when you use them:
  - **"This Week" + the tournament's name** (the next tournament), top to bottom: "Payouts" (shows this
    week's 1st · 2nd · 3rd amounts), "Entry Fee Tracker" (shows "N of M paid"), "Message Your Pool"
    (ready-to-send group text), "Pick Submissions" (shows "N submitted · N still need"), "Pick
    Popularity" (shows how many golfers have been picked) and "Pay Winners". Pick Submissions and Pick
    Popularity open as pop-ups (title in the colored header, close with the ✕). The body starts with
    the tournament name and a count ("N of M in", or "N golfers · N teams"). Pick Submissions shows a
    progress bar, then "Submitted" and "Still need" side by side (tap a submitted name to see their
    picks); Pick Popularity ranks golfers by how many teams picked them (tap a name to see who picked
    them, a photo for the golfer card).
  - **"Members"**: "Member Management", "Invites" (shows the league code; opens the Leagues panel with
    "Share invite" and "New code") and "Pool Announcement" (a pop-up and notification for everyone).
  - **"Season Setup"** (set once a season): "Tournaments This Season", "Entry Fees" (& Venmo; shows the
    fee and the Venmo members pay) and "Season Pool".
  - Then "Contact us" / "Sign out".
- **Q:** The "Get ready for <season>" / "All set for <season>" box disappeared from my Commish tab. **A:** That's normal:
  it goes away once your season is set up, and comes back when the next season starts. To invite
  people, use Commish → "Members" → "Invites" (or the "Leagues" button at the top). To change a
  setting, use "Season Setup".
- **Q:** Where did Pick Submissions / Pick Popularity go? **A:** Commish tab → "This Week": they're
  rows there now, for that week's tournament. Tap one to open it.
- **Q:** Where did Entry Fees go? / I can't find the money tools. **A:** Commish tab: the weekly ones
  (Entry Fee Tracker, Payouts, Pay Winners) are under "This Week"; the fee itself and Venmo are under
  "Season Setup" → "Entry Fees".
- **Q:** What's the difference between Message Your Pool and Pool Announcement? **A:** Message Your
  Pool (under "This Week") is a ready-made group text with the week's lock time, fee and link that you
  send from your phone. Pool Announcement (under "Members") is a short note that pops up in the app
  and as a notification for everyone, any time.

- "Member Management" — everyone in the league: a list with "Display Name", "Email", Venmo (Venmo
  leagues), "# of Tourn. Submitted Picks" and "Edit", a "C" badge on the commissioner, and a "Search
  members" box. So the commissioner can see each member's sign-in email (and, in Message Your Pool, their mobile
  number and Venmo). Tap a member's pencil: under Profile, "Name" ("First name" and "Last name", both required, "Save name")
  and Venmo (a commissioner can add a Venmo for a member who has none, but can't change one the member
  added themselves: "<Name> added their own Venmo, so only they can change it…"); under Picks, "Manage
  or submit picks" (works after the lock, for the current tournament only) and "Clear picks"; under
  Membership, "Make commissioner" (hands the league over; see §15.11) and "Delete member" (removes them
  from the league; an account in no other league is deleted). Each asks in a pop-up first: "Make <name>
  commissioner?", "Delete <name>?" (or "Remove yourself from <league>?") and "Clear <name>'s picks?".
  The pop-up's top line says "Commissioner" or "Member"; in the list, the commissioner has a "C" badge.
  The screen opens at the top (header, member count, "Search members" box) wherever the Commish tab
  was scrolled. On a phone the table scrolls sideways: a blue "Swipe the table for email, Venmo & picks"
  line with an arrow sits above it (it fades to gray once the table has been swiped), and the name and
  Edit columns stay put while the rest slides.
  **Q:** "I can't see members' emails or Venmo in Member Management on my phone." **A:** Swipe the
  table left; Email, Venmo and the picks count are to the right of the names.
- "Add member" (top right of Member Management) — opens an "Add a member" popup to make an account for
  someone who won't sign up themselves, so the commissioner can enter their picks. First name, last name, email and
  password (8+ characters) are required (missing a name: "Enter their first and last name."); the commissioner shares the email and password with them.
  Mobile and Venmo are optional (Venmo only shows in leagues with Venmo on). Errors appear in red in
  the popup; on success it closes and shows "Member added." A person added without a mobile number is
  asked for one the first time they open the app. It only makes **new** accounts: an email that already
  has one gets "An account with that email already exists.", so send that person the league code or
  invite link instead. A full league or an expired pass blocks it too (§6).
- "Pick Submissions" (Commish tab → under "This Week", for the current tournament; opens a pop-up) — two lists, "Submitted" and
  "Still Need", each with a count (sort A–Z / Newest). Tap a submitted name to see their roster with
  "Left Over: $…" and an "Edit" button. "Pick Popularity" (the next row under "This Week", also a
  pop-up) shows how many teams picked each golfer for that tournament (tap a golfer's name to see who,
  or their photo for the golfer card). Both work before the lock: the commissioner can see everyone's picks.
- The "Leagues" button on the "Viewing league" card at the top (there's no separate Invite & Leagues
  tool any more) opens the Leagues panel: switch leagues, the league code with the invite button and
  "New code" side by side, join or create a league, and "Delete league". On a phone (and in the iPhone
  app) the invite button is **"Share invite"** and opens the share sheet (Messages, WhatsApp, email…);
  on a computer it's **"Copy invite link"** and copies the text. Either way it carries "Golf Majors
  Pool", the invite link (golfmajorspool.com/download?join=<code>&league=<league>), "League Code: <code>" and "League
  Name: <league>". The share sheet shows the GMP icon next to "Golf Majors Pool" at the top, and in
  Messages the link arrives as a card with the GMP icon. With the app on their iPhone it opens the app
  (sign in, then Join with the code filled in); on the website the same after sign-in or sign-up; on an
  iPhone without the app it goes to the App Store, so the friend types the code from the message (§6).
- "Message Your Pool" — the tournament-week text ("Picks are open" / "Last call ⏰" tabs), as a "Group
  text" or "One by one" (texts only: no app notification from here; that's Pool Announcement).
  - **"Texts from Golf Majors Pool" / "Send texts for me"** (only once texting is switched on, i.e. Twilio
    is set up; until then this card doesn't show): a card above "Text message". It counts members who still
    need to pick and turned on "Text me league reminders" ("N members have texts turned on"). "Send N texts
    for me" → confirm → the app texts each one separately from the Golf Majors Pool number (one at a time,
    not a group). Then "Sent N" (plus "N replied STOP" / "N didn't go through (text them below)"), and
    those members show as texted, so Group text / One by one is left with the rest. Each member gets each
    message (Picks are open, Last call) from the app at most once per tournament. "N haven't turned on
    texts, so text them the usual way below." The text (no money in it: carriers block gambling-looking
    texts) is "Golf Majors Pool: <event> picks are open in <league>. Locks <day time>. Make your picks:
    golfmajorspool.com/download Reply STOP to opt out" (Last call: "Last call for <event> picks in
    <league>."); the lock time is in each member's own time zone. Limits: 6 sends a day per
    commissioner ("That's enough texts from the app for today…"), 200 members per send, not after picks
    lock ("Picks are already locked for this tournament.").
  - **Q:** Can the app send the texts for me instead of me sending them one by one? **A:** Yes, to members
    who turned on "Text me league reminders": Message Your Pool → "Send texts for me". Everyone else still
    gets the usual Group text / One by one from your phone. Ask members to turn texts on in Settings →
    Mobile number.
  - Both texts go only to members who **haven't picked yet** ("N already picked, so they're left out";
    once everyone has: "Everyone has made their picks" / "No one left to text").
  - Texts need mobile numbers. With none saved the button is "Add phone numbers"; "N members have no
    number yet · Add" lets the commissioner type one in ("Enter a 10-digit mobile number." if it's
    short). A number the member saved themselves is never overwritten.
  - Group texts open Messages with up to 25 people each ("Open group text (N)", or "Open group 1 of 2"
    for bigger lists). One by one walks down the list ("Text one by one (N)", then "Keep texting (N
    left)"). Each person opened shows "Texted <time>" with "Undo" (for a text never actually sent);
    "Undo all" and "Start over" reset it. The app can't tell whether the text was really sent.
  - Before picks open it warns "Picks aren't open yet" (members can't pick if they get it now).
  - The message can be changed: "Edit", "Copy", "Share" (phones) and "Reset" (back to ours).
  - Both messages start "⛳ Golf Majors Pool" and include "📲 Make your picks: golfmajorspool.com/download".
    The message shown in the box (and what "Copy" and "Share" send) also has "New to Golf Majors Pool?" /
    "Get the app, make an account & join", then (after a blank line) "League Code: <code>" and "League
    Name: <league>" on their own lines (the "Picks are open" text then ends "Good luck!").
  - Texts opened from the app ("Open group text" and "Text one by one") go only to league members, so
    those join lines and the league code and name are left out (the commissioner's own edits are kept;
    if they removed or changed the "New to Golf Majors Pool?" lines, the text is sent as it is). A
    one-by-one text to a member who has **never signed in** also has "User: <their sign-in email>" on its
    own line (blank lines above and below) right after the picks link; members who have signed in before
    don't get it, and the group text never has it. "Signed in" means the account has signed in at least
    once (`users.last_sign_in_at`, set at each sign-in; accounts from before Dec 2026 count if they had a
    session, a device for notifications, or had used the tips). Code: `forMembers` / `withUserLine` in
    `app/lib/pool-message.ts`, `memberText` in `app/pool-outreach.tsx`.
  - The link: on an iPhone with the app it opens the app on their picks; on an iPhone without it, the App
    Store; anywhere else, the website on their picks. Not signed in? They sign in (and finish any setup
    steps) and land on their picks — the link is remembered for 24 hours. A brand-new App Store install
    can't carry the link through, so after installing they open the app, join with the code and pick.
  - **Q:** I tapped the link in the commissioner's text but I wasn't logged in. **A:** Log in — it takes you
    straight to your picks afterwards (within 24 hours of tapping). If you just installed the app, open
    it, sign up, join with the League Code in the text, then tap "Make picks".
  - **Q:** I already have the app — why does the text say "Get the app"? **A:** That line is only for people
    who are new. If you have the app, tap "Make your picks" and it opens your picks.
  - **Q:** (Commissioner) Why don't my texts include the league code anymore? **A:** Texts you open from
    Message Your Pool go to people already in your league, so they don't need it. To send the code to
    someone new, use "Copy" or "Share" — that version still has the code and league name.
  - **Q:** (Commissioner) Why did one member's text show their email and another's didn't? **A:** The
    "User:" line is only added for members who have never signed in, so they know which email to sign in
    with.
- "Pool Announcement" — a quick update to everyone (app notification + pop-up). "TITLE" (starts as
  "Commissioner Announcement", up to 60 characters) and "MESSAGE" (up to 400). "Send to N members", then
  "Tap again to send to N". Members with notifications on get an app notification; everyone who opens
  the app within 7 days sees a pop-up ("FROM <NAME>", "Got it"). No email is sent. "RECENT" lists the
  last ones with "Seen by X of Y". Up to 3 per league per 7 days ("You can send 3 announcements a
  week. Try again in a few days."). "No one else is in your league yet." → invite people first.
- "Entry Fees" (titled "Entry Fees & Venmo" when Venmo is on) — the fee per tournament (blank = no
  fee), Venmo on/off, "How members pay you", and the commissioner's own Venmo ("Add Venmo" / "Change").
- "Entry Fee Tracker" — who has paid, for the current tournament only. Its pop-up is headed "Entry Fees"
  with "<tournament> · $30 entry". Only members who have submitted picks are listed ("Members show up
  here once they submit their picks."). "Mark paid" confirms a payment; to undo, tap the green "Paid"
  and confirm "Mark <name> as not paid?". Venmo leagues also get "Check my Venmo payments". No fee set:
  "There's no entry fee set for <tournament>. Set entry fees".
- "Payouts" — "<tournament> right now" (the tournament name in its tab lettering and colour, on the same line as the text: USOPEN
  with no "the", THE OPEN stacked as on its tab (in the button, the words sit halfway between THE and OPEN); the button's label shrinks to stay on one line; entries × fee
  = pot, with a season pass it reads "N entries × $fee − $Y = $left pot"; "From your plan. Updates as picks come in."), with outlined buttons "Set exact amounts for <tournament>" (and
  "Use the plan instead" when exact amounts are in use), and below it the **Payout Plan** card (sliders
  icon, "How every pot is split. Tap to change" on one line, arrow) that opens the plan editor
  ("Payout Plan", with a "Back to <tournament> payouts" button at the top to go back; the Season Pass "Details" view has the same button).
  - **The pot** is the entry fee × everyone who has picks in for that tournament, the commissioner
    included, **whether or not they've paid**. Amounts grow as picks come in.
  - The plan pays **up to 3 places**: "Winner only", "Top 2" or "Top 3" (no top 5). "Winner only" is
    always 1st = 100% of pot (nothing to set). With Top 2/Top 3 each place is "% of pot", "$ amount",
    "× entry fee" (2× = doubles their money) or "The rest". "Round to the nearest"
    $1, $5 or $10. "Try it" previews the amounts for any number of entries. Then "Save payout plan".
  - One-off amounts for one tournament: "Set exact amounts for <tournament>" → type 1st/2nd/3rd →
    "Save exact amounts" (they stay as typed even if more picks come in). "Use the plan instead" goes
    back to the plan.
  A blue box at the top of the plan editor ("Recommended to start:" / "Our recommended plan:") has a
  "Use this plan" button that fills in our recommended split (the one the founder league plays): 3rd
  doubles their entry fee, 1st gets 70% of what's left, 2nd the rest, to the nearest $5. The
  commissioner still taps "Save payout plan".
  Small pots: 1st is always paid the most. If the plan would pay a lower place more (e.g. 3rd
  "doubles their money" out of a 2-entry pot), the amounts move up so the biggest goes to 1st, and
  money for a place there weren't enough entries to fill goes to 1st. So 1 entry at $30 pays 1st $30;
  3 entries pay $60 / $20 / $10; from about 8 entries the plan pays exactly as written.
- "Season Pool" — an optional season-long buy-in and prize, set each season ("<season> Season Pool":
  "Yes, season pool" / "No, tournaments only"; Yes → "Season buy-in" and a plan → "Save season pool").
  The app doesn't track who paid the buy-in (no tracker; the commissioner collects it). The season pot
  on Reports → "Season Standings" is the buy-in × everyone in the season standings, paid or not. Once
  the last major the league plays is final, the commissioner pays season winners from that same
  report ("Pay on Venmo" next to each winner, Venmo leagues only; otherwise pay them directly). Members
  tied for a paid place split those places' prizes evenly, and each gets their own box and button (§15.6).
- "Pay Winners" — after the tournament is final; also a button on the Standings tab (only the
  commissioner sees it; "Mark Winners Paid" when Venmo is off). It shows the tournament picked on the
  Standings tabs, so to pay an earlier tournament's winners, tap that tournament's tab first. Places
  1–3 only. Buttons: "Pay $X on Venmo", "Paid another way (cash, Zelle…): mark as paid", "That's you:
  mark as paid", "Mark unpaid"; with Venmo off, "Mark $X as paid". Not final yet: "You can pay winners
  once <tournament> is final…". No amounts: "No payouts are set for <tournament>. Set them up in
  Payouts, then come back here." Each paid winner gets "You've been paid 💸".
- Look of these pop-ups (every league except the founder league): the header takes the upcoming
  tournament's color, the same as the main header (navy for THE PLAYERS and The Open, green for the
  Masters, gold for the PGA, red for the U.S. Open), and their main buttons (Save, "Mark $X as paid",
  "Send to N members", "Open group text") match it; Venmo buttons stay Venmo blue. A tournament name in a pop-up header (e.g. the
  Entry Fee Tracker's "THE PLAYERS · $30 entry") is in that tournament's tab lettering, in white. The
  Entry Fees pop-up lists each tournament in its tab lettering and color. Pay Winners no longer names
  the tournament in its header; each winner's "For:" line shows it in tab lettering, e.g.
  "THE PLAYERS 1st Place" (the Venmo note itself is still plain text, "Players Champ GMP 1st Place").

Key points:
- Before the season: the "Get ready" checklist at the top of the Commish tab, headed "Get ready for
  <season>" with "N of M done · about 3 minutes" (season pass, entry fees, payment method, payouts,
  invites). Rows: "Renew for <season>" (only when expired), "Tournaments this
  season" (Change), "Season-long pool?" (Yes / No; if "No" fails to save, a red message shows under it),
  "Entry fees & how members pay" (a free league shows "Free league: no entry fees" with **Set fees**),
  "Payouts", and "Invite your members" (how many are in the league, **Invite** opens the Leagues panel).
  Once every required row is done the card disappears for the rest of that season (there is no "You're
  all set" line any more). Every setting is still under "Season Setup", and inviting is under
  "Members" → "Invites". The card comes back when the league moves to the next season, because that
  season's choices (season pool, etc.) aren't made yet. Code: `app/admin-setup-card.tsx`.
  Tapping "Add Venmo" inside Entry Fees opens the Venmo pop-up on top, so fees typed but not saved yet
  are still there when it closes. Suggested setup: $30 per tournament, top 3 paid (3rd doubles their
  money, 1st 70% of the rest, 2nd the remainder). The Commissioner Guide only describes it; the
  "Use this plan" button is in the Payouts pop-up, under the "Payout Plan" card, and the fee is set in Entry Fees.
- Tournament week: "Message Your Pool" on Monday; the Entry Fee Tracker shows who's in and paid;
  late picks via Member Management. Reminders: in the last two days before picks lock, Message Your
  Pool switches to a "Last call" text for members who still haven't picked. (There are no reminder
  emails a commissioner sends from the app.)
- After it's final: "Pay Winners"; results save to Past Results (Reports → "Pool Standings History");
  season standings in Reports → "Season Standings"; winners in Reports → "Hall of Champions".
- Not playing a tournament (e.g. The Open)? Commish → "Tournaments This Season" (pop-up "<season>
  Tournaments") → Skipped, before its picks lock. Changed their mind: switch it back to "Playing", or
  tap "Play it after all" on that tournament's "Skipped" card, until the lock. See §7 "Which
  tournaments a league plays".
- New join code: Leagues → "New code" opens a "Change league code" card with two tabs. "Random" starts on
  the current code and "Shuffle" puts up a new 6-character one (tap again for another); "Custom" lets them type their own (6–12 letters and
  numbers, shown in capitals, with a count like "7/12"). Then "Save code". Nothing changes, and the old code keeps working,
  until "Save code". Saving the code they already have shows "That's your current code" (tap Shuffle,
  or type a different one). The card warns "Once you save, <old code> and invites already sent stop
  working. Current members aren't affected." No two leagues can have the same code: a custom code in use
  gets "That code is taken by another league. Try a different one." (a random one that's taken is
  swapped for another automatically). A green "New code is live. Old link no longer works." shows for 5 seconds.
- Step down: Member Management → the member → "Make commissioner" → "Make commissioner" in the
  "Make <name> commissioner?" pop-up. A league has exactly **one** commissioner: the old one becomes a
  regular member and can't undo it themselves. Handing over in the app sends the new commissioner no
  email or notification, so tell them. What changes: Venmo entry fees now go to the **new**
  commissioner's Venmo (if they haven't added one, members can't pay on Venmo and the "Entry fees & how
  members pay" step shows as not done until they add it in Entry Fees). The fees, payment note, payout
  plan and history stay with the league. "Every league has one commissioner. Hand the role to another member instead." means they
  tried to remove the role without handing it over. If the commissioner asks us to do it (from the
  address they sign in with), the agent sends them a confirmation link (`request-commissioner-handover`,
  §17); they open it and tap "Make <name> commissioner". The new commissioner must already be in the
  league, and gets an email (and an app notification) once it's done. A **member** asking to take over
  from a missing or silent commissioner → escalate.
- A commissioner can remove themselves in Member Management ("Remove yourself from <league>?"); see §6
  "Deleting the only commissioner in Member Management".
- Picks open/lock, the lock time, WD/DQ marks, round leaders and the winner's tiebreak score are set
  by Golf Majors Pool for every league ("Picks open and lock for every league at once, so only Golf
  Majors Pool can change them.").
- Creating a new league is not open to everyone yet ("Creating new leagues opens soon.").
- League names are unique across the app (ignoring capitals and extra spaces). "A league with that
  name already exists. Please choose a different name." → pick another name. Names are 3 to 60 characters.
- Payout and fee errors: "Enter entry fees between $0 and $10,000.", "Enter a season buy-in between $1
  and $10,000.", "Choose how <n> place is paid.", "Enter an amount for <n> place." — fix the value shown.
  More in §16 (percentages, "the rest", places); how the plan math works in §15.3.

**Common commissioner questions**

- **Q:** How do I see who hasn't made their picks yet? **A:** Commish → "This Week" → "Pick
  Submissions": "Still Need" lists them, "Submitted" lists who's in (tap a name to see their roster).
- **Q:** How do I text everyone to make their picks? **A:** Commish → "Message Your Pool" → "Picks are
  open" (or "Last call ⏰") → "Group text" or "One by one". It only texts members who haven't picked
  yet and who have a mobile number; add missing numbers with "Add phone numbers".
- **Q:** What's the difference between a text and an announcement? **A:** Message Your Pool opens your
  own Messages app to text members who still need to pick. "Pool Announcement" goes to everyone in the
  league as an app notification plus a pop-up in the app (no text, no email), up to 3 a week.
- **Q:** A member missed the deadline / picked wrong. Can I fix it after picks lock? **A:** Yes, for the
  current tournament: Member Management → the member → "Manage or submit picks" → "Submit roster". The
  league sees "Picks changed after the lock by <name> · <date>". An earlier tournament (after the
  Monday it ended) can't be changed in the app: escalate.
- **Q:** Can I fix my own picks after the lock? **A:** No ("Your own picks are locked like everyone
  else's…"). A league has only one commissioner, so we fix them: escalate.
- **Q:** I tried to add someone and it says "An account with that email already exists." **A:** They
  already have an account. Send them your league code or invite link (Commish → "Leagues" → "Share
  invite", or "Copy invite link" on a computer) and they join with it.
- **Q:** How is the pot worked out? Do unpaid people count? **A:** Entry fee × everyone with picks in,
  you included, paid or not (less the season-pass share). Collect from anyone still showing "Not paid
  yet" in the Entry Fee Tracker; we never hold or move money.
- **Q:** Can I pay the top 5? Or set my own amounts for one week? **A:** The plan pays up to 3 places.
  For one tournament, Payouts → "Set exact amounts for <tournament>" → "Save exact amounts"; "Use the
  plan instead" goes back.
- **Q:** I want to delete my account but I run our league. What happens to it? **A:** Settings → "Delete
  account". Under "Make someone else commissioner" pick a member → "Make commissioner"; the league
  carries on with them in charge. Or tick "Or delete <league>…" to delete it for everyone.
- **Q:** Can someone help me run the league / can we have two commissioners? **A:** Not right now: each
  league has one commissioner. You can hand the league to someone else (Commish → "Member Management" →
  the pencil by their name → "Make commissioner"); entry fees, paying winners and the season pass then
  move to them.
- **Q:** I picked "Winner only" but can't change the percentage. **A:** Winner only always pays 1st the
  whole pot (100%). To split it, pick "Top 2" or "Top 3".
- **Q:** How do I pay the winners of an earlier tournament? **A:** On Standings, tap that tournament's
  tab, then "Pay Winners" (or "Mark Winners Paid").
- **Q:** How does the season pool money work? **A:** You collect the buy-in yourself (the app doesn't
  track it). The pot is the buy-in × everyone in Season Standings. After the last major, pay the winners
  from Reports → "Season Standings" ("Pay on Venmo" in Venmo leagues).
- **Q:** How do I hand the league to someone else, and what changes? **A:** Member Management → the
  member → "Make commissioner". You become a regular member and can't undo it. Tell them yourself (the
  app doesn't notify them), and ask them to add their Venmo in Entry Fees: Venmo entry fees go to them
  from now on.
- **Q:** We're not playing a tournament / we skipped one by mistake. **A:** Commish → "Tournaments This
  Season" → "Skipped" or "Playing", or "Play it after all" on the Skipped card, any time before its
  picks lock. After the lock: escalate.
- **Q:** What can I see about my members? **A:** Their sign-in email (Member Management), their picks
  before the lock (Pick Submissions), their Venmo and mobile number, and who has paid. Not their
  password.
- **Q:** Where are my account settings as commissioner? **A:** The person icon at the top right of the
  header, just above the "Commish" tab → "Settings" (name, password, mobile, delete account). See §5.

## 13. Reports

Reports tab, pick one from the menu: "Season Standings" (points from every major added up; with a
season pool, "Season pot: N players × $buy-in" and what each place wins; once the season is complete
the commissioner sees "Pay on Venmo" next to each season winner in Venmo leagues; tied winners show
"T2" etc. and split the prizes of the places they share), "Hall of Champions" (every winner in the league's
history, most titles first), "Player Pick Summary", "Pool Member Pick History", "Pool Member Pick
Summary", "Player Performance Summary", "Pool Standings History" (past results by tournament and year).
Past results are kept per league; a new member sees the league's history, not other leagues'.
- **Player Pick Summary** (pick a tournament, then sort by "Times Picked" or "Salary"): one bar per
  golfer someone picked, the golfer's salary for that event inside the bar, and how many picked them at
  the end. An event with no saved salary list (the 2026 Players, Masters and PGA were played before
  lists were kept per event) shows no salaries, with "Salaries weren't saved for this event" (", so it's
  sorted by finish" when sorted by Salary). The app admin can fill one in on the salary upload page by
  picking the tournament and its **Season** (a past season's list only fills in Reports and that event's
  standings, never the pick sheet).
  - **Q:** Why is there no salary on the bars for the Masters? **A:** We don't have that event's salary
    list on file, so there's nothing to show. The pick counts and finishes are still right.

## 14. Legal

- Terms: https://golfmajorspool.com/terms.html · Privacy: https://golfmajorspool.com/privacy.html
- Operated by Tucker App Studio LLC. Users must be 18+, and are responsible for making sure pools are
  legal where they live. Any legal or privacy question → escalate.

## 15. How it works and why (with where it lives in the code)

The rules behind the numbers, for "why does it…" emails. Each topic: the rule, why, an example, edge
cases, and where the customer sees it. The **Code:** lines are for the agent (to check the current
behavior on `main`); never quote file or function names to customers. Prices in examples are today's;
if `app/lib/league-passes.ts` says otherwise, work the example again with the real numbers.

### 15.1 The pot

- **Rule:** a tournament's pot = the entry fee × the number of members with picks in for it (6 golfers
  saved), the commissioner included, **paid or not**. Payment status never changes the pot.
- **Why:** the app can't know who will pay; the commissioner collects from everyone who played. The
  Entry Fee Tracker shows who still owes.
- **Example:** $20 fee, 17 members with picks → $340 pot, even if 3 haven't paid yet.
- **The commissioner's own entry:** it counts in the pot like anyone's, but they don't pay it to
  themselves. So with the commissioner plus 16 members picking at $20: pot $340 (17 entries), and the
  hub's "Entry Fee Tracker" row reads "N of 16 paid". The commissioner gets no "Submit & pay", no Venmo,
  no fee card and no "Entry fee" reminder. "Payouts" adds "Includes the commissioner's own entry…"
  under the entries line.
  **Q:** "Do I have to pay my own entry fee as commissioner?" **A:** No. Your entry still counts in the
  pot and payouts (the money you'd pay is already yours), but the app never asks you to pay it.
- **Edge cases:**
  - A skipped or missed tournament (§7) has no pot (it counts 0 entries) and no payouts, even if picks
    were saved before it was skipped; those picks are kept but ignored.
  - The pot moves as picks come in, so payouts shown before the lock are "so far".
  - **Which event's pot is on show:** each tournament tab shows this season's event once anyone has
    picks in it; until then it keeps showing the last one played (so last year's Masters payouts stay
    up until someone picks for this year's). If the last one was skipped, it shows the upcoming one.
- **Customer sees it:** Commish → "Payouts" and "Entry Fees" (commissioner), the Details tab and the
  tournament-week text (members).
- **Code:** `app/lib/pool-store-postgres.ts` → `loadPool` (`entriesFor`, `entrantRows`), `payoutDisplaySeason`.

### 15.2 Season-pass payback (commissioner gets the pass back)

- **Rule:** in a league with entry fees, what the commissioner paid for the season pass comes out of the
  tournament pots automatically, **before** the payouts are worked out. Nobody turns it on or off.
  - It's split only over the tournaments the league **plays** that season. Skipped and missed
    (league started mid-season) tournaments get no share.
  - A pass or upgrade counts only toward tournaments that lock **after** it was bought. A tournament
    already under way keeps the share it had.
  - Whole dollars, equal shares: the price is rounded **up** to the next dollar, divided by the
    tournaments it's split over, and each share is rounded **up** to a whole dollar. Every tournament
    takes the same amount, so the commissioner can get back a few dollars more than the price.
  - A pot too small for its share (no entry fee, very few entries) pays what it can, and the rest
    rolls on to the later tournaments.
  - Founder leagues ("Free for life") paid nothing, so nothing comes out.
- **Why:** so running a league costs the commissioner nothing; members share the cost through the
  pots. Splitting over played tournaments only means the commissioner is always paid back in full.
- **Examples** ($44.99 pass for 30 members → $45):
  - All 5 played: $9 from each pot.
  - The Players skipped (4 played): $45 ÷ 4 = $11.25 → $12 from each pot ($48 in all).
  - League created after The Players locked (it's "missed", so 4 played): the same, $12 each.
  - Only 3 played: $15 each.
  - $24.99 (15 members) bought before the season ($25 → $5 from each of 5), then upgraded to 30
    ($19.99 → $20) after two tournaments had locked: the upgrade is split over the last three,
    $20 ÷ 3 → $7 each. Pots give $5, $5, $12, $12, $12 ($46 in all).
  - A first-tournament pot of only $4 (with $9 due): it gives $4, and the $5 rolls on: $4, $14, $9, $9, $9.
  - Other sizes, all 5 played: $9.99 → $2 each · $24.99 → $5 each · $79.99 → $16 each ·
    $99.99 → $20 each. A pass bought at an old size (before December 2026) is paid back at the price
    it was sold for ($8.99, $24.99 or $49.99).
- **Edge cases:**
  - Exact amounts typed in for a tournament (§15.3) replace the plan, but the pass share **still comes
    out of the pot first**, the same as with the plan. The exact-amounts box says "$X still comes out of
    the pot first for your season pass, so $Y is left to pay out right now", and warns if the amounts
    add up to more than that (the pot can still grow as picks come in, so it warns rather than blocks).
    Members see the share on Details and in the tournament-week text either way.
  - A future tournament nobody has picked yet shows a $0 share for now (its pot is $0); the planned
    share is in the "Your season pass is paid back to you" box (Entry Fees).
  - The season pool (§15.6) is never used for the pass.
- **Customer sees it:** commissioners: the "Your season pass is paid back to you" box (what they paid
  and each tournament's share) in Commish → "Entry Fees"; in "Payouts", one line at the top ("$X season
  pass is paid back: $Y from each pot", small underlined **Details** → each tournament's share, or "Skipped"/"Missed" for one the league isn't playing, current one highlighted) and the pot line "N
  entries × $fee − $Y = $left pot", with the payout amounts already reduced. Members: the Details tab line "$X from each pot pays your commissioner
  back for the league's season pass, split evenly across the tournaments your league plays." and the
  tournament-week text "(after $X for the season pass)". Members never see the pass price.
- **Code:** `app/lib/payout-plan.ts` → `seasonPassShares`; `app/lib/pool-store-postgres.ts` →
  `loadPool` (`passRows`, `playedIds`, `passesFor`, `passShareFor`, `pool.passPayback`);
  `app/lib/league-passes.ts` → `passPriceUsd`; box: `app/pass-payback-note.tsx`.

### 15.3 Payout plan math

- **Rule:** the commissioner sets one plan for the league (1 to 3 places), applied to every
  tournament's pot (after the pass share). Each place is one of: a dollar amount ("$60"), a multiple
  of the entry fee ("2× the entry fee", "their entry fee back"), a percent, or "the rest".
  1. Dollar and entry-fee amounts come off the top first, 1st place first.
  2. Percents are of **what's left** after those, each rounded to the plan's $1, $5 or $10.
  3. "The rest" gets whatever is left. With no "rest", percents must add up to 100%, and the place
     with the biggest percent takes (or gives back) the few dollars rounding leaves over.
  4. The amounts are put in order so 1st is always paid the most.
  5. With fewer entries than paid places (2 players, top 3 paid), the places nobody could finish in go
     to 1st.
  - No place is ever paid more than is left, so payouts never add up to more than the pot.
- **Why:** set it once and the amounts update themselves as picks come in; rounding keeps Venmo
  amounts tidy without losing any money.
- **Examples:**
  - Founder plan (70% of what's left, "the rest", 2× entry fee for 3rd, to $5), $30 fee, $600 pot:
    3rd $60 off the top, 1st 70% of $540 = $378 → $380, 2nd the rest $160.
  - Same plan, $20 fee, $60 pot (3 players): 3rd's $40 comes first, 70% of $20 = $14 → $15, the rest $5;
    then sorted so 1st is paid most: **$40 / $15 / $5**.
  - Same plan, $20 fee, only 2 players ($40 pot): **$40 / $0 / $0** (all to 1st).
  - 60/30/10 to $5, $340 pot: $204 → $205, $102 → $100, $34 → $35 = $340. With $10 taken for the
    pass ($330): $200, $100, then 3rd is capped at the $30 left.
- **Edge cases:** the plan's rules ("Only one place can get "the rest".", percents over 100%, percents
  not 100% without "the rest") are in §16. **Exact amounts** ("Set exact amounts for <tournament>")
  replace the plan for that one tournament until "Use the plan instead". The box shows what's left to pay
  out after the season-pass share and warns ("These add up to $X, more than the $Y in the pot…") when the
  amounts are more than that; it doesn't block saving, since the pot grows as picks come in.
- **Customer sees it:** Commish → "Payouts" (with a live preview); the Details tab ("Top 3 paid: …").
- **Code:** `app/lib/payout-plan.ts` → `computePayouts`, `planProblem`, `parsePayoutPlan`,
  `FOUNDER_PAYOUT_PLAN`; screen: `app/payout-plan-ui.tsx`.

### 15.4 Standings order and tiebreakers

- **Rule:** entries are ranked by total points. Ties are broken in this order, each step only if the
  one before leaves them tied:
  1. Fewest holes still to play (only matters during play; everyone is 0 once it's final).
  2. **Tiebreak prediction** closest to the champion's 4-round **total strokes** (e.g. 274, not −14).
  3. Had the champion on their roster.
  4. Fewest golfers who missed the cut (a WD or DQ counts here too).
  5. Best golfer's points, then 2nd best, and so on.
- **Why:** money places need one winner each, so the app always produces an order; the stroke guess
  settles nearly every tie.
- **Example:** champion shoots 274. A and B both have 412 points; A guessed 272 (off by 2), B 277 (off
  by 3) → A places ahead.
- **Edge cases:**
  - The tiebreak must be a 3-digit number (100–999); "Submit roster" stays greyed out without one. An
    older entry with no guess saved shows "—" in the Tiebreak column and **loses** the guess step to
    any entry that has one (two with no guess move on to step 3).
  - The champion's total is filled in automatically once the tournament is final (Golf Majors Pool can
    also enter it, §12). Before that, tied entries are just listed by the lower guess; it isn't final.
  - **No split money:** each paid place goes to one entry (the one the tiebreakers put there). Two
    entries identical on every step is practically impossible; if it happens, escalate.
  - **The asterisk.** Only on **final results**, and only when the tie decides a place that **pays**
    for that league's tournament, read from its payout plan (a pool that pays 1st only shows it only for a tie for 1st; one paying 3 places shows it for ties at 1st, 2nd or 3rd). The entry the tiebreaker put ahead gets an orange **\*** just
    to the right of its points. A tie lower down (no money at stake) or during play gets no asterisk,
    and neither does an unbreakable co-tie. Tapping it opens "Tiebreaker Rules": a one-line box with
    the numbers ("Megan Price over Sarah Kim at 374 pts: guessed 276 vs 278, champion shot 276."), then
    steps 2–5 above shown as **four numbered steps** (1 = tiebreak guess … 4 = best golfers), with the
    deciding one highlighted "Decided it". Holes left is a one-line note at the top, since it never
    decides a final result. It fits on one screen, no scrolling.
    The first time a member sees a star, a one-time tip bubble points at it ("Tied on points! The *
    means a tiebreaker decided who gets the paid place. Tap it to see how."). Like every tip it shows
    once, and not at all if they've turned tips off.
  - The pop-up from the Details tab shows the same four steps with nothing highlighted.
  - Other members can't see your tiebreak guess (or your picks) while picks are open and not locked;
    the commissioner can.
- **Customer sees it:** the "Tiebreak" column in the standings; the **\*** by a tie's points; Details tab →
  "Complete breakdown of tiebreak rules can be found here" opens "Tiebreaker Rules".
- **Q:** Why is there a star by my score? **A:** You finished tied on points with the entry below you
  for a place that pays, and the tiebreaker put you ahead. Tap the star: it shows which step decided it
  and the numbers.
- **Q:** What does the orange star mean? **A:** That entry won a tie on points for a place that pays.
  Tap the star to see which tiebreaker decided it and the numbers.
- **Q:** We tied for 6th, why is there no star? **A:** The star only shows when the tie decides who gets
  paid. The order still follows the same tiebreak steps (Details tab → tiebreak rules).
- **Q:** We tied, why did they win? **A:** Tap the star by their points on Standings: it highlights the
  deciding step (usually the tiebreak guess closest to the champion's total strokes).
- **Code:** `app/pool-page-state.tsx` → `tieOrder` (the sort and the deciding step, `tieWonBy`) and
  `openTiebreakFor` (the box's numbers), `showTieStar` (final + paid place); rules pop-up in `app/page.tsx` (`showTiebreakerRules`,
  `tiebreakFocus`); saving the guess: `app/api/roster/route.ts`.

### 15.5 Scoring

- **Rule:** the points table is in §8 (per hole, bonuses, finish, −10 missed cut).
- **Why:** rewards both good holes and a good finish, so all 6 golfers matter all week.
- **Example:** a round of 4 birdies (+12), 12 pars (+6) and 2 bogeys (−2) is worth 16 points. A
  bogey-free round would add +5. Finishing T5 adds 16 at the end (counted live along the way).
- **Edge cases:**
  - Tied golfers each get that position's full points (no averaging): two golfers T2 get 25 each.
  - Finish points count live from the golfer's current position (not before they've started Round 1),
    so totals jump around during play.
  - Missed cut (CUT or MDF) is −10. A WD or DQ keeps the points earned before, with no −10.
  - Co-leaders after a round each get the +5; everyone tied for the low round gets the +6.
- **Customer sees it:** Standings → "Bonus Points" → "Points System ›" opens the "Points System"
  pop-up; tap an entry or golfer for their breakdown; Details tab for the summary.
- **Code:** `app/lib/scoring.ts` → `computeFullScoreBreakdown`, `placementPoints`, `SCORING_RULES`;
  pop-up: `app/popups/points-system-popup.tsx`.

### 15.6 Season Standings and the season pool

- **Rule:** each member's points from every major the league played that season, added up. Ties go
  to more wins, then better best finish; equal on all three share the rank.
- **Why:** rewards playing well all season, not one big week.
- **Example:** A 1,950 points, 1 win; B 1,950, 0 wins → A ranks above B.
- **Edge cases:**
  - Skipped or missed tournaments show "—" and count for nobody.
  - A member who joined after a tournament locked shows "—" ("Joined after this event"), not 0; their
    total is only what they played (no catch-up).
  - **Season pool money:** pot = the season buy-in × everyone in Season Standings, paid out with the
    league's payout plan, only once the last major the league plays is final (until then "(so far)").
    The app doesn't track season buy-ins or take the pass share from them.
  - **Ties for a paid place split the money:** tied members share the prize money of every place they
    take up, evenly (the usual golf rule). Two tied for 2nd each get (2nd + 3rd) ÷ 2 and nobody is 3rd;
    three tied for 1st split all three places. Example: $300 / $150 / $50, two tied for 2nd → $300,
    $100, $100. Shares are to the cent (an odd cent isn't paid). The winners boxes show "T2" with each
    person's share and its own "Pay on Venmo", the rank column shows "T" for tied ranks below 3rd and
    "· tied" under the name, and a line says "Tied for a paid place: they split the prize money of the
    places they share evenly."
  - **Q:** Two of us tied for 2nd in the season pool, who gets paid? **A:** You both do: the 2nd and 3rd
    prizes are added together and split evenly. Reports → "Season Standings" shows each share.
- **Customer sees it:** Reports → "Season Standings"; commissioners get "Pay on Venmo" by each winner
  (note "<season> GMP Season 1st Place").
- **Code:** `app/reports/league-history.ts` → `seasonStandings`, `seasonComplete`;
  `app/reports/season-standings.tsx`; the split: `app/lib/payout-plan.ts` → `splitPrizesForTies`.

### 15.7 Salary cap and roster rules

- **Rule:** exactly 6 golfers, total salary at most $50,000, every golfer in this week's field. All 6 count.
- **Why:** the cap forces a mix of favorites and long shots.
- **Where salaries come from:** Golf Majors Pool uploads each tournament's field and salaries (based
  on odds to win) once the field is set, usually by late Monday. Commissioners can't change them. Each
  tournament keeps its own list, so past standings show the salaries golfers had then.
- **Example:** picks adding up to $51,200 → "Those picks add up to $51,200, over the $50,000 cap."
- **Edge cases:**
  - Changes are unlimited until the lock.
  - A golfer not on the uploaded list isn't in the field and can't be picked ("One of those golfers
    isn't in this week's field. Refresh and pick again.").
  - A golfer withdrawing **before** the lock: the member should swap them out; nothing is swapped
    automatically. After the lock there are no substitutions.
  - Salary shows $0 on a past event's standings when no list was uploaded for it; display only.
- **Customer sees it:** the pick sheet ("Remaining Salary").
- **Code:** `app/lib/roster-salary.ts` → `rosterSalaryError`, `SALARY_CAP`;
  `app/lib/salary-overrides-store.ts`; `app/api/roster/route.ts`.

### 15.8 Lock times and who sees picks

- **Rule:** picks lock at the first Round 1 tee time, the same moment for every league. Golf Majors
  Pool opens picks once the field and salaries are set.
- **Why:** nobody can pick after seeing scores; one schedule for everyone because everyone plays the same field.
- **Example:** the 2027 Masters `lockAtUtc` is 2027-04-08T11:30:00Z = 7:30 AM Eastern.
- **Edge cases:**
  - The app locks by itself at the lock time, or as soon as any golfer has a score, whichever is
    first (checked every couple of minutes). Golf Majors Pool can move the time (weather) or lock or
    unlock by hand for every league at once.
  - Other members' picks are hidden from when picks open until they lock ("Picks are hidden until
    this tournament begins."), then shown to everyone. The member always sees their own, and the
    commissioner sees everyone's before the lock.
  - After the lock only the commissioner can change a member's picks, for the current tournament
    (§7).
- **Customer sees it:** the Standings card countdown "(1d 21h left)".
- **Code:** `app/lib/tournament-config.ts` (`lockAtUtc`, `picksSeason`, `latestStartedSeason`);
  `app/lib/picks-lock.ts` → `picksLocked`; auto-lock `app/api/cron/refresh-scores/route.ts` →
  `autoLockPoolLineup`; hiding picks `app/lib/pool-store-shared.ts` → `maskRostersFor`.

### 15.9 Entry fee statuses

- **Rule:** three states per member per tournament: not paid → **reported** (the member says they
  paid) → **confirmed** (the commissioner checked). Only the commissioner can confirm.
- **Why:** money never goes through the app (§9), so the commissioner is the only one who knows it arrived.
- **Example:** a member taps "Pay on Venmo"; Venmo opens with the fee filled in, and the tracker shows
  "Sent on Venmo" right away (even if they then didn't send it). The commissioner sees it in Venmo and
  marks it "Paid".
- **Edge cases:** "I paid" with another method shows "Says paid · <method>". A member's "Undo" only
  removes their own report; it can't undo a confirmation. The commissioner can set any status, back
  to not paid. The commissioner's own fee isn't tracked: they're left off the tracker (even when the
  app admin opens it) and out of "N of M paid". Status never changes the pot (§15.1).
- **Customer sees it:** member: the entry fee card on My Entry (Unpaid / Pending / Paid); commissioner:
  "Entry Fee Tracker"; a member with picks in and no payment also gets the "Entry fee" reminder pop-up
  (§9), snoozed 12 hours by "Not now".
- **Code:** `app/lib/pool-store-postgres.ts` → `reportEntryPayment`, `setEntryPaymentStatus`;
  `app/entry-fee-tracker.tsx`; `app/pool-page-state.tsx` → `openEntryFeePayment`;
  `app/popups/unpaid-fee-prompt.tsx` (the reminder).

### 15.10 Late joiners, skipped and missed tournaments

- **Late joiner** (joined after a tournament locked): not in that tournament's standings, pot or
  payouts unless the commissioner entered picks for them (current tournament only). Season Standings:
  "—", no catch-up. They play everything after they join, normally. No effect on the pass payback.
- **Skipped** (commissioner's choice, before the lock) and **missed** (league created after the lock):
  no picks, no fee, no pot, no payouts, no pass share (the pass is split over the rest), not in Season
  Standings. See §7.
- **Code:** `joinedAfterEvent` and `isExcluded` / `playedTournaments` (search `app/lib/`).

### 15.11 Who can do what

| Action | Member | Commissioner | Golf Majors Pool (app admin) |
|---|---|---|---|
| Make / change own picks before lock | Yes | Yes | Yes |
| Change picks after lock | No | Others', current tournament only | Yes |
| See others' picks before lock | No | Yes | Yes |
| Entry fee, payout plan, exact amounts, skip a tournament | No | Yes | Yes |
| Report "I paid" / confirm a payment | Report | Confirm | Yes |
| Members (edit, add, remove), invites, messages, announcements | No | Yes | Yes |
| Pay Winners | No | Yes | Yes |
| Salaries, picks open, lock time, lock / unlock | No | No | Yes |
| WD/DQ, round leaders, champion's score | No | No | Yes |
| Buy / upgrade the pass, hand over or delete the league | No | Yes | — |

**One commissioner per league.** Rule: each league has exactly one commissioner, who runs it and handles
the money (entry fees go to them, they pay winners, buy the season pass). Co-commissioners were turned
off in Dec 2026 (it was a rarely used option). Handing over: Commish → "Member Management" → the pencil
by the member → "Make commissioner" → confirm; the old commissioner becomes a regular member and the new
one gets the fees, payouts and season pass reminders from then on. Code: `transferCommissionerTx` in
`app/lib/pool-store-postgres.ts`; the old `league_members.co_commissioner` column is kept but always false.

### 15.13 Texts from Golf Majors Pool (Twilio)

Rule: the app texts a member only if (1) they ticked "Text me league reminders" with their **own** number
(`users.sms_opt_in_at`), (2) that number never replied STOP (`sms_opt_outs`), (3) they still need to pick,
and (4) the app hasn't already sent them that message (open / last call) for this tournament
(`sms_messages`). Why: US carriers only allow automated texts to people who agreed themselves, with STOP
working; and resending would cost money and annoy people. Example: 12 members still need to pick, 5 have
texts on, 1 of those replied STOP last season → "Send 4 texts for me"; the other 8 get the usual Group text.
Changing or removing your number clears the opt-in (the yes was for the old number). Deleting the account
deletes its text history but keeps a STOP. Each text costs us about 1–1.5¢. Switched on by adding
`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_MESSAGING_SERVICE_SID` in Vercel; STOP/START replies come to
`/api/sms/inbound`. Code: `app/lib/sms.ts`, `sendOutreachSms` / `updateUserPhone` in
`app/lib/pool-store-postgres.ts`, `AutoTextCard` in `app/pool-outreach.tsx`, `app/sms-opt-in.tsx`.
Public opt-in proof for the carriers' toll-free review: golfmajorspool.com/sms-opt-in.html (`public/sms-opt-in.html`,
screenshots with sample data in `public/sms-opt-in/`); if the opt-in box or its wording changes, update that page too.

### 15.14 Paying for a pass on the website (Stripe)

- **Rule:** on the website the pass is paid by card on Stripe's hosted checkout page; in the iPhone app
  it stays Apple In-App Purchase (the app never shows the card option). Same products, same prices
  (an upgrade costs the App Store's upgrade price), so the payback (§15.2) is identical.
- **Why:** desktop visitors could see Golf Majors Pool but had to switch to an iPhone to start a
  league. Apple's rules don't allow a card option inside the iPhone app, so it's website only.
- **How it's applied:** before sending them to Stripe the server runs the same checks as the app
  (name free, right size, commissioner only). What the pass is for (create with name and Venmo choice,
  upgrade, renew) travels with the payment. When they come back, or when Stripe's webhook arrives
  first (tab closed), the server reads the payment from Stripe, records it as one pass (id
  "stripe:<checkout id>", store "stripe", with the amount charged) and spends it. Whichever arrives
  second sees it's already used, so nobody gets two leagues or is charged twice. If it can't be
  applied (name taken meanwhile), it stays as an unused pass, exactly like an interrupted Apple purchase.
- **Example:** a commissioner on a laptop picks "Up to 30 members", pays $44.99 on Stripe's page, comes
  back to "Saturday Skins is ready" (the invite screen, `LeagueReady` in `app/create-league-flow.tsx`). The support league report shows the pass under `passPurchases` as
  "website (card payment through Stripe)", charged $44.99, and the payback is $9 from each of 5 pots.
- **Refunds:** Apple refunds App Store passes. Website (Stripe) passes: full refund within 14 days of
  buying if the league hasn't played a tournament with the pass (Terms, "Refunds", `public/terms.html#refunds`).
  Why: it's a one-time digital purchase, so once a tournament has been scored with it the league got what it
  paid for; 14 days covers mistakes and changed plans. Example: bought Jan 5, asks Jan 12, The Players picks
  haven't locked → full refund; asks Jan 25 → no (past 14 days). Only Clayton refunds, in the Stripe
  dashboard, and a refund doesn't remove the pass by itself (it has to be taken off the league separately).
- **Code:** `app/lib/stripe.ts` (Stripe API, webhook signature), `app/lib/web-pass.ts` (finishing a
  payment), `redeemWebPurchase` in `app/lib/pool-store-postgres.ts`, routes
  `app/api/leagues/passes/web-checkout`, `.../web-complete`, `app/api/stripe/webhook`; the screens are
  `app/paywall.tsx` and `app/pass-checkout-return.tsx`; prices from `webPassOffer` in
  `app/lib/league-passes.ts`.

### 15.12 Other "why does it…" questions

- **"Payouts went up / changed."** More people put picks in (the pot is live), or the commissioner
  changed the plan or typed exact amounts. A new pass or upgrade changes only tournaments not yet locked.
- **"A payout shows $0."** Fewer entries than paid places (it goes to 1st), the pot after the pass share
  is $0 (no fee yet, or no one has picked), or "Your commissioner will set the payouts." (no plan).
- **"A golfer has no salary / isn't in the list."** Not in this week's field on our uploaded list. On
  a past event, $0 just means no list was saved for it.
- **"Why is my rank different from my points?"** A tie broken by §15.4.
- **"My season total is lower than someone who joined late."** Late joiners only have what they
  played; there's no averaging.
- **"Why is the pass taken out when I paid entry?"** It's the league's cost, shared by the pots; the
  commissioner doesn't profit (§15.2).
- **"Why can't I delete my account? The button is grey."** You're the only commissioner of a league
  that has other members, and a league can't be left without one. Rule: every such league must be
  handed over ("Make someone else commissioner" on the Delete account screen) or ticked to be deleted
  first; the server refuses otherwise. Example: Sam runs "Office Pool" (12 members) and taps Delete
  account; Sam picks Jo → "Make commissioner", the box goes away, and Delete forever unlocks; Office
  Pool carries on with Jo. Code: `DeleteAccountForm` in `app/league-panel.tsx`, `handOverOwnLeague`,
  `ownAccountDeletionPreview` and `deleteAccountTx` in `app/lib/pool-store-postgres.ts`,
  `app/api/account/hand-over/route.ts`.

### Player data: photos, stats and live scores for every golfer

- **Rule:** every golfer the admin uploads (salary list or full field) is saved for good, with the
  same id forever, so old rosters, standings and Reports keep their name, photo and score. Uploading
  the same player again (even spelled in a different order) reuses them; "Clear" on the field tool
  only clears the field date, never the players.
- **Ids filled in automatically:** at upload and then every hour, the app looks up each uploaded
  golfer's PGA TOUR id (stats, bio, PGA photo) and ESPN id (headshot, results). ESPN ids are only
  saved on an exact name match, so a near-miss can't put the wrong golfer's photo on someone.
- **Photos:** a hand-picked photo first, then the ESPN headshot, then the PGA TOUR headshot. A golfer
  neither site has a photo for (some amateurs and club pros) shows the plain silhouette; that's
  expected, not an error.
- **Live scores:** ESPN's leaderboard is matched to pool golfers by name, then a known alias, then the
  same words in any order, then first + last name without a middle name (the last two only when one
  pool golfer fits), so a spelling difference doesn't leave a golfer without a score.
- **Example:** a club pro uploaded on Monday whose PGA id isn't listed yet gets the silhouette and
  basic stats; within the hour after PGA TOUR lists them, their photo and full stats appear, with no
  re-upload.
- **Why:** a golfer with no photo or no score looks like a broken app, and rosters reference golfers
  by id, so a golfer must never be lost.
- **Code:** `app/lib/dynamic-pool-store.ts` (Redis `dynamic-pool:v1` + Postgres `pool_players`,
  `resolveMissingPlayerIds`); hourly step in `app/api/cron/warm-stat-caches/route.ts`; matching in
  `app/api/leaderboard/route.ts` (`findPoolPlayer`); photos `app/pool-data.tsx` → `playerPhotoSrc`.
- **Q:** A golfer on my roster has no photo. **A:** Some amateurs and club pros have no headshot on
  ESPN or PGA TOUR yet; the app adds one automatically as soon as either site has it. Scores and
  points aren't affected.

## 16. Error messages, explained (A–Z)

Customers often paste the exact message. Find it here; the section in brackets has the fix.

| Message | Meaning / what to tell them |
|---|---|
| A code was just sent. Wait a minute before asking for another. | Codes go out once a minute (email confirmation and Settings → Email). Wait, then "Resend code". [§5] |
| A league with that name already exists. Please choose a different name. | League names are unique. [§12] |
| Add a title and a message. | Pool Announcement needs both boxes filled. [§12] |
| An account with that email already exists. | At sign-up: they already signed up, so sign in, or "Forgot password?". From a commissioner's "Add member": that person already has an account; send them the league code or invite link instead. From Settings → Email: the new address has its own account (signed up twice?); accounts can't be merged, so keep the current email or delete the other account first. [§5, §12] |
| Choose how many places get paid (1 to 3). | Payouts pay 1, 2 or 3 places only. [§12] |
| Confirm your email first. Enter the code we emailed you. | Verify the email before saving picks, joining a league with a code, creating a league, or buying/using a pass. [§5, §17] |
| Creating new leagues opens soon. | League creation isn't open to everyone yet. [§12] |
| Display name must be at least 2 characters. | Type a longer name. [§5] |
| Email isn't set up yet. | Server problem → escalate. |
| Email or password is incorrect. | Wrong password, or no account with that email. [§5] |
| Enter a 10-digit mobile number. | Message Your Pool: the number typed for a member is too short. [§12] |
| Enter a dollar amount for <tournament>, or leave it blank. | Entry Fees: type a number, or leave it empty for no fee. [§12] |
| Enter a valid email address. | Typo in the email. |
| Enter a valid mobile number, like (555) 123-4567. | 10-digit US number, or +country code. The number is optional: leave the box empty instead. |
| Enter the 6-digit code from the email. | They typed fewer than 6 digits. |
| Enter your email and password. / Enter your email. / Enter your password. | Sign in with a box left empty. |
| Enter valid payout amounts. | "Set exact amounts for <tournament>" needs numbers (0 for a place that doesn't pay). [§12] |
| Enter your first and last name. / Enter your name (at least 2 characters). | Both names are required at sign-up. |
| Enter your Venmo username. | The Venmo box was empty; type the @name, or leave it blank to remove it. [§9] |
| Still needed: first name, last name, email, password | Create account: lists every required box still empty or wrong in one line ("valid email" = typo in the email; "8+ character password" = password too short). |
| Every league has one commissioner. Hand the role to another member instead. | [§12] |
| Fill in an amount for each place. | Payout plan: every place except "The rest" needs a number. [§12] |
| <First name> added their own Venmo, so only they can change it (in their account menu). It's used in every league they're in. | Commissioners can't overwrite a member's own Venmo; the member changes it in their account menu. [§12] |
| Give your league a name (3+ letters) first. | Type a league name before paying for the pass. [§10] |
| <league> can't be deleted. Make another member commissioner first. | The original Golf Majors Pool league (or the demo league) can't be deleted; hand the role over instead. [§6] |
| <League> isn't playing <event> this season, so there are no picks to make for it. | The commissioner skipped that tournament. Only they can bring it back, before its picks lock. [§7] |
| League name must be 3 to 60 characters. | Pick a name in that range. [§12] |
| <League> started after <event> teed off, so it isn't part of your league's season. | The league began after that tournament locked; it can't be added. [§7] |
| No one else is in your league yet. | Pool Announcement has no one to send to: invite people first. [§12] |
| No one is left for the app to text. Members have to turn on texts themselves in Settings. | Send texts for me: everyone who needs to pick either has texts off or already got this text. [§12] |
| One of those golfers isn't in this week's field. Refresh and pick again. | The field changed; reopen the pick sheet. [§7] |
| Only one place can get "the rest". | Payout plan: set only one place to "The rest". [§12] |
| Only the commissioner can … (change this / hand over the role / delete a league / choose which tournaments the league plays) | Only the league's commissioner can do that; a member asks their commissioner. [§12] |
| Password must be at least 8 characters. | Choose a longer password. |
| Picks are already locked for this tournament. | Send texts for me after the lock. [§12] |
| Picks are locked for this tournament. | Past the lock. [§7] |
| Picks open and lock for every league at once, so only Golf Majors Pool can change them. | [§12] |
| Roster must include exactly 6 valid golfers. | [§7] |
| Set how the season pot is paid out. | Season Pool: set the plan for each place before "Save season pool". [§12] |
| Sign in first. / Sign in to … (save a roster, manage your account, etc.) | Their session ended. Sign in again and retry. [§5] |
| Texting from the app isn't turned on yet. Send texts from your phone instead. | Twilio isn't set up. [§12] |
| That code has expired. Resend the code below for a new one. | Confirmation code older than 30 minutes. "Resend code". [§5] |
| That code has expired. Tap Resend email for a new one. | Reset code older than 1 hour. "Resend email". [§5] |
| That code has expired. Send a new one. | Settings → Email code older than 30 minutes. "Resend code" (or "Different email" to start over). [§5] |
| That code is taken by another league. Try a different one. | Custom league code already used elsewhere; pick another. [§12] |
| That code isn't right. Check the email and try again. | Wrong digits, or an older code (only the newest works). |
| That didn't save. Try again. | The "No" on the checklist's "Season-long pool?" row didn't save; tap it again. [§12] |
| That doesn't look like a Venmo username… | [§9] |
| That one was taken, so here's another. Tap Save code again. | A random league code collided; a new one is up, tap "Save code". [§12] |
| That person is not in this league. | The member left or was removed (e.g. when paying winners or handing over). |
| That's 5 notifications in the last day. Try again tomorrow, or send a text instead. | Only seen on an older app version (it sent app notifications from Message Your Pool). Today Message Your Pool only sends texts; for an app notification use "Pool Announcement" (3 a week). Update/reopen the app. [§12] |
| That's already your league's code. | They tried to save the code they already have; tap Shuffle or type a different one. [§12] |
| That's already your email. | Settings → Email: they typed the address they already sign in with. [§5] |
| That's enough texts from the app for today. Try again tomorrow, or text from your phone. | Send texts for me used 6 times in a day. [§12] |
| The percentages add up to N%. … | Payout plan: make the percentages total 100%, or set one place to "The rest". [§12] |
| The <season> season is over, so its tournaments can't be changed. | Tournaments This Season can't change a finished season. [§7] |
| This league is full. Ask your commissioner to upgrade their plan. | [§6, §10] |
| This league's season pass has expired. … | [§6, §10] |
| This reset link is invalid or has expired. Request a new one. | Links work once, for 1 hour. "Forgot password?" again. [§5, §17] |
| Those picks add up to $X, over the $50,000 cap. | Swap a golfer for a cheaper one. [§7] |
| Too many new accounts from this network. Wait an hour and try again. | Sign-up limit per network (e.g. a shared Wi-Fi). Wait an hour, or try on mobile data. |
| Too many sign-in attempts. Wait 15 minutes, or use "Forgot password" to reset it. | Sign-in pause. [§5, §17] |
| Too many tries. Resend the code below for a new one. / Too many tries. Tap Resend email for a new code. | 5 wrong codes used it up; get a new one. |
| Too many tries. Send a new code. | Settings → Email: 5 wrong codes; tap "Resend code". [§5] |
| Too many tries. Wait 15 minutes and try again. | Too many password-reset code guesses from one network. Wait, then "Forgot password?" again. [§5] |
| You're already in <league>. | They used the code (or invite link) of a league they're already in. Nothing to do; "Go to <league>" switches to it. [§6] |
| Too many tries. Wait an hour, or ask your commissioner to check the code. | Too many league-code tries. Get the exact code (or invite link) from the commissioner. [§6] |
| Type DELETE to confirm. | Account deletion needs the word DELETE. [§5] |
| Use 6 to 12 letters and numbers, with no spaces. | Custom league code rules. [§12] |
| We couldn’t find a league with that code. Check it with your commissioner. (older: "That pool join code was not recognized.") | [§6] |
| We couldn't send the email right now. Please try again shortly. | Email provider hiccup. Try again in a few minutes. |
| You can send 3 announcements a week. Try again in a few days. | [§12] |
| You do not have access to commissioner tools. | Only the league's commissioner can do that. |
| Your current password is incorrect. | Changing the password needs the current one; if forgotten, sign out and use "Forgot password?". [§5] |
| Your own picks are locked like everyone else's. Another commissioner (or support) can fix them. | Commissioners can't edit their own picks after the lock, and a league has only one commissioner: escalate. [§7] |
| Your purchase went through, but we couldn't finish setting it up (…). It's saved as an unused pass… | Not lost: reopen the purchase screen and tap "Use". [§10, §17] |
| You're not in that league. | They left or were removed; ask the commissioner for the code. |
| You're the commissioner of <league>. Delete the league too, or make another member commissioner first. | Deleting the account: use "Make someone else commissioner" on the Delete account screen, or tick "Or delete <league>…". [§5] |
| You're the commissioner of <league>. Make another member commissioner before leaving. | A commissioner can't leave; hand over first (or delete the league). [§6] |
| You're the commissioner of <league>, which can't be deleted. Make another member commissioner first. | The original league can't be deleted: hand it over with "Make someone else commissioner" on the Delete account screen. [§5] |
| You're not the commissioner of that league. | "Make commissioner" on the Delete account screen after the role already moved (another device, or the admin). Reopen the screen. [§5] |
| Season pass messages | See §10 "Pass errors, explained". |

## 17. Fixes the agent can make itself

These run through `/api/admin/support/actions/...` (AGENT.md has the commands). Each one only ever
sends something to the account's **own** sign-in email, lifts a pause the person could wait out, or
reads state — so it's safe even if the sender isn't who they say. The agent runs them only when the
From address matches the account's sign-in email (AGENT.md "Verify the sender").

| Problem | Action | Then tell them |
|---|---|---|
| Sign-in paused ("Too many sign-in attempts") | `clear-lockout` | They can sign in now; if unsure of the password, use "Forgot password?". |
| Forgot password / reset email never came / link expired | `send-password-reset` | We sent a fresh reset email to the address they sign in with (code + link, 1 hour). |
| Verification code never came / expired | `resend-verification` | We sent a new code (30 minutes); enter it on "Check your email". |
| "I paid for a pass but it didn't apply" | `check-purchases` | If there's an unused pass: open the purchase screen (iPhone app or website) and tap "Use" (or we can send a link, below). If none, escalate. |

**Changes confirmed by link.** For these the agent only sends a confirmation link to the account's own
sign-in email; nothing changes until the owner opens it and taps the button on the page (opening it
alone changes nothing). The link works once, for 24 hours, and a new request replaces the old link.
Tell them to check spam if it doesn't arrive, and never say the change is done.

| Request | Action | Then tell them |
|---|---|---|
| "Please delete my account" | `request-account-deletion` | Open the link we emailed and tap "Delete my account". (A commissioner of a league with other members must hand it over first.) |
| "Change my email to …" (still has the old inbox; first tell them they can do it in Settings → Email) | `request-email-change` | Open the link we emailed to your current address, tap "Email me the code", then enter the code we send to the new address. |
| A commissioner: "make <member> commissioner" | `request-commissioner-handover` | Open the link we emailed and tap "Make <name> commissioner". |
| "Use my unused pass on <league>" | `request-apply-pass` | Open the link we emailed and tap "Use the pass". |

Everything else that changes an account, league, picks, payments or the commissioner role stays with
the person in the app, their commissioner, or Clayton.

## 18. Help screenshots

Marked-up pictures of the app (the place to tap circled in red, numbered when there are steps, with
the steps written under the picture). Put one in a reply with `<p>[[shot:name]]</p>` right after the
step it shows; see AGENT.md "Auto-reply" for the rules. They show the demo league on an iPhone, so
names and amounts aren't the customer's. Each lives at `https://golfmajorspool.com/help/<name>.png`
and is made by `scripts/help-shots.mjs`.

**Members** (also fine for commissioners, except where noted)

| Name | Shows | Use for |
|---|---|---|
| `make-picks` | 1 My Entry tab, 2 Make picks / Edit picks | "How do I make / change my picks?" |
| `standings-tabs` | the tournament tabs on Standings | "How do I see another tournament's results?" |
| `reports-menu` | 1 Reports, 2 Season Standings in its menu | season standings, Hall of Champions, pick history, past results |
| `account-button` *(out of date for commissioners: they now have the person icon too, above the divider over "Commish")* | the person icon, top right | first step for anything in the account menu |
| `account-menu` *(out of date: the Settings row's subtitle now reads "Name, email, password, mobile, delete account")* | the menu: 1 Leagues, 2 Settings | switching/joining leagues; name, password, delete account |
| `member-venmo` | Venmo in that menu | "How do I add/change my Venmo?" (only in leagues that use Venmo) |
| `switch-league` | Leagues panel, "Your leagues" list | "How do I switch to my other league?" |
| `join-league` | Leagues panel, "Join a league" | "Where do I enter the code?" |

Everyone reaches the Leagues panel from the person icon → Leagues; commissioners also from Commish →
"Invites" or the "Leagues" button on the Commish tab's "Viewing league" card (the Invite & Leagues tool is gone). Pair `account-button` with `account-menu`, `member-venmo`, `switch-league` or `join-league`
for a member who can't find the menu.

**Commissioners only**

| Name | Shows | Use for |
|---|---|---|
| `commish-tab` *(out of date: Pick Submissions and Pick Popularity moved into "This Week" as rows that open pop-ups, and This Week was reordered)* | the Commish tab | "Where are the commissioner tools?" |
| `commish-invite` *(out of date: the Invite & Leagues tool was removed; it's the "Leagues" button on the "Viewing league" card now)* | Invite & Leagues | league code and invite link, switching leagues |
| `commish-entry-fees` *(out of date: the Commish tab was regrouped into This Week / Members / Season Setup; the row is still there, in a new spot)* | Entry Fees & Venmo | setting fees, turning Venmo on/off, changing who gets paid |
| `commish-fee-tracker` *(out of date: the Commish tab was regrouped into This Week / Members / Season Setup; the row is still there, in a new spot)* | Entry Fee Tracker | marking who has paid |
| `commish-payouts` *(out of date: the Commish tab was regrouped into This Week / Members / Season Setup; the row is still there, in a new spot)* | Payouts | how the pot is split (and the season pass payback) |
| `commish-pay-winners` *(out of date: the Commish tab was regrouped into This Week / Members / Season Setup; the row is still there, in a new spot)* | Pay Winners | paying winners once results are final |
| `commish-members` *(out of date: the Commish tab was regrouped into This Week / Members / Season Setup; the row is still there, in a new spot)* | Member Management | removing a member, making someone else commissioner |
| `commish-message` *(out of date: the Commish tab was regrouped into This Week / Members / Season Setup; the row is still there, in a new spot)* | Message Your Pool | texting the league |
| `commish-tournaments` *(out of date: the Commish tab was regrouped into This Week / Members / Season Setup; the row is still there, in a new spot)* | Tournaments This Season | skipping a tournament, or playing it after all |
| `commish-season-pool` *(out of date: the Commish tab was regrouped into This Week / Members / Season Setup; the row is still there, in a new spot)* | Season Pool | setting up the season-long prize |

