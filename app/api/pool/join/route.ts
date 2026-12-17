import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getSessionContext, joinPoolForUser, SESSION_COOKIE_NAME } from '../../../lib/pool-store';
import { AlreadyMemberError } from '../../../lib/pool-store-shared';
import { clientIp, overLimit } from '../../../lib/rate-limit';

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await getSessionContext(token);

  if (!session.user) {
    return NextResponse.json({ error: 'Sign in before joining a pool.' }, { status: 401 });
  }
  if (session.user.emailVerified === false) {
    return NextResponse.json({ error: 'Confirm your email first. Enter the code we emailed you.' }, { status: 403 });
  }

  // League codes can't be guessed by trying lots of them.
  if (await overLimit(`join-user:${session.user.id}`, 15, 60 * 60) || await overLimit(`join-ip:${clientIp(request)}`, 40, 60 * 60)) {
    return NextResponse.json({ error: 'Too many tries. Wait an hour, or ask your commissioner to check the code.' }, { status: 429 });
  }

  try {
    const body = (await request.json()) as { joinCode?: string };
    await joinPoolForUser(session.user.id, body.joinCode ?? '');
    const refreshedSession = await getSessionContext(token);
    return NextResponse.json(refreshedSession);
  } catch (error) {
    if (error instanceof AlreadyMemberError) {
      return NextResponse.json({ error: error.message, alreadyMember: true, leagueId: error.leagueId, leagueName: error.leagueName }, { status: 409 });
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to join the pool.' },
      { status: 400 },
    );
  }
}
