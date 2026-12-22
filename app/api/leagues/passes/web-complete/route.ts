import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getSessionContext, SESSION_COOKIE_NAME } from '../../../../lib/pool-store';
import { completeWebPass } from '../../../../lib/web-pass';

// POST { sessionId } → after paying on Stripe's page: confirms the payment with Stripe, applies the
// pass (if Stripe's webhook hasn't already) and returns the refreshed session, now on that league.
export async function POST(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await getSessionContext(token);

  if (!session.user) {
    return NextResponse.json({ error: 'Sign in to finish setting up your pass.' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { sessionId?: string };
    const result = await completeWebPass(body.sessionId ?? '', session.user.id);
    return NextResponse.json({ ...(await getSessionContext(token)), passLeagueId: result.leagueId });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to finish setting up your pass.' },
      { status: 400 },
    );
  }
}
