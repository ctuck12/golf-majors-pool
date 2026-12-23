'use client';
/* eslint-disable @next/next/no-img-element -- small static images from /public */

import { useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Banknote, Check, Copy, Share, Sparkles, Users, X } from 'lucide-react';
import { VenmoMark } from './venmo-mark';
import { inviteLinkFor, inviteShareFor } from './league-panel';
import { getTournamentMeta, TOURNAMENT_KEYS } from './lib/tournament-config';
import { parsePassProduct } from './lib/league-passes';

// "Create a league" as a full screen (website and iPhone app alike): 1 name it and choose how
// members pay, 2 pick the size and pay, 3 ready (invite your group). Same look as the website's
// front page: a navy header band with the step title, white cards lifted over it, and a side column
// (what the commissioner does, what every pass includes, the order with its payback) that sits under
// the steps on phones. All buying logic stays in PaywallModal (paywall.tsx), which renders this for
// mode 'create' and passes its state in.

export type CreateStep = 'intro' | 'pay' | 'ready';
type Option = { productId: string; tier: number; label: string; usd: number };
type UnusedPass = { id: string; productId: string };

const SHORT: Record<string, string> = { players: 'PLY', masters: 'MST', pga: 'PGA', 'us-open': 'USO', open: 'OPEN' };
const LONG: Record<string, string> = { players: 'The Players', masters: 'Masters', pga: 'PGA', 'us-open': 'U.S. Open', open: 'The Open' };

// Tournaments still ahead this season (not locked yet): the pass is paid back over these, as the
// server does it (seasonPassShares in app/lib/payout-plan.ts: whole dollars, rounded up per pot).
function remainingEvents(season: number | null) {
  if (!season) return TOURNAMENT_KEYS;
  const now = Date.now();
  const left = TOURNAMENT_KEYS.filter((id) => {
    const lock = getTournamentMeta(id, season)?.lockAtUtc;
    return !lock || Date.parse(lock) > now;
  });
  return left.length ? left : TOURNAMENT_KEYS;
}
const sharePerPot = (usd: number, pots: number) => Math.ceil(Math.ceil(usd - 0.001) / pots);

const INCLUDED = [
  'All five tournaments, scored live shot by shot',
  'Pots and payouts worked out to the dollar',
  'Entry Fee Tracker and Pay Winners',
  'Pick reminders, plus texts to your pool from the app',
  'Optional season-long race with its own payouts',
  'Free for every member, on the web and iPhone',
];

