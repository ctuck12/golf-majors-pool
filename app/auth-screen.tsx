'use client';
/* eslint-disable @next/next/no-img-element -- small static images from /public */

import type { ReactNode } from 'react';
import { APP_STORE_URL } from './lib/pool-message';

// The website's sign-in / create-account screen (never in the iPhone app, which keeps its own card):
// a navy panel on the left that says what you get, the form card on the right. On phones (≤ 760px)
// the panel shrinks to a short header and the card fills the screen. The form itself is the page's
// usual sign-in form, passed in as children, so sign-up works exactly as before.

type Props = {
  mode: 'login' | 'register';
  onMode: (mode: 'login' | 'register') => void;
  // "Back to home" (the front page). Left out for invite links, which have no front page.
  onHome?: () => void;
  // Invite link: "Create your account to join <league>".
  joinName?: string;
  error?: string;
  children: ReactNode;
};

const BENEFITS = [
  ['Live standings', ' for all five majors, scored shot by shot.'],
  ['Pay and get paid on Venmo', ', with every amount filled in.'],
  ['Free to join.', ' Only a league’s commissioner buys a pass, and it comes back to them from the pots.'],
] as const;

export function AuthScreen({ mode, onMode, onHome, joinName, error, children }: Props) {
  const register = mode === 'register';
  return (
    <div className="au">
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
          {onHome ? <button type="button" className="au-home" onClick={onHome}>‹ Home</button> : null}
        </div>
        <h1 className="au-h1">
          {joinName ? <>You’re invited to {joinName}.</> : register ? 'Your seat at the majors is one minute away.' : 'Welcome back.'}
        </h1>
        <p className="au-lead">
          {joinName
            ? `${register ? 'Create your account' : 'Sign in'} and you’ll land right in the league. Joining is free.`
            : 'One account for the web and the iPhone app. Join your friends’ league with their code, or start your own and run it as commissioner.'}
        </p>
        <ul className="au-list au-hide-m">
          {BENEFITS.map(([b, rest]) => (
            <li key={b}><span aria-hidden="true">✓</span><div><b>{b}</b>{rest}</div></li>
          ))}
        </ul>
        <a className="au-app au-hide-m" href={APP_STORE_URL ?? '#'} target="_blank" rel="noreferrer">
          <img src="/landing/mark.png" alt="" />
          <div><b>Get the iPhone app</b><span>Notifications and one-tap Venmo. Android coming soon.</span></div>
          <em>App Store</em>
        </a>
      </aside>

      <main className="au-main">
        <div className="au-card">
          <div className="au-tabs" role="tablist" aria-label="Account">
            <button type="button" role="tab" aria-selected={register} className={register ? 'au-tab au-tab-on' : 'au-tab'} onClick={() => onMode('register')}>Create account</button>
            <button type="button" role="tab" aria-selected={!register} className={!register ? 'au-tab au-tab-on' : 'au-tab'} onClick={() => onMode('login')}>Sign in</button>
          </div>
          {register ? (
            <ol className="au-steps" aria-label="Steps">
              <li className="au-step-on">1 Your details</li>
              <li className="au-hide-m">2 Confirm email</li>
              <li className="au-hide-m">3 Join or start a league</li>
            </ol>
          ) : null}
          {children}
          {error ? <div className="au-error" role="alert">{error}</div> : null}
        </div>
        <a className="au-app-link au-only-m" href={APP_STORE_URL ?? '#'} target="_blank" rel="noreferrer">Prefer the app? Get it on the App Store</a>
        <p className="au-foot">
          <a href="https://golfmajorspool.com/terms.html" target="_blank" rel="noreferrer">Terms</a>
          <a href="https://golfmajorspool.com/privacy.html" target="_blank" rel="noreferrer">Privacy</a>
          <a href="mailto:support@golfmajorspool.com">Help</a>
        </p>
      </main>
    </div>
  );
}

