import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getSessionContext, handOverOwnLeague, SESSION_COOKIE_NAME } from '../../../lib/pool-store';

// Delete account screen: make another member commissioner of a league you run, so the account
// can be deleted without deleting the league.
export async function POST(request: Request) {
  const cookieStore = await cookies();
  const session = await getSessionContext(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  if (!session.user) {
    return NextResponse.json({ error: 'Sign in to manage your account.' }, { status: 401 });
  }
  try {
    const body = (await request.json().catch(() => ({}))) as { leagueId?: string; memberId?: string };
    if (!body.leagueId || !body.memberId) {
      return NextResponse.json({ error: 'Pick a member.' }, { status: 400 });
    }
    await handOverOwnLeague(session.user.id, body.leagueId, body.memberId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to hand over the league.' },
      { status: 400 },
    );
  }
}
