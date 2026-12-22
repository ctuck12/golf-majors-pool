import { NextResponse } from 'next/server';
import { verifyWebhookSignature, type CheckoutSession } from '../../../lib/stripe';
import { completeWebPass } from '../../../lib/web-pass';

// Stripe tells us a website pass payment finished (even if the person closed the tab before coming
// back). Applies the pass if the page hasn't already. If it can't be applied, the payment is still
// recorded as an unused pass, so we answer 200 and Stripe doesn't keep retrying.
export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifyWebhookSignature(raw, request.headers.get('stripe-signature'))) {
    return NextResponse.json({ error: 'Bad signature.' }, { status: 400 });
  }

  const event = JSON.parse(raw) as { type?: string; data?: { object?: CheckoutSession } };
  const checkout = event.data?.object;
  if ((event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') && checkout?.payment_status === 'paid') {
    try {
      await completeWebPass(checkout);
    } catch (error) {
      console.error('[stripe webhook] pass not applied', checkout.id, error instanceof Error ? error.message : error);
    }
  }
  return NextResponse.json({ received: true });
}