const CSS = `
.au{display:flex;min-height:100svh;font-family:Inter,system-ui,-apple-system,sans-serif;background:#f5f8fb;color:#0b1b2e;-webkit-font-smoothing:antialiased}
.au *{box-sizing:border-box}
.au button{font-family:inherit;cursor:pointer}
.au-only-m{display:none!important}
.au-side{flex:0 0 42%;max-width:620px;background:radial-gradient(700px 500px at 30% 0%,#1d5a8f 0%,rgba(29,90,143,0) 60%),linear-gradient(170deg,#0a2540 0%,#0d2f52 60%,#081b30 100%);color:#fff;padding:40px 48px;display:flex;flex-direction:column}
.au-side-top{display:flex;align-items:center;justify-content:space-between;gap:12px}
.au-logo-btn{background:none;border:none;padding:0}
.au-logo{height:46px;width:auto;display:block}
.au-home{background:none;border:1px solid rgba(255,255,255,.3);color:#fff;border-radius:10px;min-height:40px;padding:0 14px;font-size:14px;font-weight:700}
.au-h1{margin:72px 0 0;font-size:44px;line-height:1.08;font-weight:900;letter-spacing:-.03em}
.au-lead{margin:18px 0 0;font-size:17px;line-height:1.6;color:#c9dbec;max-width:470px}
.au-list{list-style:none;margin:34px 0 0;padding:0;display:grid;gap:16px}
.au-list li{display:flex;gap:12px;font-size:15px;line-height:1.5;color:#c9dbec}
.au-list li b{color:#fff}
.au-list li>span{width:26px;height:26px;flex-shrink:0;border-radius:8px;background:rgba(61,181,234,.18);color:#8fd3f5;font-weight:900;display:flex;align-items:center;justify-content:center;font-size:13px}
.au-app{margin-top:auto;display:flex;align-items:center;gap:14px;text-decoration:none;color:#fff;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:14px 16px}
.au-app img{width:34px;height:37px;flex-shrink:0}
.au-app div{flex:1;min-width:0;display:flex;flex-direction:column;font-size:12.5px;color:#b5cbe0;line-height:1.4}
.au-app b{font-size:14.5px;color:#fff}
.au-app em{font-style:normal;background:#fff;color:#0a2540;font-weight:800;font-size:13px;border-radius:9px;padding:8px 12px;flex-shrink:0}
.au-main{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:48px 32px}
.au-card{width:100%;max-width:470px;background:#fff;border:1px solid #e3e9f0;border-radius:24px;padding:26px;box-shadow:0 24px 60px rgba(10,37,64,.10)}
.au-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#eef3f8;border-radius:14px;padding:4px;margin-bottom:16px}
.au-tab{min-height:44px;border:none;border-radius:11px;background:transparent;font-size:15px;font-weight:800;color:#5b6b7c}
.au-tab-on{background:#fff;color:#0a2540;box-shadow:0 2px 8px rgba(10,37,64,.10)}
.au-steps{list-style:none;margin:0 0 16px;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.au-steps li{font-size:12px;font-weight:800;color:#5b6b7c;background:#eef3f8;border-radius:999px;padding:5px 10px}
.au-steps li.au-step-on{background:#0a2540;color:#fff}
.au-error{margin-top:14px;border-radius:14px;background:#fff5f5;color:#a61b1b;border:1px solid #fecaca;padding:12px 14px;font-size:14px;line-height:1.45}
.au-app-link{margin-top:16px;min-height:48px;width:100%;max-width:470px;align-items:center;justify-content:center;border:1.5px solid #c9d6e2;border-radius:14px;background:#fff;color:#0a2540;font-weight:800;font-size:15px;text-decoration:none}
.au-foot{margin:22px 0 0;display:flex;gap:18px;font-size:13px}
.au-foot a{color:#5b6b7c}
@media (max-width:900px){.au-side{padding:32px}.au-h1{font-size:36px;margin-top:48px}}
@media (max-width:760px){
  .au{flex-direction:column}
  .au-only-m{display:flex!important}
  .au-hide-m{display:none!important}
  .au-side{flex:none;max-width:none;padding:16px 20px 26px;border-radius:0 0 24px 24px}
  .au-logo{height:36px}
  .au-h1{margin-top:22px;font-size:29px}
  .au-lead{font-size:15px;margin-top:10px}
  .au-main{justify-content:flex-start;padding:18px 14px 32px}
  .au-card{padding:18px;border-radius:20px}
}
`;
