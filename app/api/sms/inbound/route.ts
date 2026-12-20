import { recordSmsReply } from '../../../lib/pool-store';
import { START_WORDS, STOP_WORDS, twilioSignatureValid } from '../../../lib/sms';
import { PUBLIC_SITE } from '../../../lib/pool-message';

// Replies to the app's texting number (Twilio → Messaging Service → Integration → "Send a webhook",
// https://golfmajorspool.com/api/sms/inbound). STOP and START keep our list in step with Twilio's
// (Twilio's Advanced Opt-Out sends the replies to STOP and HELP itself). Every request must carry
// Twilio's signature, made with the auth token.

const xml = (status = 200) => new Response('<Response></Response>', { status, headers: { 'Content-Type': 'text/xml' } });

export async function POST(request: Request) {
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!token) return xml(503);
  const form = await request.formData();
  const params: Record<string, string> = {};
  form.forEach((value, key) => { params[key] = String(value); });
  const signature = request.headers.get('x-twilio-signature') ?? '';
  // Twilio signs the address it was given; accept it with or without www.
  const path = '/api/sms/inbound';
  const urls = new Set([request.url, `${PUBLIC_SITE}${path}`, PUBLIC_SITE.replace('://', '://www.') + path]);
  if (![...urls].some((url) => twilioSignatureValid(url, params, signature, token))) return xml(403);
  const from = params.From ?? '';
  const word = (params.Body ?? '').trim().toUpperCase();
  if (from && STOP_WORDS.has(word)) await recordSmsReply(from, true);
  else if (from && START_WORDS.has(word)) await recordSmsReply(from, false);
  return xml();
}
