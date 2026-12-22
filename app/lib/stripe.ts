import { createHmac, timingSafeEqual } from 'node:crypto';

// Card payments on the website (Stripe Checkout) for league season passes. The iPhone app keeps
// using Apple's in-app purchase; the website can't, so it sends people to Stripe's hosted
// checkout page instead. Both end up as one row in league_purchases, spent the same way.
//
// Env: STRIPE_SECRET_KEY ("sk_live_..." or "sk_test_..."), STRIPE_WEBHOOK_SECRET ("whsec_...", from
// the webhook endpoint https://golfmajorspool.com/api/stripe/webhook in the Stripe dashboard,
// listening for checkout.session.completed and checkout.session.async_payment_succeeded).
// Talks to Stripe's REST API directly (no SDK).

// STRIPE_API_BASE points tests at a stand-in server.
const API = process.env.STRIPE_API_BASE ?? 'https://api.stripe.com/v1';

export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export type CheckoutSession = {
  id: string;
  url: string | null;
  payment_status: 'paid' | 'unpaid' | 'no_payment_required';
  status: 'open' | 'complete' | 'expired';
  livemode: boolean;
  created: number;
  amount_total: number | null;
  client_reference_id: string | null;
  metadata: Record<string, string> | null;
};

async function stripeRequest<T>(method: 'GET' | 'POST', path: string, form?: Record<string, string>): Promise<T> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Card payments aren't set up yet.");
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form ? new URLSearchParams(form).toString() : undefined,
    cache: 'no-store',
  });
  const body = (await response.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!response.ok) {
    throw new Error(body.error?.message ? `Stripe: ${body.error.message}` : `Stripe request failed (${response.status}).`);
  }
  return body;
}

// A hosted checkout page for one pass. `metadata` says who pays and what the pass is for; it's
// read back (from Stripe, never from the browser) when the payment completes.
export function createCheckoutSession(input: {
  userId: string;
  email: string | null;
  productName: string;
  description: string;
  amountCents: number;
  metadata: Record<string, string>;
  successUrl: string;
  cancelUrl: string;
}) {
  const form: Record<string, string> = {
    mode: 'payment',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(input.amountCents),
    'line_items[0][price_data][product_data][name]': input.productName,
    'line_items[0][price_data][product_data][description]': input.description,
    client_reference_id: input.userId,
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    'payment_intent_data[description]': input.productName,
  };
  if (input.email) form.customer_email = input.email;
  for (const [key, value] of Object.entries(input.metadata)) {
    form[`metadata[${key}]`] = value;
    form[`payment_intent_data[metadata][${key}]`] = value;
  }
  return stripeRequest<CheckoutSession>('POST', '/checkout/sessions', form);
}

export function getCheckoutSession(id: string) {
  if (!/^cs_[A-Za-z0-9_]+$/.test(id)) throw new Error('That checkout was not recognized.');
  return stripeRequest<CheckoutSession>('GET', `/checkout/sessions/${encodeURIComponent(id)}`);
}

// Checks the Stripe-Signature header on a webhook (HMAC-SHA256 of "<t>.<raw body>"), within 5 minutes.
export function verifyWebhookSignature(rawBody: string, header: string | null, now = Date.now()) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !header) return false;
  const parts = header.split(',').map((part) => part.split('=') as [string, string]);
  const timestamp = Number(parts.find(([key]) => key === 't')?.[1]);
  if (!Number.isFinite(timestamp) || Math.abs(now / 1000 - timestamp) > 300) return false;
  const expected = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest();
  return parts
    .filter(([key]) => key === 'v1')
    .some(([, value]) => {
      const given = Buffer.from(value ?? '', 'hex');
      return given.length === expected.length && timingSafeEqual(given, expected);
    });
}
