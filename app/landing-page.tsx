'use client';
/* eslint-disable @next/next/no-img-element -- small static images from /public */

import { PoweredBy } from './powered-by';

import { useEffect, useRef, useState } from 'react';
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

// Each feature plays a short screen recording from the app on a phone (public/landing/live/).
const FEATURES = [
  { title: 'Make your picks', body: 'Pick 6 golfers under the salary cap. Tap ⓘ on any golfer for his bio, season stats, results and record at the event, or search the field by name.', vid: 'picks' },
  { title: 'Live pool standings', body: 'Points, holes left and tiebreak for every entry, updated as shots are hit. See the projected cut and open Bonus Points.', vid: 'standings' },
  { title: 'Your roster and everyone else’s', body: 'Tap any entry to see their 6 golfers. Tap a round score for that golfer’s scorecard, then Previous Rounds for the rest.', vid: 'roster' },
  { title: 'How every point was scored', body: 'Tap a golfer on any roster: pars, birdies, eagles, bogeys and finish points, one line each.', vid: 'points' },
  { title: 'Live leaderboard', body: 'Full field or picked only, or search for a golfer. Tap one to see who picked him, or open his scorecard.', vid: 'leaderboard' },
  { title: 'Final results', body: 'Medals land on the winners when it goes final. The commissioner opens Pay Winners and pays each one on Venmo in a tap.', vid: 'final' },
];

// Phones show the same order, one swipe card each.
const SWIPE_ORDER = [0, 1, 2, 3, 4, 5];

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

// Same points as the Details tab's Scoring System (app/screens/details-screen.tsx).
type PtsRow = readonly [string, string, ('neg' | 'mc')?, string?, string?];
const STROKE_PTS: readonly PtsRow[] = [
  ['Albatross', '+13', undefined, 'c3', '2'], ['Hole in one', '+10', undefined, 'c3', '1'], ['Eagle', '+8', undefined, 'c2', '3'], ['Birdie', '+3', undefined, 'c1', '3'],
  ['Par', '+0.5', undefined, 'p', '4'], ['Bogey', '−1', 'neg', 's1', '5'], ['Double', '−3', 'neg', 's2', '6'], ['Triple+', '−5', 'neg', 's3', '7'],
];
const BONUS_PTS: readonly PtsRow[] = [['3 birdies in a row', '+4'], ['Bogey-free round', '+5'], ["Week’s low round", '+6']];
const LEADER_PTS: readonly PtsRow[] = [['Round 1 leader', '+5'], ['Round 2 leader', '+5'], ['Round 3 leader', '+5']];
const FINISH_PTS: readonly PtsRow[] = [
  ['🥇 1st', '+40'], ['🥈 2nd', '+25'], ['🥉 3rd', '+20'], ['4th', '+18'], ['5th', '+16'], ['6th', '+14'], ['7th', '+12'], ['8th', '+10'],
  ['9th', '+9'], ['10th', '+8'], ['11th–15th', '+7'], ['16th–20th', '+6'], ['21st–25th', '+5'], ['26th–30th', '+3'], ['31st–40th', '+1'], ['Missed cut', '−10', 'mc'],
];

function PtsRow({ row: [label, pts, kind, mark, num], marks }: { row: PtsRow; marks?: boolean }) {
  return (
    <div className={`lp-pg-r${kind === 'mc' ? ' lp-pg-mc' : ''}`}>
      <span>{marks && <i className={`lp-mk lp-mk-${mark}`}>{num}</i>}{label}</span>
      <b className={kind ? 'lp-neg' : ''}>{pts}</b>
    </div>
  );
}

function PtsGroup({ title, rows, marks }: { title: string; rows: readonly PtsRow[]; marks?: boolean }) {
  return (
    <div className="lp-pg">
      <div className="lp-pg-h">{title}</div>
      <div className="lp-pg-body">{rows.map((r) => <PtsRow key={r[0]} row={r} marks={marks} />)}</div>
    </div>
  );
}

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
  userPlus: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6',
  login: 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3',
  ticket: 'M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4zM13 6v12',
};
// Same order as FEATURES.
const FEATURE_ICONS = [ICONS.flag, ICONS.chart, ICONS.users, ICONS.star, ICONS.list, ICONS.trophy];

