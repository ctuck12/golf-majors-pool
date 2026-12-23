'use client';

import { useState, type ReactNode } from 'react';
import { ArrowLeft, Check, Copy, Share, X } from 'lucide-react';
import { VenmoMark } from './venmo-mark';
import { GmpBadge } from './gmp-badge';
import { inviteLinkFor, inviteShareFor } from './league-panel';
import { getTournamentMeta, TOURNAMENT_KEYS } from './lib/tournament-config';
import { parsePassProduct } from './lib/league-passes';

// "Create a league" as a full screen (website and iPhone app alike): 1 name it and choose how
// members pay, 2 pick the size and pay, 3 ready (invite your group). A side column on wide screens
// says what the commissioner does, what every pass includes, and the order with its payback; on
// phones it sits under the steps. All buying logic stays in PaywallModal (paywall.tsx), which
// renders this for mode 'create' and passes its state in.

export type CreateStep = 'intro' | 'pay' | 'ready';
type Option = { productId: string; tier: number; label: string; usd: number };
type UnusedPass = { id: string; productId: string };

const SHORT: Record<string, string> = { players: 'PLY', masters: 'MST', pga: 'PGA', 'us-open': 'USO', open: 'OPEN' };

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

  return (
    <div className="cl" role="dialog" aria-modal="true" aria-label="Create a league">
      <style>{CSS}</style>
      <header className="cl-top">
        <div className="cl-top-in">
          {step === 'pay' ? (
            <button type="button" className="cl-icon" aria-label="Back" onClick={() => onStep('intro')}><ArrowLeft size={18} /></button>
          ) : <GmpBadge height={30} />}
          <div className="cl-title">Create a league</div>
          <ol className="cl-steps cl-hide-m">
            {steps.map(([s, label], i) => (
              <li key={s} className={i === at ? 'cl-on' : i < at ? 'cl-done' : ''}>
                <span>{i < at ? <Check size={12} strokeWidth={3} /> : i + 1}</span>{label}
              </li>
            ))}
          </ol>
          <button type="button" className="cl-close" onClick={onClose}>
            <span className="cl-hide-m">{step === 'ready' ? 'Done' : 'Close'}</span><X size={18} />
          </button>
        </div>
        <div className="cl-bar cl-only-m" aria-hidden="true"><i style={{ width: `${((at + 1) / 3) * 100}%` }} /></div>
      </header>

      <div className="cl-body">
        <main className="cl-main">
          {step === 'intro' ? (
            <>
              <div className="cl-kicker">Step 1 of 3</div>
              <h1 className="cl-h1">Start your league</h1>
              <p className="cl-sub">Name it and choose how members pay. You can change everything later in the Commish tab.</p>
              <label className="cl-field">
                <span>League name</span>
                <input value={name} onChange={(e) => props.onName(e.target.value)} placeholder="e.g. Saturday Skins Majors" maxLength={60} autoComplete="off" />
              </label>
              <div className="cl-label">How will members pay entry fees?</div>
              <div className="cl-pay">
                {([
                  { on: true, sub: 'Members pay you in one tap with the amount and note filled in. The tracker shows who sent it, and Pay Winners works the same way.' },
                  { on: false, sub: 'Cash, Zelle, whatever your group uses. You mark who has paid, and the app still works out every payout.' },
                ] as const).map((o) => (
                  <button key={String(o.on)} type="button" aria-pressed={venmo === o.on} className={venmo === o.on ? (o.on ? 'cl-opt cl-opt-v' : 'cl-opt cl-opt-n') : 'cl-opt'} onClick={() => props.onVenmo(o.on)}>
                    <span className="cl-radio" />
                    <span>
                      <b>{o.on ? <>Use <VenmoMark tone="blue" height="0.8em" /></> : 'Another way'}{o.on ? <em>Recommended</em> : null}</b>
                      <small>{o.sub}</small>
                    </span>
                  </button>
                ))}
              </div>
              <p className="cl-note">You add your Venmo username after the league is set up. Golf Majors Pool never holds or sends prize money; members pay you directly.</p>
              <button type="button" className="cl-primary" disabled={!nameOk || venmo === null} onClick={() => onStep('pay')}>Continue to league size</button>
              {!nameOk && name.length > 0 ? <p className="cl-warn">Give your league a name (3+ letters).</p> : null}
            </>
          ) : step === 'pay' ? (
            <>
              <div className="cl-kicker">Step 2 of 3</div>
              <h1 className="cl-h1">Choose your league size</h1>
              <p className="cl-sub">One season pass covers {season ? `the ${season} season` : 'the season'}. It never renews on its own, and you can upgrade later for just the difference.</p>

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
                    {options.map((o) => (
                      <button key={o.productId} type="button" aria-pressed={selected === o.productId} className={selected === o.productId ? 'cl-tier cl-tier-on' : 'cl-tier'} onClick={() => props.onSelect(o.productId)}>
                        <small>Up to</small><b>{o.tier}</b><small>members</small>
                        <strong>{priceOf(o)}</strong>
                        <span>${(o.usd / o.tier).toFixed(2)} a member</span>
                        {o.tier === 30 ? <em>Most popular</em> : null}
                      </button>
                    ))}
                  </div>
                  <div className="cl-back">
                    <span className="cl-back-icon">$</span>
                    <div>
                      <b>You get it back.</b>{' '}
                      {chosen
                        ? <>With entry fees, ${sharePerPot(chosen.usd, events.length)} comes back to you from each tournament pot before winners are paid, so the whole group shares the cost.</>
                        : <>With entry fees, the pass comes back to you from the tournament pots, split evenly, before winners are paid.</>}
                      {chosen ? (
                        <div className="cl-chips">
                          {events.map((id) => <span key={id}>{SHORT[id]} <b>${sharePerPot(chosen.usd, events.length)}</b></span>)}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  {error ? <p className="cl-error" role="alert">{error}</p> : null}
                  <button type="button" className="cl-primary" disabled={!chosen || busy !== null || !nameOk} onClick={() => chosen && props.onBuy(chosen.productId)}>
                    {busy && busy === selected
                      ? appPurchases ? 'Processing…' : 'Opening secure checkout…'
                      : chosen ? `Pay ${priceOf(chosen)} and create league` : 'Pick a size'}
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
          ) : ready ? (
            <LeagueReady name={ready.name} joinCode={ready.joinCode} onDone={onClose} />
          ) : null}
        </main>

        {step !== 'ready' ? (
          <aside className="cl-side">
            <div className="cl-card">
              <b className="cl-card-h">You’ll be the commissioner</b>
              <p>You collect entry fees and pay winners. Golf Majors Pool handles the scoring, pots, payouts, reminders and who has paid. Hand the role to another member any time.</p>
            </div>
            <div className="cl-card">
              <b className="cl-card-h">Included with every pass</b>
              <ul>
                {['All five tournaments, scored live shot by shot', 'Pots and payouts worked out to the dollar', 'Entry Fee Tracker and Pay Winners', 'Pick reminders, plus texts to your pool from the app', 'Optional season-long race with its own payouts', 'Free for every member, on the web and iPhone'].map((t) => (
                  <li key={t}><Check size={14} strokeWidth={3} />{t}</li>
                ))}
              </ul>
            </div>
            {step === 'pay' && chosen ? (
              <div className="cl-card">
                <b className="cl-card-h">Your order</b>
                <Row label={`${name.trim() || 'Your league'} · up to ${chosen.tier}`} value={priceOf(chosen)} />
                <Row label="Paid back to you from the pots" value={`−$${(sharePerPot(chosen.usd, events.length) * events.length).toFixed(0)}`} green />
                <Row label="Your cost after the season" value="$0" strong />
                <p className="cl-small">With entry fees on. No entry fees? Nothing is taken from the pots.</p>
              </div>
            ) : null}
          </aside>
        ) : null}
      </div>
    </div>
  );
}

function Row({ label, value, green, strong }: { label: string; value: string; green?: boolean; strong?: boolean }) {
  return (
    <div className={strong ? 'cl-row cl-row-strong' : 'cl-row'}>
      <span>{label}</span><b style={green ? { color: '#1f8d4e' } : undefined}>{value}</b>
    </div>
  );
}

// "<league> is ready": the invite link and code, and what to do next. Used at the end of creating a
// league in the app, and after paying on the website (pass-checkout-return.tsx).
export function LeagueReady({ name, joinCode, onDone, doneLabel = 'Go to my league', children }: { name: string; joinCode: string; onDone: () => void; doneLabel?: string; children?: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const link = inviteLinkFor(joinCode, name);
  const copy = async () => {
    try {
      const share = inviteShareFor(joinCode, name);
      if (typeof navigator.share === 'function' && window.matchMedia('(max-width: 760px)').matches) {
        await navigator.share(share);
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
    <div className="cl-ready">
      <style>{READY_CSS}</style>
      <span className="cl-ready-check"><Check size={28} strokeWidth={3} /></span>
      <div className="cl-kicker">League created and paid</div>
      <h1 className="cl-h1">{name} is ready.</h1>
      {children}
      <div className="cl-invite">
        <div className="cl-label">Invite your group</div>
        <div className="cl-link-row">
          <code>{link.replace(/^https?:\/\//, '')}</code>
          <button type="button" onClick={() => void copy()}>{copied ? <><Check size={15} /> Copied</> : <><Share size={15} className="cl-only-m" /><Copy size={15} className="cl-hide-m" /><span className="cl-hide-m">Copy link</span><span className="cl-only-m">Share</span></>}</button>
        </div>
        <div className="cl-code">League code <b>{joinCode}</b></div>
        <p className="cl-small">Members join free on the web or in the iPhone app.</p>
      </div>
      <div className="cl-next">
        <div className="cl-label">Next, in the Commish tab</div>
        <ol>
          <li className="cl-next-done"><Check size={14} strokeWidth={3} /> League created and paid</li>
          <li><span>2</span> Set the entry fee</li>
          <li><span>3</span> Choose a payout plan</li>
          <li><span>4</span> Season race on or off</li>
        </ol>
      </div>
      <button type="button" className="cl-primary" onClick={onDone}>{doneLabel}</button>
    </div>
  );
}

const READY_CSS = `
.cl-ready{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;font-family:inherit}
.cl-ready>*{min-width:0}
.cl-ready *{box-sizing:border-box}
.cl-ready .cl-ready-check{justify-self:start;width:52px;height:52px;border-radius:50%;background:#e3f5ea;color:#1f8d4e;display:grid;place-items:center}
.cl-ready .cl-kicker{font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#1f8d4e}
.cl-ready .cl-h1{margin:0;font-size:30px;line-height:1.12;font-weight:900;letter-spacing:-.02em;color:#0b1b2e}
.cl-ready .cl-label{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#5b6b7c;margin-bottom:8px}
.cl-invite,.cl-next{width:100%;background:#fff;border:1px solid #e3e9f0;border-radius:18px;padding:18px}
.cl-link-row{display:flex;gap:8px;align-items:stretch}
.cl-link-row code{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:#f1f6fb;border-radius:12px;padding:12px;font-size:13.5px;color:#0a2540;font-family:ui-monospace,Menlo,monospace}
.cl-link-row button{flex-shrink:0;min-height:44px;display:inline-flex;align-items:center;gap:6px;border:none;border-radius:12px;background:#0a2540;color:#fff;font-weight:800;font-size:14px;padding:0 14px;cursor:pointer;font-family:inherit}
.cl-code{margin-top:12px;font-size:14px;color:#33414d}
.cl-code b{margin-left:6px;letter-spacing:.14em;font-size:17px;color:#0a2540}
.cl-small{margin:6px 0 0;font-size:12.5px;color:#5b6b7c;line-height:1.5}
.cl-next ol{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.cl-next li{display:flex;align-items:center;gap:10px;font-size:14.5px;font-weight:700;color:#24364a}
.cl-next li span{width:22px;height:22px;border-radius:50%;background:#eef3f8;color:#5b6b7c;font-size:12px;font-weight:800;display:grid;place-items:center}
.cl-next li.cl-next-done{color:#1f8d4e}
.cl-next li.cl-next-done svg{width:22px}
.cl-ready .cl-primary{width:100%;min-height:52px;border:none;border-radius:14px;background:#0a2540;color:#fff;font-size:16px;font-weight:800;cursor:pointer;font-family:inherit}
.cl-ready .cl-only-m{display:none}
@media (max-width:760px){.cl-ready .cl-only-m{display:inline}.cl-ready .cl-hide-m{display:none}.cl-ready .cl-h1{font-size:25px}}
`;

const CSS = `
.cl{position:fixed;inset:0;z-index:960;background:#f5f8fb;overflow-y:auto;-webkit-overflow-scrolling:touch;font-family:Inter,system-ui,-apple-system,sans-serif;color:#0b1b2e;-webkit-font-smoothing:antialiased}
.cl *{box-sizing:border-box}
.cl button{font-family:inherit;cursor:pointer}
.cl-only-m{display:none!important}
.cl-top{position:sticky;top:0;z-index:2;background:#fff;border-bottom:1px solid #e3e9f0;padding-top:env(safe-area-inset-top)}
.cl-top-in{max-width:1160px;margin:0 auto;display:flex;align-items:center;gap:14px;padding:12px 24px;min-height:64px}
.cl-title{font-size:17px;font-weight:900}
.cl-icon{width:40px;height:40px;border-radius:10px;border:1px solid #d7e0e8;background:#fff;color:#0a2540;display:grid;place-items:center}
.cl-steps{list-style:none;display:flex;gap:18px;margin:0 auto;padding:0}
.cl-steps li{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:800;color:#8a98a6}
.cl-steps li span{width:24px;height:24px;border-radius:50%;background:#e6edf4;color:#5b6b7c;display:grid;place-items:center;font-size:12px}
.cl-steps li.cl-on{color:#0a2540}
.cl-steps li.cl-on span,.cl-steps li.cl-done span{background:#0a2540;color:#fff}
.cl-close{margin-left:auto;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 12px;border-radius:10px;border:1px solid #d7e0e8;background:#fff;color:#33414d;font-size:14px;font-weight:700}
.cl-bar{height:3px;background:#e6edf4}
.cl-bar i{display:block;height:100%;background:#3db5ea;transition:width .2s}
.cl-body{max-width:1160px;margin:0 auto;padding:40px 24px 64px;display:flex;gap:40px;align-items:flex-start}
.cl-main{flex:1;min-width:0;max-width:680px}
.cl-side{flex:0 0 340px;display:grid;gap:14px;position:sticky;top:96px}
.cl-kicker{font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#0b6fa4}
.cl-h1{margin:8px 0 0;font-size:34px;line-height:1.1;font-weight:900;letter-spacing:-.025em}
.cl-sub{margin:10px 0 0;font-size:16px;line-height:1.55;color:#4a5a6b}
.cl-field{display:grid;gap:8px;margin-top:28px}
.cl-field span,.cl-label{font-size:13px;font-weight:800;color:#33414d}
.cl-label{margin:26px 0 10px}
.cl-field input{width:100%;min-height:52px;border-radius:14px;border:1.5px solid #d7e0e8;padding:0 16px;font-size:17px;background:#fff;color:#0b1b2e;outline:none}
.cl-field input:focus{border-color:#3db5ea;box-shadow:0 0 0 4px rgba(61,181,234,.15)}
.cl-pay{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.cl-opt{display:flex;gap:12px;align-items:flex-start;text-align:left;padding:16px;border-radius:16px;border:1.5px solid #d7e0e8;background:#fff;color:#0b1b2e}
.cl-opt b{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:15.5px;font-weight:800}
.cl-opt em{font-style:normal;font-size:11px;font-weight:800;color:#0a6b37;background:#e3f5ea;border-radius:999px;padding:2px 8px}
.cl-opt small{display:block;margin-top:6px;font-size:13px;line-height:1.5;color:#5b6b7c}
.cl-radio{width:20px;height:20px;border-radius:50%;border:1.5px solid #aab7c4;flex-shrink:0;margin-top:1px;background:#fff}
.cl-opt-v{border:2px solid #008CFF;background:#eef7ff;padding:15.5px}
.cl-opt-v .cl-radio{border:6px solid #008CFF}
.cl-opt-n{border:2px solid #0a2540;background:#eef4fb;padding:15.5px}
.cl-opt-n .cl-radio{border:6px solid #0a2540}
.cl-note{margin:12px 0 0;font-size:12.5px;line-height:1.55;color:#5b6b7c}
.cl-center{text-align:center}
.cl-primary{margin-top:24px;width:100%;min-height:54px;border:none;border-radius:14px;background:#0a2540;color:#fff;font-size:16.5px;font-weight:800;box-shadow:0 12px 26px rgba(10,37,64,.22)}
.cl-primary:disabled{opacity:.45;cursor:not-allowed;box-shadow:none}
.cl-warn{margin:8px 0 0;font-size:13px;color:#a15c00;text-align:center}
.cl-error{margin:14px 0 0;font-size:14px;line-height:1.5;color:#a61b1b;background:#fff5f5;border:1px solid #fecaca;border-radius:12px;padding:10px 12px}
.cl-ok{margin:10px 0 0;font-size:13px;color:#1f8d4e;text-align:center}
.cl-link{display:block;margin:12px auto 0;min-height:40px;background:none;border:none;color:#2f5f96;font-weight:800;font-size:14.5px}
.cl-tiers{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
.cl-tier{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;padding:18px 6px 16px;border-radius:16px;border:1.5px solid #d7e0e8;background:#fff;color:#0b1b2e}
.cl-tier small{font-size:12px;font-weight:700;color:#5b6b7c}
.cl-tier b{font-size:28px;font-weight:900;line-height:1.05}
.cl-tier strong{margin-top:10px;font-size:17px;font-weight:900;color:#0a2540}
.cl-tier span{font-size:11.5px;color:#5b6b7c}
.cl-tier em{position:absolute;top:-9px;font-style:normal;font-size:10px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;background:#3db5ea;color:#0a2540;border-radius:999px;padding:2px 8px;white-space:nowrap}
.cl-tier-on{border:2px solid #0a2540;background:#eef4fb;box-shadow:0 10px 24px rgba(10,37,64,.14);padding:17.5px 5.5px 15.5px}
.cl-back{margin-top:18px;display:flex;gap:14px;align-items:flex-start;background:#eef8f2;border:1px solid #cbe8d7;border-radius:16px;padding:16px;font-size:14px;line-height:1.55;color:#1f4b33}
.cl-back-icon{width:34px;height:34px;border-radius:50%;background:#1f8d4e;color:#fff;font-weight:900;display:grid;place-items:center;flex-shrink:0}
.cl-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.cl-chips span{font-size:12px;font-weight:800;color:#1f4b33;background:#fff;border:1px solid #cbe8d7;border-radius:8px;padding:4px 8px}
.cl-unused{margin-top:20px;display:grid;gap:8px}
.cl-unused .cl-label{margin:0}
.cl-green{color:#1f8d4e!important}
.cl-unused button{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:52px;text-align:left;border-radius:14px;padding:12px 14px;border:2px solid #1f8d4e;background:#f1f8f4;font-weight:800;color:#0b1b2e}
.cl-unused button b{color:#1f8d4e}
.cl-box{margin-top:20px;border:1px solid #d7e0e8;border-radius:14px;padding:16px;background:#fff;font-size:15px;line-height:1.55}
.cl-card{background:#fff;border:1px solid #e3e9f0;border-radius:18px;padding:18px}
.cl-card-h{display:block;font-size:15px;font-weight:900;margin-bottom:6px}
.cl-card p{margin:0;font-size:13.5px;line-height:1.55;color:#4a5a6b}
.cl-card ul{list-style:none;margin:4px 0 0;padding:0;display:grid;gap:8px}
.cl-card li{display:flex;gap:8px;align-items:flex-start;font-size:13.5px;line-height:1.45;color:#33414d}
.cl-card li svg{color:#1f8d4e;flex-shrink:0;margin-top:2px}
.cl-row{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid #eef2f6;font-size:13.5px;color:#4a5a6b}
.cl-row:first-of-type{border-top:none}
.cl-row b{color:#0b1b2e;white-space:nowrap}
.cl-row-strong{font-weight:800;color:#0b1b2e;font-size:14.5px}
.cl-small{margin:6px 0 0;font-size:12px;color:#5b6b7c;line-height:1.5}
@media (max-width:900px){
  .cl-body{flex-direction:column;align-items:stretch}
  .cl-main{max-width:none}
  .cl-side{position:static;flex:none}
  .cl-tiers{grid-template-columns:repeat(3,minmax(0,1fr));row-gap:16px}
}
@media (max-width:760px){
  .cl-only-m{display:block!important}
  .cl-hide-m{display:none!important}
  .cl-top-in{padding:10px 14px;min-height:56px;gap:10px}
  .cl-close{padding:0 10px}
  .cl-body{padding:22px 16px 40px;gap:22px}
  .cl-h1{font-size:27px}
  .cl-sub{font-size:15px}
  .cl-pay{grid-template-columns:1fr}
  .cl-tiers{grid-template-columns:repeat(2,minmax(0,1fr))}
  .cl-tiers .cl-tier:last-child{grid-column:1 / -1}
}
`;