export function CreateLeagueFlow(props: {
  step: CreateStep;
  onStep: (step: CreateStep) => void;
  onClose: () => void;
  name: string;
  onName: (name: string) => void;
  venmo: boolean | null;
  onVenmo: (on: boolean) => void;
  season: number | null;
  options: Option[];
  selected: string | null;
  onSelect: (productId: string) => void;
  priceOf: (option: Option) => string;
  canBuy: boolean;
  appPurchases: boolean;
  unused: UnusedPass[];
  busy: string | null;
  error: string;
  onBuy: (productId: string) => void;
  onUseUnused: (productId: string) => void;
  onPromo: () => void;
  promoNote: string;
  ready: { name: string; joinCode: string } | null;
}) {
  const { step, onStep, onClose, name, venmo, season, options, selected, priceOf, canBuy, appPurchases, unused, busy, error, ready } = props;
  const nameOk = name.trim().length >= 3;
  const chosen = options.find((o) => o.productId === selected) ?? null;
  const events = remainingEvents(season);
  const steps: [CreateStep, string][] = [['intro', 'Your league'], ['pay', 'Size and pass'], ['ready', 'Invite']];
  const at = steps.findIndex(([s]) => s === step);

  if (step === 'ready' && ready) {
    return (
      <div className="cl" role="dialog" aria-modal="true" aria-label="Your league is ready">
        <style>{CSS}</style>
        <LeagueReady name={ready.name} joinCode={ready.joinCode} onDone={onClose} />
      </div>
    );
  }

  const share = chosen ? sharePerPot(chosen.usd, events.length) : 0;

  return (
    <div className="cl" role="dialog" aria-modal="true" aria-label="Create a league">
      <style>{CSS}</style>
      <div className="cl-hero">
        <header className="cl-top">
          {step === 'pay' ? (
            <button type="button" className="cl-ghost cl-ghost-sq" aria-label="Back" onClick={() => onStep('intro')}><ArrowLeft size={18} /></button>
          ) : <img className="cl-mark" src="/landing/mark.png" alt="" />}
          <div className="cl-title">Create a league</div>
          <ol className="cl-steps cl-hide-m">
            {steps.map(([s, label], i) => (
              <li key={s} className={i === at ? 'cl-on' : i < at ? 'cl-done' : ''}>
                <span>{i < at ? <Check size={12} strokeWidth={3.5} /> : i + 1}</span>{label}
              </li>
            ))}
          </ol>
          <button type="button" className="cl-ghost" onClick={onClose} aria-label="Close">
            <span className="cl-hide-m">Close</span><X size={18} />
          </button>
        </header>
        <div className="cl-hero-copy">
          <div className="cl-kicker"><span className="cl-dots cl-only-m">{steps.map(([s], i) => <i key={s} className={i <= at ? 'on' : ''} />)}</span>Step {at + 1} of 3</div>
          <h1 className="cl-h1">{step === 'intro' ? 'Start your league' : 'Choose your league size'}</h1>
          <p className="cl-sub">
            {step === 'intro'
              ? 'Name it and choose how members pay. You can change everything later in the Commish tab.'
              : `One season pass covers ${season ? `the ${season} season` : 'the season'}. It never renews on its own, and you can upgrade later for just the difference.`}
          </p>
        </div>
      </div>

      <div className="cl-body">
        <main className="cl-main">
          {step === 'intro' ? (
            <>
              <label className="cl-field">
                <span className="cl-label">League name</span>
                <div className="cl-input">
                  <Users size={19} />
                  <input value={name} onChange={(e) => props.onName(e.target.value)} placeholder="e.g. Saturday Skins Majors" maxLength={60} autoComplete="off" />
                  {nameOk ? <Check size={18} className="cl-input-ok" strokeWidth={3} /> : null}
                </div>
              </label>
              <div className="cl-label cl-label-gap">How will members pay entry fees?</div>
              <div className="cl-pay">
                {([
                  { on: true, sub: 'Members pay you in one tap with the amount and note filled in. The tracker shows who sent it, and Pay Winners works the same way.' },
                  { on: false, sub: 'Cash, Zelle, whatever your group uses. You mark who has paid, and the app still works out every payout.' },
                ] as const).map((o) => {
                  const on = venmo === o.on;
                  return (
                    <button key={String(o.on)} type="button" aria-pressed={on} className={on ? (o.on ? 'cl-opt cl-opt-v' : 'cl-opt cl-opt-n') : 'cl-opt'} onClick={() => props.onVenmo(o.on)}>
                      <span className="cl-opt-top">
                        <span className={o.on ? 'cl-tile cl-tile-v' : 'cl-tile cl-tile-n'}>
                          {o.on ? <span className="cl-v">V</span> : <Banknote size={22} />}
                        </span>
                        {o.on ? <em>Recommended</em> : null}
                        <span className="cl-check">{on ? <Check size={14} strokeWidth={3.5} /> : null}</span>
                      </span>
                      <b>{o.on ? <>Use <VenmoMark tone="blue" height="0.8em" /></> : 'Another way'}</b>
                      <small>{o.sub}</small>
                    </button>
                  );
                })}
              </div>
              <p className="cl-note">You add your Venmo username after the league is set up. Golf Majors Pool never holds or sends prize money; members pay you directly.</p>
              <button type="button" className="cl-primary" disabled={!nameOk || venmo === null} onClick={() => onStep('pay')}>
                Continue to league size <ArrowRight size={19} />
              </button>
              {!nameOk && name.length > 0 ? <p className="cl-warn">Give your league a name (3+ letters).</p> : null}
            </>
          ) : (
            <>
              {unused.length > 0 ? (
                <div className="cl-unused">
                  <div className="cl-label cl-green">You have an unused pass</div>
                  {unused.map((pass) => {
                    const product = parsePassProduct(pass.productId);
                    return (
                      <button key={pass.id} type="button" disabled={busy !== null} onClick={() => props.onUseUnused(pass.productId)}>
                        <span>Season pass · up to {product?.kind === 'season' ? product.tier : ''} members</span>
                        <b>{busy === pass.productId ? 'Applying…' : 'Use'}</b>
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {!canBuy ? (
                <div className="cl-box">New league passes are bought in the <b>Golf Majors Pool</b> iPhone app. Open the app and sign in with this account to buy one.</div>
              ) : (
                <>
                  <div className="cl-label">How many members, you included?</div>
                  <div className="cl-tiers">
                    {options.map((o) => {
                      const on = selected === o.productId;
                      return (
                        <button key={o.productId} type="button" aria-pressed={on} className={on ? 'cl-tier cl-tier-on' : 'cl-tier'} onClick={() => props.onSelect(o.productId)}>
                          {o.tier === 30 ? <em><Sparkles size={11} /> Most popular</em> : null}
                          <small>Up to</small><b>{o.tier}</b><small>members</small>
                          <i aria-hidden="true" />
                          <strong>{priceOf(o)}</strong>
                          <span>${(o.usd / o.tier).toFixed(2)} a member</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="cl-back">
                    <div className="cl-back-head">
                      <span className="cl-back-icon">$</span>
                      <div>
                        <b>You get it back.</b>{' '}
                        {chosen
                          ? <>With entry fees, ${share} comes back to you from each tournament pot before winners are paid, so the whole group shares the cost.</>
                          : <>Pick a size to see what comes back to you from each tournament pot.</>}
                      </div>
                    </div>
                    {chosen ? (
                      <div className="cl-pots">
                        {events.map((id) => <div key={id}><small className="cl-hide-m">{LONG[id]}</small><small className="cl-only-m">{SHORT[id]}</small><b>${share}</b></div>)}
                      </div>
                    ) : null}
                  </div>
                  {error ? <p className="cl-error" role="alert">{error}</p> : null}
                  <button type="button" className="cl-primary" disabled={!chosen || busy !== null || !nameOk} onClick={() => chosen && props.onBuy(chosen.productId)}>
                    {busy && busy === selected
                      ? appPurchases ? 'Processing…' : 'Opening secure checkout…'
                      : chosen ? <>Pay {priceOf(chosen)} and create league <ArrowRight size={19} /></> : 'Pick a size'}
                  </button>
                  {appPurchases ? <button type="button" className="cl-link" onClick={props.onPromo}>Have a promo code?</button> : null}
                  {props.promoNote ? <p className="cl-ok">{props.promoNote}</p> : null}
                  <p className="cl-note cl-center">
                    {appPurchases
                      ? 'One-time purchase through Apple, for this league and season only.'
                      : 'Card, Apple Pay or Google Pay on Stripe’s secure checkout page, for this league and season only. A pass bought here works in the iPhone app too. Promo codes are redeemed in the iPhone app.'}{' '}
                    Nothing renews automatically.
                  </p>
                </>
              )}
              {!canBuy && error ? <p className="cl-error" role="alert">{error}</p> : null}
            </>
          )}
        </main>

        <aside className="cl-side">
          {step === 'pay' && chosen ? (
            <div className="cl-order">
              <div className="cl-order-h">Your order</div>
              <Row label={`${name.trim() || 'Your league'} · up to ${chosen.tier}`} value={priceOf(chosen)} />
              <Row label="Paid back to you from the pots" value={`−$${share * events.length}`} gold />
              <div className="cl-order-total"><span>Your cost after the season</span><b>$0</b></div>
              <p>With entry fees on. No entry fees? Nothing is taken from the pots.</p>
            </div>
          ) : (
            <div className="cl-commish">
              <img src="/landing/j-commish.jpg" alt="" />
              <div>
                <b>You’ll be the commissioner</b>
                <p>You collect entry fees and pay winners. Golf Majors Pool handles the scoring, pots, payouts, reminders and who has paid. Hand the role to another member any time.</p>
              </div>
            </div>
          )}
          <div className="cl-card">
            <b className="cl-card-h">Included with every pass</b>
            <ul>
              {INCLUDED.map((t) => <li key={t}><span><Check size={12} strokeWidth={3.5} /></span>{t}</li>)}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <div className="cl-row"><span>{label}</span><b className={gold ? 'cl-gold' : undefined}>{value}</b></div>
  );
}

// "<league> is ready": the invite link and code, and what to do next. Shown at the end of creating
// a league in the app, and after paying on the website (pass-checkout-return.tsx). A full page: put
// it in a fixed, scrolling container.
export function LeagueReady({ name, joinCode, onDone, doneLabel = 'Go to my league', children }: { name: string; joinCode: string; onDone: () => void; doneLabel?: string; children?: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const link = inviteLinkFor(joinCode, name);
  const copy = async () => {
    try {
      if (typeof navigator.share === 'function' && window.matchMedia('(max-width: 760px)').matches) {
        await navigator.share(inviteShareFor(joinCode, name));
        return;
      }
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Share sheet dismissed or clipboard blocked: the link is on screen to copy by hand.
    }
  };
  return (
    <div className="rd">
      <style>{READY_CSS}</style>
      <div className="rd-hero">
        <div className="rd-glow" aria-hidden="true" />
        <span className="rd-check"><Check size={34} strokeWidth={3.5} /></span>
        <div className="rd-kicker">League created and paid</div>
        <h1 className="rd-h1">{name} is ready.</h1>
        <p className="rd-sub">Send your group the link. They join free, on the web or in the iPhone app.</p>
      </div>
      <div className="rd-body">
        {children}
        <div className="rd-card">
          <div className="rd-label">Invite your group</div>
          <div className="rd-code" aria-label={`League code ${joinCode}`}>
            {joinCode.split('').map((c, i) => <span key={i}>{c}</span>)}
          </div>
          <div className="rd-link">
            <code>{link.replace(/^https?:\/\//, '')}</code>
            <button type="button" onClick={() => void copy()}>
              {copied ? <><Check size={16} /> Copied</> : <><Share size={16} className="rd-only-m" /><Copy size={16} className="rd-hide-m" /><span className="rd-hide-m">Copy link</span><span className="rd-only-m">Share</span></>}
            </button>
          </div>
        </div>
        <div className="rd-card">
          <div className="rd-label">Next, in the Commish tab</div>
          <ol className="rd-next">
            <li className="rd-done"><span><Check size={13} strokeWidth={3.5} /></span>League created and paid</li>
            <li><span>2</span>Set the entry fee</li>
            <li><span>3</span>Choose a payout plan</li>
            <li><span>4</span>Season race on or off</li>
          </ol>
        </div>
        <button type="button" className="rd-primary" onClick={onDone}>{doneLabel} <ArrowRight size={19} /></button>
      </div>
    </div>
  );
}

const READY_CSS = `
.rd{min-height:100%;font-family:Inter,system-ui,-apple-system,sans-serif;color:#0b1b2e;background:#eef3f8;-webkit-font-smoothing:antialiased}
.rd *{box-sizing:border-box}
.rd-hero{position:relative;overflow:hidden;text-align:center;color:#fff;padding:calc(56px + env(safe-area-inset-top)) 20px 120px;background:radial-gradient(900px 420px at 50% -10%,#1d5a8f 0%,rgba(29,90,143,0) 65%),linear-gradient(170deg,#0a2540 0%,#0d2f52 60%,#081b30 100%)}
.rd-glow{position:absolute;inset:0;background:radial-gradient(circle at 20% 30%,rgba(61,181,234,.18) 0 2px,transparent 3px),radial-gradient(circle at 78% 22%,rgba(217,164,65,.35) 0 3px,transparent 4px),radial-gradient(circle at 66% 70%,rgba(61,181,234,.25) 0 2px,transparent 3px),radial-gradient(circle at 32% 76%,rgba(255,255,255,.25) 0 2px,transparent 3px),radial-gradient(circle at 88% 58%,rgba(255,255,255,.2) 0 2px,transparent 3px);pointer-events:none}
.rd-check{position:relative;width:76px;height:76px;margin:0 auto;border-radius:50%;background:linear-gradient(135deg,#3db5ea,#1d8fcf);color:#0a2540;display:grid;place-items:center;box-shadow:0 0 0 10px rgba(61,181,234,.15),0 18px 40px rgba(0,0,0,.35)}
.rd-kicker{position:relative;margin-top:22px;font-size:12.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#8fd3f5}
.rd-h1{position:relative;margin:10px auto 0;max-width:760px;font-size:44px;line-height:1.05;font-weight:900;letter-spacing:-.035em}
.rd-sub{position:relative;margin:12px auto 0;max-width:520px;font-size:16.5px;line-height:1.55;color:#c3d6e8}
.rd-body{max-width:600px;margin:-84px auto 0;padding:0 16px 48px;display:grid;grid-template-columns:minmax(0,1fr);gap:16px;position:relative}
.rd-card{background:#fff;border-radius:24px;padding:22px;box-shadow:0 24px 60px rgba(10,37,64,.14);border:1px solid #e3e9f0;min-width:0}
.rd-label{font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#5b6b7c;margin-bottom:14px}
.rd-code{display:flex;gap:8px;justify-content:center;margin-bottom:16px}
.rd-code span{flex:1;max-width:58px;aspect-ratio:4/5;display:grid;place-items:center;border-radius:14px;background:linear-gradient(180deg,#f3f8fd,#e6f0fa);border:1.5px solid #cfe0f2;font-size:28px;font-weight:900;color:#0a2540}
.rd-link{display:flex;gap:8px;align-items:stretch}
.rd-link code{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:#f1f6fb;border-radius:14px;padding:14px;font-size:13.5px;color:#33414d;font-family:ui-monospace,Menlo,monospace}
.rd-link button{flex-shrink:0;min-height:48px;display:inline-flex;align-items:center;gap:7px;border:none;border-radius:14px;background:#3db5ea;color:#0a2540;font-weight:800;font-size:14.5px;padding:0 16px;cursor:pointer;font-family:inherit}
.rd-next{list-style:none;margin:0;padding:0;display:grid;gap:4px;position:relative}
.rd-next li{position:relative;display:flex;align-items:center;gap:12px;font-size:15px;font-weight:700;color:#24364a;padding:8px 0}
.rd-next li span{position:relative;z-index:1;width:28px;height:28px;border-radius:50%;background:#fff;border:2px solid #d7e0e8;color:#5b6b7c;font-size:12.5px;font-weight:900;display:grid;place-items:center;flex-shrink:0}
.rd-next li:not(:last-child)::after{content:'';position:absolute;left:13px;top:36px;height:calc(100% - 28px);width:2px;background:#e3e9f0}
.rd-next li.rd-done{color:#1f8d4e}
.rd-next li.rd-done span{background:#1f8d4e;border-color:#1f8d4e;color:#fff}
.rd-primary{width:100%;min-height:56px;display:flex;align-items:center;justify-content:center;gap:10px;border:none;border-radius:16px;background:linear-gradient(135deg,#0a2540 0%,#1d5a8f 100%);color:#fff;font-size:17px;font-weight:800;cursor:pointer;font-family:inherit;box-shadow:0 14px 30px rgba(10,37,64,.28)}
.rd .rd-only-m{display:none}
@media (max-width:760px){
  .rd .rd-only-m{display:inline}.rd .rd-hide-m{display:none}
  .rd-hero{padding:calc(40px + env(safe-area-inset-top)) 20px 104px}
  .rd-h1{font-size:31px}
  .rd-sub{font-size:15px}
  .rd-code span{font-size:23px;border-radius:12px}
}
`;

const CSS = `
.cl{position:fixed;inset:0;z-index:960;background:#eef3f8;overflow-y:auto;-webkit-overflow-scrolling:touch;font-family:Inter,system-ui,-apple-system,sans-serif;color:#0b1b2e;-webkit-font-smoothing:antialiased}
.cl *{box-sizing:border-box}
.cl button{font-family:inherit;cursor:pointer}
.cl-only-m{display:none!important}
.cl-hero{color:#fff;padding:env(safe-area-inset-top) 24px 120px;background:radial-gradient(1000px 460px at 85% -20%,#1d5a8f 0%,rgba(29,90,143,0) 60%),linear-gradient(165deg,#0a2540 0%,#0d2f52 60%,#081b30 100%)}
.cl-top{max-width:1160px;margin:0 auto;display:flex;align-items:center;gap:14px;min-height:72px}
.cl-mark{width:32px;height:35px}
.cl-title{font-size:17px;font-weight:800;color:#dbe9f6}
.cl-ghost{margin-left:auto;display:inline-flex;align-items:center;gap:6px;min-height:42px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.06);color:#fff;font-size:14px;font-weight:700}
.cl-ghost-sq{margin-left:0;width:42px;padding:0;justify-content:center}
.cl-steps{list-style:none;display:flex;gap:8px;margin:0 auto;padding:4px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12)}
.cl-steps li{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:800;color:#8fa9c2;padding:6px 14px 6px 6px;border-radius:999px}
.cl-steps li span{width:24px;height:24px;border-radius:50%;background:rgba(255,255,255,.1);color:#c3d6e8;display:grid;place-items:center;font-size:12px}
.cl-steps li.cl-on{background:#fff;color:#0a2540}
.cl-steps li.cl-on span{background:#0a2540;color:#fff}
.cl-steps li.cl-done{color:#dbe9f6}
.cl-steps li.cl-done span{background:#3db5ea;color:#0a2540}
.cl-hero-copy{max-width:1160px;margin:28px auto 0}
.cl-kicker{display:flex;align-items:center;gap:10px;font-size:12.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#8fd3f5}
.cl-dots{gap:5px}
.cl-dots i{width:22px;height:5px;border-radius:9px;background:rgba(255,255,255,.2)}
.cl-dots i.on{background:#3db5ea}
.cl-h1{margin:12px 0 0;font-size:46px;line-height:1.04;font-weight:900;letter-spacing:-.035em}
.cl-sub{margin:12px 0 0;max-width:640px;font-size:17px;line-height:1.55;color:#c3d6e8}
.cl-body{max-width:1160px;margin:-80px auto 0;padding:0 24px 64px;display:flex;gap:24px;align-items:flex-start;position:relative}
.cl-main{flex:1;min-width:0;background:#fff;border-radius:28px;padding:32px;box-shadow:0 30px 70px rgba(10,37,64,.16);border:1px solid #e3e9f0}
.cl-side{flex:0 0 340px;display:grid;gap:16px;position:sticky;top:24px}
.cl-label{display:block;font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#5b6b7c;margin-bottom:12px}
.cl-label-gap{margin-top:30px}
.cl-field{display:block}
.cl-input{display:flex;align-items:center;gap:12px;min-height:60px;padding:0 18px;border-radius:16px;border:1.5px solid #d7e0e8;background:#f7fafc;color:#7a8b9c;transition:border-color .15s,box-shadow .15s,background .15s}
.cl-input:focus-within{border-color:#3db5ea;background:#fff;box-shadow:0 0 0 5px rgba(61,181,234,.16);color:#0b6fa4}
.cl-input input{flex:1;min-width:0;border:none;outline:none;background:transparent;font-size:18px;font-weight:600;color:#0b1b2e;font-family:inherit}
.cl-input input::placeholder{color:#9aa9b8;font-weight:500}
.cl-input-ok{color:#1f8d4e}
.cl-pay{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.cl-opt{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:6px;text-align:left;padding:18px;border-radius:20px;border:1.5px solid #dbe4ec;background:#fff;color:#0b1b2e;transition:transform .15s,box-shadow .15s,border-color .15s}
.cl-opt:hover{transform:translateY(-2px);box-shadow:0 14px 30px rgba(10,37,64,.10)}
.cl-opt-top{display:flex;align-items:center;gap:10px;width:100%;margin-bottom:8px}
.cl-tile{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;color:#fff;flex-shrink:0}
.cl-tile-v{background:linear-gradient(135deg,#008CFF,#0066d6);font-size:22px;box-shadow:0 8px 18px rgba(0,140,255,.3)}
.cl-v{font-size:26px;font-weight:900;font-style:italic;letter-spacing:-.04em;line-height:1}
.cl-tile-n{background:linear-gradient(135deg,#0a2540,#1d5a8f);box-shadow:0 8px 18px rgba(10,37,64,.25)}
.cl-opt em{font-style:normal;font-size:11px;font-weight:800;color:#0a6b37;background:#e3f5ea;border-radius:999px;padding:3px 9px}
.cl-check{margin-left:auto;width:24px;height:24px;border-radius:50%;border:1.5px solid #c5d1dc;display:grid;place-items:center;color:#fff}
.cl-opt b{display:flex;align-items:center;gap:6px;font-size:17px;font-weight:800}
.cl-opt small{font-size:13.5px;line-height:1.55;color:#5b6b7c}
.cl-opt-v{border:2px solid #008CFF;background:linear-gradient(180deg,#f2f9ff,#fff);padding:17.5px;box-shadow:0 14px 30px rgba(0,140,255,.14)}
.cl-opt-v .cl-check{background:#008CFF;border-color:#008CFF}
.cl-opt-n{border:2px solid #0a2540;background:linear-gradient(180deg,#f2f6fb,#fff);padding:17.5px;box-shadow:0 14px 30px rgba(10,37,64,.12)}
.cl-opt-n .cl-check{background:#0a2540;border-color:#0a2540}
.cl-note{margin:14px 0 0;font-size:12.5px;line-height:1.55;color:#6a7b8c}
.cl-center{text-align:center}
.cl-primary{margin-top:26px;width:100%;min-height:60px;display:flex;align-items:center;justify-content:center;gap:10px;border:none;border-radius:16px;background:linear-gradient(135deg,#0a2540 0%,#1d5a8f 100%);color:#fff;font-size:17px;font-weight:800;box-shadow:0 16px 34px rgba(10,37,64,.28);transition:transform .15s,box-shadow .15s}
.cl-primary:not(:disabled):hover{transform:translateY(-1px);box-shadow:0 20px 40px rgba(10,37,64,.32)}
.cl-primary:disabled{background:#c5d1dc;color:#fff;cursor:not-allowed;box-shadow:none}
.cl-warn{margin:10px 0 0;font-size:13px;color:#a15c00;text-align:center}
.cl-error{margin:16px 0 0;font-size:14px;line-height:1.5;color:#a61b1b;background:#fff5f5;border:1px solid #fecaca;border-radius:14px;padding:12px 14px}
.cl-ok{margin:10px 0 0;font-size:13px;color:#1f8d4e;text-align:center}
.cl-link{display:block;margin:14px auto 0;min-height:40px;background:none;border:none;color:#0b6fa4;font-weight:800;font-size:14.5px}
.cl-tiers{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;padding-top:10px}
.cl-tier{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;padding:22px 6px 18px;border-radius:20px;border:1.5px solid #dbe4ec;background:#fff;color:#0b1b2e;transition:transform .15s,box-shadow .15s}
.cl-tier:hover{transform:translateY(-3px);box-shadow:0 16px 30px rgba(10,37,64,.12)}
.cl-tier small{font-size:12px;font-weight:700;color:#6a7b8c}
.cl-tier b{font-size:34px;font-weight:900;line-height:1.05;letter-spacing:-.02em}
.cl-tier i{width:28px;height:2px;border-radius:2px;background:#e3e9f0;margin:12px 0 10px}
.cl-tier strong{font-size:18px;font-weight:900;color:#0a2540}
.cl-tier span{font-size:11.5px;color:#6a7b8c;margin-top:2px}
.cl-tier em{position:absolute;top:-11px;display:inline-flex;align-items:center;gap:4px;font-style:normal;font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;background:linear-gradient(135deg,#3db5ea,#1d8fcf);color:#fff;border-radius:999px;padding:4px 10px;white-space:nowrap;box-shadow:0 6px 14px rgba(29,143,207,.35)}
.cl-tier-on{border-color:transparent;background:linear-gradient(160deg,#0a2540 0%,#1d5a8f 100%);color:#fff;transform:translateY(-4px);box-shadow:0 20px 40px rgba(10,37,64,.32)}
.cl-tier-on:hover{transform:translateY(-4px)}
.cl-tier-on small,.cl-tier-on span{color:#a9c4dc}
.cl-tier-on strong{color:#8fd3f5}
.cl-tier-on i{background:rgba(255,255,255,.2)}
.cl-back{margin-top:22px;border-radius:20px;padding:18px;background:linear-gradient(135deg,#eaf7ef,#f5fbf7);border:1px solid #cbe8d7;color:#1f4b33;font-size:14.5px;line-height:1.55}
.cl-back-head{display:flex;gap:14px;align-items:flex-start}
.cl-back-icon{width:38px;height:38px;border-radius:12px;background:linear-gradient(135deg,#22a35a,#1a7d45);color:#fff;font-weight:900;font-size:18px;display:grid;place-items:center;flex-shrink:0;box-shadow:0 8px 16px rgba(31,141,78,.3)}
.cl-pots{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:8px;margin-top:14px}
.cl-pots div{background:#fff;border:1px solid #cbe8d7;border-radius:14px;padding:10px 6px;text-align:center}
.cl-pots small{display:block;font-size:11.5px;font-weight:700;color:#4c7a60}
.cl-pots b{display:block;font-size:18px;font-weight:900;color:#1a7d45}
.cl-unused{margin-bottom:22px;display:grid;gap:8px}
.cl-unused .cl-label{margin:0}
.cl-green{color:#1f8d4e!important}
.cl-unused button{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:56px;text-align:left;border-radius:16px;padding:12px 16px;border:2px solid #1f8d4e;background:#f1f8f4;font-weight:800;color:#0b1b2e}
.cl-unused button b{color:#1f8d4e}
.cl-box{border:1px solid #d7e0e8;border-radius:16px;padding:18px;background:#f7fafc;font-size:15px;line-height:1.55}
.cl-commish{overflow:hidden;border-radius:24px;background:linear-gradient(165deg,#0d2f52,#0a2540);color:#fff;box-shadow:0 24px 50px rgba(10,37,64,.25)}
.cl-commish img{display:block;width:100%;height:150px;object-fit:cover;object-position:top;opacity:.9;-webkit-mask-image:linear-gradient(180deg,#000 55%,transparent);mask-image:linear-gradient(180deg,#000 55%,transparent)}
.cl-commish div{padding:4px 20px 20px}
.cl-commish b{display:block;font-size:17px;font-weight:900}
.cl-commish p{margin:8px 0 0;font-size:13.5px;line-height:1.6;color:#c3d6e8}
.cl-card{position:relative;overflow:hidden;border-radius:24px;padding:22px 22px 20px 30px;color:#0a2540;background:linear-gradient(180deg,#ffffff 0%,#f6f9fc 100%);border:1px solid #dbe5ef;box-shadow:0 1px 0 #fff inset,0 2px 6px rgba(10,37,64,.06),0 22px 48px rgba(10,37,64,.22)}
.cl-card::before{content:"";position:absolute;left:0;top:0;bottom:0;width:8px;background:linear-gradient(180deg,#3db5ea 0%,#1d6fb0 45%,#0a2540 100%)}
.cl-card-h{display:block;font-size:12.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#1d6fb0;margin-bottom:12px}
.cl-card ul{list-style:none;margin:0;padding:0;display:grid}
.cl-card li{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-bottom:1px solid #e6edf4;font-size:14px;line-height:1.45;color:#4a5a6b}
.cl-card li:last-child{border-bottom:none;padding-bottom:0}
.cl-card li span{width:20px;height:20px;border-radius:50%;background:#e3f5ea;color:#1f8d4e;display:grid;place-items:center;flex-shrink:0}
.cl-order{position:relative;overflow:hidden;border-radius:24px;padding:22px 22px 20px 30px;color:#0a2540;background:linear-gradient(180deg,#ffffff 0%,#f6f9fc 100%);border:1px solid #dbe5ef;box-shadow:0 1px 0 #fff inset,0 2px 6px rgba(10,37,64,.06),0 22px 48px rgba(10,37,64,.22)}
.cl-order::before{content:"";position:absolute;left:0;top:0;bottom:0;width:8px;background:linear-gradient(180deg,#3db5ea 0%,#1d6fb0 45%,#0a2540 100%)}
.cl-order-h{font-size:12.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#1d6fb0;margin-bottom:8px}
.cl-row{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #e6edf4;font-size:14px;color:#4a5a6b}
.cl-row b{color:#0a2540;white-space:nowrap}
.cl-gold{color:#0b7a3e!important}
.cl-order-total{display:flex;justify-content:space-between;align-items:baseline;margin:14px -6px 0;padding:12px 12px;border-radius:14px;background:#eef5fb;font-weight:800;font-size:15px}
.cl-order-total b{font-size:30px;font-weight:900;color:#0a2540;letter-spacing:-.02em}
.cl-order p{margin:10px 0 0;font-size:12.5px;line-height:1.5;color:#5b6b7c}
@media (max-width:980px){
  .cl-body{flex-direction:column;align-items:stretch}
  .cl-side{position:static;flex:none}
  .cl-tiers{grid-template-columns:repeat(3,minmax(0,1fr));row-gap:20px}
}
@media (max-width:760px){
  .cl-only-m{display:flex!important}
  .cl-hide-m{display:none!important}
  .cl-pots small.cl-only-m{display:block!important}
  .cl-hero{padding:env(safe-area-inset-top) 18px 96px}
  .cl-top{min-height:60px;gap:10px}
  .cl-ghost:not(.cl-ghost-sq){width:42px;padding:0;justify-content:center}
  .cl-hero-copy{margin-top:14px}
  .cl-h1{font-size:32px}
  .cl-sub{font-size:15px}
  .cl-body{margin-top:-70px;padding:0 12px 40px;gap:16px}
  .cl-main{padding:20px;border-radius:24px}
  .cl-pay{grid-template-columns:1fr}
  .cl-tiers{grid-template-columns:repeat(2,minmax(0,1fr))}
  .cl-tiers .cl-tier:last-child{grid-column:1 / -1}
  .cl-input input{font-size:17px}
}
`;