function Icon({ d }: { d: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
  );
}

// Phone swipe card: plays its clip on a loop while it is mostly on screen, paused otherwise.
function SwipeClip({ name, label }: { name: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { v.play().catch(() => {}); } else { v.pause(); }
    }, { threshold: 0.6 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return <video ref={ref} src={`/landing/live/${name}.mp4`} poster={`/landing/live/${name}.jpg`} aria-label={label} muted playsInline loop preload="metadata" />;
}

export function LandingPage({ onSignIn, onCreateAccount, onStartLeague }: Props) {
  const [menu, setMenu] = useState(false);
  const [feature, setFeature] = useState(0);
  // Load the next clip's first frame ahead of time, so the switch is seamless (roster → points
  // continues from the same open roster).
  useEffect(() => {
    const next = new Image();
    next.src = `/landing/live/${FEATURES[(feature + 1) % FEATURES.length].vid}.jpg`;
  }, [feature]);
  // Desktop: each feature's clip plays once, then the next one starts, until someone picks one
  // (then that clip loops). The bar under the chosen item follows the clip.
  const [auto, setAuto] = useState(true);
  const featVid = useRef<HTMLVideoElement>(null);
  const featProg = useRef<HTMLElement>(null);
  useEffect(() => {
    const v = featVid.current;
    if (!v) return;
    let raf = 0;
    const step = () => {
      if (featProg.current && v.duration) featProg.current.style.transform = `scaleX(${v.currentTime / v.duration})`;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [feature]);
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
                <div className="lp-phone lp-phone-swipe"><SwipeClip name={FEATURES[i].vid} label={FEATURES[i].title} /></div>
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
                  {feature === i && auto ? <i ref={featProg} className="lp-tab-prog" /> : null}
                </button>
              ))}
            </div>
            <div className="lp-col lp-feat-art">
              {/* One phone playing the chosen feature's recording from the app. */}
              <div className="lp-feat-stack">
                <div className="lp-feat-glow" aria-hidden="true" />
                <span className="lp-float lp-float-live" aria-hidden="true"><i />LIVE</span>
                <div className="lp-phone lp-phone-feat">
                  <video
                    key={FEATURES[feature].vid}
                    ref={featVid}
                    src={`/landing/live/${FEATURES[feature].vid}.mp4`}
                    poster={`/landing/live/${FEATURES[feature].vid}.jpg`}
                    aria-label={FEATURES[feature].title}
                    autoPlay
                    muted
                    playsInline
                    loop={!auto}
                    preload="auto"
                    onEnded={() => { if (auto) setFeature((f) => (f + 1) % FEATURES.length); }}
                  />
                </div>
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
        <div className="lp-wrap">
          <div className="lp-card lp-card-lg lp-pts">
            <div className="lp-pts-head">
              <div>
                <div className="lp-eyebrow">Scoring</div>
                <h2 id="lp-score" className="lp-h3">Every hole counts. So does the finish.</h2>
              </div>
              <p className="lp-pts-sub">Points for every hole, every bonus and every finish. Ties go to the closest guess of the champion’s score.</p>
            </div>
            <div className="lp-board">
              <PtsGroup title="Strokes" rows={STROKE_PTS} marks />
              <div className="lp-board-stack">
                <PtsGroup title="Bonuses" rows={BONUS_PTS} />
                <PtsGroup title="Round leaders" rows={LEADER_PTS} />
              </div>
              <div className="lp-pg lp-pg-finish">
                <div className="lp-pg-h">Finishing position</div>
                <div className="lp-pg-split">
                  <div>{FINISH_PTS.slice(0, 8).map((r) => <PtsRow key={r[0]} row={r} />)}</div>
                  <div>{FINISH_PTS.slice(8).map((r) => <PtsRow key={r[0]} row={r} />)}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="lp-rules">
            <div className="lp-rules-head">
              <div className="lp-eyebrow">Your league, your rules</div>
              <h2 className="lp-h3">Set it up exactly how your group plays.</h2>
            </div>
            <div className="lp-rules-grid">
              <div className="lp-rule">
                <div className="lp-rule-art lp-ra-fee"><small>$</small>30</div>
                <div className="lp-rule-t"><b>Entry fee</b><span>Per tournament, or play free</span></div>
              </div>
              <div className="lp-rule">
                <div className="lp-rule-art lp-ra-pay">
                  {[['2nd', 62], ['1st', 100], ['3rd', 40]].map(([l, h]) => (
                    <div key={l as string}><i style={{ height: `${h}%` }} /><em>{l}</em></div>
                  ))}
                </div>
                <div className="lp-rule-t"><b>Payout plan</b><span>Winner only, top 2 or top 3</span></div>
              </div>
              <div className="lp-rule">
                <div className="lp-rule-art lp-ra-majors">
                  <div>{[1, 1, 1, 0, 1].map((on, i) => <i key={i} className={on ? 'on' : ''} />)}</div>
                  <em>4 of 5 majors</em>
                </div>
                <div className="lp-rule-t"><b>Choose your majors</b><span>Play all five or skip any</span></div>
              </div>
              <div className="lp-rule">
                <div className="lp-rule-art lp-ra-race">
                  {[['1', 100], ['2', 82], ['3', 66]].map(([r, w]) => (
                    <div key={r as string}><em>{r}</em><i style={{ width: `${w}%` }} /></div>
                  ))}
                </div>
                <div className="lp-rule-t"><b>Season-long race</b><span>Its own buy-in and payouts</span></div>
              </div>
              <div className="lp-rule">
                <div className="lp-rule-art lp-ra-hand">
                  <span className="lp-av">PS</span><i aria-hidden="true" /><span className="lp-av lp-av2">JP</span>
                </div>
                <div className="lp-rule-t"><b>Hand it off</b><span>Pass the role on anytime</span></div>
              </div>
            </div>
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
            <img className="lp-cta-mark" src="/landing/mark.png" alt="" aria-hidden="true" />
            <div className="lp-col">
              <div className="lp-eyebrow lp-cta-eye">Free to join</div>
              <h2 id="lp-dl" className="lp-h2">Ready for the first tee?</h2>
              <p className="lp-body lp-body-light">Get the iPhone app for notifications and one-tap Venmo, or play right here on the web. One account works on both.</p>
              <div className="lp-ctas">
                <AppStoreBadge />
                <span className="lp-soon">Google Play · coming soon</span>
              </div>
              <ul className="lp-cta-ticks">
                <li>Free to join</li><li>iPhone and web</li><li>One account for both</li>
              </ul>
            </div>
            <div className="lp-panel">
              <div className="lp-panel-h"><b>Play on the web</b><span><i />golfmajorspool.com</span></div>
              <button type="button" className="lp-btn-navy lp-pbtn" onClick={onCreateAccount}><Icon d={ICONS.userPlus} /><span>Create a free account</span><em aria-hidden="true">→</em></button>
              <button type="button" className="lp-btn-outline lp-pbtn" onClick={onSignIn}><Icon d={ICONS.login} /><span>Sign in</span><em aria-hidden="true">→</em></button>
              <div className="lp-panel-or"><span>Running the pool?</span></div>
              <button type="button" className="lp-btn-gold lp-pbtn" onClick={onStartLeague}><Icon d={ICONS.trophy} /><span>Start a league as commissioner</span><em aria-hidden="true">→</em></button>
              <p className="lp-panel-note"><Icon d={ICONS.ticket} /><span className="lp-note-l">Got a league code? Enter it when you sign up.</span><span className="lp-note-s">League code? Enter it when you sign up.</span></p>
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
          <img className="lp-foot-logo" src="/landing/logo.png" alt="Golf Majors Pool" />
          <div className="lp-foot-right">
            <div className="lp-foot-links">
              <a href="#how">How it works</a>
              <a href="#pricing">Pricing</a>
              <a href="mailto:support@golfmajorspool.com">Help</a>
              <a href="https://golfmajorspool.com/terms.html" target="_blank" rel="noreferrer">Terms</a>
              <a href="https://golfmajorspool.com/privacy.html" target="_blank" rel="noreferrer">Privacy</a>
            </div>
            <div className="lp-foot-pb"><PoweredBy size={1} tone="light" /></div>
          </div>
          <p>Not affiliated with the PGA TOUR, Augusta National, the PGA of America, the USGA or The R&amp;A.</p>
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
.lp-tab-prog{position:absolute;left:0;bottom:0;height:3px;width:100%;background:#3db5ea;transform-origin:left;transform:scaleX(0)}
.lp-feat-glow{position:absolute;left:50%;top:50%;width:480px;height:480px;margin:-240px 0 0 -240px;border-radius:50%;background:radial-gradient(circle,#3db5ea 0%,#0b6fa4 50%,#0a2540 100%);box-shadow:0 0 0 16px rgba(61,181,234,.14),0 0 0 34px rgba(61,181,234,.07)}
.lp-float{position:absolute;z-index:3;display:flex;flex-direction:column;background:#fff;border-radius:16px;padding:10px 14px;font-weight:800;font-size:15px;color:#0a2540;box-shadow:0 16px 36px rgba(10,37,64,.2)}
.lp-float small{font-weight:600;font-size:12px;color:#6b7f95;margin-top:2px}
.lp-float-live{left:calc(50% - 205px);top:56px;flex-direction:row;align-items:center;gap:8px;background:#d6283a;color:#fff;letter-spacing:.1em;font-size:13px;border-radius:10px;padding:8px 12px}
.lp-float-live i{width:8px;height:8px;border-radius:50%;background:#fff;animation:lpPulse 1.4s ease-in-out infinite}
@keyframes lpPulse{50%{opacity:.3}}
.lp-tabs{display:flex;flex-direction:column;gap:8px}
.lp-tab{display:flex;flex-direction:column;align-items:flex-start;gap:6px;width:100%;text-align:left;padding:16px 20px;min-height:56px;border-radius:16px;background:transparent;border:1.5px solid transparent;color:#0b1b2e}
.lp-tab b{font-size:17px;font-weight:800}
.lp-tab span{font-size:15px;line-height:1.55;color:#3d4d5e}
.lp-tab-on{background:#fff;border-color:#3db5ea;box-shadow:0 10px 28px rgba(10,37,64,.10)}
.lp-feat-art{display:flex;justify-content:center}
.lp-feat-stack{position:relative;width:540px;max-width:100%;height:680px}
.lp-phone video{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:34px;background:#fff;display:block}
/* A real iPhone: 600×1300 screen (the clips carry the status bar and Dynamic Island), thin black bezel, titanium edge, side buttons */
.lp-phone-feat{position:absolute;z-index:2;left:50%;top:50%;width:311px;height:650px;margin:-325px 0 0 -155.5px;border-radius:52px;padding:10px}
.lp-phone-feat,.lp-phone-swipe{background:#0c0d10;box-shadow:0 0 0 1.5px #9aa0a8,0 0 0 3px #3b3e44,0 40px 80px rgba(10,37,64,.32)}
.lp-phone-feat video,.lp-phone-swipe video{border-radius:42px}
.lp-phone-feat::before,.lp-phone-swipe::before{content:'';position:absolute;left:-4.5px;top:19%;width:3px;height:5.5%;border-radius:2px 0 0 2px;background:#8a9098;box-shadow:0 52px 0 #8a9098}
.lp-phone-feat::after,.lp-phone-swipe::after{content:'';position:absolute;right:-4.5px;top:25%;width:3px;height:9%;border-radius:0 2px 2px 0;background:#8a9098}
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
.lp-small{margin:20px 0 0;font-size:15px;line-height:1.65;color:#3d4d5e}
.lp-pts-head{display:flex;justify-content:space-between;align-items:flex-end;gap:40px}
.lp-pts-sub{margin:0;max-width:470px;text-wrap:balance!important;font-size:15px;line-height:1.6;color:#4a5a6b}
.lp-board{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-top:26px;align-items:stretch}
.lp-board-stack{display:flex;flex-direction:column;gap:14px}
.lp-board-stack .lp-pg{flex:1;display:flex;flex-direction:column}
.lp-board-stack .lp-pg-body{flex:1;display:flex;flex-direction:column}
.lp-board-stack .lp-pg-r{flex:1}
.lp-pg-finish{grid-column:span 2}
.lp-pg-split{display:grid;grid-template-columns:1fr 1fr}
.lp-pg-split>div+div{border-left:1px solid #e3e9f0}
.lp-pg{border:1px solid #cdd8e4;border-radius:12px;overflow:hidden;background:#fff}
.lp-pg-h{background:#173b63;color:#fff;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;padding:9px 14px 8px}
.lp-pg-r{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:0 14px;min-height:40px;font-size:15px;font-weight:600;color:#0b1b2e;white-space:nowrap}
.lp-pg-r+.lp-pg-r{border-top:1px solid #edf1f5}
.lp-pg-r span{display:flex;align-items:center;gap:10px}
.lp-pg-r b{font-weight:800;color:#173b63;font-variant-numeric:tabular-nums}
.lp-pg-r b.lp-neg{color:#c0262f}
.lp-pg-mc{background:#fdf2f3}
.lp-mk{width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:11px;font-weight:700;color:#5b6b7c;flex-shrink:0}
.lp-mk-c1,.lp-mk-c2,.lp-mk-c3{border:1.25px solid #173b63;border-radius:50%;color:#173b63}
.lp-mk-c2,.lp-mk-c3{box-shadow:0 0 0 2px #fff,0 0 0 3.25px #173b63}
.lp-mk-s1,.lp-mk-s2,.lp-mk-s3{border:1.25px solid #c0262f;color:#c0262f}
.lp-mk-s2,.lp-mk-s3{box-shadow:0 0 0 2px #fff,0 0 0 3.25px #c0262f}
.lp-rules{margin-top:16px;border-radius:24px;padding:38px 34px 34px;color:#fff;background:linear-gradient(135deg,#0a2540,#102f52)}
.lp-rules .lp-eyebrow{color:#d4b26a}
.lp-rules-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));margin-top:28px;border-top:1px solid rgba(255,255,255,.12)}
.lp-rule{padding:24px 22px 4px;display:flex;flex-direction:column}
.lp-rule+.lp-rule{border-left:1px solid rgba(255,255,255,.12)}
.lp-rule-t{margin-top:20px;display:flex;flex-direction:column;gap:5px;min-width:0}
.lp-rule-t b{font-size:16px;font-weight:700;letter-spacing:-.005em;white-space:nowrap}
.lp-rule-t span{font-size:13.5px;color:#9fb4cc;white-space:nowrap}
.lp-rule-art{height:72px;display:flex;align-items:flex-end;color:#fff}
.lp-ra-fee{font-size:56px;font-weight:300;letter-spacing:-.04em;line-height:1;align-items:flex-end;gap:2px}
.lp-ra-fee small{font-size:24px;font-weight:400;color:#d4b26a;margin-bottom:28px}
.lp-ra-fee em{font-style:normal;font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:#9fb4cc;margin:0 0 6px 10px}
.lp-ra-pay{gap:10px}
.lp-ra-pay div{height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px}
.lp-ra-pay i{display:block;width:26px;max-height:calc(100% - 18px);border-radius:3px 3px 0 0;background:rgba(255,255,255,.22)}
.lp-ra-pay div:nth-child(2) i{background:#d4b26a}
.lp-ra-pay em{font-style:normal;font-size:11px;font-weight:600;color:#9fb4cc;letter-spacing:.04em}
.lp-ra-majors{flex-direction:column;align-items:flex-start;justify-content:flex-end;gap:12px;padding-bottom:4px}
.lp-ra-majors div{display:flex;gap:8px}
.lp-ra-majors i{width:18px;height:18px;border-radius:50%;border:1.5px solid rgba(255,255,255,.35)}
.lp-ra-majors i.on{background:#d4b26a;border-color:#d4b26a}
.lp-ra-majors em{font-style:normal;font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:#9fb4cc}
.lp-ra-race{flex-direction:column;align-items:stretch;justify-content:flex-end;gap:9px;padding-bottom:4px}
.lp-ra-race div{display:grid;grid-template-columns:14px 1fr;align-items:center;gap:8px}
.lp-ra-race em{font-style:normal;font-size:11px;font-weight:700;color:#9fb4cc}
.lp-ra-race i{height:5px;border-radius:3px;background:rgba(255,255,255,.22)}
.lp-ra-race div:first-child i{background:#d4b26a}
.lp-ra-hand{align-items:center;gap:12px;padding-bottom:6px;height:72px;align-content:flex-end}
.lp-av{width:42px;height:42px;border-radius:50%;border:1.5px solid rgba(255,255,255,.35);color:#cfdcea;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center;margin-top:auto}
.lp-av2{border-color:#d4b26a;color:#d4b26a}
.lp-ra-hand>i{margin-top:auto;margin-bottom:20px;width:34px;height:1.5px;background:linear-gradient(90deg,rgba(255,255,255,.35),#d4b26a);position:relative}
.lp-ra-hand>i::after{content:'';position:absolute;right:-1px;top:-4px;width:8px;height:8px;border-top:1.5px solid #d4b26a;border-right:1.5px solid #d4b26a;transform:rotate(45deg)}
@media (max-width:1180px){.lp-rules-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.lp-rule:nth-child(4){border-left:0}.lp-rule:nth-child(n+4){border-top:1px solid rgba(255,255,255,.12)}}
@media (max-width:1000px){.lp-board{grid-template-columns:repeat(2,minmax(0,1fr))}.lp-pts-head{flex-direction:column;align-items:flex-start;gap:12px}}
@media (max-width:760px){.lp-pts.lp-card-lg{padding:22px 16px}.lp-pts .lp-h3,.lp-pts .lp-eyebrow,.lp-pts-sub{padding:0 4px}.lp-board{gap:8px;margin-top:18px}.lp-board-stack{gap:8px}.lp-pg-h{font-size:9.5px;padding:7px 8px 6px;letter-spacing:.08em}.lp-pg-r{font-size:12px;padding:0 8px;min-height:31px;gap:4px}.lp-pg-r span{gap:6px}.lp-mk{width:18px;height:18px;font-size:10px}
.lp-rules{padding:24px 20px 10px}.lp-rules-grid{grid-template-columns:minmax(0,1fr);margin-top:18px}.lp-rule{flex-direction:row;align-items:center;gap:18px;padding:16px 0}.lp-rule+.lp-rule{border-left:0;border-top:1px solid rgba(255,255,255,.12)}.lp-rule-art{width:104px;flex:none;height:56px}.lp-ra-fee{font-size:44px}.lp-ra-fee small{font-size:19px;margin-bottom:22px}.lp-ra-fee em{display:none}.lp-ra-hand{height:56px}.lp-av{width:36px;height:36px;font-size:12px}.lp-ra-hand>i{width:20px;margin-bottom:17px}.lp-ra-majors i{width:14px;height:14px}.lp-ra-majors div{gap:6px}.lp-rule-t{margin-top:0}}

.lp-tiers{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px;margin-top:40px}
.lp-tier{display:flex;flex-direction:column;align-items:center;gap:2px;padding:26px 12px;border-radius:20px;background:#f7fafc;border:2px solid #e3e9f0;color:#0b1b2e}
.lp-tier small{font-size:13px;font-weight:700;color:#4a5a6b}
.lp-tier b{font-size:34px;font-weight:900;letter-spacing:-.02em;line-height:1}
.lp-tier strong{font-size:24px;font-weight:900;color:#0a2540;margin-top:14px}
.lp-tier span{font-size:13px;color:#5b6b7c}
.lp-tier-on{background:#fff;border-color:#3db5ea;box-shadow:0 16px 36px rgba(10,37,64,.14)}
.lp-tierline{margin:20px 0 22px;font-size:15px;color:#3d4d5e}
.lp-cta{position:relative;overflow:hidden;background:radial-gradient(700px 420px at 92% 0%,rgba(61,181,234,.45) 0%,rgba(61,181,234,0) 62%),radial-gradient(520px 360px at 0% 100%,rgba(233,196,106,.22) 0%,rgba(233,196,106,0) 65%),linear-gradient(135deg,#0a2540 0%,#0f3358 100%);border-radius:32px;padding:56px;color:#fff;display:flex;flex-wrap:wrap;gap:48px;align-items:center;box-shadow:0 30px 70px rgba(10,37,64,.25)}
.lp-cta::before{content:'';position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.07) 1.5px,transparent 2px);background-size:26px 26px;pointer-events:none}
.lp-cta>*{position:relative}
.lp-cta .lp-cta-mark{position:absolute;left:-90px;bottom:-110px;width:380px;opacity:.08;pointer-events:none}
.lp-cta-eye{color:#e9c46a!important}
.lp-cta-ticks{list-style:none;margin:26px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:10px 22px;font-size:15px;font-weight:700;color:#d6e6f5}
.lp-cta-ticks li{display:flex;align-items:center;gap:8px;white-space:nowrap}
.lp-cta-ticks li::before{content:'✓';width:22px;height:22px;border-radius:50%;background:#16a34a;color:#fff;font-size:12px;font-weight:900;display:inline-flex;align-items:center;justify-content:center}
.lp-soon{display:inline-flex;align-items:center;min-height:56px;padding:0 18px;border-radius:12px;border:1px dashed rgba(255,255,255,.4);color:#c3d6e8;font-size:14px;font-weight:700}
.lp-panel{flex:1 1 340px;min-width:0;background:#fff;color:#0b1b2e;border-radius:24px;padding:28px;display:flex;flex-direction:column;gap:12px;box-shadow:0 24px 60px rgba(0,0,0,.3),0 0 0 6px rgba(255,255,255,.08)}
.lp-panel-h{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:4px}
.lp-panel-h b{font-size:22px;font-weight:900;letter-spacing:-.01em}
.lp-panel-h span{display:inline-flex;align-items:center;gap:7px;font-size:12px;font-weight:700;color:#0b6fa4;background:#e6f4fc;border-radius:999px;padding:5px 11px;white-space:nowrap}
.lp-panel-h span i{width:7px;height:7px;border-radius:50%;background:#16a34a}
.lp-pbtn{display:flex;align-items:center;gap:12px;padding:0 20px;text-align:left;cursor:pointer;transition:transform .15s,box-shadow .15s,filter .15s}
.lp-pbtn span{flex:1;white-space:nowrap}
.lp-pbtn svg{flex-shrink:0}
.lp-pbtn em{font-style:normal;font-size:20px;opacity:.6;transition:transform .15s}
.lp-pbtn:hover{transform:translateY(-1px);box-shadow:0 10px 22px rgba(10,37,64,.15)}
.lp-pbtn:hover em{transform:translateX(4px)}
.lp .lp-btn-gold.lp-pbtn{min-height:56px;font-size:16px;color:#0a2540;background:linear-gradient(135deg,#f4d58a,#e2b04f);border:none;box-shadow:0 8px 20px rgba(217,164,65,.35)}
.lp-panel-or{display:flex;align-items:center;gap:12px;font-size:12px;font-weight:700;color:#8a9aad;text-transform:uppercase;letter-spacing:.08em;margin-top:4px}
.lp-panel-or::before,.lp-panel-or::after{content:'';flex:1;height:1px;background:#e3e9f0}
.lp-panel-note{margin:4px 0 0;display:flex;align-items:center;justify-content:center;gap:8px;font-size:13.5px;color:#5b6b7c;white-space:nowrap}
.lp-note-s{display:none}
.lp-panel-note svg{width:17px;height:17px;color:#0b6fa4;flex-shrink:0}
.lp-faq-sec{padding-top:0}
.lp-faq{max-width:860px;margin:0 auto;display:flex;flex-direction:column;gap:10px}
.lp-faq h2{margin-bottom:18px}
.lp-q{background:#fff;border:1px solid #e3e9f0;border-radius:16px}
.lp-q button{width:100%;min-height:60px;display:flex;justify-content:space-between;align-items:center;gap:16px;padding:16px 22px;background:none;border:none;text-align:left;font-size:17px;font-weight:800;color:#0b1b2e}
.lp-q button span{font-size:22px;color:#0b6fa4}
.lp-q p{margin:0;padding:0 22px 20px;font-size:15px;line-height:1.65;color:#3d4d5e}
.lp-foot{background:#081b30;color:#9fbad3;padding:28px 24px 24px}
.lp-foot-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:14px 20px;align-items:center}
.lp-foot-row .lp-foot-logo{height:84px;width:auto;margin:-6px 0 -6px -8px}
.lp-foot-right{display:flex;flex-direction:column;align-items:flex-end;gap:14px}
.lp-foot-links{display:flex;gap:22px;flex-wrap:wrap;font-size:14px}
.lp .lp-foot-links a{color:#cfe3f5}
.lp-foot-row p{margin:0;font-size:12.5px;flex-basis:100%;color:#7f9cb8}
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
  .lp-swipe{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:16px;margin:28px -20px 0;padding:6px 20px 18px;scrollbar-width:none}
  .lp-swipe::-webkit-scrollbar{display:none}
  .lp-swipe-card{flex:0 0 72%;max-width:270px;margin:0;scroll-snap-align:center;display:flex;flex-direction:column;gap:14px}
  .lp-phone-swipe{position:relative;width:100%;height:auto;border-radius:44px;padding:8px}
  .lp-phone-swipe video{height:auto;aspect-ratio:600/1300;border-radius:36px}
  .lp-swipe-card figcaption{display:flex;flex-direction:column;gap:4px;padding:0 4px;min-height:96px}
  .lp-swipe-card b{font-size:17px;font-weight:800;color:#0b1b2e;text-wrap:balance}
  .lp-swipe-card span{font-size:14.5px;line-height:1.5;color:#3d4d5e;text-wrap:pretty}
  .lp-swipe-hint{justify-content:center;margin:2px 0 0;font-size:13px;font-weight:700;color:#5b6b7c;text-align:center}
  .lp-notifs{padding:18px;border-radius:22px}
  .lp-tiers{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;margin:28px -20px 0;padding:4px 20px 12px;gap:12px}
  .lp-tier{flex:0 0 150px;scroll-snap-align:start}
  .lp-cta{padding:28px 22px;border-radius:24px;gap:24px}
  .lp-q button{font-size:16px;padding:14px 18px}
  .lp-foot{padding-bottom:100px}
  .lp-foot-row{flex-direction:column;align-items:center;text-align:center}
  .lp-foot-row .lp-foot-logo{height:72px;margin:0}
  .lp-foot-right{align-items:center}
  .lp-foot-links{justify-content:center;gap:18px}
  .lp-cta .lp-cta-mark{width:260px;left:auto;right:-70px;bottom:auto;top:-60px}
  .lp-cta-ticks{gap:10px 16px;font-size:14px}
  .lp-panel{padding:20px}
  .lp-panel-h b{font-size:19px}
  .lp-pbtn{padding:0 16px}
  .lp .lp-btn-gold.lp-pbtn{font-size:14.5px;gap:10px}
  .lp-panel-h span{display:none}
  .lp-cta-ticks li:first-child{display:none}
  .lp-panel-note{font-size:12.5px}
}
@media (max-width:400px){
  .lp-pbtn em{display:none}
  .lp-cta-ticks{font-size:13px;gap:8px 12px}
  .lp-panel-note{font-size:12.5px}
  .lp-note-l{display:none}
  .lp-note-s{display:inline}
  .lp .lp-btn-gold.lp-pbtn{font-size:14px;padding:0 14px}
}
`;
