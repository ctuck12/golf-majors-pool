/**
 * Instant replies (second file in the "Support auto-sender" Apps Script project, named instant.gs).
 * Every minute it looks for new customer mail to any "Send mail as" address and, if there is some,
 * starts the support agent through its API trigger (at most once every 3 minutes). The trigger's
 * token lives in Project Settings → Script Properties as ROUTINE_TOKEN, never in the code.
 * It looks back 20 minutes each time and remembers which emails it already started the agent for, so
 * mail Gmail search is slow to find still starts the agent a minute or two later.
 * Run `setupInstant` once after adding this file. It runs from the project's single `everyMinute` timer
 * (see gmail-auto-send.gs). If the agent can't be started, Clayton gets an alert email (at most hourly).
 */
const ROUTINE_URL = 'https://api.anthropic.com/v1/claude_code/routines/trig_01FMDhSibPa3X7BVpdwKPi98/fire';
const COOLDOWN_MS = 3 * 60 * 1000; // at most one agent run every 3 minutes

const LOOKBACK_MS = 20 * 60 * 1000; // Gmail search can take a minute or more to find new mail
const SEEN_KEEP = 300; // remember this many customer messages the agent was already started for

function setupInstant() {
  setupTimer_();
}

// Start the support agent as soon as a customer email arrives at any "Send mail as" address.
// It looks back LOOKBACK_MS every time and remembers which customer messages it already started the
// agent for (SEEN_MAIL), so an email Gmail search is slow to find is still caught a minute later.
function checkNewSupportMail() {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('ROUTINE_TOKEN');
  if (!token) return;
  const now = Date.now();
  if (now - Number(props.getProperty('LAST_FIRE') || 0) < COOLDOWN_MS) return;

  const sendAs = sendAsList_();
  const aliases = sendAs.filter((s) => !s.isPrimary);
  if (!aliases.length) return;
  const ours = new Set(sendAs.map((s) => s.sendAsEmail.toLowerCase()));
  const domains = [...new Set(aliases.map((a) => a.sendAsEmail.split('@')[1].toLowerCase()))];
  const query = '{' + aliases.map((a) => 'to:' + a.sendAsEmail).join(' ') + '}' +
    ' after:' + Math.floor((now - LOOKBACK_MS) / 1000) +
    ' -from:me ' + domains.map((d) => '-from:' + d).join(' ') +
    ' -from:noreply -from:no-reply -from:mailer-daemon -in:spam';

  let seen = [];
  try { seen = JSON.parse(props.getProperty('SEEN_MAIL') || '[]'); } catch (e) { seen = []; }
  const fresh = [];
  GmailApp.search(query, 0, 20).forEach((t) => {
    if (t.getLastMessageDate().getTime() < now - LOOKBACK_MS) return;
    // The customer's latest message in the thread (our own replies don't count as new mail).
    const theirs = t.getMessages().filter((m) => !m.isDraft() && !ours.has(addressOf_(m.getFrom())) &&
      !domains.some((d) => addressOf_(m.getFrom()).endsWith('@' + d)));
    const last = theirs[theirs.length - 1];
    if (last && last.getDate().getTime() >= now - LOOKBACK_MS && !seen.includes(last.getId())) fresh.push(last.getId());
  });
  if (!fresh.length) return;

  const res = UrlFetchApp.fetch(ROUTINE_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      Authorization: 'Bearer ' + token,
      'anthropic-version': '2023-06-01',
      'anthropic-beta': 'experimental-cc-routine-2026-04-01',
    },
    payload: JSON.stringify({ text: 'A new support email just arrived. Check the support inbox now.' }),
    muteHttpExceptions: true,
  });
  props.setProperty('LAST_FIRE', String(now));
  if (res.getResponseCode() < 300) {
    props.setProperty('SEEN_MAIL', JSON.stringify(seen.concat(fresh).slice(-SEEN_KEEP)));
  } else {
    const why = res.getResponseCode() + ' ' + res.getContentText().slice(0, 300);
    console.error('Agent API call failed: ' + why);
    if (typeof alertOwner_ === 'function') {
      alertOwner_('fire:' + Utilities.formatDate(new Date(), 'America/Chicago', 'yyyy-MM-dd HH'),
        'Support agent could not be started',
        'A customer email arrived but the support agent could not be started (' + why + '). The routine token ' +
        '(Script Properties → ROUTINE_TOKEN) may have expired. Until it is fixed, new support email is only ' +
        'answered by the hourly run, if at all.');
    }
  }
}
