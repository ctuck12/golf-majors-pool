'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Check, RotateCcw, Users, X } from 'lucide-react';
import { isNativeApp } from './native-bridge';
import { GmpBadge } from './gmp-badge';
import { FitTitle } from './fit-title';
import {
  LEAGUE_TIERS,
  parsePassProduct,
  seasonPassProductId,
  upgradePriceUsd,
  upgradeProductId,
  type LeagueTier,
  type PassAction,
} from './lib/league-passes';
import { CreateLeagueFlow, type CreateStep } from './create-league-flow';
import { buyProduct, loadProducts, purchasesAvailable, redeemPromoCode, withTimeout, type StoreProduct } from './purchases';

// The league pass paywall: create a league, upgrade its member limit, or renew it for a new
// season. Order of events: the server checks the pass can be used, Apple's payment sheet takes
// the money, then the server confirms the purchase with RevenueCat and applies it. A purchase
// that couldn't be applied (lost signal) is listed as an unused pass to apply later.

export type PaywallMode =
  | { kind: 'create' }
  | { kind: 'upgrade'; leagueId: string; leagueName: string; currentTier: LeagueTier; memberCount: number }
  | { kind: 'renew'; leagueId: string; leagueName: string; memberCount: number };

type SessionLike = { error?: string };
type UnusedPass = { id: string; productId: string };

const navy = '#173b63';

async function postJson<T extends SessionLike>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const payload = (await res.json().catch(() => ({}))) as T;
  if (!res.ok) throw new Error(payload.error ?? 'Something went wrong. Please try again.');
  return payload;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// The choices this mode offers: product id, tier it results in, planned USD price.
function optionsFor(mode: PaywallMode) {
  if (mode.kind === 'upgrade') {
    return LEAGUE_TIERS.filter((item) => item.tier > mode.currentTier).map((item) => ({
      productId: upgradeProductId(mode.currentTier, item.tier),
      tier: item.tier,
      label: item.label,
      usd: upgradePriceUsd(mode.currentTier, item.tier),
    }));
  }
  const minimum = mode.kind === 'renew' ? mode.memberCount : 0;
  return LEAGUE_TIERS.filter((item) => item.tier >= minimum).map((item) => ({
    productId: seasonPassProductId(item.tier),
    tier: item.tier,
    label: item.label,
    usd: item.priceUsd,
  }));
}

