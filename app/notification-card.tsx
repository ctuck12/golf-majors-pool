/* eslint-disable @next/next/no-img-element -- small static image from /public */

// The "You're in the money" push notification shown over the app screenshots on the website's
// front page and sign-in screen, drawn like an iPhone notification: frosted glass, rounded app
// icon, app name and time, then the title and message. Place it with `className`.

export function NotificationCard({ className = '' }: { className?: string }) {
  return (
    <div className={`nt ${className}`}>
      <style>{CSS}</style>
      <span className="nt-icon"><img src="/landing/mark.png" alt="" /></span>
      <div className="nt-text">
        <div className="nt-app"><span>Golf Majors Pool</span><time>now</time></div>
        <b>You’re in the money 💰</b>
        <span className="nt-msg">You moved up to 3rd in your league, which pays $60.</span>
      </div>
    </div>
  );
}

const CSS = `
.nt{position:absolute;display:flex;gap:12px;align-items:center;padding:12px 14px 13px 12px;border-radius:24px;background:rgba(246,248,251,.86);-webkit-backdrop-filter:blur(22px) saturate(180%);backdrop-filter:blur(22px) saturate(180%);border:1px solid rgba(255,255,255,.7);box-shadow:0 24px 50px rgba(0,0,0,.38),0 2px 6px rgba(0,0,0,.12);font-family:Inter,system-ui,-apple-system,sans-serif;color:#0b1b2e;line-height:1.3;animation:nt-in .6s cubic-bezier(.2,.9,.3,1.2) both .3s}
.nt-icon{width:42px;height:42px;flex-shrink:0;border-radius:11px;background:linear-gradient(160deg,#0d2f52,#0a2540);display:grid;place-items:center;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
.nt-icon img{width:30px;height:auto;display:block}
.nt-text{flex:1;min-width:0}
.nt-app{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#6b7785}
.nt-app time{text-transform:none;letter-spacing:0;font-weight:500}
.nt b{display:block;margin-top:2px;font-size:14px;font-weight:800;letter-spacing:-.01em}
.nt-msg{display:block;margin-top:1px;font-size:13px;color:#3a4756}
@keyframes nt-in{from{opacity:0;transform:translateY(-10px) scale(.96)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.nt{animation:none}}
`;
