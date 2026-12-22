import type { PassAction } from './league-passes';
import { redeemWebPurchase } from './pool-store';
import { getCheckoutSession, type CheckoutSession } from './stripe';

// Finishing a website (Stripe) pass payment. Runs from the page people return to after paying
// and from Stripe's webhook (in case they closed the tab); whichever comes first applies the pass,
// the other finds it already applied. Everything is read from Stripe, never from the browser.

export const WEB_PASS_STORE_PREFIX = 'stripe:';

function readAction(raw: string | undefined): PassAction | null {
  try {
    const action = JSON.parse(raw ?? '') as PassAction;
    if (action?.type === 'create' && typeof action.name === 'string') return { type: 'create', name: action.name, venmoEnabled: action.venmoEnabled !== false };
    if ((action?.type === 'upgrade' || action?.type === 'renew') && typeof action.leagueId === 'string') return { type: action.type, leagueId: action.leagueId };
  } catch {}
  return null;
}

export async function completeWebPass(sessionOrId: string | CheckoutSession, signedInUserId?: string) {
  const checkout = typeof sessionOrId === 'string' ? await getCheckoutSession(sessionOrId) : sessionOrId;
  const meta = checkout.metadata ?? {};
  const userId = meta.user_id;
  const productId = meta.product_id;
  const action = readAction(meta.action);
  if (!userId || !productId || !action) throw new Error('That payment was not for a league pass.');
  if (signedInUserId && signedInUserId !== userId) throw new Error('That payment was made from a different account. Sign in with that account to use it.');
  if (checkout.payment_status !== 'paid') throw new Error("That payment hasn't gone through yet. If you were charged, it will finish on its own in a few minutes.");

  return redeemWebPurchase(
    userId,
    {
      id: `${WEB_PASS_STORE_PREFIX}${checkout.id}`,
      productId,
      isSandbox: !checkout.livemode,
      purchasedAt: new Date(checkout.created * 1000),
      amountCents: checkout.amount_total,
    },
    action,
  );
}
