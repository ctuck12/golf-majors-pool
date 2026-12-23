'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AlertTriangle, Check, ChevronRight, Copy, KeyRound, Layers, LogOut, Mail, Pencil, Plus, RefreshCw, Share, Shuffle, Trash2, Trophy, Users, X } from 'lucide-react';
import { formatPhone, formatPhoneInput, normalizePhone } from './lib/phone';
import { DOWNLOAD_LINK } from './lib/pool-message';
import { tierForLimit, type LeagueTier } from './lib/league-passes';
import type { PaywallMode } from './paywall';
import { VenmoMark } from './venmo-mark';
import { ConfirmPopup } from './confirm-popup';
import { CodeBoxes } from './code-boxes';
import { BackToAccount } from './venmo-ui';
import { SmsOptIn } from './sms-opt-in';

// The original Golf Majors Pool league can't be deleted.
const ORIGINAL_LEAGUE_ID = 'golf-majors-pool';
// The smallest the Leagues panel is shrunk to fit a short screen (below this it scrolls instead).
const FIT_MIN = 0.74;
// The narrowest the Leagues panel is laid out; a narrower screen shows it shrunk.
const LAYOUT_MIN = 350;

// League screens: the gate shown to a signed-in user who isn't in a league yet, and the
// "Leagues" panel (switch, join, create, invite, delete account). Both talk to the API and hand
// the refreshed session back through onSession.

export type LeagueSummary = { id: string; name: string; role: 'member' | 'commissioner'; adminView?: boolean };

type SessionLike = { error?: string };

const navy = '#173b63';

const inputStyle: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  borderRadius: 14,
  border: '1px solid #d7e0e8',
  padding: '12px 14px',
  fontSize: 15,
  background: '#fff',
  color: '#0f1720',
};

const primaryButton = (busy: boolean, disabled = false): CSSProperties => ({
  border: 'none',
  borderRadius: 14,
  padding: '12px 16px',
  background: disabled ? '#c9d3de' : 'linear-gradient(135deg, #173b63 0%, #2f5f96 100%)',
  color: '#fff',
  fontSize: 15,
  fontWeight: 800,
  cursor: busy ? 'wait' : disabled ? 'not-allowed' : 'pointer',
  opacity: busy ? 0.7 : 1,
  boxShadow: disabled ? 'none' : '0 6px 14px rgba(23,59,99,0.22)',
});


const secondaryButton: CSSProperties = {
  border: '1px solid #d7e0e8',
  borderRadius: 14,
  padding: '11px 16px',
  background: '#fff',
  color: '#0f1720',
  fontSize: 14,
  fontWeight: 800,
  cursor: 'pointer',
};

const sectionLabel: CSSProperties = {
  fontSize: 11,
  textTransform: 'uppercase',
  fontWeight: 800,
  color: '#627280',
  letterSpacing: '0.08em',
  margin: '0 0 6px 4px',
};

async function postJson<T extends SessionLike>(url: string, body: unknown, method = 'POST'): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = (await res.json().catch(() => ({}))) as T;
  if (!res.ok) {
    throw new Error(payload.error ?? 'Something went wrong. Please try again.');
  }
  return payload;
}

