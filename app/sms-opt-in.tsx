'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { MessageSquareText } from 'lucide-react';
import { formatPhone, formatPhoneInput, normalizePhone } from './lib/phone';

// "Text me league reminders": the member's own agreement to texts the app sends itself (Message Your
// Pool → Send texts for me). Carriers require it from the person being texted, in these words: what
// they'll get, how often, that rates may apply, and STOP / HELP. Used in Settings → Mobile number and
// on the add-your-mobile step.
export function SmsOptIn({ checked, onChange, disabled = false }: { checked: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return (
    <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: disabled ? 'default' : 'pointer', textAlign: 'left' }}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        style={{ width: 20, height: 20, marginTop: 1, flexShrink: 0, accentColor: '#173b63' }}
      />
      <span style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <span style={{ fontSize: 14, fontWeight: 800, color: '#0f1720' }}>Text me league reminders</span>
        <span style={{ fontSize: 12, color: '#5b6b79', lineHeight: 1.45 }}>
          Golf Majors Pool texts you when your league&apos;s picks open and before they lock (about 2 texts per tournament). Msg &amp; data rates may apply. Reply STOP to opt out, HELP for help.{' '}
          <a href="https://golfmajorspool.com/terms.html#texts" target="_blank" rel="noreferrer" style={{ color: '#2f5f96' }}>Terms</a>
          {' · '}
          <a href="https://golfmajorspool.com/privacy.html#texts" target="_blank" rel="noreferrer" style={{ color: '#2f5f96' }}>Privacy</a>
        </span>
      </span>
    </label>
  );
}

// One-tap ask while a tournament's picks are open: "Get a text when picks open and before they lock?"
// Tapping "Yes, text me" next to the same disclosure is the member's own opt-in (carriers accept a tap
// on a button that says what they'll get). Never pre-ticked. Members without a number type it here.
// "Not now" hides it for that tournament; after two "Not now"s it stops asking (Settings still has it).
const ASK_KEY = (userId: string) => `gmp-sms-ask:${userId}`;
type AskMemory = { nos: number; tournament?: string };

const noSubscribe = () => () => {};
function readAskRaw(userId: string): string {
  try {
    return window.localStorage.getItem(ASK_KEY(userId)) ?? '';
  } catch {
    return '';
  }
}
function parseAsk(raw: string | null): AskMemory {
  try {
    return raw ? (JSON.parse(raw) as AskMemory) : { nos: 0 };
  } catch {
    return { nos: 0 };
  }
}

export function SmsPrompt<T extends { error?: string }>({ userId, phone, optedIn, tournamentId, tournamentLabel, compact, marginTop, onSession }: {
  userId: string;
  phone: string | null;
  optedIn: boolean;
  tournamentId: string;
  tournamentLabel: string;
  compact: boolean;
  marginTop: number;
  onSession: (payload: T) => void;
}) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  // A number that replied STOP: only START turns texts back on, so don't ask. null = still checking.
  const [stoppedFor, setStoppedFor] = useState<{ phone: string; stopped: boolean } | null>(null);
  const memoryRaw = useSyncExternalStore(noSubscribe, () => readAskRaw(userId), () => null);
  const memory = parseAsk(memoryRaw);

  useEffect(() => {
    if (!phone || optedIn) return;
    let live = true;
    fetch('/api/account/phone', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { stopped?: boolean } | null) => { if (live) setStoppedFor({ phone, stopped: !!data?.stopped }); })
      .catch(() => { if (live) setStoppedFor({ phone, stopped: false }); });
    return () => { live = false; };
  }, [phone, optedIn]);

  const stopKnown = !phone || (stoppedFor?.phone === phone && !stoppedFor.stopped);
  const hidden = optedIn || dismissed || memoryRaw === null || (memory.nos ?? 0) >= 2 || memory.tournament === tournamentId || !stopKnown;

  if (done) {
    return (
      <div style={{ marginTop, borderRadius: 16, background: '#f0fdf4', border: '1px solid #bbe5c8', padding: compact ? '11px 12px' : '14px 16px', fontSize: 13.5, color: '#166534', fontWeight: 700 }}>
        You&apos;re set: we&apos;ll text you when picks open and before they lock. Turn it off anytime in Settings → Mobile number, or reply STOP.
      </div>
    );
  }
  if (hidden) return null;

  const notNow = () => {
    try {
      window.localStorage.setItem(ASK_KEY(userId), JSON.stringify({ nos: (memory.nos ?? 0) + 1, tournament: tournamentId }));
    } catch {
      // Private mode: it just asks again next time.
    }
    setDismissed(true);
  };
  const yes = async () => {
    setError('');
    const number = phone ?? value;
    if (!phone) {
      try {
        normalizePhone(number);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Check your number.');
        return;
      }
    }
    setBusy(true);
    try {
      const res = await fetch('/api/account/phone', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: number, smsOptIn: true }),
      });
      const payload = (await res.json().catch(() => ({}))) as T;
      if (!res.ok) throw new Error(payload.error ?? 'Something went wrong. Please try again.');
      setDone(true);
      onSession(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ marginTop, borderRadius: 16, background: '#fff', border: '1px solid #dce6ee', boxShadow: '0 10px 24px rgba(9,34,51,0.06)', padding: compact ? '12px' : '14px 16px', display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: '#173b63', color: '#fff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
          <MessageSquareText size={18} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14.5, fontWeight: 900, color: '#0f1720' }}>Get a text when picks open?</div>
          <div style={{ fontSize: 12.5, color: '#5b6b79', lineHeight: 1.4 }}>{tournamentLabel} picks are open. Never miss one: a text when picks open and a heads-up before they lock.</div>
        </div>
      </div>
      {!phone ? (
        <input value={value} onChange={(event) => setValue(formatPhoneInput(event.target.value))} placeholder="Your mobile number" aria-label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" style={{ width: '100%', boxSizing: 'border-box', border: '1px solid #cfd9e2', borderRadius: 12, padding: '11px 12px', fontSize: 16, color: '#0f1720', background: '#fff' }} />
      ) : null}
      <div style={{ fontSize: 11.5, color: '#5b6b79', lineHeight: 1.45 }}>
        By tapping Yes, you agree that Golf Majors Pool may text {phone ? formatPhone(phone) : 'this number'} when your league&apos;s picks open and before they lock (about 2 texts per tournament). Msg &amp; data rates may apply. Reply STOP to opt out, HELP for help.{' '}
        <a href="https://golfmajorspool.com/terms.html#texts" target="_blank" rel="noreferrer" style={{ color: '#2f5f96' }}>Terms</a>
        {' · '}
        <a href="https://golfmajorspool.com/privacy.html#texts" target="_blank" rel="noreferrer" style={{ color: '#2f5f96' }}>Privacy</a>
      </div>
      {error ? <div style={{ fontSize: 13, color: '#a61b1b' }}>{error}</div> : null}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" onClick={notNow} disabled={busy} style={{ flex: 1, border: '1px solid #cfd9e2', borderRadius: 12, padding: '11px 12px', background: '#fff', color: '#173b63', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>Not now</button>
        <button type="button" onClick={() => void yes()} disabled={busy || (!phone && !value.trim())} style={{ flex: 1.4, border: 'none', borderRadius: 12, padding: '11px 12px', background: '#173b63', color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer', opacity: busy || (!phone && !value.trim()) ? 0.55 : 1 }}>{busy ? 'Saving…' : 'Yes, text me'}</button>
      </div>
    </div>
  );
}
