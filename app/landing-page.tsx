'use client';
/* eslint-disable @next/next/no-img-element -- small static images from /public */

import { useEffect, useState } from 'react';
import { LEAGUE_TIERS } from './lib/league-passes';
import { APP_STORE_URL } from './lib/pool-message';
import { NotificationCard } from './notification-card';

// The website's front page for people who aren't signed in (never shown in the iPhone app, which
// opens straight to sign-in). Explains the game, the commissioner's money side and pricing, with
// Sign in / Create account / Start a league leading into the usual sign-in screen. One layout that
// rearranges for phones (≤ 760px): menu button, one column, swipeable price cards, a bottom bar.

type Props = {
  onSignIn: () => void;
  onCreateAccount: () => void;
  onStartLeague: () => void;
};

const FEATURES = [
  { title: 'Live league standings', body: 'Points, holes left and tiebreak for every entry, updated as shots are hit. Payout bubbles show what each place is worth.', img: '/landing/a-standings.jpg' },
  { title: 'Your roster and everyone else’s', body: 'Tap any entry to see their 6 golfers, salaries, position and points this round.', img: '/landing/b-roster.jpg' },
  { title: 'How every point was scored', body: 'Pars, birdies, bogeys, bonuses and finish points, golfer by golfer.', img: '/landing/c-breakdown.jpg' },
  { title: 'Hole-by-hole scorecards', body: 'Each golfer’s card for every round, with birdies and bogeys marked.', img: '/landing/d-scorecard.jpg' },
  { title: 'Full field or picked only', body: 'The whole tournament leaderboard, or just the golfers someone in your pool picked.', img: '/landing/f-leaderboard.jpg' },
  { title: 'Golfer profiles', body: 'Bio, world ranking, season stats and major history before you pick.', img: '/landing/g-info.jpg' },
];

// Order on phones: the pop-ups people ask about first (roster, points breakdown, scorecard).
const SWIPE_ORDER = [1, 2, 3, 0, 5, 4];

const NOTIFICATIONS = [
  { title: 'Masters picks are open', when: 'Mon', body: 'Pick your 6 before Thursday’s first tee time.' },
  { title: 'Picks lock soon', when: 'Thu', body: 'About 2 hours left to make your Masters picks.' },
  { title: 'Your golfer leads', when: 'Fri', body: 'One of your golfers just took the solo lead.' },
  { title: 'You’re in the money', when: 'Sat', body: 'You moved up to 3rd in your league.' },
  { title: 'You’ve been paid', when: 'Mon', body: 'Your commissioner sent your winnings on Venmo.' },
];

const FAQS = [
  ['Does Golf Majors Pool hold any money?', 'No. Entry fees and winnings go straight between members and the commissioner, on Venmo or however your league likes. Golf Majors Pool works out who owes what and who wins what.'],
  ['Do members pay anything to use it?', 'No. Joining a league is free. Only the commissioner buys the league’s season pass, and with entry fees it comes back to them from the pots automatically.'],
  ['Can I play without the iPhone app?', 'Yes. Everything works here on golfmajorspool.com in any browser, including starting a league and paying for its pass by card. The iPhone app adds notifications and one-tap Venmo. Android is coming to Google Play.'],
  ['I have a league code. What do I do?', 'Create your account and enter the code from your commissioner’s invite (there’s a League code box). You’ll land right in your league.'],
  ['Can someone else take over as commissioner?', 'Yes. The commissioner can hand the league to another member at any time.'],
];

const SCORING = [
  ['+13', 'Albatross', 'g'], ['+10', 'Hole-in-one', 'g'], ['+8', 'Eagle', 'g'], ['+3', 'Birdie', 'g'],
  ['+0.5', 'Par', 'n'], ['−1', 'Bogey', 'r'], ['−3', 'Double', 'r'], ['−5', 'Triple+', 'r'],
] as const;

const payback = (price: number) => Math.ceil(Math.ceil(price) / 5);

function AppStoreBadge({ compact = false }: { compact?: boolean }) {
  const href = APP_STORE_URL ?? '#';
  return (
    <a className={compact ? 'lp-store lp-store-sm' : 'lp-store'} href={href} target="_blank" rel="noreferrer" aria-label="Download on the App Store">
      <svg width={compact ? 16 : 24} height={compact ? 19 : 28} viewBox="0 0 24 28" aria-hidden="true"><path fill="#fff" d="M19.6 14.9c0-3.2 2.6-4.7 2.7-4.8-1.5-2.2-3.8-2.5-4.6-2.5-1.9-.2-3.8 1.1-4.8 1.1s-2.5-1.1-4.1-1.1C6.7 7.6 4.7 8.8 3.6 10.8c-2.3 4-.6 9.9 1.6 13.1 1.1 1.6 2.4 3.4 4 3.3 1.6-.1 2.2-1 4.2-1s2.5 1 4.2 1c1.7 0 2.8-1.6 3.9-3.2 1.2-1.8 1.7-3.6 1.7-3.7-.1 0-3.6-1.4-3.6-5.4zM16.5 5.4c.9-1.1 1.5-2.6 1.3-4.1-1.3.1-2.8.9-3.7 1.9-.8.9-1.5 2.4-1.3 3.9 1.4.1 2.8-.7 3.7-1.7z" /></svg>
      {compact ? <span>Get the app</span> : (
        <span className="lp-store-text"><small>Download on the</small><b>App Store</b></span>
      )}
    </a>
  );
}

const ICONS = {
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  flag: 'M5 22V3M5 4h12l-2.5 4L17 12H5',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4',
  chart: 'M4 20V10M10 20V4M16 20v-7M2 20h20',
  star: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z',
  grid: 'M3 4h18v16H3zM3 10h18M3 15h18M9 4v16M15 4v16',
  list: 'M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01',
};
// Same order as FEATURES.
const FEATURE_ICONS = [ICONS.chart, ICONS.users, ICONS.star, ICONS.grid, ICONS.list, ICONS.user];

function Icon({ d }: { d: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
  );
}

