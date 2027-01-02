'use client';
/* eslint-disable @next/next/no-img-element -- small static images from /public */

// The iPhone app's first screen for someone who has never signed in on this phone: the headline, the
// five tournaments drifting past in a strip, one phone showing live standings, and two buttons, which
// open the Create account or Sign in tab. Tournament names are the plain lettering from the promo
// video (public/welcome), not the official logos.
const NAMES = [
  { src: '/welcome/players.png', label: 'The Players', h: 15 },
  { src: '/welcome/masters.png', label: 'The Masters', h: 21 },
  { src: '/welcome/pga.png', label: 'PGA Championship', h: 22 },
  { src: '/welcome/us-open.png', label: 'U.S. Open', h: 20 },
  { src: '/welcome/open.png', label: 'The Open', h: 30 },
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
      <h1 className="aw-h1">Golf’s <em>biggest</em><span>tournaments</span></h1>
      <p className="aw-lead">Pick your golfers, follow every shot live and win your league.</p>
      <div className="aw-ticker">
        <div className="aw-track">{strip(0)}{strip(1)}</div>
      </div>
      <div className="aw-stage" aria-hidden="true">
        <div className="aw-glow" />
        <div className="aw-phone">
          <img src="/landing/a-standings.jpg" alt="" />
          <span className="aw-live"><b />Live · Round 2</span>
        </div>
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
    radial-gradient(520px 420px at 20% 18%,rgba(38,112,178,.5) 0%,rgba(38,112,178,0) 70%),
    linear-gradient(170deg,#0c2d4f 0%,#0a2443 50%,#071a30 100%);
  padding:calc(env(safe-area-inset-top) + 16px) 22px calc(env(safe-area-inset-bottom) + 16px)}
.aw-logo{height:54px;width:auto;align-self:flex-start;margin-left:-4px}
.aw-h1{margin:22px 0 0;font-size:clamp(30px,9.4vw,40px);line-height:1.02;font-weight:900;letter-spacing:-.02em;text-transform:uppercase}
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

/* One phone rising from behind the buttons. */
.aw-stage{position:relative;flex:1;min-height:0;margin:0 -22px}
.aw-glow{position:absolute;left:50%;top:18%;width:340px;height:340px;transform:translateX(-50%);border-radius:50%;
  background:radial-gradient(circle,rgba(230,191,95,.32) 0%,rgba(230,191,95,0) 65%)}
.aw-phone{position:absolute;left:50%;top:24px;width:min(64vw,270px);aspect-ratio:9/19.2;transform:translateX(-50%) rotate(-4deg);
  background:#050d18;border-radius:38px;padding:8px;box-shadow:0 40px 80px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08)}
.aw-phone img{display:block;width:100%;height:100%;object-fit:cover;object-position:top;border-radius:30px;background:#fff}
.aw-live{position:absolute;right:-22px;top:18%;display:flex;align-items:center;gap:7px;padding:8px 13px;border-radius:999px;
  background:#fff;color:#0a2540;font-size:13px;font-weight:800;box-shadow:0 12px 28px rgba(0,0,0,.35);transform:rotate(4deg)}
.aw-live b{width:8px;height:8px;border-radius:50%;background:#e0262f;box-shadow:0 0 0 4px rgba(224,38,47,.18);animation:aw-pulse 1.6s ease-in-out infinite}
@keyframes aw-pulse{50%{box-shadow:0 0 0 7px rgba(224,38,47,0)}}

.aw-actions{position:relative;z-index:3;display:grid;gap:10px;padding-top:14px}
.aw-actions::before{content:"";position:absolute;left:-22px;right:-22px;top:-90px;bottom:-60px;z-index:-1;
  background:linear-gradient(180deg,rgba(7,26,48,0) 0%,rgba(7,26,48,.95) 38%,#071a30 55%)}
.aw-btn{height:54px;border-radius:16px;font:inherit;font-size:17px;font-weight:800;cursor:pointer}
.aw-btn-main{border:none;background:#fff;color:#0a2540;box-shadow:0 12px 30px rgba(0,0,0,.3)}
.aw-btn-alt{border:1.5px solid rgba(255,255,255,.35);background:#0d2846;color:#fff}
.aw-note{margin:2px 0 0;text-align:center;font-size:13px;text-wrap:balance;color:rgba(255,255,255,.62)}
@media (max-height:760px){
  .aw-logo{height:44px}
  .aw-h1{margin-top:12px;font-size:29px}
  .aw-lead{font-size:14px;margin-top:6px}
  .aw-ticker{margin-top:14px;padding:10px 0}
  .aw-phone{width:min(54vw,220px);top:16px}
  .aw-actions{gap:8px}
  .aw-btn{height:48px;font-size:16px}
}
`;
