'use client';

import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { LeagueReady } from './create-league-flow';

// Back from Stripe's checkout page (website league passes): /?pass_checkout=<checkout id> after
// paying, /?pass_checkout=cancelled after backing out. Finishes the pass with our server (it checks
// the payment with Stripe), then hands the refreshed session to the page.

type Phase = { kind: 'working' } | { kind: 'done'; leagueName: string | null; joinCode: string | null } | { kind: 'error'; message: string } | { kind: 'cancelled' };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function PassCheckoutReturn<T extends { error?: string; pool?: { name?: string; joinCode?: string } | null }>({ onSession }: { onSession: (payload: T) => void }) {
  const [phase, setPhase] = useState<Phase | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    const id = url.searchParams.get('pass_checkout');
    if (!id) return;
    // "create" for a new league (shown the invite screen); "upgrade" / "renew" get the short dialog.
    const kind = url.searchParams.get('pass_kind');
    url.searchParams.delete('pass_checkout');
    url.searchParams.delete('pass_kind');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    if (id === 'cancelled') {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the checkout result from the address bar once on load
      setPhase({ kind: 'cancelled' });
      return;
    }
    setPhase({ kind: 'working' });
    void (async () => {
      let message = 'Unable to finish setting up your pass.';
      for (let attempt = 0; attempt < 4; attempt++) {
        const res = await fetch('/api/leagues/passes/web-complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: id }),
        }).catch(() => null);
        const payload = (await res?.json().catch(() => ({}))) as T | undefined;
        if (res?.ok && payload) {
          onSession(payload);
          setPhase({ kind: 'done', leagueName: payload.pool?.name ?? null, joinCode: kind === 'create' || kind === null ? payload.pool?.joinCode ?? null : null });
          return;
        }
        message = payload?.error ?? message;
        if (!/hasn't gone through yet/i.test(message) && res) break;
        await wait(2500);
      }
      setPhase({ kind: 'error', message });
    })();
    // Runs once, on the page load that follows the checkout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!phase) return null;
  const close = () => setPhase(null);
  const done = phase.kind === 'done';

  // A new league (or an upgrade/renewal) is ready: the invite link and code, and what's next.
  if (phase.kind === 'done' && phase.joinCode) {
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 970, background: '#f5f8fb', overflowY: 'auto', fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}>
        <div role="dialog" aria-live="polite" style={{ maxWidth: 560, margin: '0 auto', padding: 'calc(28px + env(safe-area-inset-top)) 16px 40px' }}>
          <LeagueReady name={phase.leagueName ?? 'Your league'} joinCode={phase.joinCode} onDone={close} />
        </div>
      </div>
    );
  }

  return (
    <div onClick={phase.kind === 'working' ? undefined : close} style={{ position: 'fixed', inset: 0, background: 'rgba(9,20,34,0.62)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', zIndex: 970, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div role="dialog" aria-live="polite" onClick={(event) => event.stopPropagation()} style={{ width: 'min(420px, calc(100vw - 32px))', background: '#fff', borderRadius: 20, padding: 24, boxShadow: '0 24px 60px rgba(9,34,51,0.3)', textAlign: 'center', display: 'grid', gap: 12, justifyItems: 'center' }}>
        {phase.kind === 'working' ? (
          <>
            <div style={{ fontSize: 18, fontWeight: 900, color: '#0f1720' }}>Finishing your payment…</div>
            <div style={{ fontSize: 14, color: '#5b6b79', lineHeight: 1.5 }}>Confirming it with Stripe and setting up your league. This takes a few seconds.</div>
          </>
        ) : (
          <>
            <span style={{ width: 48, height: 48, borderRadius: 999, display: 'grid', placeItems: 'center', background: done ? '#e3f5ea' : '#f1f4f7', color: done ? '#1f8d4e' : '#5b6b79' }}>
              {done ? <Check size={26} strokeWidth={3} /> : <X size={24} strokeWidth={3} />}
            </span>
            <div style={{ fontSize: 18, fontWeight: 900, color: '#0f1720' }}>
              {done ? `${phase.leagueName ?? 'Your league'} is ready` : phase.kind === 'cancelled' ? 'Payment cancelled' : 'Your pass isn’t set up yet'}
            </div>
            <div style={{ fontSize: 14, color: '#5b6b79', lineHeight: 1.5 }}>
              {done
                ? 'Payment received. Next: set your entry fee and invite your group from the Commish tab.'
                : phase.kind === 'cancelled'
                  ? 'You weren’t charged. You can try again any time.'
                  : `${phase.message} If you were charged, your pass is saved: open Create a league again and tap "Use".`}
            </div>
            <button type="button" onClick={close} style={{ marginTop: 4, border: 'none', borderRadius: 14, padding: '12px 22px', minHeight: 44, background: 'linear-gradient(135deg, #173b63 0%, #2f5f96 100%)', color: '#fff', fontSize: 15, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>
              {done ? 'Go to my league' : 'OK'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
