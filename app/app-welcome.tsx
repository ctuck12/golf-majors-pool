'use client';
/* eslint-disable @next/next/no-img-element -- small static images from /public */

import { Radio, Trophy, Users } from 'lucide-react';

// Tournament names are the plain lettering from the promo video (public/welcome), not the official logos.
// The iPhone app's first screen for someone who has never signed in on this phone: the five
// tournaments the pool is played on, how it works in three words, and two buttons, which open the
// Create account or Sign in tab.
const EVENTS = [
  { id: 'players', icon: '/trophies/players.png', name: '/welcome/players.png', label: 'The Players', month: 'Mar', nameH: 16 },
  { id: 'masters', icon: '/azalea.png', name: '/welcome/masters.png', label: 'The Masters', month: 'Apr', nameH: 24 },
  { id: 'pga', icon: '/trophies/pga.png', name: '/welcome/pga.png', label: 'PGA Championship', month: 'May', nameH: 28 },
  { id: 'us-open', icon: '/trophies/us-open.png', name: '/welcome/us-open.png', label: 'U.S. Open', month: 'Jun', nameH: 24 },
  { id: 'open', icon: '/trophies/open.png', name: '/welcome/open.png', label: 'The Open', month: 'Jul', nameH: 38 },
] as const;

export function AppWelcome({ onCreateAccount, onSignIn }: { onCreateAccount: () => void; onSignIn: () => void }) {
  return (
    <div className="aw">
      <style>{CSS}</style>
      <img className="aw-logo" src="/landing/logo.png" alt="Golf Majors Pool" />
      <h1 className="aw-h1">Golf’s <em>biggest</em><span>tournaments</span></h1>
      <p className="aw-lead">One pool with your friends, all season long.</p>
      <ul className="aw-events">
        {EVENTS.map((e) => (
          <li key={e.id}>
            <span className="aw-icon"><img src={e.icon} alt="" /></span>
            <img className="aw-name" src={e.name} alt={e.label} style={{ height: e.nameH }} />
            <span className="aw-month">{e.month}</span>
          </li>
        ))}
      </ul>
      <div className="aw-steps">
        <span><Users size={15} /> Pick golfers</span>
        <span><Radio size={15} /> Follow it live</span>
        <span><Trophy size={15} /> Win your league</span>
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
    radial-gradient(rgba(255,255,255,.07) 1px,transparent 1.4px) 0 0/26px 26px,
    radial-gradient(520px 420px at 30% 24%,rgba(38,112,178,.55) 0%,rgba(38,112,178,0) 70%),
    linear-gradient(170deg,#0c2d4f 0%,#0a2443 50%,#071a30 100%);
  padding:calc(env(safe-area-inset-top) + 16px) 22px calc(env(safe-area-inset-bottom) + 16px)}
.aw-logo{height:56px;width:auto;align-self:flex-start;margin-left:-4px}
.aw-h1{margin:auto 0 0;padding-top:18px;font-size:clamp(30px,9.4vw,40px);line-height:1.02;font-weight:900;letter-spacing:-.02em;text-transform:uppercase}
.aw-h1 em,.aw-h1 span{font-style:normal;color:#e6bf5f}
.aw-h1 span{display:block}
.aw-lead{margin:10px 0 0;font-size:15px;line-height:1.4;color:rgba(255,255,255,.72)}
.aw-events{list-style:none;margin:18px 0 0;padding:6px 16px;border-radius:22px;
  background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.03));border:1px solid rgba(255,255,255,.12);
  box-shadow:0 20px 50px rgba(0,0,0,.25);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.aw-events li{display:flex;align-items:center;gap:14px;height:58px}
.aw-events li + li{border-top:1px solid rgba(255,255,255,.09)}
.aw-icon{flex:none;width:40px;height:46px;display:flex;align-items:center;justify-content:center}
.aw-icon img{max-width:40px;max-height:46px;object-fit:contain;filter:drop-shadow(0 4px 8px rgba(0,0,0,.35))}
.aw-name{width:auto;max-width:170px;object-fit:contain}
.aw-month{margin-left:auto;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.55)}
.aw-steps{display:flex;justify-content:space-between;gap:6px;margin:16px 0 auto;font-size:13px;font-weight:700;color:rgba(255,255,255,.82)}
.aw-steps span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.aw-steps svg{color:#e6bf5f}
.aw-actions{display:grid;gap:10px;padding-top:18px}
.aw-btn{height:54px;border-radius:16px;font:inherit;font-size:17px;font-weight:800;cursor:pointer}
.aw-btn-main{border:none;background:#fff;color:#0a2540;box-shadow:0 12px 30px rgba(0,0,0,.3)}
.aw-btn-alt{border:1.5px solid rgba(255,255,255,.35);background:rgba(255,255,255,.06);color:#fff}
.aw-note{margin:2px 0 0;text-align:center;font-size:13px;text-wrap:balance;color:rgba(255,255,255,.62)}
@media (min-height:800px){
  .aw-h1{padding-top:10px}
  .aw-events li{height:66px}
  .aw-icon{width:46px;height:54px}
  .aw-icon img{max-width:46px;max-height:54px}
  .aw-name{transform:scale(1.12);transform-origin:left center}
  .aw-steps{margin-top:20px;font-size:14px}
}
@media (max-height:760px){
  .aw-logo{height:46px}
  .aw-h1{padding-top:10px;font-size:29px}
  .aw-lead{font-size:14px;margin-top:6px}
  .aw-events{margin-top:12px;padding:2px 14px}
  .aw-events li{height:47px}
  .aw-icon{height:38px}
  .aw-icon img{max-height:38px}
  .aw-name{transform:scale(.88);transform-origin:left center}
  .aw-steps{margin-top:12px;font-size:12px}
  .aw-actions{padding-top:12px;gap:8px}
  .aw-btn{height:48px;font-size:16px}
}
`;
