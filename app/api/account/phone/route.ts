import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { declineUserPhone, getSessionContext, phoneOptedOut, SESSION_COOKIE_NAME, updateUserPhone } from '../../../lib/pool-store';

// Saves the signed-in user's mobile number (optional: the app asks once; { skip: true } stops it
// asking). smsOptIn: "Text me league reminders" on or off (texts the app sends itself).
export async function PATCH(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await getSessionContext(token);
  if (!session.user) {
    return NextResponse.json({ error: 'Sign in to add your number.' }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { phone?: unknown; skip?: boolean; smsOptIn?: unknown };
    if (body.skip === true) await declineUserPhone(session.user.id);
    else await updateUserPhone(session.user.id, body.phone, typeof body.smsOptIn === 'boolean' ? body.smsOptIn : undefined);
    return NextResponse.json(await getSessionContext(token));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to save your number.' }, { status: 400 });
  }
}

// Whether their number replied STOP to the app's texts (Settings says how to turn texts back on).
export async function GET() {
  const cookieStore = await cookies();
  const session = await getSessionContext(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  if (!session.user) return NextResponse.json({ stopped: false });
  return NextResponse.json({ stopped: await phoneOptedOut(session.user.phone) });
}
