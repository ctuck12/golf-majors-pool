'use client';
/* eslint-disable @next/next/no-img-element -- small static images from /public */

import { useEffect } from 'react';
import { Radio, Trophy, Users } from 'lucide-react';


// The iPhone app's first screen for someone who has never signed in on this phone: the logo and
// headline, the five tournaments (each with its trophy, or the Masters azalea) drifting past in a strip,
// three icons (pick, follow, win), and two buttons, which
// open the Create account or Sign in tab. Tournament names are the plain lettering from the promo
// video (public/welcome), not the official logos.
const NAMES = [
  { src: '/welcome/players.png', icon: '/trophies/players.png', label: 'The Players', h: 19, ih: 38 },
  { src: '/welcome/masters.png', icon: '/azalea.png', label: 'The Masters', h: 20, ih: 32 },
  { src: '/welcome/pga.png', icon: '/trophies/pga.png', label: 'PGA Championship', h: 19, ih: 34 },
  { src: '/welcome/us-open.png', icon: '/trophies/us-open.png', label: 'U.S. Open', h: 23, ih: 36 },
  { src: '/welcome/open.png', icon: '/trophies/open.png', label: 'The Open', h: 38, ih: 38 },
] as const;

const LINES = [
  { Icon: Users, top: 'Pick six', bottom: 'golfers' },
  { Icon: Radio, top: 'Follow every', bottom: 'shot live' },
  { Icon: Trophy, top: 'Win your', bottom: 'league' },
] as const;