// The account's own mobile number (optional): add, change or remove it.
// The account's mobile number: add, change or remove (account menu → Settings → Mobile number).
export function PhoneForm<T extends SessionLike>({ phone, smsOptIn = false, onSession }: { phone: string | null; smsOptIn?: boolean; onSession: (payload: T) => void }) {
  const [value, setValue] = useState(phone ? formatPhone(phone) : '');
  const [optIn, setOptIn] = useState(smsOptIn);
  // Their number replied STOP to the app's texts: only START (texted back) turns them on again.
  const [stopped, setStopped] = useState(false);
  useEffect(() => {
    let live = true;
    if (phone) {
      fetch('/api/account/phone', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { stopped?: boolean } | null) => { if (live) setStopped(!!data?.stopped); })
        .catch(() => {});
    }
    return () => { live = false; };
  }, [phone]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const save = async (next: string, nextOptIn = optIn) => {
    setError('');
    setSaved('');
    if (next.trim()) {
      try {
        normalizePhone(next);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Check your number.');
        return;
      }
    }
    setBusy(true);
    try {
      onSession(await postJson<T>('/api/account/phone', { phone: next, smsOptIn: next.trim() ? nextOptIn : false }, 'PATCH'));
      if (!next.trim()) { setValue(''); setOptIn(false); }
      setSaved(next.trim() ? 'Saved.' : 'Removed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save your number.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={(event) => { event.preventDefault(); void save(value); }} style={{ display: 'grid', gap: 10 }}>
      <div style={{ fontSize: 13, color: '#5b6b79', lineHeight: 1.45 }}>Optional. Your commissioner uses it to text the pool. Only your commissioner can see it.</div>
      <input value={value} onChange={(event) => setValue(formatPhoneInput(event.target.value))} placeholder="(555) 123-4567" aria-label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" style={inputStyle} />
      <SmsOptIn
        checked={optIn}
        disabled={busy}
        onChange={(next) => {
          setOptIn(next);
          // With a saved number, the switch saves right away.
          if (phone && value.trim()) void save(value, next);
        }}
      />
      {stopped && optIn ? (
        <div style={{ fontSize: 12.5, color: '#8a5a00', lineHeight: 1.45 }}>This number replied STOP to our texts. To get them again, reply START to any text from Golf Majors Pool.</div>
      ) : null}
      {error ? <div style={{ fontSize: 13, color: '#a61b1b' }}>{error}</div> : null}
      {saved ? <div style={{ fontSize: 13, color: '#15803d' }}>{saved}</div> : null}
      <div style={{ display: 'flex', gap: 8 }}>
        {phone ? (
          <button type="button" disabled={busy} onClick={() => void save('')} style={{ ...secondaryButton, flex: 1 }}>Remove</button>
        ) : null}
        <button type="submit" disabled={busy || !value.trim()} style={{ ...primaryButton(busy, !value.trim()), flex: 1 }}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
    </form>
  );
}

// The address the account signs in with (account menu → Settings → Email). The new address gets a
// 6-digit code (entered in six boxes, like sign-up); nothing changes until that code is entered.
export function EmailForm<T extends SessionLike>({ email, verified = true, onSession, onDone }: { email: string; verified?: boolean; onSession: (payload: T) => void; onDone?: () => void }) {
  const [newEmail, setNewEmail] = useState('');
  // "Is this right?" pop-up before the code goes out.
  const [confirming, setConfirming] = useState(false);
  const [code, setCode] = useState('');
  const [pending, setPending] = useState<string | null>(null);
  const [changedTo, setChangedTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Picks up a code already on its way (screen closed after sending).
  useEffect(() => {
    let live = true;
    fetch('/api/account/email', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { pending?: string | null } | null) => { if (live && data?.pending) setPending(data.pending); })
      .catch(() => {});
    return () => { live = false; };
  }, []);

  const run = async (body: Record<string, unknown>, after: (payload: Record<string, unknown>) => void) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      after(await postJson<Record<string, unknown>>('/api/account/email', body));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const sendCode = (address = newEmail) =>
    run({ newEmail: address }, (payload) => {
      setConfirming(false);
      setPending(typeof payload.pending === 'string' ? payload.pending : address.trim().toLowerCase());
      setCode('');
      setNotice('');
    });

  const confirmCode = (value: string) =>
    run({ code: value }, (payload) => {
      onSession(payload as unknown as T);
      setChangedTo(pending);
      setPending(null);
      setNewEmail('');
      setCode('');
    });

  const fieldLabel: CSSProperties = { fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#627280', marginBottom: 6 };
  const iconTile = (bg: string, icon: ReactNode) => (
    <div style={{ width: 52, height: 52, borderRadius: 16, background: bg, display: 'grid', placeItems: 'center', boxShadow: '0 10px 22px rgba(23,59,99,0.22)', margin: '0 auto' }}>{icon}</div>
  );
  const linkButton: CSSProperties = { background: 'none', border: 'none', padding: 0, color: '#2f5f96', fontWeight: 800, fontSize: 13, cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 };

  // Done: the new address is the sign-in email now.
  if (changedTo) {
    return (
      <div style={{ display: 'grid', gap: 10, textAlign: 'center', padding: '6px 0 2px' }}>
        {iconTile('linear-gradient(135deg, #22a565 0%, #15803d 100%)', <Check size={26} color="#fff" strokeWidth={3} />)}
        <div style={{ marginTop: 4, fontSize: 18, fontWeight: 900, color: '#0f1720' }}>Email updated</div>
        <div style={{ fontSize: 13.5, color: '#5b6b79', lineHeight: 1.5 }}>
          From now on, sign in with
          <div style={{ marginTop: 2, fontWeight: 800, color: '#0f1720', overflowWrap: 'anywhere' }}>{changedTo}</div>
          Your password stays the same. We let your old address know about the change.
        </div>
        {onDone ? <button type="button" onClick={onDone} style={{ ...primaryButton(false), marginTop: 4 }}>Done</button> : null}
      </div>
    );
  }

  // Step 2: the code from the new inbox.
  if (pending) {
    return (
      <form onSubmit={(event) => { event.preventDefault(); if (code.length === 6) void confirmCode(code); }} style={{ display: 'grid', gap: 0, textAlign: 'center' }}>
        {iconTile('linear-gradient(135deg, #173b63 0%, #2f5f96 100%)', <Mail size={24} color="#fff" />)}
        <div style={{ marginTop: 12, fontSize: 18, fontWeight: 900, color: '#0f1720' }}>Check your email</div>
        <div style={{ marginTop: 4, fontSize: 13.5, color: '#5b6b79', lineHeight: 1.5 }}>
          Enter the 6-digit code we sent to
          <div style={{ marginTop: 2, fontWeight: 800, color: '#0f1720', overflowWrap: 'anywhere' }}>{pending}</div>
        </div>
        <div style={{ marginTop: 16 }}>
          <CodeBoxes
            id="email-change-code"
            size="compact"
            value={code}
            error={!!error}
            disabled={busy}
            onChange={(next) => { setCode(next); setError(''); if (next.length === 6 && !busy) void confirmCode(next); }}
          />
        </div>
        <div style={{ minHeight: 20, marginTop: 10, fontSize: 13, fontWeight: 600, color: error ? '#c0392b' : '#1f7a4a' }}>{busy ? 'Checking…' : error || notice}</div>
        <button type="submit" disabled={busy || code.length !== 6} style={{ ...primaryButton(busy, code.length !== 6), marginTop: 4 }}>{busy ? 'Checking…' : 'Confirm new email'}</button>
        <div style={{ marginTop: 10, fontSize: 12, color: '#7a8a97', lineHeight: 1.45 }}>Your sign-in email doesn&apos;t change until you enter the code. It expires in 30 minutes.</div>
        <div style={{ marginTop: 12, display: 'flex', justifyContent: 'center', gap: 18, flexWrap: 'wrap', fontSize: 13, color: '#5b6b79' }}>
          <button type="button" disabled={busy} onClick={() => void sendCode(pending).then(() => setNotice('New code sent.'))} style={linkButton}>Resend code</button>
          <button type="button" disabled={busy} onClick={() => void run({ cancel: true }, () => { setPending(null); setCode(''); })} style={linkButton}>Use a different email</button>
        </div>
      </form>
    );
  }

  // Step 1: the new address.
  const typed = newEmail.trim().toLowerCase();
  const ready = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(typed);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setError('');
        if (typed === email.trim().toLowerCase()) { setError("That's already your email."); return; }
        setConfirming(true);
      }}
      style={{ display: 'grid', gap: 14 }}
    >
      <div>
        <div style={fieldLabel}>Current sign-in email</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, border: '1px solid #e4ebf2', borderRadius: 14, background: '#f6f9fc', padding: '11px 12px' }}>
          <Mail size={17} color="#627280" style={{ flexShrink: 0 }} />
          <span style={{ flex: 1, minWidth: 0, fontSize: 14.5, fontWeight: 700, color: '#0f1720', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{email}</span>
          {verified ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, flexShrink: 0, fontSize: 11, fontWeight: 800, color: '#15803d', background: '#e7f6ee', borderRadius: 999, padding: '3px 8px' }}>
              <Check size={12} strokeWidth={3} /> Verified
            </span>
          ) : null}
        </div>
      </div>
      <div>
        <div style={fieldLabel}>New email</div>
        <input value={newEmail} onChange={(event) => { setNewEmail(event.target.value); setError(''); }} placeholder="name@example.com" aria-label="New email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} style={{ ...inputStyle, fontSize: 16 }} />
        {error && !confirming ? <div style={{ marginTop: 6, fontSize: 13, fontWeight: 600, color: '#c0392b' }}>{error}</div> : null}
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12.5, color: '#5b6b79', lineHeight: 1.45 }}>
        <KeyRound size={15} color="#7a8a97" style={{ flexShrink: 0, marginTop: 1 }} />
        <span>We&apos;ll email a 6-digit code to the new address to confirm it. Your password stays the same.</span>
      </div>
      <button type="submit" disabled={busy || !ready} style={primaryButton(busy, !ready)}>Send code</button>
      {confirming ? (
        <ConfirmPopup
          title="Is this email right?"
          icon={<Mail size={20} />}
          message={
            <>
              We&apos;ll send a 6-digit code to:
              <div style={{ margin: '10px 0', fontSize: 17, fontWeight: 900, color: '#0f1720', wordBreak: 'break-all' }}>{typed}</div>
              Check the spelling: you&apos;ll sign in with this address once you enter the code.
            </>
          }
          confirmLabel="Yes, send code"
          busyLabel="Sending…"
          busy={busy}
          error={error}
          onConfirm={() => void sendCode()}
          onCancel={() => { setConfirming(false); setError(''); }}
        />
      ) : null}
    </form>
  );
}

function JoinForm<T extends SessionLike>({
  initialCode,
  leagueName,
  activeLeagueId,
  onSession,
  submitLabel = 'Join league',
}: {
  initialCode?: string;
  // From an invite link: the league's name, shown while the code is the invite's.
  leagueName?: string;
  activeLeagueId?: string | null;
  onSession: (payload: T) => void;
  submitLabel?: string;
}) {
  const [code, setCode] = useState(initialCode ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Already in the league with this code: say so, and offer to switch to it.
  const [already, setAlready] = useState<{ id: string; name: string } | null>(null);
  const invitedName = leagueName && initialCode && code.trim() === initialCode ? leagueName : '';

  const switchTo = async (leagueId: string) => {
    setBusy(true);
    setError('');
    try {
      onSession(await postJson<T>('/api/leagues/switch', { leagueId }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to switch leagues.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setError('');
        setAlready(null);
        try {
          const res = await fetch('/api/pool/join', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ joinCode: code }) });
          const payload = (await res.json().catch(() => ({}))) as T & { alreadyMember?: boolean; leagueId?: string; leagueName?: string };
          if (res.status === 409 && payload.alreadyMember && payload.leagueId) {
            setAlready({ id: payload.leagueId, name: payload.leagueName ?? 'this league' });
            return;
          }
          if (!res.ok) throw new Error(payload.error ?? 'Unable to join.');
          onSession(payload);
          setCode('');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Unable to join.');
        } finally {
          setBusy(false);
        }
      }}
      style={{ display: 'grid', gap: 10 }}
    >
      {invitedName ? (
        <div style={{ fontSize: 14, color: '#33414d', lineHeight: 1.4 }}>
          You&apos;re invited to <b>{invitedName}</b>. Tap <b>{submitLabel}</b> to join.
        </div>
      ) : null}
      <input
        value={code}
        onChange={(event) => { setCode(event.target.value.toUpperCase()); setAlready(null); }}
        placeholder="League code"
        autoCapitalize="characters"
        autoComplete="off"
        style={{ ...inputStyle, letterSpacing: '0.12em', fontWeight: 800 }}
      />
      {already ? (
        <div style={{ border: '1px solid #cfe0f2', background: '#eef5fc', borderRadius: 12, padding: '10px 12px', display: 'grid', gap: 8, fontSize: 14, color: '#173b63', lineHeight: 1.4 }}>
          <div><b>You&apos;re already in {already.name}.</b>{already.id === activeLeagueId ? ' It\'s the league you\'re viewing now.' : ''}</div>
          {already.id !== activeLeagueId ? (
            <button type="button" disabled={busy} onClick={() => void switchTo(already.id)} style={primaryButton(busy)}>
              {busy ? 'Switching…' : `Go to ${already.name}`}
            </button>
          ) : null}
        </div>
      ) : null}
      {error ? <div style={{ fontSize: 13, color: '#a61b1b' }}>{error}</div> : null}
      {already ? null : (
        <button type="submit" disabled={busy || !code.trim()} style={primaryButton(busy, !code.trim())}>
          {busy ? 'Joining…' : submitLabel}
        </button>
      )}
    </form>
  );
}

