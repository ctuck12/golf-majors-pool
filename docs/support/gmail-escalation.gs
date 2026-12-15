/**
 * Escalations and safety net (third file in the "Support auto-sender" Apps Script project, named escalation.gs).
 * ---------------------------------------------------------------------------------------------------------
 * When the support agent can't answer or fix something, it labels the thread "Support/Needs Clayton"
 * and leaves Clayton a draft. This script makes sure the customer is never left wondering. Customer
 * emails never name Clayton; they say "the app's designer and lead developer" or "our team".
 *
 * What kind of escalation it is (a label the agent adds with "Needs Clayton"):
 *  - (none)                  a problem: "we apologize for the trouble… we've escalated it"
 *  - "Support/Request"       not a problem (a club or sales question, press, a request only Clayton
 *                            can grant): "thanks for reaching out, we've passed it along"
 *  - "Support/No auto-reply" legal, threats, privacy/data requests, anything suspicious: no
 *                            automatic email to the customer at all (Clayton still gets reminders)
 *
 *  1. Within a minute of the label (the next timer run): the first email (from the address they wrote to, with its banner
 *     and signature), promising a reply within the hour (8am–8pm Central) or first thing in the morning.
 *  2. One hour later, if Clayton hasn't emailed them (a reply in the thread or a new email): "we're
 *     still on it, you'll hear back by the end of the day", and a reminder email to Clayton.
 *  3. After that, nothing more goes to the customer until Clayton emails them himself.
 *  4. After Clayton has replied once, the thread is his. If the customer writes again and Clayton
 *     hasn't answered within the hour, the customer gets one short "our team has your message" note
 *     per message, and Clayton gets a reminder. (The agent leaves Clayton a suggested reply.)
 *  5. Every day at 5pm Central, Clayton gets a reminder for each customer still waiting on him.
 *
 * Away mode: in Project Settings → Script Properties, add AWAY_UNTIL with the date you're back
 * (e.g. 2026-12-21). Until that day the first email promises a reply by that date instead of "within
 * the hour", and there's no one-hour follow-up. Delete the property (or let the date pass) when back.
 *
 * Safety net (every 5 minutes):
 *  - A customer writes again on a thread labeled "Support/Resolved": the escalation labels come off
 *    and the email goes back to the support agent like a new one.
 *  - Clayton gets one alert email (8am–8pm Central) listing any customer email that has gone
 *    30 minutes with no reply, draft label or escalation (the agent may not be running), and any reply
 *    labeled "Support/Send failed". The agent marks emails that need nothing (a bare thank-you,
 *    automated mail) with the message label "Support/No reply needed" so they don't count.
 *
 * It stops for a thread as soon as Clayton emails the customer (a reply in the thread or a new email,
 * from any of his addresses), when he labels it "Support/Resolved", removes "Support/Needs Clayton",
 * or labels it "Support/Agent can answer" (hands it back to the agent). Only mail to a "Send mail as"
 * address gets these emails, nothing is sent between 8pm and 8am Central except the first email, and
 * a thread escalated more than 12 hours before this script first saw it is left alone.
 *
 * Setup: add this file to the project (+ → Script → name it escalation), paste, save, then run
 * `setupEscalation` once and approve. It creates the labels and the project's one every-minute timer
 * (see "One timer" in gmail-auto-send.gs).
 */

const ESC = {
  needs: 'Support/Needs Clayton',
  resolved: 'Support/Resolved',
  handBack: 'Support/Agent can answer',
  told: 'Support/Customer told',
  request: 'Support/Request',
  noAuto: 'Support/No auto-reply',
  noReply: 'Support/No reply needed', // on one message: the agent looked and nothing is owed
};
const ESC_TZ = 'America/Chicago';
const OPEN_HOUR = 8; // "within the hour" is promised from 8:00am…
const CLOSE_HOUR = 20; // …until 8:00pm Central; outside that it's "first thing in the morning"
const FOLLOW_UP_MIN = 60; // follow-up and reminder this long after the customer was told
const REMIND_HOUR = 17; // daily reminder to Clayton for anyone still waiting
const STALE_HOURS = 12; // older escalations (from before this script) get nothing
const UNANSWERED_MIN = 30; // safety net: a customer email with nothing done after this long
const APPS = {
  'golfmajorspool.com': { name: 'Golf Majors Pool', member: 'Golf Majors Pool member' },
  'roundlink.app': { name: 'RoundLink', member: 'RoundLink member' },
};