export function LandingPage({ onSignIn, onCreateAccount, onStartLeague }: Props) {
  const [menu, setMenu] = useState(false);
  const [feature, setFeature] = useState(1);
  // Desktop features list steps through itself every few seconds until someone picks one.
  const [auto, setAuto] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(() => {
      setFeature((f) => (f + 1) % FEATURES.length);
      setTick((n) => n + 1);
    }, 6000);
    return () => window.clearInterval(id);
  }, [auto]);
  const [tier, setTier] = useState(2);
  const [faq, setFaq] = useState(0);
  const picked = LEAGUE_TIERS[tier];

  const go = (fn: () => void) => () => { setMenu(false); fn(); };

  return (
    <div className="lp">
      <style>{CSS}</style>

      <header className="lp-hero">
        <nav className="lp-nav" aria-label="Main">
          <img className="lp-logo" src="/landing/logo.png" alt="Golf Majors Pool" />
          <div className="lp-nav-right">
            <a className="lp-link lp-hide-m" href="#how">How it works</a>
            <a className="lp-link lp-hide-m" href="#features">Features</a>
            <a className="lp-link lp-hide-m" href="#commish">Commissioners</a>
            <a className="lp-link lp-hide-m" href="#pricing">Pricing</a>
            <button type="button" className="lp-btn-ghost" onClick={onSignIn}>Sign in</button>
            <button type="button" className="lp-btn-sky lp-hide-m" onClick={onCreateAccount}>Create account</button>
            <button type="button" className="lp-menu lp-only-m" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d={menu ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} /></svg>
            </button>
          </div>
        </nav>
        {menu ? (
          <div className="lp-sheet lp-only-m">
            <a href="#how" onClick={() => setMenu(false)}>How it works</a>
            <a href="#features" onClick={() => setMenu(false)}>Features</a>
            <a href="#commish" onClick={() => setMenu(false)}>Commissioners</a>
            <a href="#pricing" onClick={() => setMenu(false)}>Pricing</a>
            <button type="button" className="lp-btn-sky" onClick={go(onCreateAccount)}>Create account</button>
          </div>
        ) : null}

        <div className="lp-hero-row">
          <div className="lp-hero-copy">
            <div className="lp-pill"><span className="lp-dot" />Live scoring for golf’s five biggest weeks</div>
            <h1 className="lp-h1">Your majors pool, run for you.</h1>
            <p className="lp-lead lp-lead-m lp-only-m">
              Pick 6 golfers for each major. Every shot is scored live and every payout worked out, paid on Venmo.
            </p>
            <p className="lp-lead lp-hide-m">
              Pick 6 golfers under a $50,000 salary cap for The Players, the Masters, the PGA Championship, the U.S. Open and
              The Open. Golf Majors Pool scores every shot live, ranks your league to the second, and works out every payout.
              The commissioner just collects and pays, right from Venmo.
            </p>
            <div className="lp-ctas lp-hide-m">
              <AppStoreBadge />
              <button type="button" className="lp-btn-sky lp-btn-lg" onClick={onCreateAccount}>Create a free account</button>
            </div>
            <button type="button" className="lp-textlink lp-hide-m" onClick={onSignIn}>I have an account: sign in</button>
            <p className="lp-fine">Free to join a league. Play here on the web or in the iPhone app. <span className="lp-nowrap">Android is coming to Google Play.</span></p>
            <div className="lp-chips">
              {['The Players', 'The Masters', 'PGA Championship', 'U.S. Open', 'The Open'].map((t) => <span key={t}>{t}</span>)}
            </div>
          </div>
          <div className="lp-hero-art" aria-hidden="true">
            <div className="lp-phone lp-phone-back"><img src="/landing/f-leaderboard.jpg" alt="" /></div>
            <div className="lp-phone lp-phone-front"><img src="/landing/a-standings.jpg" alt="" /></div>
            <NotificationCard className="lp-toast-1" />
          </div>
        </div>
      </header>

      <section className="lp-strip" aria-label="The game at a glance">
        <div className="lp-wrap lp-strip-grid">
          <div><b>5 majors</b><span>Each one its own contest, plus an optional season race.</span></div>
          <div><b>6 golfers</b><span>Under a $50,000 cap. Favorites cost more, so strategy matters.</span></div>
          <div><b>Every shot</b><span>Birdies, bogeys, streaks and finish points, scored live.</span></div>
          <div><b>$0 of math</b><span>Pots, payouts, tiebreaks and the season pass, all worked out.</span></div>
        </div>
      </section>

      <section className="lp-sec" aria-labelledby="lp-video">
        <div className="lp-wrap lp-split">
          <div className="lp-col">
            <div className="lp-eyebrow">Watch it work</div>
            <h2 id="lp-video" className="lp-h2">The whole game in under two minutes.</h2>
            <p className="lp-body">Six golfers, a salary cap and live scoring on every hole. See the standings, scorecards, alerts and payouts that make a major week more fun with your group.</p>
          </div>
          <div className="lp-col lp-video">
            <video controls preload="none" playsInline poster="/videos/promo-poster.jpg" src="/videos/promo.mp4" aria-label="Golf Majors Pool in under two minutes" />
          </div>
        </div>
      </section>

      <section id="how" className="lp-sec" aria-labelledby="lp-how">
        <div className="lp-wrap">
          <div className="lp-eyebrow">How it works</div>
          <h2 id="lp-how" className="lp-h2 lp-wide">Four steps from group chat to a real pool.</h2>
          <div className="lp-steps">
            <div className="lp-step">
              <div className="lp-step-top"><span className="lp-step-n">01</span><span className="lp-step-ic"><Icon d={ICONS.user} /></span></div>
              <h3>Create your account</h3>
              <p>Here or in the iPhone app. Name, email and password, then confirm with a 6-digit code.</p>
              <div className="lp-step-art lp-code" aria-hidden="true">{['4', '8', '1', '2', '0', '7'].map((d, i) => <span key={i}>{d}</span>)}</div>
            </div>
            <div className="lp-step">
              <div className="lp-step-top"><span className="lp-step-n">02</span><span className="lp-step-ic"><Icon d={ICONS.users} /></span></div>
              <h3>Start or join a league</h3>
              <p>Whoever starts it is the commissioner. They share an invite link or code, and members join free.</p>
              <div className="lp-step-art lp-invite" aria-hidden="true">
                <span className="lp-invite-code"><small>Invite code</small>BIRDIE26</span>
                <span className="lp-faces">{['JP', 'SK', 'MD', 'EC'].map((f) => <i key={f}>{f}</i>)}<b>+12</b></span>
              </div>
            </div>
            <div className="lp-step">
              <div className="lp-step-top"><span className="lp-step-n">03</span><span className="lp-step-ic"><Icon d={ICONS.flag} /></span></div>
              <h3>Pick 6 before each major</h3>
              <p>Picks open once the field is set and lock at the first tee time. Change them until then.</p>
              <div className="lp-step-art lp-capbar" aria-hidden="true">
                <div className="lp-capbar-top"><span>Salary cap</span><b>$1,000 left</b></div>
                <div className="lp-capbar-segs">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} />)}</div>
              </div>
            </div>
            <div className="lp-step lp-step-hi">
              <div className="lp-step-top"><span className="lp-step-n">04</span><span className="lp-step-ic"><Icon d={ICONS.trophy} /></span></div>
              <h3>Watch live, get paid</h3>
              <p>Standings move with every shot. When it’s final, the commissioner pays winners on Venmo.</p>
              <div className="lp-step-art lp-paid" aria-hidden="true"><span className="lp-paid-dot">$</span><span><b>You got paid $230</b><small>1st place · via Venmo</small></span></div>
            </div>
          </div>
        </div>
      </section>

      <section id="commish" className="lp-sec lp-dark" aria-labelledby="lp-money">
        <div className="lp-wrap lp-split">
          <div className="lp-col lp-col-wide">
            <div className="lp-eyebrow lp-eyebrow-light">For commissioners</div>
            <h2 id="lp-money" className="lp-h2">You collect and pay.<br />We do everything else.</h2>
            <p className="lp-body lp-body-light">No spreadsheets, no group-text math. Set an entry fee once and Golf Majors Pool builds every pot, works out every payout and keeps track of who has paid.</p>
            <div className="lp-grid2">
              <div className="lp-dcard"><h3><span className="lp-venmo">venmo</span> Built for Venmo</h3><p>Members pay in one tap after they submit picks, with the amount and note filled in. Winners are paid from Pay Winners the same way.</p></div>
              <div className="lp-dcard"><h3>Entry Fee Tracker</h3><p>See who’s paid, who sent it on Venmo and who still owes. Not on Venmo? Cash, Zelle or anything works: you mark who has paid.</p></div>
              <div className="lp-dcard"><h3>Payouts worked out for you</h3><p>Winner takes all, top 2 or top 3. Ties split the prize money evenly. Each place’s amount updates as entries come in.</p></div>
              <div className="lp-dcard"><h3>Text your pool from the app</h3><p>Remind everyone who still hasn’t made picks, plus Pool Announcements that pop up for the whole league.</p></div>
            </div>
            <div className="lp-gold">
              <span>$</span>
              <div><b>The season pass pays for itself</b><p>Whoever buys the league’s pass gets it back automatically: it comes out of the tournament pots in equal shares before winners are paid. A 30-member pass ($44.99) is $9 from each of the five pots. Nobody has to remember to pay it back.</p></div>
            </div>
          </div>
          <div className="lp-col lp-art2" aria-hidden="true">
            <div className="lp-phone lp-phone-c1"><img src="/landing/j-commish.jpg" alt="" /></div>
            <div className="lp-phone lp-phone-c2"><img src="/landing/o-payout.jpg" alt="" /></div>
          </div>
        </div>
      </section>

      <section id="features" className="lp-sec" aria-labelledby="lp-feat">
        <div className="lp-wrap">
          <div className="lp-eyebrow">Everything, live</div>
          <h2 id="lp-feat" className="lp-h2 lp-wide">Know exactly where you stand, up to the second.</h2>
          <p className="lp-body lp-wide">Nothing to calculate. Every point is shown and explained, for you and for every other entry in your league.</p>
          {/* Phone: swipe through the screens (roster, points, scorecard pop-ups first) instead of the tab list. */}
          <div className="lp-swipe lp-only-m" aria-label="Features">
            {SWIPE_ORDER.map((i) => (
              <figure key={FEATURES[i].title} className="lp-swipe-card">
                <figcaption><b>{FEATURES[i].title}</b><span>{FEATURES[i].body}</span></figcaption>
                <div className="lp-phone lp-phone-swipe"><img src={FEATURES[i].img} alt={FEATURES[i].title} loading="lazy" /></div>
              </figure>
            ))}
          </div>
          <p className="lp-swipe-hint lp-only-m">Swipe to see more →</p>
          <div className="lp-split lp-feat lp-feat-panel lp-hide-m">
            <div className="lp-col lp-tabs" role="tablist" aria-label="Features">
              {FEATURES.map((f, i) => (
                <button key={f.title} type="button" role="tab" aria-selected={feature === i} className={feature === i ? 'lp-tab lp-tab-on' : 'lp-tab'} onClick={() => { setAuto(false); setFeature(i); }}>
                  <span className="lp-tab-ic"><Icon d={FEATURE_ICONS[i]} /></span>
                  <span className="lp-tab-txt">
                    <b>{f.title}</b>
                    {feature === i ? <span>{f.body}</span> : null}
                  </span>
                  {feature === i && auto ? <i key={tick} className="lp-tab-prog" /> : null}
                </button>
              ))}
            </div>
            <div className="lp-col lp-feat-art">
              {/* Two screens: the chosen one in front, a second pop-up behind it (the scorecard, or the roster when the scorecard is chosen). */}
              <div className="lp-feat-stack">
                <div className="lp-feat-glow" aria-hidden="true" />
                <span className="lp-float lp-float-live" aria-hidden="true"><i />LIVE</span>
                <span className="lp-float lp-float-pts" aria-hidden="true">+3 Birdie<small>Round 2 · hole 14</small></span>
                <div className="lp-phone lp-phone-feat2"><img src={FEATURES[feature === 3 ? 1 : 3].img} alt="" /></div>
                <div className="lp-phone lp-phone-feat"><img src={FEATURES[feature].img} alt={FEATURES[feature].title} /></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-sec lp-white" aria-labelledby="lp-notif">
        <div className="lp-wrap lp-split">
          <div className="lp-col lp-notifs">
            {NOTIFICATIONS.map((n) => (
              <div key={n.title} className="lp-notif">
                <img src="/landing/mark.png" alt="" />
                <div><div className="lp-notif-top"><b>{n.title}</b><span>{n.when}</span></div><p>{n.body}</p></div>
              </div>
            ))}
          </div>
          <div className="lp-col">
            <div className="lp-eyebrow">Never miss a lock</div>
            <h2 id="lp-notif" className="lp-h2">The right nudge at the right moment.</h2>
            <p className="lp-body">The iPhone app tells you when picks open, reminds you the evening before the lock and again about two hours out if you still haven’t picked. During play you hear when your golfer takes the lead, when you move into the money or drop out of it, when it’s final, and when you’ve been paid.</p>
            <ul className="lp-checks">
              <li><b>Commissioners get a heads-up</b> when picks open, when members submit, and a last call with how many still need picks.</li>
              <li><b>Texts straight from the app.</b> Remind anyone who still hasn’t picked.</li>
              <li><b>Pool Announcements</b> pop up for everyone in the league.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="lp-sec" aria-labelledby="lp-score">
        <div className="lp-wrap lp-grid2 lp-gap-lg">
          <div className="lp-card lp-card-lg">
            <div className="lp-eyebrow">Scoring</div>
            <h2 id="lp-score" className="lp-h3">Every hole counts. So does the finish.</h2>
            <div className="lp-score">
              {SCORING.map(([v, l, c]) => <div key={l}><b className={`lp-s-${c}`}>{v}</b><span>{l}</span></div>)}
            </div>
            <p className="lp-small"><b>Bonuses:</b> 3 birdies in a row +4 · bogey-free round +5 · low round of the tournament +6 · leader after Round 1, 2 or 3 +5 each.<br /><b>Finish:</b> 1st 40 · 2nd 25 · 3rd 20 … down to 31st–40th 1. Missed cut −10.<br /><b>Ties:</b> the closest guess of the champion’s score comes first.</p>
          </div>
          <div className="lp-card lp-card-lg">
            <div className="lp-eyebrow">Your league, your rules</div>
            <h2 className="lp-h3">Set it up exactly how your group plays.</h2>
            <ul className="lp-opts">
              <li><span>$</span><div><b>Entry fee</b> per tournament, or play for bragging rights.</div></li>
              <li><span>%</span><div><b>Payout plan:</b> winner takes all, top 2 or top 3.</div></li>
              <li><span>5</span><div><b>Choose your majors:</b> play all five or skip any of them this season.</div></li>
              <li><span>S</span><div><b>Season-long race</b> with its own buy-in and payouts, if you want one.</div></li>
              <li><span>↔</span><div><b>Hand off the commissioner role</b> to another member any time.</div></li>
            </ul>
          </div>
        </div>
      </section>

      <section id="pricing" className="lp-sec lp-white" aria-labelledby="lp-price">
        <div className="lp-wrap lp-center">
          <div className="lp-eyebrow">Pricing</div>
          <h2 id="lp-price" className="lp-h2">Free to join. One pass per league, per season.</h2>
          <p className="lp-body lp-narrow lp-mx">The commissioner buys one season pass, here on the website or in the iPhone app. It never renews on its own, and with entry fees it’s paid back automatically from the pots. Bigger later? Upgrade for the difference.</p>
          <div className="lp-tiers">
            {LEAGUE_TIERS.map((t, i) => (
              <button key={t.tier} type="button" aria-pressed={tier === i} className={tier === i ? 'lp-tier lp-tier-on' : 'lp-tier'} onClick={() => setTier(i)}>
                <small>Up to</small><b>{t.tier}</b><small>members</small>
                <strong>${t.priceUsd.toFixed(2)}</strong>
                <span>about ${(t.priceUsd / t.tier).toFixed(2)} a member</span>
              </button>
            ))}
          </div>
          <p className="lp-tierline">Up to {picked.tier} members for ${picked.priceUsd.toFixed(2)}: with entry fees, the commissioner gets it back as ${payback(picked.priceUsd)} from each of the five pots.</p>
          <button type="button" className="lp-btn-navy lp-btn-lg" onClick={onStartLeague}>Start your league</button>
        </div>
      </section>

      <section id="download" className="lp-sec" aria-labelledby="lp-dl">
        <div className="lp-wrap">
          <div className="lp-cta">
            <div className="lp-col">
              <h2 id="lp-dl" className="lp-h2">Ready for the first tee?</h2>
              <p className="lp-body lp-body-light">Get the iPhone app for notifications and one-tap Venmo, or play right here on the web. One account works on both.</p>
              <div className="lp-ctas">
                <AppStoreBadge />
                <span className="lp-soon">Google Play · coming soon</span>
              </div>
            </div>
            <div className="lp-panel">
              <b>Play on the web</b>
              <button type="button" className="lp-btn-navy" onClick={onCreateAccount}>Create a free account</button>
              <button type="button" className="lp-btn-outline" onClick={onSignIn}>Sign in</button>
              <button type="button" className="lp-btn-gold" onClick={onStartLeague}>Start a league as commissioner</button>
              <span>Have a league code from your commissioner? You’ll enter it when you sign up.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-sec lp-faq-sec" aria-labelledby="lp-faq">
        <div className="lp-faq">
          <h2 id="lp-faq" className="lp-h2 lp-center">Questions</h2>
          {FAQS.map(([q, a], i) => (
            <div key={q} className="lp-q">
              <button type="button" aria-expanded={faq === i} onClick={() => setFaq(faq === i ? -1 : i)}>{q}<span aria-hidden="true">{faq === i ? '−' : '+'}</span></button>
              {faq === i ? <p>{a}</p> : null}
            </div>
          ))}
        </div>
      </section>

      <footer className="lp-foot">
        <div className="lp-wrap lp-foot-row">
          <img src="/landing/logo.png" alt="Golf Majors Pool" />
          <div className="lp-foot-links">
            <a href="#how">How it works</a>
            <a href="#pricing">Pricing</a>
            <a href="mailto:support@golfmajorspool.com">Help</a>
            <a href="https://golfmajorspool.com/terms.html" target="_blank" rel="noreferrer">Terms</a>
            <a href="https://golfmajorspool.com/privacy.html" target="_blank" rel="noreferrer">Privacy</a>
          </div>
          <p>Powered by Tucker App Studio · Not affiliated with the PGA TOUR, Augusta National, the PGA of America, the USGA or The R&amp;A.</p>
        </div>
      </footer>

      <div className="lp-bar lp-only-m">
        <AppStoreBadge compact />
        <button type="button" className="lp-btn-navy" onClick={onCreateAccount}>Create a free account</button>
      </div>
    </div>
  );
}

