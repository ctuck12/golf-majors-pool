import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { isEmailConfigured, sendEmailChangeCodeEmail, sendEmailChangedNoticeEmail } from '../../../lib/email';
import {
  cancelEmailChange,
  confirmEmailChange,
  getSessionContext,
  pendingEmailChange,
  requestEmailChange,
  SESSION_COOKIE_NAME,
} from '../../../lib/pool-store';

const SUPPORT_EMAIL = 'support@golfmajorspool.com';

// Settings → Email: change the address the account signs in with.
// GET → { pending } (the new address a code is waiting on, or null).
// POST { newEmail, currentPassword } emails a 6-digit code to the new address.
// POST { code } finishes the change (other devices are signed out; this one stays signed in).
// POST { cancel: true } drops a pending change.
async function signedIn() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await getSessionContext(token);
  return { token, session };
}

export async function GET() {
  const { session } = await signedIn();
  if (!session.user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  return NextResponse.json({ pending: await pendingEmailChange(session.user.id) });
}

export async function POST(request: Request) {
  const { token, session } = await signedIn();
  const user = session.user;
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });

  try {
    const body = (await request.json().catch(() => ({}))) as { newEmail?: unknown; currentPassword?: unknown; code?: unknown; cancel?: unknown };

    if (body.cancel === true) {
      await cancelEmailChange(user.id);
      return NextResponse.json({ pending: null });
    }

    if (typeof body.code === 'string') {
      const code = body.code.replace(/\D/g, '');
      if (code.length !== 6) return NextResponse.json({ error: 'Enter the 6-digit code from the email.' }, { status: 400 });
      const changed = await confirmEmailChange(user.id, code, token);
      if (isEmailConfigured()) {
        await sendEmailChangedNoticeEmail({ to: changed.oldEmail, displayName: user.displayName, newEmail: changed.newEmail, supportEmail: SUPPORT_EMAIL }).catch(() => {});
      }
      return NextResponse.json(await getSessionContext(token));
    }

    if (!isEmailConfigured()) return NextResponse.json({ error: "Email isn't set up yet." }, { status: 400 });
    const sent = await requestEmailChange(user, { newEmail: body.newEmail, currentPassword: body.currentPassword });
    if (!sent) return NextResponse.json({ error: 'A code was just sent. Wait a minute before asking for another.' }, { status: 429 });
    await sendEmailChangeCodeEmail({ to: sent.newEmail, displayName: sent.displayName, code: sent.code });
    return NextResponse.json({ pending: sent.newEmail });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to change your email.' }, { status: 400 });
  }
}
