import { createHmac, timingSafeEqual } from 'node:crypto';

// Texts sent by the app itself, through Twilio (Message Your Pool → "Send texts for me").
// Configured by TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_MESSAGING_SERVICE_SID (the
// Messaging Service holds the verified toll-free number). Without all three nothing is sent, and
// commissioners text from their own phone as before. Add them in Vercel only once Twilio has
// approved the number: an unverified number's texts are blocked by the carriers.
//
// Only members who turned on "Text me league reminders" themselves (users.sms_opt_in_at) are
// texted, and never a number that replied STOP (sms_opt_outs, kept by /api/sms/inbound).

export function isSmsConfigured() {
  return Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_MESSAGING_SERVICE_SID);
}

export type SmsResult = { status: 'sent' | 'failed' | 'opted_out'; providerId?: string; error?: string };

// One text. The caller has already checked the member's opt-in and the STOP list.
export async function sendSms(to: string, body: string): Promise<SmsResult> {
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const form = new URLSearchParams({ To: to, Body: body, MessagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID! });
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
      signal: AbortSignal.timeout(10_000),
    });
    const json = (await res.json().catch(() => ({}))) as { sid?: string; code?: number; message?: string };
    if (res.ok) return { status: 'sent', providerId: json.sid };
    // 21610: this number replied STOP to us.
    if (json.code === 21610) return { status: 'opted_out', error: 'Replied STOP' };
    return { status: 'failed', error: json.message ?? `Twilio answered ${res.status}` };
  } catch (err) {
    return { status: 'failed', error: err instanceof Error ? err.message : String(err) };
  }
}

// Twilio's request signature: HMAC-SHA1 over the URL and the sorted form fields.
export function twilioSignatureValid(url: string, params: Record<string, string>, signature: string, authToken: string) {
  const data = url + Object.keys(params).sort().map((k) => k + params[k]).join('');
  const expected = Buffer.from(createHmac('sha1', authToken).update(data).digest('base64'));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export const STOP_WORDS = new Set(['STOP', 'STOPALL', 'UNSUBSCRIBE', 'CANCEL', 'END', 'QUIT', 'REVOKE', 'OPTOUT']);
export const START_WORDS = new Set(['START', 'UNSTOP', 'YES']);

// What an automatic text says. Short (one text where the league name allows), no money, and the
// STOP line carriers expect. The lock time is shown in the member's own time zone.
export function autoTextBody(input: { kind: 'open' | 'last-call'; tournamentName: string; leagueName: string; lockAt: string | null; timeZone: string | null; link: string }) {
  const lock = input.lockAt ? ` Locks ${shortLock(input.lockAt, input.timeZone)}.` : '';
  const head = input.kind === 'last-call'
    ? `Golf Majors Pool: Last call for ${input.tournamentName} picks in ${input.leagueName}.${lock}`
    : `Golf Majors Pool: ${input.tournamentName} picks are open in ${input.leagueName}.${lock}`;
  // Without "https://": phones still make it a link, and it keeps most texts to one (160 characters).
  return `${head} Make your picks: ${input.link.replace(/^https?:\/\//, '')} Reply STOP to opt out`;
}

function shortLock(iso: string, timeZone: string | null) {
  const d = new Date(iso);
  const zone = timeZone || 'America/New_York';
  try {
    const day = d.toLocaleDateString('en-US', { timeZone: zone, weekday: 'short' });
    const time = d.toLocaleTimeString('en-US', { timeZone: zone, hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
    return `${day} ${time}`;
  } catch {
    return d.toUTCString();
  }
}
