'use client';

import { useState } from 'react';
import { Check, CheckCircle2, Clock, Receipt } from 'lucide-react';
import { formatMoney } from './lib/venmo';
import { PAYMENT_METHODS } from './lib/payment-methods';
import { VenmoMark } from './venmo-mark';
import { useTip } from './tips';

// Under a member's submitted picks: their entry fee, as a small statement card. Paying through
// Submit & Pay, or "I paid" (which asks how they paid), marks it "pending" until the
// commissioner confirms it.
export function EntryFeeStatus({
  fee,
  status,
  method,
  tournamentName,
  canPayInApp,
  paymentNote,
  onPay,
  onReport,
  compact,
  accent = '#173b63',
}: {
  fee: number;
  status: 'reported' | 'confirmed' | null;
  method: string | null;
  tournamentName: string;
  canPayInApp: boolean;
  paymentNote: string | null;
  onPay: () => void;
  onReport: (paid: boolean, method?: string | null) => Promise<void>;
  compact: boolean;
  // The tournament's color, for everything but the Venmo button.
  accent?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const [choice, setChoice] = useState<string | null>(null);
  const paidTip = useTip<HTMLButtonElement>('entry-paid');
  const report = async (paid: boolean, how: string | null = null) => {
    setBusy(true);
    await onReport(paid, how);
    setBusy(false);
    setPicking(false);
    setChoice(null);
  };

  const pill = status === 'confirmed'
    ? { label: 'Paid', bg: '#e3f6ea', fg: '#1f7a46' }
    : status === 'reported'
      ? { label: 'Pending', bg: `color-mix(in srgb, ${accent} 12%, #fff)`, fg: accent }
      : { label: 'Unpaid', bg: '#fdecd2', fg: '#9a5a07' };
  const fs = compact ? 13 : 14;
  const btn = {
    border: 'none', borderRadius: 999, padding: compact ? '8px 14px' : '9px 16px', color: '#fff', fontFamily: 'inherit',
    fontWeight: 800, fontSize: fs, cursor: busy ? 'wait' : 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
    whiteSpace: 'nowrap', flexShrink: 0,
  } as const;
  const link = { border: 'none', background: 'none', padding: 0, color: accent, fontFamily: 'inherit', fontWeight: 800, fontSize: compact ? 12 : 13, cursor: 'pointer' } as const;
  const sub = status === 'confirmed'
    ? `Paid${method ? ` with ${method}` : ''} · confirmed`
    : status === 'reported'
      ? `${method ? `${method} · ` : ''}waiting for your commissioner`
      : tournamentName;

  return (
    <div style={{ width: '100%', boxSizing: 'border-box', borderRadius: 14, border: '1px solid #dce6ee', background: '#fff', boxShadow: '0 4px 14px rgba(9,34,51,0.06)', padding: compact ? '10px 12px' : '12px 14px', display: 'grid', gap: 8, textAlign: 'left' }}>
      {/* One row: amount and status on the left, the one thing to do on the right. */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ width: compact ? 34 : 38, height: compact ? 34 : 38, borderRadius: 10, background: status === 'confirmed' ? '#e3f6ea' : `color-mix(in srgb, ${accent} 12%, #fff)`, color: status === 'confirmed' ? '#1f7a46' : accent, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
          {status === 'confirmed' ? <Check size={18} strokeWidth={3} /> : status === 'reported' ? <Clock size={17} /> : <Receipt size={17} />}
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ fontSize: compact ? 15 : 16, fontWeight: 900, color: '#0f2a4a' }}>{formatMoney(fee)} entry</span>
            <span style={{ fontSize: 10.5, fontWeight: 800, padding: '2px 8px', borderRadius: 999, background: pill.bg, color: pill.fg }}>{pill.label}</span>
          </span>
          <span style={{ display: 'block', fontSize: compact ? 11.5 : 12.5, color: '#5f6f7c', marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sub}</span>
        </span>
        {status === 'reported' ? (
          <button type="button" disabled={busy} onClick={() => void report(false)} style={{ ...link, color: '#5f6f7c' }}>Undo</button>
        ) : status === null && !picking ? (
          canPayInApp ? (
            <button type="button" onClick={onPay} style={{ ...btn, background: '#008CFF' }}>
              <span>Pay on <VenmoMark height="0.85em" /></span>
            </button>
          ) : (
            <button ref={paidTip} type="button" disabled={busy} onClick={() => setPicking(true)} style={{ ...btn, background: accent }}>
              <CheckCircle2 size={15} /> I paid
            </button>
          )
        ) : null}
      </div>

      {status === null && !picking && !canPayInApp && paymentNote ? (
        <div style={{ fontSize: compact ? 12 : 13, color: '#4a5a68', lineHeight: 1.4, borderTop: '1px solid #eef2f6', paddingTop: 8 }}>
          <b style={{ color: '#0f2a4a' }}>How to pay:</b> {paymentNote} (paid to your commissioner)
        </div>
      ) : null}

      {status === null && !picking && canPayInApp ? (
        <button ref={paidTip} type="button" disabled={busy} onClick={() => setPicking(true)} style={{ ...link, justifySelf: 'center' }}>
          Already paid another way?
        </button>
      ) : null}

      {status === null && picking ? (
        <div style={{ display: 'grid', gap: 8, borderTop: '1px solid #eef2f6', paddingTop: 8 }}>
          <div style={{ fontSize: compact ? 12.5 : 13.5, fontWeight: 800, color: '#0f2a4a' }}>How did you pay?</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {PAYMENT_METHODS.map((m) => {
              const on = choice === m;
              return (
                <button key={m} type="button" onClick={() => setChoice(m)}
                  style={{ borderRadius: 999, padding: compact ? '6px 11px' : '7px 13px', fontSize: compact ? 12 : 13, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', border: on ? `1.5px solid ${accent}` : '1px solid #d5e0eb', background: on ? accent : '#f6f9fc', color: on ? '#fff' : accent }}>
                  {m}
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button type="button" disabled={!choice || busy} onClick={() => void report(true, choice)} style={{ ...btn, background: accent, flex: 1, opacity: choice ? 1 : 0.5, cursor: choice ? (busy ? 'wait' : 'pointer') : 'not-allowed' }}>
              <CheckCircle2 size={15} /> Confirm payment
            </button>
            <button type="button" onClick={() => { setPicking(false); setChoice(null); }} style={{ ...link, color: '#5f6f7c' }}>Cancel</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