// Mount with a fresh `key` per opening (the page keys it on the mode) so choices start blank.
export function PaywallModal<T extends SessionLike>({
  open,
  mode,
  userId,
  onClose,
  onSession,
}: {
  open: boolean;
  mode: PaywallMode | null;
  userId: string;
  onClose: () => void;
  onSession: (payload: T) => void;
}) {
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [prices, setPrices] = useState<Map<string, StoreProduct>>(new Map());
  const [season, setSeason] = useState<number | null>(null);
  const [unused, setUnused] = useState<UnusedPass[]>([]);
  // Website: card payments through Stripe's checkout page (the app uses Apple instead).
  const [cardPayments, setCardPayments] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  // Creating a league starts on "How it works" (with the Venmo choice), then the pass.
  const [step, setStep] = useState<CreateStep>('intro');
  const [venmo, setVenmo] = useState<boolean | null>(null);
  // The new league, once its pass is applied in the app: shown on the "ready" step with its invite.
  const [ready, setReady] = useState<{ name: string; joinCode: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const goTo = (next: CreateStep) => { setStep(next); setError(''); scrollRef.current?.scrollTo(0, 0); document.querySelector('.cl')?.scrollTo(0, 0); };

  const options = mode ? optionsFor(mode) : [];

  const loadPasses = () =>
    fetch('/api/leagues/passes')
      .then((res) => res.json())
      .then((data: { season?: number; unused?: UnusedPass[] }) => {
        setSeason(data.season ?? null);
        setUnused(data.unused ?? []);
        return data.unused ?? [];
      });

  // Promo codes are App Store offer codes: Apple's sheet redeems them, then the pass appears here.
  const [promoNote, setPromoNote] = useState('');
  const openPromoCode = async () => {
    setError('');
    setPromoNote('');
    try {
      await redeemPromoCode(userId);
      setPromoNote('Once Apple confirms your code, your pass appears above. Tap "Use" to apply it.');
      for (let attempt = 0; attempt < 10; attempt++) {
        await wait(3000);
        const passes = await loadPasses().catch(() => []);
        if (passes.length > unused.length) break;
      }
    } catch (err) {
      setError((err as Error).message || "Couldn't open the promo code screen.");
    }
  };

  useEffect(() => {
    if (!open || !mode) return;
    let cancelled = false;
    fetch('/api/leagues/passes')
      .then((res) => res.json())
      .then((data: { season?: number; unused?: UnusedPass[]; cardPayments?: boolean }) => {
        if (cancelled) return;
        setSeason(data.season ?? null);
        setUnused(data.unused ?? []);
        setCardPayments(data.cardPayments === true);
      })
      .catch(() => {});
    if (purchasesAvailable) {
      loadProducts(userId, optionsFor(mode).map((option) => option.productId))
        .then((map) => { if (!cancelled) setPrices(map); })
        .catch(() => {});
    }
    return () => { cancelled = true; };
  }, [open, mode, userId]);

  if (!open || !mode) return null;

  const action = (): PassAction =>
    mode.kind === 'create' ? { type: 'create', name, venmoEnabled: venmo !== false } : { type: mode.kind, leagueId: mode.leagueId };

  // Apply a paid pass. RevenueCat can take a few seconds to see a brand-new purchase, so retry.
  const redeem = async (productId: string) => {
    let lastError: Error | null = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const payload = await postJson<T>('/api/leagues/passes/redeem', { productId, action: action() });
        onSession(payload);
        const pool = (payload as { pool?: { name?: string; joinCode?: string } | null }).pool;
        if (mode.kind === 'create' && pool?.joinCode) {
          setReady({ name: pool.name ?? name.trim(), joinCode: pool.joinCode });
          goTo('ready');
          return;
        }
        onClose();
        return;
      } catch (err) {
        lastError = err as Error;
        if (!/couldn't confirm/i.test(lastError.message)) break;
        await wait(2000);
      }
    }
    throw lastError ?? new Error('Unable to use that pass.');
  };

  const buy = async (productId: string) => {
    setBusy(productId);
    setError('');
    try {
      if (!purchasesAvailable) {
        // Website: the server checks the pass, then sends them to Stripe's checkout page. They come
        // back to /?pass_checkout=<id>, where the pass is applied (see pass-checkout-return.tsx).
        const { url } = await postJson<{ url?: string; error?: string }>('/api/leagues/passes/web-checkout', { productId, action: action() });
        if (!url) throw new Error("Couldn't open the checkout page. Please try again.");
        window.location.assign(url);
        await wait(15_000);
        return;
      }
      await withTimeout('Checking the pass with our server', 20_000, postJson('/api/leagues/passes/check', { productId, action: action() }));
      const paid = await buyProduct(userId, productId);
      if (!paid) return;
      try {
        await redeem(productId);
      } catch (err) {
        setError(`Your purchase went through, but we couldn't finish setting it up (${(err as Error).message}). It's saved as an unused pass: reopen this screen in a minute and tap "Use".`);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const applyUnusedPass = async (productId: string) => {
    setBusy(productId);
    setError('');
    try {
      await redeem(productId);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  // Passes can be bought here: Apple in the app, Stripe (card) on the website.
  // (Never card payments inside the iPhone app: Apple requires its own in-app purchase there.)
  const canBuy = purchasesAvailable || (cardPayments && !isNativeApp);
  const productIds = new Set(options.map((option) => option.productId));
  const usableUnused = unused.filter((pass) => productIds.has(pass.productId));
  const title = mode.kind === 'upgrade' ? 'Upgrade your league' : 'Renew your league';
  const intro =
    mode.kind === 'create'
      ? `A season pass covers your league for the ${season ?? ''} majors season. Pick the size you need; you can upgrade later and only pay the difference.`
      : mode.kind === 'upgrade'
        ? `${mode.leagueName} has ${mode.memberCount} members. Pick a bigger size; you only pay the difference.`
        : `${mode.leagueName}'s pass has expired. Renew it for the ${season ?? ''} season (it has ${mode.memberCount} members).`;
  const selectedOption = options.find((option) => option.productId === selected) ?? null;
  const priceOf = (option: (typeof options)[number]) => prices.get(option.productId)?.priceString ?? `$${option.usd.toFixed(2)}`;

  if (mode.kind === 'create') {
    return (
      <CreateLeagueFlow
        step={step}
        onStep={goTo}
        onClose={onClose}
        name={name}
        onName={setName}
        venmo={venmo}
        onVenmo={setVenmo}
        season={season}
        options={options}
        selected={selected}
        onSelect={setSelected}
        priceOf={(option) => priceOf(option as (typeof options)[number])}
        canBuy={canBuy}
        appPurchases={purchasesAvailable}
        unused={usableUnused}
        busy={busy}
        error={error}
        onBuy={(productId) => void buy(productId)}
        onUseUnused={(productId) => void applyUnusedPass(productId)}
        onPromo={() => void openPromoCode()}
        promoNote={promoNote}
        ready={ready}
      />
    );
  }

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(9,20,34,0.62)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', zIndex: 960, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div ref={scrollRef} onClick={(event) => event.stopPropagation()} style={{ width: 'min(460px, calc(100vw - 32px))', maxHeight: 'calc(100svh - 32px - var(--safe-y))', overflowY: 'auto', background: '#f6f9fc', borderRadius: 20, boxShadow: '0 24px 60px rgba(9,34,51,0.3)' }}>
        <div style={{ background: 'linear-gradient(135deg, #0f2744 0%, #173b63 55%, #2f5f96 100%)', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 10, position: 'sticky', top: 0, zIndex: 2 }}>
          <FitTitle>{title}</FitTitle>
          <GmpBadge height={34} style={{ margin: '-4px 0', marginLeft: 'auto' }} />
          <button type="button" onClick={onClose} aria-label="Close" style={headerButton}>
            <X size={16} />
          </button>
        </div>

          <div style={{ padding: 20, display: 'grid', gap: 14 }}>
            <div style={{ fontSize: 13.5, color: '#5b6b79', lineHeight: 1.5 }}>{intro}</div>

            {/* Unused (already paid) passes. */}

            {usableUnused.length > 0 ? (
              <div style={{ display: 'grid', gap: 8 }}>
                <div style={{ ...fieldLabel, color: '#1f8d4e' }}>You have an unused pass</div>
                {usableUnused.map((pass) => {
                  const product = parsePassProduct(pass.productId);
                  const label = product?.kind === 'upgrade' ? `Upgrade ${product.from} → ${product.to} members` : `Season pass · up to ${product?.kind === 'season' ? product.tier : ''} members`;
                  return (
                    <button key={pass.id} type="button" disabled={busy !== null} onClick={() => void applyUnusedPass(pass.productId)}
                      style={{ textAlign: 'left', borderRadius: 14, padding: '12px 14px', border: '2px solid #1f8d4e', background: '#f1f8f4', cursor: busy ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontFamily: 'inherit' }}>
                      <span style={{ fontWeight: 800, color: '#0f1720' }}>{label}</span>
                      <span style={{ fontWeight: 800, color: '#1f8d4e' }}>{busy === pass.productId ? 'Applying…' : 'Use'}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            {!canBuy && error ? <div style={{ fontSize: 13, color: '#a61b1b', lineHeight: 1.5 }}>{error}</div> : null}

            {!canBuy ? (
              <div style={{ border: '1px solid #d7e0e8', borderRadius: 14, padding: 14, background: '#fff', fontSize: 14, color: '#0f1720', lineHeight: 1.5 }}>
                New league passes are bought in the <b>Golf Majors Pool</b> iPhone app. Open the app and sign in with this account to buy one.
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gap: 6 }}>
                  <span style={fieldLabel}>{mode.kind === 'upgrade' ? 'New size' : 'League size'}</span>
                  {options.map((option) => {
                    const active = selected === option.productId;
                    const perMember = option.usd / option.tier;
                    return (
                      <button key={option.productId} type="button" onClick={() => setSelected(option.productId)}
                        style={{ textAlign: 'left', borderRadius: 14, padding: '11px 14px', border: active ? `2px solid ${navy}` : '1px solid #dbe4ec', background: active ? '#eef4fb' : '#fff', margin: active ? 0 : 1, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, fontFamily: 'inherit', boxShadow: active ? '0 6px 16px rgba(23,59,99,0.12)' : 'none' }}>
                        <span style={{ width: 34, height: 34, borderRadius: 10, background: active ? navy : '#edf3fa', color: active ? '#fff' : navy, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                          {active ? <Check size={17} strokeWidth={3} /> : <Users size={17} />}
                        </span>
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ display: 'block', fontWeight: 800, fontSize: 14.5, color: '#0f1720' }}>{option.label}</span>
                          {mode.kind !== 'upgrade' ? (
                            <span style={{ display: 'block', fontSize: 12, color: '#5f6f7c', marginTop: 1 }}>About ${perMember.toFixed(2)} a member</span>
                          ) : null}
                        </span>
                        <span style={{ fontWeight: 900, fontSize: 15.5, color: navy }}>{priceOf(option)}</span>
                      </button>
                    );
                  })}
                </div>

                {mode.kind !== 'upgrade' ? (
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 12.5, color: '#1f5b3a', lineHeight: 1.45, background: '#eef8f2', border: '1px solid #cbe8d7', borderRadius: 12, padding: '10px 12px' }}>
                    <RotateCcw size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span><b>You get it back.</b> With entry fees, the pass cost comes out of the pots evenly, split over the tournaments your league plays, before winners are paid.</span>
                  </div>
                ) : null}

                {error ? <div style={{ fontSize: 13, color: '#a61b1b', lineHeight: 1.5 }}>{error}</div> : null}

                <button type="button" disabled={!selected || busy !== null} onClick={() => selected && void buy(selected)}
                  style={{ ...payButton, cursor: !selected || busy ? 'not-allowed' : 'pointer', opacity: !selected ? 0.5 : busy ? 0.7 : 1 }}>
                  {busy && busy === selected
                    ? purchasesAvailable ? 'Processing…' : 'Opening secure checkout…'
                    : `${mode.kind === 'upgrade' ? 'Pay and upgrade' : 'Pay and renew'}${selectedOption ? ` · ${priceOf(selectedOption)}` : ''}`}
                </button>
                {purchasesAvailable ? <button type="button" onClick={() => void openPromoCode()}
                  style={{ background: 'none', border: 'none', padding: 0, color: '#2f5f96', fontWeight: 800, fontSize: 14, cursor: 'pointer', textAlign: 'center', fontFamily: 'inherit' }}>
                  Have a promo code?
                </button> : null}
                {promoNote ? <div style={{ fontSize: 13, color: '#1f8d4e', lineHeight: 1.5 }}>{promoNote}</div> : null}
                <div style={{ fontSize: 11.5, color: '#627280', lineHeight: 1.5, textAlign: 'center' }}>
                  {purchasesAvailable
                    ? 'One-time purchase through Apple, for this league and season only.'
                    : 'One-time card payment on Stripe\u2019s secure checkout page (card, Apple Pay or Google Pay), for this league and season only. Promo codes are redeemed in the iPhone app.'}{' '}
                  Nothing renews automatically. The app never collects or pays out prize money.
                </div>
              </>
            )}
          </div>
      </div>
    </div>
  );
}

const headerButton: CSSProperties = { background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', borderRadius: 8, width: 30, height: 30, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 };
const fieldLabel: CSSProperties = { fontSize: 11, textTransform: 'uppercase', fontWeight: 800, color: '#5b6b79', letterSpacing: '0.05em' };
const payButton: CSSProperties = { border: 'none', borderRadius: 14, padding: '14px 16px', background: 'linear-gradient(135deg, #173b63 0%, #2f5f96 100%)', color: '#fff', fontSize: 15.5, fontWeight: 800, boxShadow: '0 10px 22px rgba(23,59,99,0.25)', fontFamily: 'inherit' };
