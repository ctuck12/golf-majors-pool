'use client';
/* eslint-disable @next/next/no-img-element -- small static images from /public */

import type { ReactNode } from 'react';
import { useSyncExternalStore } from 'react';
import { ArrowLeft, Lock, Smartphone, Users } from 'lucide-react';
import { hasSignedInBefore } from './pool-data';
import { NotificationCard } from './notification-card';
import { PoweredBy } from './powered-by';

// The sign-in / create-account screen, on the website and in the iPhone app alike.
// Same look as the website's front page: a navy panel on the left with the pitch and the app's
// screens, the form card on the right. On phones (≤ 760px) the panel is a short header and the card
// fills the screen. The form is the page's usual sign-in form, passed in as children (restyled
// here with CSS), so sign-up works exactly as before.

type Props = {
  mode: 'login' | 'register';
  onMode: (mode: 'login' | 'register') => void;
  // "Home" (the front page). Left out for invite links, which have no front page.
  onHome?: () => void;
  // Invite link: "You're invited to <league>".
  joinName?: string;
  error?: string;
  children: ReactNode;
};

const BENEFITS = [
  ['Live standings', ' for the four majors and The Players, scored shot by shot.'],
  ['Pay and get paid on Venmo', ', with every amount filled in.'],
  ['Free to join.', ' Only a league’s commissioner buys a pass, and it comes back to them from the pots.'],
] as const;

const noSubscribe = () => () => {};

export function AuthScreen({ mode, onMode, onHome, joinName, error, children }: Props) {
  const register = mode === 'register';
  // "Welcome back." only on a device that has been signed in before (read after load, so the page
  // the server sends and the first render match).
  const returning = useSyncExternalStore(noSubscribe, hasSignedInBefore, () => false);
  return (
    <div className={register ? 'au au-reg' : 'au'}>
      <style>{CSS}</style>
      <aside className="au-side">
        <div className="au-side-top">
          {onHome ? (
            <button type="button" className="au-logo-btn" onClick={onHome} aria-label="Golf Majors Pool home">
              <img className="au-logo" src="/landing/logo.png" alt="Golf Majors Pool" />
            </button>
          ) : (
            <img className="au-logo" src="/landing/logo.png" alt="Golf Majors Pool" />
          )}
          {onHome ? <button type="button" className="au-home" onClick={onHome}><ArrowLeft size={15} /> Home</button> : null}
        </div>
        <div className="au-pill"><span />Live scoring for golf’s five biggest weeks</div>
        <h1 className="au-h1">
          {joinName ? <>You’re invited to {joinName}.</> : register ? 'Your seat at the majors is one minute away.' : returning ? 'Welcome back.' : 'Sign in to your league.'}
        </h1>
        <p className={joinName ? 'au-lead' : 'au-lead au-hide-m'}>
          {joinName
            ? `${register ? 'Create your account' : 'Sign in'} and you’ll land right in the league. Joining is free.`
            : register
              ? 'One account for the web and the iPhone app. Join your friends’ league with their code, or start your own and run it as commissioner.'
              : 'Sign in to see your standings, make your picks and run your league.'}
        </p>
        {!joinName ? <p className="au-lead au-lead-m">{register ? 'Free to join, on the web and in the app.' : 'See your standings, make picks, run your league.'}</p> : null}
        <ul className="au-list au-hide-m">
          {BENEFITS.map(([b, rest]) => (
            <li key={b}><span aria-hidden="true">✓</span><div><b>{b}</b>{rest}</div></li>
          ))}
        </ul>
        <div className="au-art" aria-hidden="true">
          <div className="au-phone au-phone-back"><img src="/landing/f-leaderboard.jpg" alt="" /></div>
          <div className="au-phone au-phone-front"><img src="/landing/a-standings.jpg" alt="" /></div>
          <NotificationCard className="au-toast" />
        </div>
      </aside>

      <main className="au-main">
        <div className="au-card">
          <div className="au-head">
            <h2>{register ? 'Create your account' : 'Sign in'}</h2>
            <p>{register ? 'Free, and it takes about a minute.' : 'Use the email and password for your account.'}</p>
          </div>
          <div className="au-tabs" role="tablist" aria-label="Account">
            <button type="button" role="tab" aria-selected={register} className={register ? 'au-tab au-tab-on' : 'au-tab'} onClick={() => onMode('register')}>Create account</button>
            <button type="button" role="tab" aria-selected={!register} className={!register ? 'au-tab au-tab-on' : 'au-tab'} onClick={() => onMode('login')}>Sign in</button>
          </div>
          {register ? (
            <ol className="au-steps" aria-label="Steps">
              <li className="au-step-on"><span>1</span>Your details</li>
              <li><span>2</span>Confirm email</li>
              <li><span>3</span>Your league</li>
            </ol>
          ) : null}
          {children}
          {error ? <div className="au-error" role="alert">{error}</div> : null}
        </div>
        <div className="au-trust">
          <span><Lock size={14} /> Secure sign-in</span>
          <span><Users size={14} /> Free to join</span>
          <span><Smartphone size={14} /> Web and iPhone</span>
        </div>
        <div className="au-bottom">
          <p className="au-foot">
            <a href="https://golfmajorspool.com/terms.html" target="_blank" rel="noreferrer">Terms</a>
            <a href="https://golfmajorspool.com/privacy.html" target="_blank" rel="noreferrer">Privacy</a>
            <a href="mailto:support@golfmajorspool.com">Help</a>
          </p>
          <div className="au-powered"><PoweredBy size={0.85} /></div>
        </div>
      </main>
    </div>
  );
}

