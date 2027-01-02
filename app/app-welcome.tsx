'use client';
/* eslint-disable @next/next/no-img-element -- small static images from /public */

import { Radio, Trophy, Users } from 'lucide-react';

// The iPhone app's first screen for someone who has never signed in on this phone: the headline, the
// five tournaments drifting past in a strip, what the pool is in three lines, and two buttons, which
// open the Create account or Sign in tab. Tournament names are the plain lettering from the promo
// video (public/welcome), not the official logos.
const NAMES = [
  { src: '/welcome/players.png', label: 'The Players', h: 15 },
  { src: '/welcome/masters.png', label: 'The Masters', h: 21 },
  { src: '/welcome/pga.png', label: 'PGA Championship', h: 22 },
  { src: '/welcome/us-open.png', label: 'U.S. Open', h: 20 },
  { src: '/welcome/open.png', label: 'The Open', h: 30 },
] as const;

const FEATURES = [
  { Icon: Users, title: 'Pick your golfers', text: 'Build your team for each tournament.' },
  { Icon: Radio, title: 'Follow every shot live', text: 'Scores and standings as it happens.' },
  { Icon: Trophy, title: 'Win your league', text: 'Payouts worked out, paid on Venmo.' },
] as const;

export function AppWelcome({ onCreateAccount, onSignIn }: { onCreateAccount: () => void; onSignIn: () => void }) {
  const strip = (copy: number) => (
    <div className="aw-strip" aria-hidden={copy > 0 ? true : undefined}>
      {NAMES.map((n) => (
        <span key={n.src} className="aw-item">
          <img src={n.src} alt={copy > 0 ? '' : n.label} style={{ height: n.h }} />
          <i className="aw-dot" />
        </span>
      ))}
    </div>
  );
  return (
    <div className="aw">
      <style>{CSS}</style>
      <img className="aw-logo" src="/landing/logo.png" alt="Golf Majors Pool" />
      <div className="aw-body">
      <h1 className="aw-h1">Golf’s <em>biggest</em><span>tournaments</span></h1>
      <p className="aw-lead">One pool with your friends, all season long.</p>
      <div className="aw-ticker">
        <div className="aw-track">{strip(0)}{strip(1)}</div>
      </div>
      <ul className="aw-feats">
        {FEATURES.map(({ Icon, title, text }) => (
          <li key={title}>
            <span className="aw-feat-icon"><Icon size={19} /></span>
            <div><b>{title}</b><span>{text}</span></div>
          </li>
        ))}
      </ul>
      </div>
      <div className="aw-actions">
        <button type="button" className="aw-btn aw-btn-main" onClick={onCreateAccount}>Create account</button>
        <button type="button" className="aw-btn aw-btn-alt" onClick={onSignIn}>Sign in</button>
        <p className="aw-note">Free to join. Got a league code? Create an account.</p>
      </div>
    </div>
  );
}

const CSS = `
.aw{position:fixed;inset:0;display:flex;flex-direction:column;overflow:hidden;color:#fff;
  font-family:Inter,system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased;
  background:
    radial-gradient(rgba(255,255,255,.06) 1px,transparent 1.4px) 0 0/26px 26px,
    radial-gradient(420px 300px at 50% 10%,rgba(38,112,178,.55) 0%,rgba(38,112,178,0) 70%),
    linear-gradient(170deg,#0c2d4f 0%,#0a2443 50%,#071a30 100%);
  padding:calc(env(safe-area-inset-top) + 16px) 22px calc(env(safe-area-inset-bottom) + 16px)}
.aw-logo{width:min(88%,380px);height:auto;align-self:center;margin-top:18px;filter:drop-shadow(0 0 40px rgba(64,160,230,.35))}
.aw-body{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:flex-end;padding-bottom:10px}
.aw-h1{margin:0;font-size:clamp(30px,9.4vw,40px);line-height:1.02;font-weight:900;letter-spacing:-.02em;text-transform:uppercase}
.aw-h1 em,.aw-h1 span{font-style:normal;color:#e6bf5f}
.aw-h1 span{display:block}
.aw-lead{margin:10px 0 0;font-size:15px;line-height:1.4;color:rgba(255,255,255,.74);text-wrap:balance}

/* The five names drift past; the strip is doubled so it loops without a seam. */
.aw-ticker{position:relative;margin:20px -22px 0;padding:13px 0;overflow:hidden;
  border-top:1px solid rgba(230,191,95,.28);border-bottom:1px solid rgba(230,191,95,.28);
  background:linear-gradient(90deg,rgba(255,255,255,.02),rgba(255,255,255,.07),rgba(255,255,255,.02));
  -webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)}
.aw-track{display:flex;width:max-content;animation:aw-scroll 26s linear infinite}
.aw-strip{display:flex;align-items:center}
.aw-item{display:flex;align-items:center;gap:22px;padding-right:22px;height:30px}
.aw-item img{width:auto;display:block}
.aw-dot{width:6px;height:6px;border-radius:50%;background:#e6bf5f;box-shadow:0 0 10px rgba(230,191,95,.8)}
@keyframes aw-scroll{to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.aw-track{animation:none}}

/* How it works, in three lines. */
.aw-feats{list-style:none;margin:18px 0 0;padding:4px 16px;border-radius:20px;
  background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.03));border:1px solid rgba(255,255,255,.12)}
.aw-feats li{display:flex;align-items:center;gap:14px;padding:12px 0}
.aw-feats li + li{border-top:1px solid rgba(255,255,255,.09)}
.aw-feat-icon{flex:none;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;
  background:rgba(230,191,95,.14);color:#e6bf5f;box-shadow:inset 0 0 0 1px rgba(230,191,95,.3)}
.aw-feats b{display:block;font-size:15.5px;font-weight:800}
.aw-feats li span:not(.aw-feat-icon){display:block;margin-top:2px;font-size:13px;line-height:1.35;color:rgba(255,255,255,.66)}

.aw-actions{display:grid;gap:10px;padding-top:12px}
.aw-btn{height:54px;border-radius:16px;font:inherit;font-size:17px;font-weight:800;cursor:pointer}
.aw-btn-main{border:none;background:#fff;color:#0a2540;box-shadow:0 12px 30px rgba(0,0,0,.3)}
.aw-btn-alt{border:1.5px solid rgba(255,255,255,.35);background:rgba(255,255,255,.06);color:#fff}
.aw-note{margin:2px 0 0;text-align:center;font-size:13px;text-wrap:balance;color:rgba(255,255,255,.62)}
@media (max-height:760px){
  .aw-logo{width:min(74%,290px);margin-top:4px}
  .aw-h1{font-size:29px}
  .aw-lead{font-size:14px;margin-top:6px}
  .aw-ticker{margin-top:14px;padding:10px 0}
  .aw-feats{margin-top:12px}
  .aw-feats li{padding:8px 0}
  .aw-feat-icon{width:34px;height:34px}
  .aw-feats li span:not(.aw-feat-icon){font-size:12px}
  .aw-actions{gap:8px}
  .aw-btn{height:48px;font-size:16px}
}
`;