function CreateForm<T extends SessionLike>({ onSession }: { onSession: (payload: T) => void }) {
  const [name, setName] = useState('');
  const [venmo, setVenmo] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
          onSession(await postJson<T>('/api/leagues', { name, venmoEnabled: venmo !== false }));
          setName('');
          setVenmo(null);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Unable to create the league.');
        } finally {
          setBusy(false);
        }
      }}
      style={{ display: 'grid', gap: 10 }}
    >
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="League name"
        maxLength={60}
        style={inputStyle}
      />
      <div style={{ display: 'grid', gap: 8, textAlign: 'left' }}>
        <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f1720' }}>How will members pay entry fees?</div>
        {([
          { on: true, title: 'Venmo', sub: 'Members pay in one tap after picks, you pay winners in a few taps, and payments are tracked for you.' },
          { on: false, title: 'Another way', sub: 'Cash, Zelle, whatever you like. You mark who has paid.' },
        ] as const).map((opt) => {
          const picked = venmo === opt.on;
          return (
            <button
              key={opt.title}
              type="button"
              onClick={() => setVenmo(opt.on)}
              style={{ display: 'flex', alignItems: 'flex-start', gap: 10, textAlign: 'left', padding: '10px 12px', borderRadius: 12, cursor: 'pointer', border: picked ? `2px solid ${opt.on ? '#008CFF' : navy}` : '1px solid #d7e0e8', background: picked ? (opt.on ? '#eef7ff' : '#f2f6fb') : '#fff', margin: picked ? 0 : '1px' }}
            >
              <span style={{ width: 18, height: 18, borderRadius: 999, flexShrink: 0, marginTop: 1, border: picked ? `5px solid ${opt.on ? '#008CFF' : navy}` : '1.5px solid #aab7c4', background: '#fff' }} />
              <span>
                <span style={{ display: 'block', fontSize: 14, fontWeight: 800, color: '#0f1720' }}>{opt.on ? <>Use <VenmoMark tone="blue" height="0.8em" /></> : opt.title}</span>
                <span style={{ display: 'block', fontSize: 12, color: '#5b6b79', lineHeight: 1.4, marginTop: 2 }}>{opt.sub}</span>
              </span>
            </button>
          );
        })}
        <div style={{ fontSize: 11.5, color: '#627280' }}>You can change this any time in Commish → Entry Fees.</div>
      </div>
      {error ? <div style={{ fontSize: 13, color: '#a61b1b' }}>{error}</div> : null}
      <button type="submit" disabled={busy || name.trim().length < 3 || venmo === null} style={primaryButton(busy, name.trim().length < 3 || venmo === null)}>
        {busy ? 'Creating…' : 'Create league'}
      </button>
    </form>
  );
}

// The text "Share invite" / "Copy invite link" sends: everything a friend needs, one item per line.
// The link carries the code (?join=), so on the website it opens straight to joining; the code line
// stays for anyone who installs the app from the store first.
export function inviteTextFor(joinCode: string, leagueName: string) {
  return ['Golf Majors Pool', inviteLinkFor(joinCode, leagueName), `League Code: ${joinCode}`, `League Name: ${leagueName}`].join('\n');
}

// For the phone's share sheet: the link goes in `url` (not inside the text) so the sheet shows the
// site's name and GMP icon at the top instead of a generic text icon; Messages turns it into a link card.
export function inviteShareFor(joinCode: string, leagueName: string): ShareData {
  return {
    title: 'Golf Majors Pool',
    text: ['Golf Majors Pool', `League Code: ${joinCode}`, `League Name: ${leagueName}`].join('\n'),
    url: inviteLinkFor(joinCode, leagueName),
  };
}

// The invite link: on an iPhone with the app it opens the app (Universal Links), else the App Store;
// anywhere else the website. Then sign in, and Join opens with the code filled in (app/app-links.tsx).
export function inviteLinkFor(joinCode: string, leagueName: string) {
  return `${DOWNLOAD_LINK}?join=${encodeURIComponent(joinCode)}&league=${encodeURIComponent(leagueName)}`;
}

// A random league code: 6 characters, leaving out ones that are easy to misread (0/O, 1/I/L).
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function randomCode() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
}

