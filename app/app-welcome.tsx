'use client';
/* eslint-disable @next/next/no-img-element -- small static images from /public */


// The iPhone app's first screen for someone who has never signed in on this phone: the logo and
// headline, the five tournaments (each with its trophy, or the Masters azalea) drifting past in a strip,
// three numbered lines, and two buttons, which
// open the Create account or Sign in tab. Tournament names are the plain lettering from the promo
// video (public/welcome), not the official logos.
const NAMES = [
  { src: '/welcome/players.png', icon: '/trophies/players.png', label: 'The Players', h: 15, ih: 38 },
  { src: '/welcome/masters.png', icon: '/azalea.png', label: 'The Masters', h: 21, ih: 32 },
  { src: '/welcome/pga.png', icon: '/trophies/pga.png', label: 'PGA Championship', h: 22, ih: 34 },
  { src: '/welcome/us-open.png', icon: '/trophies/us-open.png', label: 'U.S. Open', h: 20, ih: 36 },
  { src: '/welcome/open.png', icon: '/trophies/open.png', label: 'The Open', h: 30, ih: 38 },
] as const;

const LINES = ['Pick six golfers', 'Follow every shot live', 'Win your league'] as const;

export function AppWelcome({ onCreateAccount, onSignIn }: { onCreateAccount: () => void; onSignIn: () => void }) {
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
        <h1 className="aw-h1">Golf’s <em>biggest</em><span>tournaments</span></h1>
      </div>
      <div className="aw-body">
      <div className="aw-ticker">
        <div className="aw-track">{strip(0)}{strip(1)}</div>
      </div>
      <ol className="aw-lines">
        {LINES.map((line, i) => (
          <li key={line}><span>{i + 1}</span>{line}</li>
        ))}
      </ol>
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
.aw-brand{display:flex;flex-direction:column;align-items:center;gap:16px;margin-top:22px}
.aw-mark{height:clamp(96px,21svh,190px);width:auto;filter:drop-shadow(0 0 40px rgba(64,160,230,.45))}
.aw-word{width:min(90%,380px);height:auto}
.aw-body{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;padding:10px 0}
.aw-h1{margin:14px 0 0;text-align:center;font-size:clamp(30px,9.4vw,40px);line-height:1.02;font-weight:900;letter-spacing:-.02em;text-transform:uppercase}
.aw-h1 em,.aw-h1 span{font-style:normal;color:#e6bf5f}
.aw-h1 span{display:block}

/* The five names drift past; the strip is doubled so it loops without a seam. */
.aw-ticker{position:relative;margin:0 -22px;padding:13px 0;overflow:hidden;
  border-top:1px solid rgba(230,191,95,.28);border-bottom:1px solid rgba(230,191,95,.28);
  background:linear-gradient(90deg,rgba(255,255,255,.02),rgba(255,255,255,.07),rgba(255,255,255,.02));
  -webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)}
.aw-track{display:flex;width:max-content;animation:aw-scroll 26s linear infinite}
.aw-strip{display:flex;align-items:center}
.aw-item{display:flex;align-items:center;gap:12px;padding-right:22px;height:40px}
.aw-item .aw-dot{margin-left:10px}
.aw-trophy{filter:drop-shadow(0 2px 6px rgba(0,0,0,.4))}
.aw-item img{width:auto;display:block}
.aw-dot{width:6px;height:6px;border-radius:50%;background:#e6bf5f;box-shadow:0 0 10px rgba(230,191,95,.8)}
@keyframes aw-scroll{to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.aw-track{animation:none}}

/* Three numbered lines. */
.aw-lines{list-style:none;margin:22px auto 0;padding:0;display:grid;gap:14px;width:max-content;max-width:100%}
.aw-lines li{display:flex;align-items:center;gap:14px;font-size:19px;font-weight:800;letter-spacing:-.01em}
.aw-lines li span{flex:none;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  font-size:15px;font-weight:900;color:#0a2540;background:linear-gradient(180deg,#f1d27e,#d9a93f);box-shadow:0 0 14px rgba(230,191,95,.35)}

.aw-actions{display:grid;gap:10px;padding-top:12px}
.aw-btn{height:54px;border-radius:16px;font:inherit;font-size:17px;font-weight:800;cursor:pointer}
.aw-btn-main{border:none;background:#fff;color:#0a2540;box-shadow:0 12px 30px rgba(0,0,0,.3)}
.aw-btn-alt{border:1.5px solid rgba(255,255,255,.35);background:rgba(255,255,255,.06);color:#fff}
.aw-note{margin:2px 0 0;text-align:center;font-size:13px;text-wrap:balance;color:rgba(255,255,255,.62)}
@media (max-height:760px){
  .aw-brand{gap:10px;margin-top:4px}
  .aw-mark{height:clamp(78px,15svh,110px)}
  .aw-word{width:min(70%,270px)}
  .aw-h1{font-size:29px;margin-top:10px}
  .aw-ticker{padding:8px 0}
  .aw-lines{margin-top:16px;gap:10px}
  .aw-lines li{font-size:17px}
  .aw-lines li span{width:28px;height:28px;font-size:14px}
  .aw-actions{gap:8px}
  .aw-btn{height:48px;font-size:16px}
}
`;