const CSS = `
.lp{font-family:Inter,system-ui,-apple-system,sans-serif;color:#0b1b2e;background:#f5f8fb;min-height:100vh;-webkit-font-smoothing:antialiased}
.lp *{box-sizing:border-box}
.lp button{font-family:inherit;cursor:pointer}
.lp img{display:block}
.lp a{color:#0b6fa4}
.lp-wrap{max-width:1200px;margin:0 auto}
.lp-only-m{display:none!important}
.lp-hero{background:radial-gradient(1200px 600px at 80% 10%,#1d5a8f 0%,rgba(29,90,143,0) 60%),linear-gradient(160deg,#0a2540 0%,#0d2f52 55%,#081b30 100%);color:#fff;padding:0 24px 96px}
.lp-nav{max-width:1200px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:22px 0}
.lp-logo{height:66px;width:auto;margin:-9px 0;display:block}
.lp-nav-right{display:flex;align-items:center;gap:26px}
.lp-nav-right>*{white-space:nowrap}
.lp .lp-link{color:#cfe3f5;text-decoration:none;font-size:15px;font-weight:600}
.lp .lp-link:hover{color:#fff}
.lp-btn-ghost{color:#fff;background:transparent;font-size:15px;font-weight:700;padding:10px 16px;min-height:44px;border-radius:10px;border:1px solid rgba(255,255,255,.35)}
.lp-btn-sky{color:#0a2540;background:#3db5ea;border:none;font-size:15px;font-weight:800;padding:11px 18px;min-height:44px;border-radius:10px}
.lp-btn-navy{color:#fff;background:#0a2540;border:none;font-size:16px;font-weight:800;padding:0 26px;min-height:52px;border-radius:12px}
.lp-btn-outline{color:#0a2540;background:#fff;border:1.5px solid #c9d6e2;font-size:16px;font-weight:800;min-height:52px;border-radius:12px}
.lp-btn-gold{color:#6b4a0c;background:#fff8ea;border:1.5px solid #f0d9a6;font-size:15px;font-weight:800;min-height:48px;border-radius:12px}
.lp-btn-lg{min-height:56px;padding:0 26px;font-size:17px;border-radius:12px}
.lp-btn-sky:hover,.lp-btn-navy:hover{filter:brightness(1.08)}
.lp-menu{width:44px;height:44px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;align-items:center;justify-content:center}
.lp-sheet{flex-direction:column;gap:4px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:8px;margin-bottom:8px}
.lp .lp-sheet a{color:#fff;text-decoration:none;font-size:17px;font-weight:700;padding:14px 12px}
.lp-sheet .lp-btn-sky{margin-top:4px;min-height:50px;font-size:16px}
.lp-hero-row{max-width:1200px;margin:40px auto 0;display:flex;flex-wrap:wrap;align-items:center;gap:56px}
.lp-hero-copy{flex:1 1 460px;min-width:0}
.lp-pill{display:inline-flex;align-items:center;gap:10px;background:rgba(61,181,234,.14);border:1px solid rgba(61,181,234,.4);color:#bfe6fa;border-radius:999px;padding:7px 14px;font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
.lp-dot{width:8px;height:8px;border-radius:50%;background:#3db5ea;animation:lp-pulse 2s infinite}
@keyframes lp-pulse{0%{box-shadow:0 0 0 0 rgba(61,181,234,.7)}70%{box-shadow:0 0 0 10px rgba(61,181,234,0)}100%{box-shadow:0 0 0 0 rgba(61,181,234,0)}}
@media (prefers-reduced-motion:reduce){.lp-dot{animation:none}}
.lp-h1{margin:22px 0 0;font-size:62px;line-height:1.02;font-weight:900;letter-spacing:-.035em}
.lp-lead{margin:22px 0 0;font-size:20px;line-height:1.55;color:#cfe0ef;max-width:560px}
.lp-ctas{display:flex;flex-wrap:wrap;gap:14px;margin-top:32px;align-items:center}
.lp .lp-store{display:inline-flex;align-items:center;gap:12px;background:#000;color:#fff;text-decoration:none;border-radius:12px;padding:8px 20px 8px 16px;border:1px solid rgba(255,255,255,.3);min-height:56px}
.lp-store-text{display:flex;flex-direction:column;line-height:1.1}
.lp-store-text small{font-size:11px;font-weight:500}
.lp-store-text b{font-size:21px;font-weight:700;letter-spacing:-.01em}
.lp-textlink{display:block;margin-top:16px;background:none;border:none;padding:6px 0;color:#fff;font-weight:700;font-size:16px;text-decoration:underline;text-underline-offset:4px}
.lp-fine{margin:10px 0 0;font-size:14px;color:#9fbad3}
.lp-nowrap{white-space:nowrap}
.lp-chips{display:flex;flex-wrap:nowrap;gap:8px;margin-top:26px}
.lp-chips span{font-size:13px;font-weight:700;color:#dbe9f6;border:1px solid rgba(255,255,255,.22);border-radius:8px;padding:7px 11px;white-space:nowrap}
.lp-hero-art{flex:1 1 480px;min-width:0;position:relative;height:620px}
.lp-phone{position:absolute;background:#050d18;border-radius:44px;padding:10px;box-shadow:0 40px 80px rgba(0,0,0,.45)}
.lp-phone img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:34px;background:#fff}
.lp-phone-back{left:30px;top:40px;width:270px;height:560px;transform:rotate(-4deg)}
.lp-phone-front{left:220px;top:0;width:290px;height:600px}
.lp-toast{position:absolute;background:#fff;color:#0b1b2e;border-radius:16px;padding:12px 14px;box-shadow:0 18px 40px rgba(0,0,0,.3);font-size:12px;line-height:1.35}
.lp-toast b{display:block;font-size:13px;font-weight:800}
.lp-toast span{color:#4a5a6b}
.lp-toast-1{right:-10px;top:270px;width:290px}
.lp-strip{background:#fff;border-bottom:1px solid #e3e9f0;padding:28px 24px}
.lp-strip-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:24px}
.lp-strip b{display:block;font-size:30px;font-weight:900;letter-spacing:-.02em}
.lp-strip span{display:block;font-size:14px;color:#5b6b7c;margin-top:4px;line-height:1.45}
.lp-sec{padding:96px 24px}
.lp-white{background:#fff;border-top:1px solid #e3e9f0;border-bottom:1px solid #e3e9f0}
.lp-dark{background:#0a2540;color:#fff}
.lp-split{display:flex;flex-wrap:wrap;gap:56px;align-items:center}
.lp-col{flex:1 1 420px;min-width:0}
.lp-col-wide{flex:1 1 520px}
.lp-eyebrow{font-size:13px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#0b6fa4}
.lp-eyebrow-light{color:#8fd3f5}
.lp-h2{margin:12px 0 0;font-size:42px;line-height:1.1;font-weight:900;letter-spacing:-.03em}
.lp-h3{margin:10px 0 0;font-size:28px;line-height:1.15;font-weight:900;letter-spacing:-.02em}
.lp h1,.lp h2,.lp h3{text-wrap:balance}
.lp p,.lp li,.lp-tab span,.lp figcaption span{text-wrap:pretty}
.lp-narrow{max-width:780px}
.lp-wide{max-width:1100px}
.lp .lp-mx{margin-left:auto;margin-right:auto}
.lp-center{text-align:center}
.lp-body{margin:16px 0 0;font-size:18px;line-height:1.6;color:#3d4d5e}
.lp-body-light{color:#c3d6e8}
.lp-video video{width:100%;aspect-ratio:16/9;border-radius:24px;background:#0a2540;box-shadow:0 30px 70px rgba(10,37,64,.28);object-fit:contain}
.lp-grid4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px;margin-top:40px}
.lp-card{background:#fff;border:1px solid #e3e9f0;border-radius:20px;padding:26px}
.lp-card h3{margin:18px 0 0;font-size:19px;font-weight:800}
.lp-card p{margin:8px 0 0;font-size:15px;line-height:1.55;color:#4a5a6b}
.lp-card-lg{border-radius:24px;padding:34px}
.lp-num{width:44px;height:44px;border-radius:12px;background:#0a2540;color:#fff;font-weight:900;font-size:18px;display:flex;align-items:center;justify-content:center}
.lp-num-sky{background:#3db5ea;color:#0a2540}
.lp-grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-top:32px}
.lp-gap-lg{gap:28px;margin-top:0}
.lp-dcard{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:20px}
.lp-dcard h3{margin:0;font-size:16px;font-weight:800;display:flex;align-items:center;gap:10px}
.lp-dcard p{margin:10px 0 0;font-size:14px;line-height:1.55;color:#c3d6e8}
.lp-venmo{background:#008CFF;color:#fff;font-weight:900;font-size:13px;border-radius:6px;padding:3px 7px}
.lp-gold{margin-top:24px;background:linear-gradient(90deg,rgba(217,164,65,.18),rgba(217,164,65,.06));border:1px solid rgba(217,164,65,.5);border-radius:16px;padding:20px 22px;display:flex;gap:18px;align-items:flex-start}
.lp-gold>span{width:42px;height:42px;flex-shrink:0;border-radius:50%;background:#d9a441;color:#0a2540;font-weight:900;font-size:20px;display:flex;align-items:center;justify-content:center}
.lp-gold b{font-size:17px;font-weight:800;color:#ffe2a8}
.lp-gold p{margin:6px 0 0;font-size:14px;line-height:1.6;color:#e6d6b6}
.lp-art2{position:relative;height:640px}
.lp-phone-c1{left:10px;top:0;width:280px;height:600px;border:1px solid rgba(255,255,255,.08)}
.lp-phone-c2{left:190px;top:120px;width:260px;height:520px;border:1px solid rgba(255,255,255,.08)}
.lp-feat{margin-top:40px}
/* How it works: four steps, each with a little piece of the app */
.lp-steps{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px;margin-top:44px}
.lp-steps::before{content:'';position:absolute;left:8%;right:8%;top:47px;border-top:2px dashed #b9d7ec;z-index:0}
.lp-step{position:relative;z-index:1;display:flex;flex-direction:column;background:#fff;border:1px solid #e3e9f0;border-radius:22px;padding:24px 22px 22px;box-shadow:0 14px 34px rgba(10,37,64,.07);overflow:hidden;transition:transform .2s,box-shadow .2s}
.lp-step::after{content:'';position:absolute;left:0;right:0;top:0;height:5px;background:linear-gradient(90deg,#3db5ea,#0a2540)}
.lp-step:hover{transform:translateY(-4px);box-shadow:0 22px 44px rgba(10,37,64,.13)}
.lp-step-top{display:flex;align-items:center;justify-content:space-between}
.lp-step-n{font-size:40px;font-weight:900;letter-spacing:-.04em;line-height:1;background:linear-gradient(135deg,#3db5ea,#0a2540);-webkit-background-clip:text;background-clip:text;color:transparent}
.lp-step-ic{width:46px;height:46px;border-radius:14px;background:#0a2540;color:#8fd3f5;display:flex;align-items:center;justify-content:center}
.lp-step-hi{background:linear-gradient(165deg,#0d2f52,#0a2540);border-color:#0a2540;color:#fff}
.lp-step-hi .lp-step-ic{background:#3db5ea;color:#0a2540}
.lp-step-hi .lp-step-n{background:linear-gradient(135deg,#8fd3f5,#3db5ea);-webkit-background-clip:text;background-clip:text}
.lp-step h3{margin:18px 0 0;font-size:19px;font-weight:800;white-space:nowrap;letter-spacing:-.01em}
.lp-step p{margin:8px 0 0;font-size:15px;line-height:1.55;color:#4a5a6b;flex:1}
.lp-step-hi p{color:#c3d6e8}
.lp-step-art{margin-top:18px;border-radius:14px;background:#f1f6fb;padding:12px;min-height:64px;display:flex;align-items:center}
.lp-code{gap:6px;justify-content:center}
.lp-code span{width:30px;height:38px;border-radius:8px;background:#fff;border:1.5px solid #cfe0ee;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:17px;color:#0a2540}
.lp-code span:nth-child(-n+4){border-color:#3db5ea}
.lp-invite{justify-content:space-between;gap:8px}
.lp-invite-code{display:flex;flex-direction:column;font-weight:900;font-size:16px;letter-spacing:.06em;color:#0a2540}
.lp-invite-code small{font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6b7f95}
.lp-faces{display:flex;align-items:center}
.lp-faces i,.lp-faces b{width:30px;height:30px;border-radius:50%;border:2px solid #f1f6fb;margin-left:-8px;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:10.5px;font-weight:800;color:#fff;background:#0a2540}
.lp-faces i:nth-child(2){background:#3db5ea}.lp-faces i:nth-child(3){background:#0b6fa4}.lp-faces i:nth-child(4){background:#d9a441}
.lp-faces b{background:#fff;color:#0a2540;border-color:#cfe0ee}
.lp-capbar{flex-direction:column;align-items:stretch;gap:8px}
.lp-capbar-top{display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;color:#6b7f95}
.lp-capbar-top b{color:#15803d}
.lp-capbar-segs{display:flex;gap:4px}
.lp-capbar-segs i{flex:1;height:12px;border-radius:6px;background:#22c55e}
.lp-step-hi .lp-step-art{background:rgba(255,255,255,.08)}
.lp-paid{gap:12px}
.lp-paid-dot{width:36px;height:36px;border-radius:50%;background:#008CFF;color:#fff;font-weight:900;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.lp-paid b{display:block;font-size:15px;color:#fff}
.lp-paid small{display:block;font-size:12px;color:#a9c2dc;margin-top:2px}
/* Everything, live (computer): a soft panel, icon tabs that step through on their own, floating chips */
.lp-feat-panel{overflow:hidden;background:radial-gradient(700px 500px at 85% 40%,#d9eefb 0%,rgba(217,238,251,0) 70%),linear-gradient(180deg,#ffffff,#f3f8fc);border:1px solid #e3e9f0;border-radius:32px;padding:36px 40px;box-shadow:0 20px 50px rgba(10,37,64,.06)}
.lp-tab{position:relative;flex-direction:row!important;align-items:center!important;gap:16px!important;overflow:hidden}
.lp-tab-ic{width:44px;height:44px;flex-shrink:0;border-radius:13px;background:#e6f0f8;color:#0b6fa4;display:flex;align-items:center;justify-content:center;transition:background .2s,color .2s}
.lp-tab-on .lp-tab-ic{background:#0a2540;color:#8fd3f5}
.lp-tab-txt{display:flex;flex-direction:column;gap:4px;min-width:0}
.lp-tab:not(.lp-tab-on):hover{background:rgba(255,255,255,.7)}
.lp-tab-prog{position:absolute;left:0;bottom:0;height:3px;width:100%;background:#3db5ea;transform-origin:left;animation:lpProg 6s linear forwards}
@keyframes lpProg{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.lp-feat-glow{position:absolute;left:50%;top:50%;width:640px;height:640px;margin:-320px 0 0 -320px;border-radius:50%;background:radial-gradient(circle,#3db5ea 0%,#0b6fa4 50%,#0a2540 100%);box-shadow:0 0 0 18px rgba(61,181,234,.14),0 0 0 40px rgba(61,181,234,.07)}
.lp-float{position:absolute;z-index:3;display:flex;flex-direction:column;background:#fff;border-radius:16px;padding:10px 14px;font-weight:800;font-size:15px;color:#0a2540;box-shadow:0 16px 36px rgba(10,37,64,.2)}
.lp-float small{font-weight:600;font-size:12px;color:#6b7f95;margin-top:2px}
.lp-float-live{left:6px;top:8px;flex-direction:row;align-items:center;gap:8px;background:#d6283a;color:#fff;letter-spacing:.1em;font-size:13px;border-radius:10px;padding:8px 12px}
.lp-float-live i{width:8px;height:8px;border-radius:50%;background:#fff;animation:lpPulse 1.4s ease-in-out infinite}
@keyframes lpPulse{50%{opacity:.3}}
.lp-float-pts{left:-20px;bottom:40px;border-left:4px solid #16a34a}
.lp-tabs{display:flex;flex-direction:column;gap:8px}
.lp-tab{display:flex;flex-direction:column;align-items:flex-start;gap:6px;width:100%;text-align:left;padding:16px 20px;min-height:56px;border-radius:16px;background:transparent;border:1.5px solid transparent;color:#0b1b2e}
.lp-tab b{font-size:17px;font-weight:800}
.lp-tab span{font-size:15px;line-height:1.55;color:#3d4d5e}
.lp-tab-on{background:#fff;border-color:#3db5ea;box-shadow:0 10px 28px rgba(10,37,64,.10)}
.lp-feat-art{display:flex;justify-content:center}
.lp-feat-stack{position:relative;width:540px;max-width:100%;height:640px}
.lp-phone-feat{position:absolute;z-index:2;right:0;top:0;width:300px;height:630px;border-radius:46px;padding:11px;box-shadow:0 40px 80px rgba(10,37,64,.3)}
.lp-phone-feat2{position:absolute;z-index:1;left:0;top:50px;width:260px;height:550px;border-radius:42px;padding:10px;transform:rotate(-5deg);box-shadow:0 30px 60px rgba(10,37,64,.25)}
.lp-notifs{display:flex;flex-direction:column;gap:12px;background:linear-gradient(160deg,#0d2f52,#0a2540);border-radius:28px;padding:28px}
.lp-notif{background:rgba(255,255,255,.96);border-radius:16px;padding:12px 14px;display:flex;gap:12px;align-items:flex-start}
.lp-notif img{width:32px;height:35px;flex-shrink:0}
.lp-notif>div{flex:1;min-width:0}
.lp-notif-top{display:flex;justify-content:space-between;gap:8px}
.lp-notif-top b{font-size:13px;font-weight:800}
.lp-notif-top span{font-size:12px;color:#5b6b7c}
.lp-notif p{margin:2px 0 0;font-size:13px;color:#3d4d5e;line-height:1.4}
.lp-checks{margin:22px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:12px}
.lp-checks li{position:relative;padding-left:26px;font-size:16px;line-height:1.5;color:#24364a}
.lp-checks li::before{content:'✓';position:absolute;left:0;color:#0b6fa4;font-weight:900}
.lp-score{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:22px}
.lp-score div{background:#f1f6fb;border-radius:12px;padding:12px 4px;text-align:center}
.lp-score b{display:block;font-size:22px;font-weight:900}
.lp-score span{display:block;font-size:12px;color:#4a5a6b;margin-top:2px}
.lp-s-g{color:#0a7a3e}.lp-s-n{color:#24364a}.lp-s-r{color:#b42318}
.lp-small{margin:20px 0 0;font-size:15px;line-height:1.65;color:#3d4d5e}
.lp-opts{margin:22px 0 0;padding:0;list-style:none;display:grid;gap:14px}
.lp-opts li{display:flex;gap:14px;align-items:flex-start;font-size:15px;line-height:1.55;color:#24364a}
.lp-opts li>span{width:30px;height:30px;flex-shrink:0;border-radius:9px;background:#e6f4fc;color:#0b6fa4;font-weight:900;display:flex;align-items:center;justify-content:center}
.lp-tiers{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px;margin-top:40px}
.lp-tier{display:flex;flex-direction:column;align-items:center;gap:2px;padding:26px 12px;border-radius:20px;background:#f7fafc;border:2px solid #e3e9f0;color:#0b1b2e}
.lp-tier small{font-size:13px;font-weight:700;color:#4a5a6b}
.lp-tier b{font-size:34px;font-weight:900;letter-spacing:-.02em;line-height:1}
.lp-tier strong{font-size:24px;font-weight:900;color:#0a2540;margin-top:14px}
.lp-tier span{font-size:13px;color:#5b6b7c}
.lp-tier-on{background:#fff;border-color:#3db5ea;box-shadow:0 16px 36px rgba(10,37,64,.14)}
.lp-tierline{margin:20px 0 22px;font-size:15px;color:#3d4d5e}
.lp-cta{background:radial-gradient(800px 400px at 90% 0%,#1d5a8f 0%,rgba(29,90,143,0) 60%),#0a2540;border-radius:32px;padding:56px;color:#fff;display:flex;flex-wrap:wrap;gap:48px;align-items:center}
.lp-soon{display:inline-flex;align-items:center;min-height:56px;padding:0 18px;border-radius:12px;border:1px dashed rgba(255,255,255,.4);color:#c3d6e8;font-size:14px;font-weight:700}
.lp-panel{flex:1 1 340px;min-width:0;background:#fff;color:#0b1b2e;border-radius:22px;padding:28px;display:flex;flex-direction:column;gap:12px}
.lp-panel>b{font-size:20px;font-weight:900}
.lp-panel>span{font-size:13px;color:#5b6b7c;text-align:center}
.lp-faq-sec{padding-top:0}
.lp-faq{max-width:860px;margin:0 auto;display:flex;flex-direction:column;gap:10px}
.lp-faq h2{margin-bottom:18px}
.lp-q{background:#fff;border:1px solid #e3e9f0;border-radius:16px}
.lp-q button{width:100%;min-height:60px;display:flex;justify-content:space-between;align-items:center;gap:16px;padding:16px 22px;background:none;border:none;text-align:left;font-size:17px;font-weight:800;color:#0b1b2e}
.lp-q button span{font-size:22px;color:#0b6fa4}
.lp-q p{margin:0;padding:0 22px 20px;font-size:15px;line-height:1.65;color:#3d4d5e}
.lp-foot{background:#081b30;color:#9fbad3;padding:40px 24px}
.lp-foot-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:20px;align-items:center}
.lp-foot-row img{height:40px;width:auto}
.lp-foot-links{display:flex;gap:22px;flex-wrap:wrap;font-size:14px}
.lp .lp-foot-links a{color:#cfe3f5}
.lp-foot-row p{margin:0;font-size:13px;flex-basis:100%}
.lp-bar{position:fixed;left:0;right:0;bottom:0;z-index:20;gap:10px;padding:10px 14px calc(10px + env(safe-area-inset-bottom));background:rgba(255,255,255,.96);border-top:1px solid #e3e9f0;box-shadow:0 -8px 24px rgba(10,37,64,.10);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.lp-bar .lp-store-sm{min-height:50px;padding:0 14px;gap:8px;font-size:14px;font-weight:700;flex:0 0 auto;border:none}
.lp-bar .lp-btn-navy{flex:1;min-height:50px;padding:0 12px}
@media (max-width:1240px){.lp-chips{flex-wrap:wrap}}
@media (max-width:1000px){
  .lp-grid4,.lp-steps{grid-template-columns:repeat(2,minmax(0,1fr))}
  .lp-steps::before{display:none}
  .lp-step h3{white-space:normal}
  .lp-tiers{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media (max-width:380px){.lp-logo{height:42px!important;margin:-4px 0!important}.lp-hero-art{zoom:.74!important}.lp-pill{font-size:9.5px!important;padding:6px 10px!important}}
@media (max-width:760px){
  .lp-only-m{display:flex!important}
  .lp-hide-m{display:none!important}
  .lp-hero{padding:0 20px 44px}
  .lp-nav{padding:14px 0}
  .lp-logo{height:50px;margin:-7px 0}
  .lp-nav-right{gap:10px}
  .lp-hero-row{margin-top:8px;gap:24px}
  .lp-hero-copy{flex-basis:100%}
  .lp-h1{font-size:40px;line-height:1.05}
  .lp-lead{font-size:17px}
  .lp-ctas{flex-direction:column;align-items:stretch}
  .lp-ctas .lp-store{justify-content:center}
  /* Phone hero: pill, headline, short line, then the phone shots right away; tournaments centered under. */
  .lp-hero-row{flex-direction:column;align-items:stretch;gap:0;margin-top:18px}
  .lp-hero-copy{display:contents}
  .lp-pill{order:1;align-self:flex-start;white-space:nowrap;font-size:10.5px;letter-spacing:.03em;padding:6px 12px;gap:8px}
  .lp-h1{order:2;margin-top:16px}
  .lp-lead-m{order:3;display:block!important;margin-top:12px;font-size:16.5px;line-height:1.5}
  .lp-hero-art{order:4;flex:none;width:420px;height:540px;zoom:.82;margin:26px auto 0}
  .lp-hero-art .lp-phone-back{left:0;top:56px;width:230px;height:470px}
  .lp-hero-art .lp-phone-front{left:165px;top:0;width:250px;height:520px}
  .lp-hero-art .lp-toast-1{left:12px;right:auto;top:230px;width:340px}
  .lp-chips{order:5;justify-content:center;flex-wrap:wrap;margin-top:24px}
  .lp-nowrap{white-space:normal}
  .lp-fine{order:6;text-align:center;margin-top:16px}
  .lp-strip{padding:22px 20px}
  .lp-strip-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
  .lp-strip b{font-size:24px}
  .lp-sec{padding:56px 20px}
  .lp-faq-sec{padding-top:0}
  .lp-h2{font-size:30px;line-height:1.12}
  .lp-h3{font-size:24px}
  .lp-body{font-size:16px}
  .lp-split{gap:28px}
  .lp-col,.lp-col-wide{flex-basis:100%}
  .lp-grid4,.lp-grid2,.lp-steps{grid-template-columns:minmax(0,1fr)}
  .lp-card-lg{padding:24px}
  .lp-art2{flex:none;width:470px;height:640px;zoom:.66;margin:0 auto}
  .lp-phone-feat{width:250px;height:525px;border-radius:40px}
  .lp-swipe{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:16px;margin:28px -20px 0;padding:6px 20px 18px;scrollbar-width:none}
  .lp-swipe::-webkit-scrollbar{display:none}
  .lp-swipe-card{flex:0 0 78%;max-width:300px;margin:0;scroll-snap-align:center;display:flex;flex-direction:column;gap:14px}
  .lp-phone-swipe{position:relative;width:100%;aspect-ratio:600/1300;height:auto;border-radius:38px;padding:9px;box-shadow:0 24px 50px rgba(10,37,64,.25)}
  .lp-swipe-card figcaption{display:flex;flex-direction:column;gap:4px;padding:0 4px;min-height:96px}
  .lp-swipe-card b{font-size:17px;font-weight:800;color:#0b1b2e}
  .lp-swipe-card span{font-size:14.5px;line-height:1.5;color:#3d4d5e}
  .lp-swipe-hint{justify-content:center;margin:2px 0 0;font-size:13px;font-weight:700;color:#5b6b7c;text-align:center}
  .lp-notifs{padding:18px;border-radius:22px}
  .lp-tiers{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;margin:28px -20px 0;padding:4px 20px 12px;gap:12px}
  .lp-tier{flex:0 0 150px;scroll-snap-align:start}
  .lp-cta{padding:28px 22px;border-radius:24px;gap:24px}
  .lp-q button{font-size:16px;padding:14px 18px}
  .lp-foot{padding-bottom:100px}
}
`;