const CSS = `
.au{display:flex;min-height:100svh;font-family:Inter,system-ui,-apple-system,sans-serif;background:#eef3f8;color:#0b1b2e;-webkit-font-smoothing:antialiased}
.au *{box-sizing:border-box}
.au button{font-family:inherit;cursor:pointer}
.au-only-m{display:none!important}
.au-side{position:relative;min-height:100svh;flex:0 0 46%;max-width:680px;overflow:hidden;background:radial-gradient(900px 600px at 80% 0%,#1d5a8f 0%,rgba(29,90,143,0) 60%),linear-gradient(165deg,#0a2540 0%,#0d2f52 55%,#081b30 100%);color:#fff;padding:36px 52px 0;display:flex;flex-direction:column}
.au-side-top{display:flex;align-items:center;justify-content:space-between;gap:12px}
.au-logo-btn{background:none;border:none;padding:0}
.au-logo{height:46px;width:auto;display:block}
.au-home{display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.28);color:#fff;border-radius:12px;min-height:42px;padding:0 14px;font-size:14px;font-weight:700}
.au-pill{display:inline-flex;align-self:flex-start;align-items:center;gap:10px;margin-top:52px;background:rgba(61,181,234,.14);border:1px solid rgba(61,181,234,.4);color:#bfe6fa;border-radius:999px;padding:7px 14px;font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase}
.au-pill span{width:8px;height:8px;border-radius:50%;background:#3db5ea;box-shadow:0 0 0 4px rgba(61,181,234,.2)}
.au-h1{margin:20px 0 0;font-size:48px;line-height:1.03;font-weight:900;letter-spacing:-.035em;max-width:540px}
.au-lead{margin:18px 0 0;font-size:17.5px;line-height:1.6;color:#c9dbec;max-width:500px}
.au-list{list-style:none;margin:28px 0 0;padding:0;display:grid;gap:14px}
.au-list li{display:flex;gap:12px;font-size:15px;line-height:1.5;color:#c9dbec}
.au-list li b{color:#fff}
.au-list li>span{width:26px;height:26px;flex-shrink:0;border-radius:8px;background:rgba(61,181,234,.18);color:#8fd3f5;font-weight:900;display:flex;align-items:center;justify-content:center;font-size:13px}
.au-art{position:relative;flex:1;min-height:300px;margin-top:28px}
.au-phone{position:absolute;background:#050d18;border-radius:40px;padding:9px;box-shadow:0 40px 80px rgba(0,0,0,.5)}
.au-phone img{display:block;width:100%;height:100%;object-fit:cover;object-position:top;border-radius:31px;background:#fff}
.au-phone-back{left:12%;top:40px;width:230px;height:480px;transform:rotate(-6deg);opacity:.85}
.au-phone-front{left:38%;top:0;width:250px;height:520px}
.au-toast{left:2%;top:130px;width:290px;z-index:2}
.au-main{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:48px 32px;background:radial-gradient(700px 500px at 100% 0%,rgba(61,181,234,.14),transparent 60%),radial-gradient(600px 500px at 0% 100%,rgba(29,90,143,.08),transparent 60%)}
.au-card{width:100%;max-width:480px;background:#fff;border:1px solid #e3e9f0;border-radius:28px;padding:32px;box-shadow:0 30px 80px rgba(10,37,64,.14)}
.au-head h2{margin:0;font-size:30px;line-height:1.1;font-weight:900;letter-spacing:-.025em}
.au-head p{margin:6px 0 0;font-size:15px;color:#5b6b7c}
.au-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#eef3f8;border-radius:16px;padding:5px;margin:22px 0 18px}
.au-tab{min-height:46px;border:none;border-radius:12px;background:transparent;font-size:15px;font-weight:800;color:#5b6b7c;transition:background .15s,color .15s}
.au-tab-on{background:#fff;color:#0a2540;box-shadow:0 4px 12px rgba(10,37,64,.12)}
.au-steps{list-style:none;margin:0 0 20px;padding:0;display:flex;align-items:center;gap:8px}
.au-steps li{display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:800;color:#8a98a6;white-space:nowrap}
.au-steps li em{font-style:normal}
.au-steps li span{width:22px;height:22px;border-radius:50%;background:#e6edf4;color:#5b6b7c;display:grid;place-items:center;font-size:11.5px}
.au-steps li + li::before{content:'';width:18px;height:2px;border-radius:2px;background:#dbe4ec;margin-right:1px}
.au-steps li.au-step-on{color:#0a2540}
.au-steps li.au-step-on span{background:#0a2540;color:#fff}
/* The page's own form, restyled for this screen. */
.au-card form{gap:14px!important}
.au-card form input:not([type=checkbox]){min-height:56px!important;border-radius:14px!important;border:1.5px solid #d7e0e8!important;background:#f7fafc!important;font-size:16px!important;padding:0 16px!important;color:#0b1b2e!important;font-family:inherit!important;outline:none!important;box-shadow:none!important;transition:border-color .15s,box-shadow .15s,background .15s}
.au-card form input:not([type=checkbox])::placeholder{color:#8a99a8}
.au-card form input:not([type=checkbox]):focus{border-color:#3db5ea!important;background:#fff!important;box-shadow:0 0 0 5px rgba(61,181,234,.16)!important}
.au-card form div:has(> input[autocomplete$="password"]){border-radius:14px!important;border:1.5px solid #d7e0e8!important;background:#f7fafc!important;transition:border-color .15s,box-shadow .15s,background .15s}
.au-card form div:has(> input[autocomplete$="password"]):focus-within{border-color:#3db5ea!important;background:#fff!important;box-shadow:0 0 0 5px rgba(61,181,234,.16)}
.au-card form div:has(> input[autocomplete$="password"]) > input{border:none!important;background:transparent!important;box-shadow:none!important;min-height:53px!important}
.au-card form label > span{font-size:12.5px!important;color:#5b6b7c!important}
.au-card form button[type=submit]{min-height:58px!important;margin-top:4px;border-radius:16px!important;background:linear-gradient(135deg,#0a2540 0%,#1d5a8f 100%)!important;font-size:17px!important;font-weight:800!important;box-shadow:0 16px 34px rgba(10,37,64,.28);transition:transform .15s,box-shadow .15s}
.au-card form button[type=submit]:hover{transform:translateY(-1px);box-shadow:0 20px 40px rgba(10,37,64,.32)}
.au-card form a{color:#0b6fa4!important}
.au-error{margin-top:16px;border-radius:14px;background:#fff5f5;color:#a61b1b;border:1px solid #fecaca;padding:12px 14px;font-size:14px;line-height:1.45}
.au-trust{margin-top:20px;display:flex;flex-wrap:wrap;justify-content:center;gap:8px 18px;font-size:13px;font-weight:700;color:#5b6b7c}
.au-trust span{display:inline-flex;align-items:center;gap:6px}
.au-trust svg{color:#0b6fa4}
.au-bottom{display:flex;flex-direction:column;align-items:center;margin-top:28px}
.au-foot{margin:18px 0 0;display:flex;gap:18px;font-size:13px}
.au-foot a{color:#5b6b7c}
.au-powered{margin-top:14px}
/* Computer: the whole screen fits without scrolling. The card is compact and the right column
   (card and trust line) is centered in one screen's height, with the links and Powered by
   pinned near the bottom; the
   left panel's phones are decoration and are cut off at the bottom. */
@media (min-width:761px){
  .au{height:100svh;overflow:hidden}
  .au-side{min-height:0;height:100svh}
  .au-art{min-height:0}
  .au-main{height:100svh;padding:20px 32px;overflow-y:auto}
  .au-card{max-width:440px;padding:22px 28px 20px;border-radius:24px}
  .au-head h2{font-size:25px}
  .au-head p{margin-top:4px;font-size:14px}
  .au-tabs{margin:14px 0 12px;padding:4px}
  .au-tab{min-height:38px;font-size:14px}
  .au-steps{margin-bottom:12px;gap:6px;justify-content:space-between}
  .au-steps li{font-size:12px;gap:6px}
  .au-steps li + li::before{width:12px}
  .au-card form{gap:9px!important}
  .au-card form input:not([type=checkbox]){min-height:44px!important;font-size:15px!important;border-radius:12px!important}
  .au-card form div:has(> input[autocomplete$="password"]){border-radius:12px!important}
  .au-card form div:has(> input[autocomplete$="password"]) > input{min-height:41px!important}
  .au-card form label > span{font-size:12px!important}
  .au-card form button[type=submit]{min-height:48px!important;font-size:16px!important;border-radius:14px!important;margin-top:2px}
  .au-card form p{font-size:12px!important;line-height:1.45!important}
  .au-trust{margin-top:14px}
  .au-main{padding-bottom:84px}
  .au-bottom{position:absolute;left:0;right:0;bottom:22px;margin:0}
  .au-foot{margin-top:0}
  .au-powered{margin-top:10px}
}
@media (min-width:761px) and (max-height:760px){
  .au-card{padding:18px 26px 16px}
  .au-head p{display:none}
  .au-tabs{margin:12px 0 10px}
  .au-card form{gap:7px!important}
  .au-card form input:not([type=checkbox]){min-height:40px!important}
  .au-card form div:has(> input[autocomplete$="password"]) > input{min-height:37px!important}
  .au-card form button[type=submit]{min-height:44px!important}
  .au-trust{margin-top:10px}
  .au-h1{font-size:40px}
  .au-pill{margin-top:32px}
}
@media (max-width:1100px){.au-side{padding:32px 36px 0}.au-h1{font-size:40px}.au-phone-front{left:32%}.au-phone-back{left:2%}}
@media (max-width:760px){
  .au{flex-direction:column}
  .au-only-m{display:inline!important}
  .au-hide-m{display:none!important}
  .au-side{position:relative;min-height:0;flex:none;max-width:none;padding:14px 20px 92px}
  .au-logo{height:42px}
  .au-home{min-height:38px;padding:0 12px}
  .au-h1{margin-top:22px;font-size:30px}
  .au-lead{font-size:15px;margin-top:10px}
  .au-main{justify-content:flex-start;padding:0 12px 32px;margin-top:-68px;background:none}
  .au-card{padding:22px 18px;border-radius:24px}
  .au-head h2{font-size:25px}
  .au-tabs{margin:18px 0 16px}
  .au-steps{gap:4px;justify-content:space-between}
  .au-steps li{font-size:11.5px;gap:5px}
  .au-steps li + li::before{width:8px}
  /* The footer sits at the very bottom. */
  .au-main{flex:1}
  .au-bottom{margin-top:auto;padding-top:24px}
}
/* Phones: the same look as the computer, stacked, and the whole screen fits without scrolling: the
   navy panel (logo, pill, headline, a one-line lead and, on Sign in, a short check list), the white card
   with its title, and the trust line under it. Fields and gaps are a little tighter. */
.au-lead-m{display:none}
@media (max-width:760px){
  .au-lead-m{display:block}
  .au-side{padding:12px 18px 84px}
  .au-logo{height:54px;margin-left:-4px}
  .au-h1{margin-top:12px;font-size:24px;line-height:1.1;text-wrap:balance}
  .au-lead{font-size:14.5px;line-height:1.45;margin-top:8px;text-wrap:balance}
  .au-main{margin-top:-66px;padding:0 12px 14px}
  .au-card{padding:14px 16px 16px;border-radius:22px}
  /* Header: logo, headline, one line, and the app's screens with the notification, as on a computer.
     Sign in: the phones sit under the text, cut off by the header's bottom edge. Create account: one
     phone peeks in from the right beside the headline. The white card sits apart below the header. */
  .au-pill{display:none!important}
  .au-side{overflow:hidden;padding-bottom:0!important}
  .au-main{margin-top:0!important;padding-top:14px!important}
  .au-art{display:block!important;position:relative;flex:none;height:192px;min-height:0;margin:10px -18px 0}
  .au-art .au-phone{border-radius:30px;padding:7px;box-shadow:0 24px 50px rgba(0,0,0,.45)}
  .au-art .au-phone img{border-radius:24px}
  .au-art .au-phone-back{left:auto;right:136px;top:8px;width:140px;height:300px;transform:rotate(-7deg);opacity:.9}
  .au-art .au-phone-front{left:auto;right:12px;top:6px;width:150px;height:320px}
  .au-art .au-toast{left:12px;top:100px;width:250px;z-index:2;transform:scale(.72);transform-origin:left top}
  .au-reg .au-side{position:relative}
  .au-reg .au-h1{max-width:60%;font-size:23.5px}
  .au-reg .au-lead{display:none!important}
  .au-reg .au-main{padding-top:10px!important}
  .au-reg .au-side{padding-bottom:16px!important}
  .au-reg .au-art{position:absolute;right:0;top:0;bottom:0;width:48%;height:auto;margin:0}
  .au-reg .au-art .au-phone-back,.au-reg .au-art .au-toast{display:none}
  .au-reg .au-art .au-phone-front{right:2px;top:10px;width:150px;height:324px;transform:rotate(6deg)}
  .au-head h2{font-size:21px}
  /* The Home button stays above the app screens, which reach the top corner on Create account. */
  .au-side-top{position:relative;z-index:4}
  .au-home{background:rgba(8,27,48,.72)!important;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
  /* Warnings float just above the bottom of the screen for a few seconds instead of pushing the page down. */
  .au-error{position:fixed;left:14px;right:14px;bottom:calc(env(safe-area-inset-bottom) + 14px);z-index:50;margin:0;
    padding:11px 14px;font-size:13.5px;font-weight:600;text-align:center;box-shadow:0 14px 34px rgba(9,34,51,.18);
    animation:au-err-in .2s ease-out}
  @keyframes au-err-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
  .au-head p{margin-top:2px;font-size:13px}
  .au-tabs{margin-top:12px!important}
  .au-trust{margin-top:18px;gap:6px 14px;font-size:12px}
  .au-trust{display:none!important}
  .au-tabs{margin:0 0 12px;padding:4px;border-radius:14px}
  .au-tab{min-height:40px;font-size:14.5px}
  .au-steps{margin-bottom:12px}
  .au-card form{gap:10px!important}
  .au-card form input:not([type=checkbox]){min-height:48px!important;border-radius:13px!important}
  .au-card form div:has(> input[autocomplete$="password"]){border-radius:13px!important}
  .au-card form div:has(> input[autocomplete$="password"]) > input{min-height:45px!important}
  .au-card form label > span{display:none}
  .au-card form button[type=submit]{min-height:52px!important;font-size:16px!important;border-radius:14px!important;margin-top:2px}
  .au-card form + div{margin-top:12px!important}
  .au-bottom{padding-top:16px}
  .au-foot{margin-top:0}
  .au-powered{margin-top:8px}
}
/* Create account on phones: the longer form is a little tighter so it still fits. */
@media (max-width:760px){
  .au-reg .au-card form{gap:8px!important}
  .au-reg .au-card form input:not([type=checkbox]){min-height:44px!important}
  .au-reg .au-card form div:has(> input[autocomplete$="password"]) > input{min-height:41px!important}
  .au-reg .au-card form button[type=submit]{min-height:48px!important}
  .au-reg .au-steps{margin-bottom:10px}
  .au-reg .au-tabs{margin-bottom:10px}
}
/* Short phones (iPhone SE and the like): a little smaller again so it still fits. */
@media (max-width:760px) and (max-height:700px){
  .au-side{padding-top:10px;padding-bottom:80px}
  .au-logo{height:46px}
  .au-h1{margin-top:8px;font-size:21px}
  .au-lead{font-size:13.5px;margin-top:6px}
  .au-tabs{margin-bottom:10px}
  .au-tab{min-height:36px;font-size:14px}
  .au-steps{margin-bottom:10px}
  .au-card form{gap:8px!important}
  .au-card form input:not([type=checkbox]){min-height:44px!important}
  .au-card form div:has(> input[autocomplete$="password"]) > input{min-height:41px!important}
  .au-card form button[type=submit]{min-height:48px!important}
  .au-bottom{padding-top:10px}
  .au-art{height:148px;margin-top:10px}
  .au-art .au-toast{top:76px;transform:scale(.66)}
  .au-reg .au-art .au-phone-front{top:10px;right:2px;width:124px;height:268px}
  .au-reg .au-head{display:none!important}
  .au-reg .au-tabs{margin-top:0!important}
}
/* iPhone app: no Home button or front page. The clock and battery stay dark, so the strip behind them
   stays light and the navy header is a rounded card below it, like the app's own header; the screen
   fills what's left after the safe areas. */
.native-app .au{min-height:calc(100svh - var(--app-pad-y))}
.native-app .au-side{margin:6px 10px 0;border-radius:28px;padding-top:16px}
.native-app .au-main{padding-bottom:10px}
`;
