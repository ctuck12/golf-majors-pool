'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Receipt } from 'lucide-react';
import { GmpBadge } from '../gmp-badge';
import { FounderPopupLogo } from '../founder-popup-logo';
import { TournamentNameText } from '../tournament-wordmark';
import { TOURNAMENT_TAB_LOGOS } from '../pool-data';
import { PAYMENT_METHODS } from '../lib/payment-methods';
import { formatMoney, formatVenmo } from '@/app/lib/venmo';
import { VenmoMark } from '../venmo-mark';
import type { PoolPage } from '../pool-page-state';

// "Not now" waits this long before asking again.
const SNOOZE_MS = 12 * 60 * 60 * 1000;
// Coming back to the app after this long counts as opening it again.
const AWAY_MS = 10 * 60 * 1000;
const snoozeKey = (poolId: string, tournamentId: string) => `gmp-unpaid-snooze:${poolId}:${tournamentId}`;
function snoozed(key: string) {
  try {
    return Date.now() < (Number(localStorage.getItem(key) ?? 0) || 0) + SNOOZE_MS;
  } catch {
    return false;
  }
}

// When the app opens (or comes back after a while) and a member's picks for this tournament are in
// but their entry fee isn't, ask whether they've paid. For picks made somewhere else (like a
// computer) that skipped Submit & Pay. "Pay on Venmo" does what Submit & Pay does after saving:
// opens Venmo to the commissioner with the amount and note filled in, and marks it paid (pending
// the commissioner's check). "I already paid" asks how, like "I paid" on My Entry.
export function UnpaidFeePrompt({ p }: { p: PoolPage }) {
  const {
    sessionUser,
    pool,
    sessionLoading,
    isMobile,
    isFounderPool,
    needsEmailCode,
    needsPhone,
    needsVenmo,
    entriesTournamentId,
    entriesTournament,
    entriesTournamentSolid,
    hasSubmittedRoster,
    showMyPaymentStatus,
    myPaymentStatus,
    paysEntryFeeInApp,
    entryFee,
    entryFeeVenmo,
    openEntryFeePayment,
    reportMyPayment,
  } = p;
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const [choice, setChoice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Checked once when the app opens, and again when it comes back after AWAY_MS. Picks submitted
  // while the app is open went through the submit flow (which offers Submit & Pay) instead.
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    let hiddenAt = 0;
    // A moment after opening, so a saved copy of the session has been replaced by the latest one.
    let timer = window.setTimeout(() => setArmed(true), 2500);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now();
      } else if (hiddenAt && Date.now() - hiddenAt > AWAY_MS) {
        // Give the app a moment to fetch the latest (they may have paid on the other device).
        window.clearTimeout(timer);
        timer = window.setTimeout(() => setArmed(true), 3000);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearTimeout(timer);
    };
  }, []);

  const due =
    !!sessionUser &&
    !!pool &&
    hasSubmittedRoster &&
    showMyPaymentStatus &&
    myPaymentStatus === null &&
    entryFee > 0;
  const blocked = sessionLoading || !sessionUser || !pool || needsEmailCode || needsPhone || needsVenmo || !!pool?.announcement;
  useEffect(() => {
    if (!armed || blocked) return;
    // Decided on the next tick, once the session has settled.
    const t = window.setTimeout(() => {
      setArmed(false);
      if (due && pool && !snoozed(snoozeKey(pool.id, entriesTournamentId))) {
        setPicking(false);
        setChoice(null);
        setOpen(true);
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, [armed, blocked, due, pool, entriesTournamentId]);

  // Paid or reported somewhere else while it's up: nothing left to ask.
  if (!open || !pool || !due) return null;
  const notNow = () => {
    try {
      localStorage.setItem(snoozeKey(pool.id, entriesTournamentId), String(Date.now()));
    } catch {
      // Private browsing: it just asks again next time.
    }
    setOpen(false);
  };
  const report = async () => {
    if (!choice) return;
    setBusy(true);
    await reportMyPayment(true, choice);
    setBusy(false);
    setOpen(false);
  };
  const accent = entriesTournamentSolid;
  const btn = { border: 'none', borderRadius: 12, padding: '12px 14px', fontFamily: 'inherit', fontWeight: 900, fontSize: 15, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7, width: '100%' } as const;
  return (
    <div onClick={notNow} style={{ position: 'fixed', inset: 0, background: 'rgba(9,20,34,0.62)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 130 }}>
      <div role="dialog" aria-label="Entry fee" onClick={(e) => e.stopPropagation()} style={{ width: 'min(420px, calc(100vw - 32px))', background: '#fff', borderRadius: 18, boxShadow: '0 24px 60px rgba(9,34,51,0.35)', overflow: 'hidden' }}>
        <div style={{ background: accent, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ color: '#fff', fontSize: 18, fontWeight: 900 }}>Entry fee</div>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center' }}>
            {isFounderPool ? <FounderPopupLogo id={entriesTournamentId} isMobile={isMobile} /> : <GmpBadge height={34} />}
          </div>
          <button type="button" aria-label="Close" onClick={notNow} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', borderRadius: 8, width: 30, height: 30, cursor: 'pointer', fontSize: 15, flexShrink: 0 }}>&#10005;</button>
        </div>
        <div style={{ padding: 18, display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ width: 42, height: 42, borderRadius: 12, background: `color-mix(in srgb, ${accent} 12%, #fff)`, color: accent, display: 'grid', placeItems: 'center', flexShrink: 0 }}><Receipt size={20} /></span>
            <div style={{ minWidth: 0 }}>
              {!isFounderPool && TOURNAMENT_TAB_LOGOS[entriesTournamentId] ? (
                <TournamentNameText id={entriesTournamentId} size={19} />
              ) : (
                <div style={{ fontSize: 16, fontWeight: 900, color: '#0f1720' }}>{entriesTournament.fullName}</div>
              )}
              <div style={{ fontSize: 13, color: '#5f6f7c', marginTop: 3 }}>Your picks are in · <b style={{ color: '#9a5a07' }}>{formatMoney(entryFee)} entry unpaid</b></div>
            </div>
          </div>
          <div style={{ fontSize: 16, fontWeight: 900, color: '#0f1720' }}>Have you paid your entry fee yet?</div>
          {!picking ? (
            <div style={{ display: 'grid', gap: 8 }}>
              {paysEntryFeeInApp ? (
                <>
                  <button type="button" onClick={() => { openEntryFeePayment(); setOpen(false); }} style={{ ...btn, background: '#008CFF', color: '#fff' }}>
                    Not yet: pay {formatMoney(entryFee)} on <VenmoMark height="0.9em" />
                  </button>
                  <div style={{ fontSize: 12, color: '#5f6f7c', textAlign: 'center', marginTop: -2 }}>
                    Opens <VenmoMark tone="blue" height="0.9em" /> to {formatVenmo(entryFeeVenmo!.handle)} with the amount and note filled in.
                  </div>
                </>
              ) : pool.paymentNote ? (
                <div style={{ fontSize: 13.5, color: '#4a5a68', lineHeight: 1.45, background: '#f6f9fc', border: '1px solid #e6edf2', borderRadius: 12, padding: '10px 12px' }}>
                  <b style={{ color: '#0f2a4a' }}>How to pay:</b> {pool.paymentNote} (paid to your commissioner)
                </div>
              ) : null}
              <button type="button" onClick={() => setPicking(true)} style={{ ...btn, background: '#fff', color: accent, border: `1.5px solid ${accent}` }}>
                <CheckCircle2 size={17} /> Yes, I already paid
              </button>
              <button type="button" onClick={notNow} style={{ ...btn, background: 'none', color: '#5f6f7c', fontWeight: 800, padding: '6px 14px' }}>Not now</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f2a4a' }}>How did you pay?</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {PAYMENT_METHODS.map((m) => {
                  const on = choice === m;
                  return (
                    <button key={m} type="button" onClick={() => setChoice(m)} style={{ borderRadius: 999, padding: '7px 13px', fontSize: 13, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', border: on ? `1.5px solid ${accent}` : '1px solid #d5e0eb', background: on ? accent : '#f6f9fc', color: on ? '#fff' : accent }}>
                      {m}
                    </button>
                  );
                })}
              </div>
              <button type="button" disabled={!choice || busy} onClick={() => void report()} style={{ ...btn, background: accent, color: '#fff', opacity: choice ? 1 : 0.5, cursor: choice ? (busy ? 'wait' : 'pointer') : 'not-allowed' }}>
                <CheckCircle2 size={16} /> Confirm payment
              </button>
              <button type="button" onClick={() => { setPicking(false); setChoice(null); }} style={{ ...btn, background: 'none', color: '#5f6f7c', fontWeight: 800, padding: '6px 14px' }}>Back</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
