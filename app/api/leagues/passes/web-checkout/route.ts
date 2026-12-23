import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { currentSeason, webPassOffer, type PassAction } from '../../../../lib/league-passes';
import { checkPassAction, getSessionContext, SESSION_COOKIE_NAME } from '../../../../lib/pool-store';
import { createCheckoutSession, stripeConfigured } from '../../../../lib/stripe';

// POST { productId, action } → { url } of a Stripe checkout page for that pass (website only; the
// iPhone app uses Apple). The same checks as the app run first, so nobody pays for something that
// will be refused. After paying, Stripe sends them back to /?pass_checkout=<id>.
export async function POST(request: Request) {
  const cookieStore = await cookies();
  const session = await getSessionContext(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  if (!session.user) {
    return NextResponse.json({ error: 'Sign in to buy a pass.' }, { status: 401 });
  }
  if (session.user.emailVerified === false) {
    return NextResponse.json({ error: 'Confirm your email first. Enter the code we emailed you.' }, { status: 403 });
  }
  // The iPhone app must use Apple's in-app purchase (App Store rules), never this.
  if (request.headers.get('x-client-platform') === 'native') {
    return NextResponse.json({ error: 'In the iPhone app, passes are bought through the App Store.' }, { status: 403 });
  }
  if (!stripeConfigured()) {
    return NextResponse.json({ error: "Card payments on the website aren't switched on yet. Buy the pass in the iPhone app for now." }, { status: 503 });
  }

  try {
    const body = (await request.json()) as { productId?: string; action?: PassAction };
    const productId = body.productId ?? '';
    const action = body.action ?? ({} as PassAction);
    const season = currentSeason();
    const offer = webPassOffer(productId, season);
    if (!offer) throw new Error('That pass was not recognized.');
    await checkPassAction(session.user.id, productId, action);

    const stored: PassAction =
      action.type === 'create' ? { type: 'create', name: action.name.trim(), venmoEnabled: action.venmoEnabled !== false } : { type: action.type, leagueId: action.leagueId };
    const origin = new URL(request.url).origin;
    const checkout = await createCheckoutSession({
      userId: session.user.id,
      email: session.user.email ?? null,
      productName: offer.name,
      description: offer.description,
      amountCents: offer.amountCents,
      metadata: { user_id: session.user.id, product_id: productId, action: JSON.stringify(stored), season: String(season) },
      successUrl: `${origin}/?pass_checkout={CHECKOUT_SESSION_ID}&pass_kind=${stored.type}`,
      cancelUrl: `${origin}/?pass_checkout=cancelled`,
    });
    if (!checkout.url) throw new Error("Couldn't open the checkout page. Please try again.");
    return NextResponse.json({ url: checkout.url });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'That pass can not be used here.' },
      { status: 400 },
    );
  }
}