export function AppWelcome({ onCreateAccount, onSignIn }: { onCreateAccount: () => void; onSignIn: () => void }) {
  // iOS fades the strip under the clock using the page's own background, which is light grey, so it
  // showed as a white haze over this navy screen. The page goes navy while this screen is up.
  useEffect(() => {
    const html = document.documentElement.style, body = document.body.style;
    const before = [html.background, body.background];
    html.background = body.background = '#0c2d4f';
    return () => { html.background = before[0]; body.background = before[1]; };
  }, []);
  const strip = (copy: number) => (
    <div className="aw-strip" aria-hidden={copy > 0 ? true : undefined}>
      {NAMES.map((n) => (
        <span key={n.src} className="aw-item">
          <img className="aw-trophy" src={n.icon} alt="" style={{ height: n.ih }} />
          <img src={n.src} alt={copy > 0 ? '' : n.label} style={{ height: n.h }} />
          <i className="aw-dot" />
        </span>
      ))}
    </div>
  );
  return (
    <div className="aw">
      <style>{CSS}</style>
      <div className="aw-brand">
        <img className="aw-mark" src="/welcome/circle.png" alt="" />
        <img className="aw-word" src="/welcome/wordmark.png" alt="Golf Majors Pool" />
      </div>
      <div className="aw-body">
      <h1 className="aw-h1">Golf’s <em>biggest</em><span>tournaments</span></h1>
      <div className="aw-ticker">
        <div className="aw-track">{strip(0)}{strip(1)}</div>
      </div>
      <ul className="aw-lines">
        {LINES.map(({ Icon, top, bottom }) => (
          <li key={top}>
            <span className="aw-line-icon"><Icon size={26} strokeWidth={2.1} /></span>
            <b>{top}<em>{bottom}</em></b>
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
  padding:calc(env(safe-area-inset-top) + 16px) 22px calc(env(safe-area-inset-bottom) + 16px);
  /* The iPhone app draws pages with CSS zoom, which can leave this layer short of the very top and show
     a light strip behind the clock and Dynamic Island. A wide shadow in the top colour covers it. */
  box-shadow:0 -100vmax 0 100vmax #0c2d4f}
.aw-brand{display:flex;flex-direction:column;align-items:center;gap:16px;margin-top:22px}
.aw-mark{height:clamp(96px,21svh,190px);width:auto;filter:drop-shadow(0 0 40px rgba(64,160,230,.45))}
.aw-word{width:min(90%,380px);height:auto}
.aw-body{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;padding:10px 0}
.aw-word{margin-bottom:4px}
.aw-h1{margin:0 0 16px;text-align:center;font-size:31px;line-height:1.02;font-weight:900;letter-spacing:-.02em;text-transform:uppercase}
.aw-h1 em,.aw-h1 span{font-style:normal;color:#fff}
.aw-h1 span{display:block}

/* The five names drift past; the strip is doubled so it loops without a seam. */
.aw-ticker{position:relative;margin:0 -22px;padding:13px 0;overflow:hidden;
  border-top:1px solid rgba(230,191,95,.28);border-bottom:1px solid rgba(230,191,95,.28);
  background:linear-gradient(90deg,rgba(255,255,255,.02),rgba(255,255,255,.07),rgba(255,255,255,.02))}
/* Soft edges drawn on top in the screen's navy. (A CSS mask here made iPhones skip drawing parts of the
   moving strip and flash at the loop point.) */
.aw-ticker::before,.aw-ticker::after{content:'';position:absolute;top:0;bottom:0;width:44px;z-index:1;pointer-events:none}
.aw-ticker::before{left:0;background:linear-gradient(90deg,#0b2846,rgba(11,40,70,0))}
.aw-ticker::after{right:0;background:linear-gradient(270deg,#0b2846,rgba(11,40,70,0))}
.aw-track{display:flex;width:max-content;animation:aw-scroll 22s linear infinite}
.aw-strip{flex:none;display:flex;align-items:center}
.aw-item{display:flex;align-items:center;gap:12px;padding-right:22px;height:40px}
.aw-item .aw-dot{margin-left:10px}
.aw-trophy{filter:drop-shadow(0 2px 6px rgba(0,0,0,.4))}
.aw-item img{width:auto;display:block}
.aw-dot{width:6px;height:6px;border-radius:50%;background:#e6bf5f;box-shadow:0 0 10px rgba(230,191,95,.8)}
@keyframes aw-scroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.aw-track{animation:none}}

/* Pick, follow, win: three icons, each with a two-line label styled like the headline. */
.aw-lines{list-style:none;margin:26px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,1fr)}
.aw-lines li{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;padding:0 4px}
.aw-lines li + li{border-left:1px solid rgba(230,191,95,.22)}
.aw-line-icon{width:60px;height:60px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#e6bf5f;
  background:radial-gradient(circle at 50% 35%,rgba(230,191,95,.22),rgba(230,191,95,.06));
  box-shadow:inset 0 0 0 1.5px rgba(230,191,95,.55),0 0 22px rgba(230,191,95,.18)}
.aw-lines b{display:block;font-size:15px;line-height:1.12;font-weight:900;letter-spacing:.02em;text-transform:uppercase;white-space:nowrap}
.aw-lines b em{display:block;font-style:normal;color:#fff}

.aw-actions{display:grid;gap:10px;padding-top:12px}
.aw-btn{height:54px;border-radius:16px;font:inherit;font-size:17px;font-weight:800;cursor:pointer}
.aw-btn-main{border:none;background:#61b3e5;color:#0f2a47;box-shadow:0 12px 30px rgba(0,0,0,.3)}
.aw-btn-alt{border:1.5px solid rgba(255,255,255,.35);background:rgba(255,255,255,.06);color:#fff}
.aw-note{margin:2px 0 0;text-align:center;font-size:13px;text-wrap:balance;color:rgba(255,255,255,.62)}
@media (max-height:760px){
  .aw-brand{gap:10px;margin-top:4px}
  .aw-mark{height:clamp(78px,15svh,110px)}
  .aw-word{width:min(70%,270px)}
  .aw-h1{font-size:25px;margin-bottom:12px}
  .aw-ticker{padding:8px 0}
  .aw-lines{margin-top:16px}
  .aw-line-icon{width:46px;height:46px}
  .aw-line-icon svg{width:22px;height:22px}
  .aw-lines li{gap:8px}
  .aw-lines b{font-size:13px}
  .aw-actions{gap:8px}
  .aw-btn{height:48px;font-size:16px}
}
`;