function setupEscalation() {
  Object.values(ESC).forEach(labelNamed_);
  setupTimer_();
  checkEscalations();
}

// Gmail search term for a label: "Support/Needs Clayton" → label:support-needs-clayton
function labelTerm_(name) {
  return 'label:' + name.toLowerCase().replace(/[\/\s]+/g, '-');
}

function checkEscalations() {
  const threads = GmailApp.search(labelTerm_(ESC.needs) + ' -' + labelTerm_(ESC.resolved) + ' -' + labelTerm_(ESC.handBack), 0, 50);
  if (!threads.length) return;

  const sendAs = sendAsList_();
  const ours = new Set(sendAs.map((s) => s.sendAsEmail.toLowerCase()));
  const aliases = sendAs.filter((s) => !s.isPrimary);
  const props = PropertiesService.getScriptProperties();
  const banners = {};
  const now = new Date();
  const today = Utilities.formatDate(now, ESC_TZ, 'yyyy-MM-dd');
  const away = awayUntil_(now);

  threads.forEach((thread) => {
    const key = 'esc:' + thread.getId();
    try {
      const st = JSON.parse(props.getProperty(key) || '{}');
      st.auto = st.auto || [];
      st.held = st.held || [];
      const save_ = () => {
        st.touched = Date.now();
        props.setProperty(key, JSON.stringify(st));
      };
      // No waiting: the agent adds the kind label in the same call as "Needs Clayton" (AGENT.md).

      const real = thread.getMessages().filter((m) => !m.isDraft());
      const fromUs = (m) => ours.has(addressOf_(m.getFrom()));
      const customer = real.filter((m) => !fromUs(m));
      const clayton = real.filter((m) => fromUs(m) && !st.auto.includes(m.getId()));
      const lastCustomer = customer[customer.length - 1];
      const lastClayton = clayton[clayton.length - 1];
      if (!lastCustomer) return save_();
      // Clayton has answered the customer's latest message: nothing is owed.
      if (lastClayton && lastClayton.getDate() > lastCustomer.getDate()) return save_();
      // He emailed them outside the thread after their latest message: also nothing owed (no reminders).
      if (st.answeredFor === lastCustomer.getId()) return save_();
      // After Clayton has replied, a closing "thanks, that fixed it" that the agent marked "No reply
      // needed" owes nothing either: no holding email to the customer, no reminders to Clayton, even if
      // he never labels the thread Resolved.
      if (lastClayton) {
        const quietId = labelId_(ESC.noReply);
        if (quietId && hasLabel_(lastCustomer.getId(), quietId)) return save_();
      }

      const alias = aliasFor_(real, aliases);
      if (!alias) return save_(); // not an app address: nothing to tell anyone
      const app = appFor_(alias);
      const name = firstName_(lastCustomer.getFrom());
      const names = thread.getLabels().map((l) => l.getName());
      const kind = names.includes(ESC.noAuto) ? 'none' : names.includes(ESC.request) ? 'request' : 'problem';
      const send = (html, what) => {
        if (kind === 'none') return console.log(what + ' not sent (no auto-reply): ' + thread.getFirstMessageSubject());
        sendAuto_(thread, lastCustomer, alias, html, banners, st);
        thread.addLabel(labelNamed_(ESC.told));
        st.lastAutoAt = Date.now();
        console.log(what + ': ' + thread.getFirstMessageSubject());
      };
      const quietNote = kind === 'none' ? ' (no automatic email went to them: "' + ESC.noAuto + '")' : '';

      if (!lastClayton) {
        // First time with Clayton: tell the customer right away, follow up after an hour.
        if (!st.toldAt) {
          if (now - lastCustomer.getDate() > STALE_HOURS * 3600 * 1000) {
            st.toldAt = 'skipped';
            return save_();
          }
          send(kind === 'request' ? requestAckHtml_(name, app, now, away) : ackHtml_(name, app, now, away), 'Escalation email');
          st.toldAt = now.getTime();
          return save_();
        }
        if (st.toldAt === 'skipped') return save_();
        if (!st.followedAt && now >= followDue_(new Date(st.toldAt))) {
          // Clayton emailed them some other way (a new email instead of a reply): no follow-up, ever.
          if (emailedElsewhere_(lastCustomer, st.toldAt, fromUs, st)) {
            st.followedAt = 'replied';
            st.answeredFor = lastCustomer.getId();
            return save_();
          }
          if (away) {
            st.followedAt = 'away'; // the first email already gave the date he's back
          } else {
            send(kind === 'request' ? requestFollowUpHtml_(name, now) : followUpHtml_(name, now), 'Follow-up email');
            st.followedAt = now.getTime();
          }
          remind_(thread, lastCustomer, 'has waited an hour since we told them you would reply' + quietNote);
        }
        // After the follow-up, the customer hears nothing more from this script until Clayton emails them.
      } else {
        // Clayton has replied before and the customer wrote again: one "our team has it" note per message.
        const id = lastCustomer.getId();
        if (!st.held.includes(id) && now >= followDue_(lastCustomer.getDate())) {
          if (emailedElsewhere_(lastCustomer, lastCustomer.getDate().getTime(), fromUs, st)) {
            st.held.push(id);
            st.answeredFor = id;
            return save_();
          }
          send(holdingHtml_(name, now, away), 'Holding email');
          st.held.push(id);
          remind_(thread, lastCustomer, 'replied to you an hour ago' + quietNote);
        }
      }

      const hour = Number(Utilities.formatDate(now, ESC_TZ, 'H'));
      if (hour >= REMIND_HOUR && hour < CLOSE_HOUR && st.remindedDay !== today) {
        remind_(thread, lastCustomer, 'is still waiting on a reply from you today' + quietNote);
        st.remindedDay = today;
      }
      save_();
    } catch (err) {
      console.error(thread.getFirstMessageSubject() + ': ' + err);
    }
  });
}