function InviteBox<T extends SessionLike>({ joinCode, leagueName, onSession }: { joinCode: string; leagueName: string; onSession: (payload: T) => void }) {
  const [copied, setCopied] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [newDone, setNewDone] = useState(false);
  // The "New code is live" note goes away after 5 seconds.
  useEffect(() => {
    if (!newDone) return;
    const timer = window.setTimeout(() => setNewDone(false), 5000);
    return () => window.clearTimeout(timer);
  }, [newDone]);
  // Phones (and the app) get the share sheet: Messages, WhatsApp, email… Elsewhere it copies.
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  const copy = async () => {
    if (canShare) {
      try {
        await navigator.share(inviteShareFor(joinCode, leagueName));
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return; // they closed the sheet
      }
    }
    try {
      await navigator.clipboard.writeText(inviteTextFor(joinCode, leagueName));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked; the code stays visible to copy by hand.
    }
  };

  return (
    <div style={{ border: '1px solid #e4ebf2', borderRadius: 16, padding: 12, background: '#f7f9fc', display: 'grid', gap: 9 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ fontSize: 11, textTransform: 'uppercase', fontWeight: 800, letterSpacing: '0.04em', color: '#5b6b79' }}>League code</div>
        <div style={{ fontSize: 18, fontWeight: 900, letterSpacing: '0.14em', color: '#0f1720' }}>{joinCode}</div>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" onClick={() => void copy()} style={{ ...primaryButton(false), flex: 1.4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '9px 12px', whiteSpace: 'nowrap' }}>
          {copied ? <Check size={16} /> : canShare ? <Share size={16} /> : <Copy size={16} />}
          {copied ? 'Invite copied' : canShare ? 'Share invite' : 'Copy invite link'}
        </button>
        <button
          type="button"
          onClick={() => { setNewOpen((v) => !v); setNewDone(false); }}
          style={{ ...secondaryButton, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '9px 12px', whiteSpace: 'nowrap', ...(newOpen ? { borderColor: navy, color: navy, background: '#eef4fb' } : {}) }}
        >
          <RefreshCw size={15} /> New code
        </button>
      </div>
      {newDone ? (
        <div style={{ fontSize: 12, fontWeight: 700, color: '#1f8d4e', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>New code is live. Old link no longer works.</div>
      ) : null}
      {newOpen ? (
        <NewCodeCard<T>
          currentCode={joinCode}
          onSession={onSession}
          onCancel={() => setNewOpen(false)}
          onSaved={() => { setNewOpen(false); setNewDone(true); }}
        />
      ) : null}
    </div>
  );
}

// "New code": a random one or one the commissioner types. Nothing changes until "Save code": the
// Random tab starts on the current code, and only "Shuffle" puts a new one up. The old code keeps
// working until it's saved. The server checks that no other league has it.
function NewCodeCard<T extends SessionLike>({ currentCode, onSession, onCancel, onSaved }: {
  currentCode: string;
  onSession: (payload: T) => void;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [mode, setMode] = useState<'random' | 'custom'>('random');
  const [random, setRandom] = useState(currentCode);
  // "Save code" on the code they already have: nothing to change, so say how.
  const [sameOpen, setSameOpen] = useState(false);
  const [custom, setCustom] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const customOk = /^[A-Z0-9]{6,12}$/.test(custom);
  const code = mode === 'random' ? random : custom;
  const canSave = !busy && (mode === 'random' || customOk);

  const save = async () => {
    if (code === currentCode.toUpperCase()) {
      setSameOpen(true);
      return;
    }
    setBusy(true);
    setError('');
    try {
      onSession(await postJson<T>('/api/commissioner/join-code', { code }));
      onSaved();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to change the code.';
      // A random code someone else already has: just offer another.
      if (mode === 'random' && /taken/i.test(message)) {
        setRandom(randomCode());
        setError('That one was taken, so here’s another. Tap Save code again.');
      } else {
        setError(message);
      }
    } finally {
      setBusy(false);
    }
  };

  const tab = (value: 'random' | 'custom', label: string, icon: ReactNode) => (
    <button
      type="button"
      onClick={() => { setMode(value); setError(''); }}
      style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 10px', borderRadius: 10, border: 'none', cursor: 'pointer',
        fontSize: 13.5, fontWeight: 800,
        background: mode === value ? '#fff' : 'transparent',
        color: mode === value ? navy : '#6b7b88',
        boxShadow: mode === value ? '0 1px 4px rgba(15,23,32,0.12)' : 'none',
      }}
    >
      {icon}{label}
    </button>
  );

  return (
    <div style={{ display: 'grid', gap: 12, background: '#fff', border: '1px solid #dbe5ef', borderRadius: 14, padding: 12, boxShadow: '0 6px 18px rgba(23,59,99,0.08)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ width: 30, height: 30, borderRadius: 9, flexShrink: 0, display: 'grid', placeItems: 'center', background: '#eef4fb', color: navy }}>
          <KeyRound size={16} />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14.5, fontWeight: 900, color: '#0f1720' }}>Change league code</div>
          <div style={{ fontSize: 11.5, color: '#627280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Random, or pick your own</div>
        </div>
        <button type="button" aria-label="Close" onClick={onCancel} style={{ width: 28, height: 28, flexShrink: 0, borderRadius: '50%', border: '1px solid #e4ebf2', background: '#f7f9fc', color: '#5b6b79', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
          <X size={14} />
        </button>
      </div>

      <div style={{ display: 'flex', gap: 4, padding: 4, borderRadius: 13, background: '#eef2f6' }}>
        {tab('random', 'Random', <Shuffle size={14} />)}
        {tab('custom', 'Custom', <Pencil size={14} />)}
      </div>

      {mode === 'random' ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, border: '1.5px dashed #c9d6e3', borderRadius: 12, padding: '10px 10px 10px 14px', background: '#f7f9fc' }}>
          <div style={{ flex: 1, minWidth: 0, fontSize: 22, fontWeight: 900, letterSpacing: '0.18em', color: '#0f1720', fontVariantNumeric: 'tabular-nums' }}>{random}</div>
          <button
            type="button"
            disabled={busy}
            onClick={() => { setRandom(randomCode()); setError(''); }}
            style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 6, border: '1px solid #d7e0e8', background: '#fff', borderRadius: 999, padding: '7px 12px', fontSize: 13, fontWeight: 800, color: navy, cursor: 'pointer' }}
          >
            <Shuffle size={14} /> Shuffle
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 6 }}>
          <div style={{ position: 'relative' }}>
            <input
              value={custom}
              onChange={(event) => { setCustom(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)); setError(''); }}
              placeholder="e.g. BIRDIES"
              aria-label="Your league code"
              autoCapitalize="characters"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              autoFocus
              style={{ ...inputStyle, fontSize: custom ? 20 : 16, fontWeight: custom ? 900 : 500, letterSpacing: custom ? '0.16em' : 'normal', paddingRight: 56 }}
            />
            <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 12, fontWeight: 700, color: customOk ? '#1f8d4e' : '#9aa9b6' }}>{custom.length}/12</span>
          </div>
          <div style={{ fontSize: 12, color: custom && !customOk ? '#a06000' : '#7a8a99' }}>
            {custom && custom.length < 6 ? 'At least 6 characters' : '6 to 12 letters or numbers'}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: '#8a5300', background: '#fff6e8', borderRadius: 10, padding: '8px 10px', lineHeight: 1.4 }}>
        <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>Once you save, <b>{currentCode}</b> and invites already sent stop working. Current members aren&apos;t affected.</span>
      </div>

      {error ? <div style={{ fontSize: 13, color: '#a61b1b', lineHeight: 1.4 }}>{error}</div> : null}

      {sameOpen ? (
        <ConfirmPopup
          title="That's your current code"
          icon={<KeyRound size={18} />}
          message={
            mode === 'random'
              ? <><b>{currentCode}</b> is already your league code, so there&apos;s nothing to save. To change it, tap <b>Shuffle</b> for a new code, then <b>Save code</b>.</>
              : <><b>{currentCode}</b> is already your league code, so there&apos;s nothing to save. Type a different code, or tap <b>Random</b> and then <b>Shuffle</b>.</>
          }
          confirmLabel="OK"
          hideCancel
          onCancel={() => setSameOpen(false)}
          onConfirm={() => setSameOpen(false)}
        />
      ) : null}

      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" onClick={onCancel} style={{ ...secondaryButton, flex: 1, padding: '10px 12px' }}>
          Cancel
        </button>
        <button type="button" disabled={!canSave} onClick={() => void save()} style={{ ...primaryButton(busy, !canSave), flex: 1, padding: '10px 12px' }}>
          {busy ? 'Saving…' : 'Save code'}
        </button>
      </div>
    </div>
  );
}

// The current league's plan (commissioners of paid leagues): size, members used, season paid.
function PlanBox({
  plan,
  onOpenPaywall,
}: {
  plan: { id: string; name: string; memberLimit: number | null; memberCount: number; paidSeason: number | null; seasonExpired: boolean };
  onOpenPaywall: (mode: PaywallMode) => void;
}) {
  const tier = tierForLimit(plan.memberLimit);
  const full = plan.memberLimit !== null && plan.memberCount >= plan.memberLimit;
  return (
    <div>
      <div style={sectionLabel}>This league&apos;s plan</div>
      <div style={{ border: `1px solid ${plan.seasonExpired ? '#e7a3a3' : '#e4ebf2'}`, borderRadius: 16, padding: '10px 12px', background: plan.seasonExpired ? '#fbf1f1' : '#f7f9fc', display: 'grid', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14.5, fontWeight: 800, color: '#0f1720' }}>
              {plan.memberLimit ? `Up to ${plan.memberLimit} members` : 'No member limit'} · {plan.memberCount} joined
            </div>
            <div style={{ marginTop: 1, fontSize: 12.5, color: plan.seasonExpired ? '#a61b1b' : '#5b6b79' }}>
              {plan.seasonExpired
                ? `Season pass expired${plan.paidSeason ? ` (was ${plan.paidSeason})` : ''}. Members can't join or make picks until it's renewed.`
                : `Paid for the ${plan.paidSeason} season.${full ? ' The league is full.' : ''}`}
            </div>
          </div>
          {!plan.seasonExpired && tier && tier < 100 ? (
            <button type="button" onClick={() => onOpenPaywall({ kind: 'upgrade', leagueId: plan.id, leagueName: plan.name, currentTier: tier as LeagueTier, memberCount: plan.memberCount })} style={{ ...(full ? primaryButton(false) : secondaryButton), flexShrink: 0, padding: '8px 12px', fontSize: 13 }}>
              Upgrade
            </button>
          ) : null}
        </div>
        {plan.seasonExpired ? (
          <button type="button" onClick={() => onOpenPaywall({ kind: 'renew', leagueId: plan.id, leagueName: plan.name, memberCount: plan.memberCount })} style={primaryButton(false)}>
            Renew for this season
          </button>
        ) : null}
      </div>
    </div>
  );
}

