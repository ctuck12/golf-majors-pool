'use client';
/* eslint-disable @next/next/no-img-element -- small static images from /public */

import { NotificationCard } from './notification-card';

// The iPhone app's first screen for someone who has never signed in on this phone: a short version
// of the website's front page with two buttons, which open the Create account or Sign in tab.
export function AppWelcome({ onCreateAccount, onSignIn }: { onCreateAccount: () => void; onSignIn: () => void }) {
  return (
    <div className="aw">
      <style>{CSS}</style>
      <img className="aw-logo" src="/landing/logo.png" alt="Golf Majors Pool" />
      <h1 className="aw-h1">Your golf majors pool, live.</h1>
      <p className="aw-lead">Pick your golfers, follow every shot and see where you stand in your league all season.</p>
      <div className="aw-art" aria-hidden="true">
        <div className="aw-phone aw-phone-back"><img src="/landing/f-leaderboard.jpg" alt="" /></div>
        <div className="aw-phone aw-phone-front"><img src="/landing/a-standings.jpg" alt="" /></div>
        <NotificationCard className="aw-toast" />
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
  background:radial-gradient(700px 500px at 85% 0%,#1d5a8f 0%,rgba(29,90,143,0) 60%),linear-gradient(165deg,#0a2540 0%,#0d2f52 55%,#081b30 100%);
  padding:calc(env(safe-area-inset-top) + 18px) 22px calc(env(safe-area-inset-bottom) + 16px)}
.aw-logo{height:58px;width:auto;align-self:flex-start;margin-left:-4px}
.aw-h1{margin:18px 0 0;font-size:30px;line-height:1.08;font-weight:900;letter-spacing:-.03em;text-wrap:balance}
.aw-lead{margin:10px 0 0;font-size:15.5px;line-height:1.45;color:rgba(255,255,255,.78);text-wrap:balance}
.aw-art{position:relative;flex:1;min-height:0;margin:18px -22px 0}
.aw-phone{position:absolute;background:#050d18;border-radius:32px;padding:7px;box-shadow:0 30px 60px rgba(0,0,0,.5)}
.aw-phone img{display:block;width:100%;height:100%;object-fit:cover;object-position:top;border-radius:26px;background:#fff}
.aw-phone-back{right:46%;top:22px;width:160px;height:345px;transform:rotate(-7deg);opacity:.9}
.aw-phone-front{right:16px;top:0;width:170px;height:365px}
.aw-toast{left:12px;top:42%;width:250px;z-index:2;transform:scale(.8);transform-origin:left top}
.aw-actions{position:relative;z-index:3;display:grid;gap:10px;padding-top:14px}
.aw-actions::before{content:"";position:absolute;left:-22px;right:-22px;top:-60px;bottom:-40px;z-index:-1;
  background:linear-gradient(180deg,rgba(8,27,48,0) 0%,#081b30 55%)}
.aw-btn{height:54px;border-radius:16px;font:inherit;font-size:17px;font-weight:800;cursor:pointer}
.aw-btn-main{border:none;background:#fff;color:#0a2540;box-shadow:0 12px 30px rgba(0,0,0,.3)}
.aw-btn-alt{border:1.5px solid rgba(255,255,255,.35);background:rgba(255,255,255,.06);color:#fff}
.aw-note{margin:2px 0 0;text-align:center;font-size:13px;text-wrap:balance;color:rgba(255,255,255,.62)}
@media (max-height:700px){
  .aw-logo{height:48px}
  .aw-h1{margin-top:12px;font-size:25px}
  .aw-lead{font-size:14px;margin-top:6px}
  .aw-art{margin-top:12px}
  .aw-phone-back{width:130px;height:280px}
  .aw-phone-front{width:140px;height:300px}
  .aw-toast{transform:scale(.7)}
  .aw-btn{height:48px;font-size:16px}
}
`;