// ---- Safety net ---------------------------------------------------------------------------------

function checkSafetyNet() {
  const now = new Date();
  if (now.getMinutes() % 5) return;
  reopenResolved_();
  pruneOldState_(now);

  const sendAs = sendAsList_();
  const ours = new Set(sendAs.map((s) => s.sendAsEmail.toLowerCase()));
  const aliases = sendAs.filter((s) => !s.isPrimary);
  if (!aliases.length) return;
  const items = [];

  // Replies the sending script couldn't send (the draft is still in the thread).
  GmailApp.search(labelTerm_(LABELS.failed), 0, 20).forEach((t) => {
    items.push({ key: 'failed:' + t.getId(), thread: t, text: 'Reply NOT sent (labeled "' + LABELS.failed + '"): ' +
      t.getFirstMessageSubject() + '. The draft is still there: send it yourself, or fix it and relabel "' + LABELS.ready + '".' });
  });

  // Customer email nobody has handled: no reply, no queued reply, not escalated, not marked as needing nothing.
  const domains = [...new Set(aliases.map((a) => a.sendAsEmail.split('@')[1].toLowerCase()))];
  const query = '{' + aliases.map((a) => 'to:' + a.sendAsEmail).join(' ') + '} newer_than:3d' +
    ' -' + labelTerm_(ESC.needs) + ' -' + labelTerm_(LABELS.ready) + ' -' + labelTerm_(LABELS.failed) +
    ' -label:support-spam -in:spam -in:trash -from:me ' + domains.map((d) => '-from:' + d).join(' ') +
    ' -from:noreply -from:no-reply -from:mailer-daemon';
  const noReplyId = labelId_(ESC.noReply);
  GmailApp.search(query, 0, 30).forEach((t) => {
    const real = t.getMessages().filter((m) => !m.isDraft());
    const last = real[real.length - 1];
    if (!last || ours.has(addressOf_(last.getFrom()))) return;
    if (/^\s*teach:/i.test(t.getFirstMessageSubject())) return;
    const mins = Math.round((now - last.getDate()) / 60000);
    if (mins < UNANSWERED_MIN) return;
    if (noReplyId && hasLabel_(last.getId(), noReplyId)) return;
    const who = last.getFrom().replace(/<[^>]*>/, '').replace(/"/g, '').trim() || addressOf_(last.getFrom());
    items.push({ key: 'unanswered:' + last.getId(), thread: t, text: 'Not handled: ' + who + ' wrote "' +
      t.getFirstMessageSubject() + '" ' + mins + ' minutes ago, and the support agent hasn\'t replied, escalated or marked it.' });
  });

  alertList_(items);
}

// A customer wrote again on a resolved escalation: take the escalation labels off so the agent picks it up.
function reopenResolved_() {
  const threads = GmailApp.search(labelTerm_(ESC.needs) + ' ' + labelTerm_(ESC.resolved) + ' newer_than:1d', 0, 30);
  if (!threads.length) return;
  const ours = new Set(sendAsList_().map((s) => s.sendAsEmail.toLowerCase()));
  const props = PropertiesService.getScriptProperties();
  threads.forEach((thread) => {
    const key = 'esc:' + thread.getId();
    try {
      const st = JSON.parse(props.getProperty(key) || '{}');
      if (!st.resolvedAt) {
        // The script last saw it open at st.touched, so it was resolved after that.
        st.resolvedAt = st.touched || Date.now();
        props.setProperty(key, JSON.stringify(st));
      }
      if (thread.getLastMessageDate().getTime() <= st.resolvedAt) return;
      const real = thread.getMessages().filter((m) => !m.isDraft());
      const last = real[real.length - 1];
      if (!last || ours.has(addressOf_(last.getFrom())) || last.getDate().getTime() <= st.resolvedAt) return;
      [ESC.resolved, ESC.needs, ESC.told, ESC.request, ESC.noAuto].forEach((n) => {
        const l = GmailApp.getUserLabelByName(n);
        if (l) thread.removeLabel(l);
      });
      props.deleteProperty(key);
      // Start the agent for it now: instant.gs starts it for recent customer mail it hasn't started it for.
      let seenMail = [];
      try { seenMail = JSON.parse(props.getProperty('SEEN_MAIL') || '[]'); } catch (e) { seenMail = []; }
      props.setProperty('SEEN_MAIL', JSON.stringify(seenMail.filter((id) => id !== last.getId())));
      console.log('Reopened for the agent: ' + thread.getFirstMessageSubject());
    } catch (err) {
      console.error('Reopen ' + thread.getFirstMessageSubject() + ': ' + err);
    }
  });
}

// One email to Clayton listing everything new, 8am–8pm Central; each item is only ever sent once.
function alertList_(items) {
  if (!items.length || !inHours_(new Date())) return;
  const props = PropertiesService.getScriptProperties();
  const seen = JSON.parse(props.getProperty('ALERTED') || '{}');
  const fresh = items.filter((i) => !seen[i.key]);
  if (!fresh.length) return;
  const me = Session.getEffectiveUser().getEmail();
  const link = (t) => 'https://mail.google.com/mail/u/0/#all/' + t.getId();
  GmailApp.sendEmail(me, 'Support needs a look (' + fresh.length + ')',
    fresh.map((i) => '- ' + i.text + '\n  ' + link(i.thread)).join('\n\n'), {
      htmlBody: '<ul>' + fresh.map((i) => '<li><p>' + escapeHtml_(i.text) + ' <a href="' + link(i.thread) + '">Open</a></p></li>').join('') +
        '</ul><p style="color:#666">If several emails are listed as not handled, the support agent may not be running: ' +
        'check the "Support inbox" routine and the Gmail connector.</p>',
    });
  fresh.forEach((i) => (seen[i.key] = Date.now()));
  props.setProperty('ALERTED', JSON.stringify(seen));
}

// A single alert (used by instant.gs when the agent can't be started). Sent once per key, 8am–8pm.
function alertOwner_(key, subject, text) {
  const props = PropertiesService.getScriptProperties();
  const seen = JSON.parse(props.getProperty('ALERTED') || '{}');
  if (seen[key] || !inHours_(new Date())) return;
  GmailApp.sendEmail(Session.getEffectiveUser().getEmail(), subject, text);
  seen[key] = Date.now();
  props.setProperty('ALERTED', JSON.stringify(seen));
}

// Once a day: forget alerts older than a week and escalations untouched for 180 days.
function pruneOldState_(now) {
  const props = PropertiesService.getScriptProperties();
  const today = Utilities.formatDate(now, ESC_TZ, 'yyyy-MM-dd');
  if (props.getProperty('PRUNED') === today) return;
  const seen = JSON.parse(props.getProperty('ALERTED') || '{}');
  Object.keys(seen).forEach((k) => { if (now - seen[k] > 7 * 86400 * 1000) delete seen[k]; });
  props.setProperty('ALERTED', JSON.stringify(seen));
  const all = props.getProperties();
  Object.keys(all).filter((k) => k.startsWith('esc:')).forEach((k) => {
    try {
      if (now - Number(JSON.parse(all[k]).touched || 0) > 180 * 86400 * 1000) props.deleteProperty(k);
    } catch (err) {
      props.deleteProperty(k);
    }
  });
  props.setProperty('PRUNED', today);
}

let LABEL_IDS_ = null;
function labelId_(name) {
  if (!LABEL_IDS_) {
    LABEL_IDS_ = {};
    (Gmail.Users.Labels.list('me').labels || []).forEach((l) => (LABEL_IDS_[l.name] = l.id));
  }
  return LABEL_IDS_[name] || null;
}

function hasLabel_(messageId, labelId) {
  return (Gmail.Users.Messages.get('me', messageId, { format: 'minimal' }).labelIds || []).includes(labelId);
}

function escapeHtml_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ---- Sending -------------------------------------------------------------------------------------

// Reply in the thread from the app address (banner + signature, like the agent's replies), and
// remember the message so it never counts as Clayton's own reply.
function sendAuto_(thread, lastCustomer, alias, html, banners, st) {
  const signature = alias.signature ? '<br><div class="gmail_signature">' + alias.signature + '</div>' : '';
  const before = Date.now() - 5000;
  lastCustomer.reply('', {
    htmlBody: bannerFor_(alias.sendAsEmail, banners) + styled_(html) + signature,
    from: alias.sendAsEmail,
    name: alias.displayName || undefined,
  });
  thread.refresh();
  const mine = thread.getMessages().filter((m) => !m.isDraft() && addressOf_(m.getFrom()) === alias.sendAsEmail.toLowerCase() &&
    m.getDate().getTime() >= before && !st.auto.includes(m.getId()));
  mine.forEach((m) => st.auto.push(m.getId()));
}

// Did Clayton email this customer outside the thread since `since` (a new email, or another thread)?
// A reply in the thread itself is caught earlier; this makes sure a fresh email counts too.
function emailedElsewhere_(lastCustomer, since, fromUs, st) {
  const to = addressOf_(lastCustomer.getFrom());
  const q = 'in:sent to:' + to + ' after:' + Math.floor(Number(since) / 1000 - 60);
  return GmailApp.search(q, 0, 20).some((t) => t.getMessages().some((m) =>
    !m.isDraft() && fromUs(m) && m.getDate().getTime() > Number(since) && !st.auto.includes(m.getId()) &&
    m.getTo().toLowerCase().includes(to)));
}

// A short email to Clayton's own inbox with a link straight to the thread.
function remind_(thread, lastCustomer, what) {
  const me = Session.getEffectiveUser().getEmail();
  const who = lastCustomer.getFrom().replace(/<[^>]*>/, '').replace(/"/g, '').trim() || addressOf_(lastCustomer.getFrom());
  const link = 'https://mail.google.com/mail/u/0/#all/' + thread.getId();
  GmailApp.sendEmail(me, 'Waiting on you: ' + thread.getFirstMessageSubject(), who + ' ' + what + '.\n\n' + link, {
    htmlBody: '<p><b>' + escapeHtml_(who) + '</b> ' + escapeHtml_(what) + '.</p><p><a href="' + link + '">Open the thread</a></p>' +
      '<p style="color:#666">Reply to them, or label the thread "' + ESC.resolved + '" (done) or "' + ESC.handBack +
      '" (let the support agent take it back).</p>',
  });
}

// ---- The emails ----------------------------------------------------------------------------------

// When he'll be in touch: within the hour (daytime), first thing in the morning (overnight), or the
// date he's back (away mode).
function whenText_(now, away) {
  return away ? 'by ' + away : inHours_(now) ? 'within the hour' : 'first thing in the morning';
}
function awayNote_(away) {
  return away ? 'He\'s away right now, so it may take a little longer than usual, but he\'ll ' : 'He\'ll ';
}

function ackHtml_(name, app, now, away) {
  return '<p>Hi ' + name + ',</p>' +
    '<p>Thank you for reaching out to the ' + app.name + ' team, and we apologize for the trouble you\'re running into.</p>' +
    '<p>Our support team wasn\'t able to fully diagnose or fix this one, so we\'ve escalated it to the app\'s designer and lead developer. ' +
    awayNote_(away) + 'reach back out to you ' + whenText_(now, away) +
    ', either with a solution or to let you know the issue has been resolved. If it isn\'t resolved by then, he or our team will reach out to let you know the next steps.</p>' +
    '<p>Thank you for your patience, and for being a loyal ' + app.member + '.</p>';
}

function requestAckHtml_(name, app, now, away) {
  return '<p>Hi ' + name + ',</p>' +
    '<p>Thank you for reaching out to the ' + app.name + ' team!</p>' +
    '<p>We\'ve passed your message along to the app\'s designer and lead developer. ' + awayNote_(away) +
    'get back to you personally ' + whenText_(now, away) + '.</p>' +
    '<p>Thanks again for getting in touch.</p>';
}

function followUpHtml_(name, now) {
  return '<p>Hi ' + name + ',</p>' +
    '<p>We wanted to let you know we\'re still looking into your issue and haven\'t forgotten about you. ' +
    'Our team is on it, and you\'ll hear back from us no later than ' + byWhen_(now) + '.</p>' +
    '<p>Thank you again so much for your patience as we work to resolve this.</p>';
}

function requestFollowUpHtml_(name, now) {
  return '<p>Hi ' + name + ',</p>' +
    '<p>Just a quick note to let you know your message is with our team and hasn\'t been forgotten. ' +
    'You\'ll hear back from us no later than ' + byWhen_(now) + '.</p>' +
    '<p>Thank you for your patience.</p>';
}

function holdingHtml_(name, now, away) {
  return '<p>Hi ' + name + ',</p>' +
    '<p>Thanks for your reply. Our team has your message and is looking into it. You\'ll hear back from us no later than ' +
    (away || byWhen_(now)) + '.</p>' +
    '<p>Thank you for your patience.</p>';
}

function byWhen_(now) {
  return Number(Utilities.formatDate(now, ESC_TZ, 'H')) < REMIND_HOUR + 1 ? 'the end of the day' : 'tomorrow morning';
}

// Script Properties → AWAY_UNTIL = the date Clayton is back (yyyy-MM-dd). Before that day this returns
// it as "Monday, December 21"; otherwise null.
function awayUntil_(now) {
  const v = (PropertiesService.getScriptProperties().getProperty('AWAY_UNTIL') || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  if (Utilities.formatDate(now, ESC_TZ, 'yyyy-MM-dd') >= v) return null;
  const [y, m, d] = v.split('-').map(Number);
  return Utilities.formatDate(new Date(Date.UTC(y, m - 1, d, 18)), ESC_TZ, 'EEEE, MMMM d'); // noon Central that day
}

function inHours_(d) {
  const h = Number(Utilities.formatDate(d, ESC_TZ, 'H'));
  return h >= OPEN_HOUR && h < CLOSE_HOUR;
}

// An hour after the customer was told, moved to the next 9:00am Central if that falls overnight.
function followDue_(told) {
  let t = new Date(told.getTime() + FOLLOW_UP_MIN * 60 * 1000);
  if (inHours_(t)) return t;
  while (!inHours_(t)) t = new Date(t.getTime() + 5 * 60 * 1000); // next 8:00am
  return new Date(t.getTime() + FOLLOW_UP_MIN * 60 * 1000);
}

function appFor_(alias) {
  const domain = alias.sendAsEmail.split('@')[1].toLowerCase();
  if (APPS[domain]) return APPS[domain];
  const name = (alias.displayName || domain).replace(/\s+(support|help|team)$/i, '');
  return { name: name, member: name + ' member' };
}

function firstName_(from) {
  const m = /^\s*"?([^"<@]+?)"?\s*</.exec(from);
  const first = m ? m[1].trim().split(/\s+/)[0] : '';
  return /^[A-Za-z][A-Za-z'.-]*$/.test(first) ? first.charAt(0).toUpperCase() + first.slice(1) : 'there';
}