// Signed in, but not in any league yet.
export function LeagueGate<T extends SessionLike>({
  displayName,
  canCreateLeague,
  initialJoinCode,
  initialJoinName,
  onSession,
  onSignOut,
  onOpenPaywall,
}: {
  displayName: string;
  canCreateLeague: boolean;
  initialJoinCode?: string;
  initialJoinName?: string;
  onSession: (payload: T) => void;
  onSignOut: () => void;
  onOpenPaywall: (mode: PaywallMode) => void;
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const firstName = displayName.trim().split(/\s+/)[0] || displayName;
  return (
    <section className="lg">
      <style>{GATE_CSS}</style>
      <div className="lg-hero">
        <div className="lg-kicker"><span><Check size={12} strokeWidth={3.5} /></span>Account ready · last step</div>
        <h1>You&apos;re in, {firstName}.</h1>
        <p>Now get into a league. Join your group with their code, or start your own and run it. You can be in more than one.</p>
      </div>

      <div className="lg-cards">
        <div className="lg-card">
          <div className="lg-card-top">
            <span className="lg-icon lg-icon-sky"><Users size={22} /></span>
            <span className="lg-tag">Free</span>
          </div>
          <h2>Join a league</h2>
          <p className="lg-desc">Got a code or an invite link from your commissioner? Enter the 6-character code.</p>
          <div className="lg-join">
            <JoinForm<T> key={initialJoinCode} initialCode={initialJoinCode} leagueName={initialJoinName} onSession={onSession} />
          </div>
        </div>

        <div className="lg-card lg-card-dark">
          <div className="lg-card-top">
            <span className="lg-icon lg-icon-gold"><Trophy size={22} /></span>
            <span className="lg-tag lg-tag-dark">You&apos;re the commissioner</span>
          </div>
          <h2>Start a league</h2>
          <p className="lg-desc">You set the entry fee and invite your group. The app does the scoring, payouts and reminders.</p>
          <ul className="lg-points">
            <li><Check size={14} strokeWidth={3} /> One season pass, from $9.99</li>
            <li><Check size={14} strokeWidth={3} /> Paid back to you from the pots</li>
            <li><Check size={14} strokeWidth={3} /> Free for every member</li>
          </ul>
          {canCreateLeague && createOpen ? (
            <div className="lg-create"><CreateForm<T> onSession={onSession} /></div>
          ) : (
            <button type="button" className="lg-start" onClick={() => (canCreateLeague ? setCreateOpen(true) : onOpenPaywall({ kind: 'create' }))}>
              Set up my league <ChevronRight size={18} strokeWidth={3} />
            </button>
          )}
        </div>
      </div>

      <button type="button" onClick={onSignOut} className="lg-out">
        <span><LogOut size={15} /></span>Sign out
      </button>
    </section>
  );
}

// The "You're in" screen's look: a navy band with the greeting and two cards lifted over it.
const GATE_CSS = `
.lg{margin:22px auto 0;width:min(940px,100%);font-family:Inter,system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased}
.lg *{box-sizing:border-box}
.lg-hero{border-radius:28px;padding:40px 36px 112px;color:#fff;text-align:center;background:linear-gradient(90deg,#3db5ea,#9be0ff 50%,#3db5ea) top/100% 4px no-repeat,radial-gradient(600px 300px at 90% -10%,rgba(155,224,255,.30),rgba(155,224,255,0) 60%),radial-gradient(500px 260px at 0% 110%,rgba(61,181,234,.18),rgba(61,181,234,0) 60%),linear-gradient(160deg,#1f5a96 0%,#164a7e 50%,#113d6a 100%);border:1px solid rgba(155,224,255,.35);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 24px 60px rgba(17,61,106,.30)}
.lg-kicker{display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#8fd3f5;background:rgba(61,181,234,.12);border:1px solid rgba(61,181,234,.35);border-radius:999px;padding:6px 14px 6px 6px}
.lg-kicker span{width:20px;height:20px;border-radius:50%;background:#3db5ea;color:#0a2540;display:grid;place-items:center}
.lg-hero h1{margin:16px 0 0;font-size:44px;line-height:1.05;font-weight:900;letter-spacing:-.035em}
.lg-hero p{margin:12px auto 0;max-width:560px;font-size:16.5px;line-height:1.55;color:#c3d6e8}
.lg-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:18px;margin:-80px 24px 0;position:relative}
.lg-card{display:flex;flex-direction:column;background:#fff;border-radius:26px;padding:26px;border:1px solid #e3e9f0;box-shadow:0 30px 70px rgba(10,37,64,.16)}
.lg-card-top{display:flex;align-items:center;justify-content:space-between;gap:10px}
.lg-icon{width:52px;height:52px;border-radius:16px;display:grid;place-items:center}
.lg-icon-sky{background:linear-gradient(135deg,#3db5ea,#1d8fcf);color:#fff;box-shadow:0 10px 22px rgba(29,143,207,.32)}
.lg-icon-gold{background:linear-gradient(135deg,#f2c46b,#d9a441);color:#0a2540;box-shadow:0 10px 22px rgba(217,164,65,.35)}
.lg-tag{font-size:11.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#0a6b37;background:#e3f5ea;border-radius:999px;padding:5px 11px}
.lg-tag-dark{color:#ffe2a8;background:rgba(217,164,65,.16);border:1px solid rgba(217,164,65,.4)}
.lg-card h2{margin:20px 0 0;font-size:26px;font-weight:900;letter-spacing:-.02em;color:#0b1b2e}
.lg-desc{margin:8px 0 18px;font-size:15px;line-height:1.55;color:#5b6b7c}
.lg-join{margin-top:auto}
.lg-join input{min-height:58px!important;border-radius:16px!important;border:1.5px solid #d7e0e8!important;background:#f7fafc!important;font-size:20px!important;letter-spacing:.3em!important;text-align:center;font-weight:900!important;color:#0a2540!important}
.lg-join input::placeholder{letter-spacing:.05em;font-weight:700;font-size:16px}
.lg-join input:focus{outline:none;border-color:#3db5ea!important;background:#fff!important;box-shadow:0 0 0 5px rgba(61,181,234,.16)}
.lg-join button[type=submit],.lg-create button[type=submit]{min-height:54px!important;border-radius:16px!important;font-size:16px!important}
.lg-card-dark{background:radial-gradient(420px 220px at 100% 0%,rgba(217,164,65,.18),transparent 60%),linear-gradient(165deg,#0d2f52 0%,#0a2540 100%);border:1.5px solid rgba(80,196,244,.45);color:#fff;box-shadow:0 30px 70px rgba(9,34,51,.35)}
.lg-card-dark h2{color:#fff}
.lg-card-dark .lg-desc{color:#c3d6e8}
.lg-points{list-style:none;margin:0 0 22px;padding:0;display:grid;gap:10px}
.lg-points li{display:flex;align-items:center;gap:10px;font-size:14.5px;font-weight:700;color:#e6eef6}
.lg-points svg{color:#3db5ea}
.lg-start{margin-top:auto;min-height:56px;display:flex;align-items:center;justify-content:center;gap:8px;border:none;border-radius:16px;background:#3db5ea;color:#0a2540;font-size:16.5px;font-weight:900;cursor:pointer;font-family:inherit;box-shadow:0 14px 30px rgba(61,181,234,.3);transition:transform .15s}
.lg-start:hover{transform:translateY(-1px)}
.lg-create{background:#fff;border-radius:18px;padding:14px;color:#0b1b2e}
.lg-out{display:flex;align-items:center;gap:10px;margin:24px auto 0;border:1px solid #cfdbe7;border-radius:999px;padding:7px 22px 7px 7px;background:linear-gradient(180deg,#ffffff 0%,#f1f6fb 100%);color:#173b63;font-size:15px;font-weight:900;cursor:pointer;font-family:inherit;box-shadow:0 8px 20px rgba(23,59,99,.14),inset 0 1px 0 #fff}
.lg-out span{width:32px;height:32px;border-radius:999px;background:linear-gradient(135deg,#173b63 0%,#2f5f96 100%);color:#fff;display:grid;place-items:center;flex-shrink:0}
@media (max-width:760px){
  .lg{margin-top:14px}
  .lg-hero{border-radius:24px;padding:28px 20px 96px}
  .lg-hero h1{font-size:32px}
  .lg-hero p{font-size:15px}
  .lg-cards{margin:-72px 10px 0;gap:14px}
  .lg-card{padding:22px 20px;border-radius:24px}
  .lg-card h2{font-size:23px}
}
/* Greeting sits on the page itself (no box), so only the logo header is a navy block above the cards. */
.lg-hero{background:none;border:none;box-shadow:none;color:#0a2540;padding:30px 24px 28px}
.lg-kicker{color:#0a6b37;background:#e6f6ec;border-color:#bfe6cc}
.lg-kicker span{background:#16a34a;color:#fff}
.lg-hero p{color:#4a5a6b}
.lg-cards{margin:0 24px}
@media (max-width:760px){
  .lg-hero{padding:22px 12px 22px}
  .lg-cards{margin:0 10px}
}
`;

// The "Leagues" panel, shown in a modal from the account menu or the Commissioner Hub.
export function LeagueModal<T extends SessionLike>({
  open,
  onClose,
  leagues,
  activeLeagueId,
  activeJoinCode,
  isCommissioner,
  canCreateLeague,
  initialJoinCode,
  initialJoinName,
  onSession,
  activePlan,
  onOpenPaywall,
  onSignedOut,
  onBackToAccount,
}: {
  open: boolean;
  onClose: () => void;
  // Opened from the account menu: a "‹ Account" link goes back to it.
  onBackToAccount?: () => void;
  leagues: LeagueSummary[];
  activeLeagueId: string | null;
  activeJoinCode: string | null;
  isCommissioner: boolean;
  canCreateLeague: boolean;
  initialJoinCode?: string;
  initialJoinName?: string;
  onSession: (payload: T) => void;
  // The league being viewed: its plan, for the commissioner's upgrade / renew options.
  activePlan: {
    id: string;
    name: string;
    plan: string;
    memberLimit: number | null;
    memberCount: number;
    paidSeason: number | null;
    seasonExpired: boolean;
  } | null;
  onOpenPaywall: (mode: PaywallMode) => void;
  // Deleting the league together with your own account signed you out.
  onSignedOut?: () => void;
}) {
  const [switching, setSwitching] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaveBusy, setLeaveBusy] = useState(false);
  const [leaveError, setLeaveError] = useState('');
  // The commissioner's "Delete league" (asks in a pop-up first).
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  // Asked in the Delete League pop-up: delete your own account with it (not in the admin's view).
  const [deleteAccountToo, setDeleteAccountToo] = useState(false);
  // Join / Create open only when tapped (an invite link opens Join).
  const [openRow, setOpenRow] = useState<'join' | 'create' | null>(initialJoinCode ? 'join' : null);
  // An invite link that comes in while the app is open (the panel stays mounted) opens Join too.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- follows a new invite link
    if (open && initialJoinCode) setOpenRow('join');
  }, [open, initialJoinCode]);

  // With nothing opened, the whole panel fits on one screen: it's laid out compactly, and on a
  // short screen it's shrunk to fit (down to FIT_MIN; below that it scrolls). An opened form
  // (Join, Create, Mobile number) shows full size and scrolls.
  const panelRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, width: 440, room: 0, natural: 0 });
  useLayoutEffect(() => {
    if (!open) return;
    const measure = () => {
      const panel = panelRef.current;
      const roomEl = roomRef.current;
      if (!panel || !roomEl) return;
      const room = roomEl.offsetHeight;
      // Laid out at least LAYOUT_MIN wide (narrower squeezes the buttons), then shrunk to the screen.
      const space = window.innerWidth - 32;
      const width = Math.max(LAYOUT_MIN, Math.min(440, space));
      const widthScale = Math.min(1, space / width);
      const natural = panel.scrollHeight;
      const heightScale = openRow === null && natural * widthScale > room ? Math.max(FIT_MIN, room / natural) : 1;
      const scale = Math.min(widthScale, heightScale);
      setFit((f) => (f.scale === scale && f.width === width && f.room === room && f.natural === natural ? f : { scale, width, room, natural }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (panelRef.current?.firstElementChild) observer.observe(panelRef.current.firstElementChild);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [open, openRow, leagues.length]);

  if (!open) return null;

  const activeLeague = leagues.find((league) => league.id === activeLeagueId) ?? null;

  const handleSession = (payload: T) => {
    onSession(payload);
    onClose();
  };

  const { scale } = fit;
  // The panel is laid out at full size and drawn scaled; the box around it takes the scaled size.
  const panelMax = fit.room ? fit.room / scale : undefined;
  const shownHeight = fit.room ? Math.min(fit.natural || fit.room, fit.room / scale) * scale : undefined;
  const canDelete = !!activeLeague && isCommissioner && activePlan?.id === activeLeague.id && activeLeague.id !== ORIGINAL_LEAGUE_ID;
  const canLeave = !!activeLeague && !isCommissioner;

  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(9,20,34,0.62)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', zIndex: 950, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      {/* The room the panel has (the screen less margins and the phone's safe areas). */}
      <div ref={roomRef} aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, width: 1, height: 'calc(100svh - 32px - var(--safe-y))', visibility: 'hidden', pointerEvents: 'none' }} />
      <div style={{ width: fit.width * scale, height: shownHeight, flexShrink: 0, position: 'relative' }}>
      <div
        ref={panelRef}
        onClick={(event) => event.stopPropagation()}
        style={{ width: fit.width, maxHeight: panelMax ?? 'calc(100svh - 32px - var(--safe-y))', overflowY: 'auto', background: '#fff', borderRadius: 22, border: '1px solid rgba(23, 59, 99, 0.10)', boxShadow: '0 24px 60px rgba(9,34,51,0.32), 0 4px 14px rgba(9,34,51,0.10)', transform: scale === 1 ? undefined : `scale(${scale})`, transformOrigin: 'top left', boxSizing: 'border-box' }}
      >
       <div>
        <div style={{ position: 'relative', overflow: 'hidden', background: 'linear-gradient(135deg, #10294a 0%, #173b63 45%, #2f5f96 100%)', color: '#fff', padding: '12px 14px 12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ position: 'absolute', right: -40, top: -50, width: 150, height: 150, borderRadius: '50%', background: 'radial-gradient(circle, rgba(90,190,255,0.28) 0%, rgba(90,190,255,0) 70%)', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', width: 38, height: 38, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg, #5abeff 0%, #2f7fd0 100%)', border: '2px solid rgba(255,255,255,0.55)', boxShadow: '0 6px 16px rgba(0,0,0,0.25)' }}>
            <Layers size={18} />
          </div>
          <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 900, lineHeight: 1.15 }}>Leagues</div>
            <div style={{ marginTop: 2, fontSize: 12, color: 'rgba(255,255,255,0.72)' }}>Switch, join or invite</div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" style={{ position: 'relative', background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: 999, width: 30, height: 30, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: 12, display: 'grid', gap: 12 }}>
          {onBackToAccount ? <BackToAccount onClick={onBackToAccount} style={{ marginBottom: 2 }} /> : null}
          {leagues.length > 0 ? (
            <div>
              <div style={sectionLabel}>Your leagues</div>
              <div style={{ border: '1px solid #e4ebf2', borderRadius: 16, overflow: 'hidden' }}>
                {leagues.map((league, i) => {
                  const active = league.id === activeLeagueId;
                  return (
                    <button
                      key={league.id}
                      type="button"
                      disabled={active || switching !== null}
                      onClick={async () => {
                        setSwitching(league.id);
                        setError('');
                        try {
                          handleSession(await postJson<T>('/api/leagues/switch', { leagueId: league.id }));
                        } catch (err) {
                          setError(err instanceof Error ? err.message : 'Unable to switch leagues.');
                        } finally {
                          setSwitching(null);
                        }
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '8px 10px',
                        border: 'none',
                        borderTop: i ? '1px solid #eef2f6' : 'none',
                        background: active ? '#f4f8fc' : '#fff',
                        cursor: active ? 'default' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        font: 'inherit',
                      }}
                    >
                      <span style={{ width: 30, height: 30, borderRadius: 9, flexShrink: 0, display: 'grid', placeItems: 'center', background: active ? navy : '#edf3fa', color: active ? '#fff' : navy }}>
                        <Trophy size={16} />
                      </span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: 'block', fontSize: 14.5, fontWeight: 800, color: '#0f1720', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{league.name}</span>
                        <span style={{ display: 'block', fontSize: 12, color: '#5f6f7c', marginTop: 1 }}>
                          {league.adminView ? 'Admin view (not a member)' : league.role === 'commissioner' ? 'Commissioner' : 'Member'}
                        </span>
                      </span>
                      {active ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 800, color: '#1f6b40', background: '#e3f1e8', borderRadius: 999, padding: '3px 9px', flexShrink: 0 }}>
                          <Check size={13} /> Viewing
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, fontSize: 12.5, fontWeight: 800, color: '#2f5f96', flexShrink: 0 }}>
                          {switching === league.id ? 'Switching…' : <>Switch <ChevronRight size={15} color="#a3b1bf" /></>}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {error ? <div style={{ marginTop: 8, fontSize: 13, color: '#a61b1b' }}>{error}</div> : null}
            </div>
          ) : null}

          {isCommissioner && activePlan && activePlan.plan !== 'founder' ? (
            <PlanBox plan={activePlan} onOpenPaywall={(mode) => { onClose(); onOpenPaywall(mode); }} />
          ) : null}

          {isCommissioner && activeJoinCode ? (
            <div>
              <div style={sectionLabel}>Invite people to this league</div>
              <InviteBox<T> joinCode={activeJoinCode} leagueName={activePlan?.name ?? activeLeague?.name ?? ''} onSession={onSession} />
            </div>
          ) : null}

          {/* Join, Create and Mobile number sit side by side; the one tapped opens its form below. */}
          <div>
            <div style={sectionLabel}>More leagues</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
              {([
                { key: 'join', icon: <KeyRound size={17} />, title: 'Join a league', sub: 'Have a code?' },
                { key: 'create', icon: <Plus size={17} />, title: 'Create a league', sub: 'Start your own' },
              ] as const).map((tile) => {
                const on = openRow === tile.key;
                return (
                  <button
                    key={tile.key}
                    type="button"
                    aria-expanded={on}
                    onClick={() => {
                      if (tile.key === 'create' && !canCreateLeague) { onClose(); onOpenPaywall({ kind: 'create' }); return; }
                      setOpenRow((r) => (r === tile.key ? null : tile.key));
                    }}
                    style={{ border: on ? `1.5px solid ${navy}` : '1px solid #e4ebf2', borderRadius: 14, background: on ? '#f4f8fc' : '#fff', padding: '9px 6px 8px', cursor: 'pointer', display: 'grid', justifyItems: 'center', gap: 4, textAlign: 'center', font: 'inherit', minWidth: 0 }}
                  >
                    <span style={{ width: 30, height: 30, borderRadius: 9, background: '#edf3fa', color: navy, display: 'grid', placeItems: 'center' }}>{tile.icon}</span>
                    <span style={{ fontSize: 12.5, fontWeight: 800, color: '#0f1720', lineHeight: 1.2 }}>{tile.title}</span>
                    <span style={{ fontSize: 11, color: '#5f6f7c', lineHeight: 1.2, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tile.sub}</span>
                  </button>
                );
              })}
            </div>
            {openRow ? (
              <div style={{ marginTop: 8, border: `1.5px solid ${navy}`, borderRadius: 14, padding: 14, background: '#fff' }}>
                {openRow === 'join' ? <JoinForm<T> key={initialJoinCode} initialCode={initialJoinCode} leagueName={initialJoinName} activeLeagueId={activeLeagueId} onSession={handleSession} /> : null}
                {openRow === 'create' ? <CreateForm<T> onSession={handleSession} /> : null}
              </div>
            ) : null}
          </div>

          {/* Members can leave the league they're viewing (the commissioner hands the role over
              first); the commissioner, or the app admin, can delete it. Both ask in a pop-up. */}
          {canLeave || canDelete ? (
            <div style={{ borderTop: '1px solid #e2e8ef', paddingTop: 12 }}>
              <button
                type="button"
                onClick={() => {
                  if (canDelete) { setDeleteError(''); setDeleteAccountToo(false); setDeleteOpen(true); }
                  else { setLeaveError(''); setLeaveOpen(true); }
                }}
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, border: '1px solid #f1d0cc', borderRadius: 14, padding: '10px 14px', background: '#fef6f5', color: '#b42318', fontSize: 14.5, fontWeight: 800, cursor: 'pointer' }}
              >
                {canDelete ? <><Trash2 size={16} /> Delete league</> : <><LogOut size={16} /> Leave league</>}
              </button>
            </div>
          ) : null}
        </div>
       </div>
      </div>
      </div>

      {leaveOpen && activeLeague ? (
        <ConfirmPopup
          title={`Leave ${activeLeague.name}?`}
          icon={<LogOut size={18} />}
          message="Your picks in this league are removed. You can rejoin later with its code."
          confirmLabel="Leave league"
          busyLabel="Leaving…"
          busy={leaveBusy}
          danger
          error={leaveError}
          onCancel={() => setLeaveOpen(false)}
          onConfirm={async () => {
            setLeaveBusy(true);
            setLeaveError('');
            try {
              const payload = await postJson<T>('/api/leagues/leave', { leagueId: activeLeague.id });
              setLeaveOpen(false);
              handleSession(payload);
            } catch (err) {
              setLeaveError(err instanceof Error ? err.message : 'Unable to leave the league.');
            } finally {
              setLeaveBusy(false);
            }
          }}
        />
      ) : null}

      {deleteOpen && activeLeague && activePlan ? (
        <ConfirmPopup
          title="Delete this league?"
          icon={<Trash2 size={18} />}
          message={
            <div style={{ display: 'grid', gap: 12 }}>
              {/* The league you're viewing: the one that will be deleted. */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, border: '1px solid #e4ebf2', borderRadius: 14, background: '#f7f9fc', padding: '10px 12px' }}>
                <span style={{ width: 34, height: 34, borderRadius: 10, flexShrink: 0, display: 'grid', placeItems: 'center', background: navy, color: '#fff' }}>
                  <Trophy size={17} />
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 11, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#627280' }}>You&apos;re viewing</span>
                  <span style={{ display: 'block', fontSize: 15, fontWeight: 900, color: '#0f1720', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{activeLeague.name}</span>
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#5b6b79', flexShrink: 0 }}>
                  {activePlan.memberCount} member{activePlan.memberCount === 1 ? '' : 's'}
                </span>
              </div>
              <div>
                Are you sure you want to delete this league?{' '}
                {activePlan.memberCount > 1
                  ? <>It&apos;s deleted for all {activePlan.memberCount} members, with every pick, standing, payout and message in it. Members keep their accounts; they&apos;re signed out and told it was deleted the next time they sign in.</>
                  : <>Every pick, standing and payout in it is deleted.</>}
                {activePlan.paidSeason ? ' The season pass is not refunded.' : ''} <b style={{ color: '#0f1720' }}>This can&apos;t be undone.</b>
              </div>
            </div>
          }
          confirmLabel="Delete league"
          busyLabel="Deleting…"
          busy={deleteBusy}
          danger
          error={deleteError}
          // You can delete your own account in the same step (the admin's view of someone else's league can't).
          extra={activeLeague.adminView ? null : (
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13.5, fontWeight: 700, color: '#b42318', cursor: 'pointer', lineHeight: 1.4 }}>
              <input type="checkbox" checked={deleteAccountToo} disabled={deleteBusy} onChange={(event) => setDeleteAccountToo(event.target.checked)} style={{ marginTop: 2, width: 16, height: 16, flexShrink: 0 }} />
              <span>Also delete my account (you&apos;re signed out, and your email can be used for a new account)</span>
            </label>
          )}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={async () => {
            setDeleteBusy(true);
            setDeleteError('');
            try {
              const payload = await postJson<T & { signedOut?: boolean }>('/api/leagues/delete', {
                leagueId: activeLeague.id,
                confirm: 'DELETE',
                deleteAccount: deleteAccountToo && !activeLeague.adminView,
              });
              setDeleteOpen(false);
              if (payload.signedOut) {
                onSignedOut?.();
                return;
              }
              handleSession(payload);
            } catch (err) {
              setDeleteError(err instanceof Error ? err.message : 'Unable to delete the league.');
            } finally {
              setDeleteBusy(false);
            }
          }}
        />
      ) : null}
    </div>
  );
}

// Permanently deletes the signed-in account (from the account menu's Settings). Asks for DELETE first.
type DeletionPreview = {
  soloLeagues: string[];
  sharedLeagues: { id: string; name: string; members: number; canDelete: boolean; otherMembers: { id: string; name: string }[] }[];
};

export function DeleteAccountForm({ onCancel, onDeleted, onHandedOver }: { onCancel: () => void; onDeleted: () => void; onHandedOver?: () => void }) {
  const [deleteText, setDeleteText] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  // Leagues this account runs: ones it runs alone go with it; ones with other members only if chosen.
  const [preview, setPreview] = useState<DeletionPreview | null>(null);
  const [deleteLeagues, setDeleteLeagues] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  // Hand a league over right here: the member picked for each league, and the one being saved.
  const [handOverPick, setHandOverPick] = useState<Record<string, string>>({});
  const [handOverBusy, setHandOverBusy] = useState('');
  const [handOverError, setHandOverError] = useState('');
  const [handedOver, setHandedOver] = useState<string[]>([]);
  const [previewNonce, setPreviewNonce] = useState(0);
  // Refresh the session (your role changed) once you leave this screen, not straight away: the
  // refresh moves the account button, which would close this screen mid-way.
  const handedOverRef = useRef(false);
  const onHandedOverRef = useRef(onHandedOver);
  useEffect(() => {
    onHandedOverRef.current = onHandedOver;
  });
  useEffect(() => () => {
    if (handedOverRef.current) onHandedOverRef.current?.();
  }, []);
  useEffect(() => {
    let live = true;
    fetch('/api/account')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: DeletionPreview | null) => {
        if (live && data && Array.isArray(data.soloLeagues)) setPreview(data);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [previewNonce]);
  const handOver = async (league: DeletionPreview['sharedLeagues'][number]) => {
    const memberId = handOverPick[league.id];
    const member = league.otherMembers.find((m) => m.id === memberId);
    if (!member) return;
    setHandOverBusy(league.id);
    setHandOverError('');
    try {
      const res = await fetch('/api/account/hand-over', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leagueId: league.id, memberId }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Unable to hand over the league.');
      setHandedOver((list) => [...list, `${member.name} is now the commissioner of ${league.name}.`]);
      setPreviewNonce((n) => n + 1);
      handedOverRef.current = true;
    } catch (err) {
      setHandOverError(err instanceof Error ? err.message : 'Unable to hand over the league.');
    } finally {
      setHandOverBusy('');
    }
  };
  const shared = preview?.sharedLeagues ?? [];
  const deletable = shared.filter((league) => league.canDelete);
  const stuck = shared.filter((league) => !league.canDelete);
  const blocked = stuck.length > 0 || (deletable.length > 0 && !deleteLeagues);
  const names = (list: string[]) => (list.length <= 1 ? list[0] ?? '' : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
  const memberCount = deletable.reduce((sum, league) => sum + league.members, 0);
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div style={{ fontSize: 15, fontWeight: 900, color: '#0f1720' }}>Delete account</div>
      <div style={{ fontSize: 14, color: '#0f1720', lineHeight: 1.5 }}>
        This permanently deletes your account and your picks in every league.
        {preview && preview.soloLeagues.length > 0 ? (
          <> Your league{preview.soloLeagues.length > 1 ? 's' : ''} <b>{names(preview.soloLeagues)}</b> (just you) {preview.soloLeagues.length > 1 ? 'are' : 'is'} deleted too.</>
        ) : null}
      </div>
      {handedOver.map((line) => (
        <div key={line} style={{ fontSize: 13.5, fontWeight: 700, color: '#166534', background: '#ecfdf3', border: '1px solid #abefc6', borderRadius: 10, padding: '8px 10px' }}>
          {line}
        </div>
      ))}
      {shared.map((league) => (
        <div key={league.id} style={{ border: '1px solid #f1b9b3', background: '#fef3f2', borderRadius: 12, padding: 12, display: 'grid', gap: 8 }}>
          <div style={{ fontSize: 13.5, color: '#0f1720', lineHeight: 1.45 }}>
            You&apos;re the commissioner of <b>{league.name}</b> ({league.members} members).{' '}
            {league.canDelete
              ? 'Before you go, make someone else commissioner, or delete the league too.'
              : "It can't be deleted, so make someone else commissioner before you go."}
          </div>
          <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0f1720' }}>Make someone else commissioner</div>
          <div style={{ display: 'grid', gap: 8 }}>
            <select
              aria-label={`New commissioner of ${league.name}`}
              value={handOverPick[league.id] ?? ''}
              onChange={(event) => setHandOverPick((picks) => ({ ...picks, [league.id]: event.target.value }))}
              style={{ ...inputStyle, width: '100%', padding: '10px 12px' }}
            >
              <option value="">Pick a member…</option>
              {league.otherMembers.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={!handOverPick[league.id] || handOverBusy !== ''}
              onClick={() => void handOver(league)}
              style={{ ...primaryButton(handOverBusy === league.id), padding: '10px 14px', opacity: handOverPick[league.id] ? 1 : 0.5 }}
            >
              {handOverBusy === league.id ? 'Saving…' : 'Make commissioner'}
            </button>
          </div>
        </div>
      ))}
      {handOverError ? <div style={{ fontSize: 13, color: '#a61b1b' }}>{handOverError}</div> : null}
      {deletable.length > 0 ? (
        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13.5, fontWeight: 700, color: '#b42318', cursor: 'pointer', lineHeight: 1.4 }}>
          <input type="checkbox" checked={deleteLeagues} onChange={(event) => setDeleteLeagues(event.target.checked)} style={{ marginTop: 2, width: 16, height: 16, flexShrink: 0 }} />
          <span>
            Or delete {names(deletable.map((league) => league.name))} for all {memberCount} member{memberCount === 1 ? '' : 's'} (their picks, standings and payouts; they keep their accounts)
          </span>
        </label>
      ) : null}
      <div style={{ fontSize: 14, color: '#0f1720' }}>Type <b>DELETE</b> to confirm.</div>
      <input value={deleteText} onChange={(event) => setDeleteText(event.target.value)} placeholder="DELETE" autoCapitalize="characters" style={inputStyle} />
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" onClick={onCancel} style={{ ...secondaryButton, flex: 1 }}>
          Cancel
        </button>
        <button
          type="button"
          disabled={deleteText !== 'DELETE' || deleteBusy || blocked}
          onClick={() => { setDeleteError(''); setConfirmOpen(true); }}
          style={{ ...primaryButton(deleteBusy), flex: 1, background: '#b42318', opacity: deleteText === 'DELETE' && !blocked ? 1 : 0.5 }}
        >
          Delete forever
        </button>
      </div>
      {confirmOpen ? (
        <ConfirmPopup
          title="Delete your account?"
          icon={<Trash2 size={18} />}
          message={
            <>
              Your account and your picks in every league are deleted
              {preview && preview.soloLeagues.length > 0 ? <>, along with <b>{names(preview.soloLeagues)}</b></> : null}
              {deleteLeagues && deletable.length > 0 ? <>, and <b>{names(deletable.map((league) => league.name))}</b> is deleted for all {memberCount} members</> : null}. This can&apos;t be undone.
            </>
          }
          confirmLabel="Delete forever"
          busyLabel="Deleting…"
          busy={deleteBusy}
          danger
          error={deleteError}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={async () => {
            setDeleteBusy(true);
            setDeleteError('');
            try {
              await postJson<SessionLike>('/api/account', { confirm: 'DELETE', deleteLeagues }, 'DELETE');
              setConfirmOpen(false);
              onDeleted();
            } catch (err) {
              setDeleteError(err instanceof Error ? err.message : 'Unable to delete your account.');
            } finally {
              setDeleteBusy(false);
            }
          }}
        />
      ) : null}
    </div>
  );
}
