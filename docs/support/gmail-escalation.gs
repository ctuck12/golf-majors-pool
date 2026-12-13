/**
 * Escalations (third file in the "Support auto-sender" Apps Script project, named escalation.gs).
 * -----------------------------------------------------------------------------------------------
 * When the support agent can't answer or fix something, it labels the thread "Support/Needs Clayton"
 * and leaves Clayton a draft. This script makes sure the customer is never left wondering:
 *
 *  1. Right away: a "we've escalated this" email (from the address they wrote to, with its banner and
 *     signature), saying it went to the app's designer and lead developer, who will reach out within
 *     the hour (8am–8pm Central) or first thing in the morning. Customer emails never name Clayton.
 *  2. One hour later, if Clayton still hasn't replied: "we're still on it, you'll hear back by the
 *     end of the day" (or "tomorrow morning" late in the day), and a reminder email to Clayton.
 *  3. After that, nothing more goes to the customer until Clayton emails them himself.
 *  4. After Clayton has replied once, the thread is his. If the customer writes again and Clayton
 *     hasn't answered within the hour, the customer gets one short "our team has your message" note
 *     per message, and Clayton gets a reminder. (The agent leaves Clayton a suggested reply.)
 *  5. Every day at 5pm Central, Clayton gets a reminder for each customer still waiting on him (never
 *     overnight).
 *
 * It stops for a thread as soon as Clayton emails the customer (a reply in the thread or a new email, from any of his
 * addresses), when he labels it
 * "Support/Resolved", removes "Support/Needs Clayton", or labels it "Support/Agent can answer" (hands
 * it back to the agent). Only mail to a "Send mail as" address gets these emails, nothing is sent
 * between 8pm and 8am Central except the first acknowledgment, and a thread escalated more than
 * 12 hours before this script first saw it is left alone.
 *
 * Setup: add this file to the project (+ → Script → name it escalation), paste, save, then run
 * `setupEscalation` once and approve. It creates the labels and a 1-minute trigger.
 */

const ESC = {
  needs: 'Support/Needs Clayton',
  resolved: 'Support/Resolved',
  handBack: 'Support/Agent can answer',
  told: 'Support/Customer told',
};
const ESC_TZ = 'America/Chicago';
const OPEN_HOUR = 8; // "within the hour" is promised from 8:00am…
const CLOSE_HOUR = 20; // …until 8:00pm Central; outside that it's "first thing in the morning"
const FOLLOW_UP_MIN = 60; // follow-up and reminder this long after the customer was told
const REMIND_HOUR = 17; // daily reminder to Clayton for anyone still waiting
const STALE_HOURS = 12; // older escalations (from before this script) get nothing
const APPS = {
  'golfmajorspool.com': { name: 'Golf Majors Pool', member: 'Golf Majors Pool member' },
  'roundlink.app': { name: 'RoundLink', member: 'RoundLink member' },
};

function setupEscalation() {
  Object.values(ESC).forEach(labelNamed_);
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'checkEscalations')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('checkEscalations').timeBased().everyMinutes(1).create();
  checkEscalations();
}

function checkEscalations() {
  const label = GmailApp.getUserLabelByName(ESC.needs);
  if (!label) return;
  const threads = label.getThreads(0, 50).filter((t) => {
    const names = t.getLabels().map((l) => l.getName());
    return !names.includes(ESC.resolved) && !names.includes(ESC.handBack);
  });
  if (!threads.length) return;

  const sendAs = Gmail.Users.Settings.SendAs.list('me').sendAs || [];
  const ours = new Set(sendAs.map((s) => s.sendAsEmail.toLowerCase()));
  const aliases = sendAs.filter((s) => !s.isPrimary);
  const props = PropertiesService.getScriptProperties();
  const banners = {};
  const now = new Date();
  const today = Utilities.formatDate(now, ESC_TZ, 'yyyy-MM-dd');

  threads.forEach((thread) => {
    const key = 'esc:' + thread.getId();
    try {
      const st = JSON.parse(props.getProperty(key) || '{}');
      st.auto = st.auto || [];
      st.held = st.held || [];
      const save_ = () => props.setProperty(key, JSON.stringify(st));

      const real = thread.getMessages().filter((m) => !m.isDraft());
      const fromUs = (m) => ours.has(addressOf_(m.getFrom()));
      const customer = real.filter((m) => !fromUs(m));
      const clayton = real.filter((m) => fromUs(m) && !st.auto.includes(m.getId()));
      const lastCustomer = customer[customer.length - 1];
      const lastClayton = clayton[clayton.length - 1];
      if (!lastCustomer) return;
      // Clayton has answered the customer's latest message: nothing is owed.
      if (lastClayton && lastClayton.getDate() > lastCustomer.getDate()) return save_();
      // He emailed them outside the thread after their latest message: also nothing owed (no reminders).
      if (st.answeredFor === lastCustomer.getId()) return save_();

      const alias = aliasFor_(real, aliases);
      if (!alias) return; // not an app address: nothing to tell anyone
      const app = appFor_(alias);
      const name = firstName_(lastCustomer.getFrom());
      const send = (html, kind) => {
        sendAuto_(thread, lastCustomer, alias, html, banners, st);
        thread.addLabel(labelNamed_(ESC.told));
        st.lastAutoAt = Date.now();
        console.log(kind + ': ' + thread.getFirstMessageSubject());
      };

      if (!lastClayton) {
        // First time with Clayton: tell the customer right away, follow up after an hour.
        if (!st.toldAt) {
          if (now - lastCustomer.getDate() > STALE_HOURS * 3600 * 1000) { st.toldAt = 'skipped'; return save_(); }
          send(ackHtml_(name, app, inHours_(now)), 'Escalation email');
          st.toldAt = now.getTime();
          return save_();
        }
        if (st.toldAt === 'skipped') return save_();
        if (!st.followedAt && now >= followDue_(new Date(st.toldAt))) {
          // Clayton emailed them some other way (a new email instead of a reply): no follow-up, ever.
          if (emailedElsewhere_(lastCustomer, st.toldAt, fromUs, st)) { st.followedAt = 'replied'; st.answeredFor = lastCustomer.getId(); return save_(); }
          send(followUpHtml_(name, now), 'Follow-up email');
          st.followedAt = now.getTime();
          remind_(thread, lastCustomer, 'has waited an hour since we told them you would reply');
        }
        // After the follow-up, the customer hears nothing more from this script until Clayton emails them.
      } else {
        // Clayton has replied before and the customer wrote again: one "Clayton has it" note per message.
        const id = lastCustomer.getId();
        if (!st.held.includes(id) && now >= followDue_(lastCustomer.getDate())) {
          if (emailedElsewhere_(lastCustomer, lastCustomer.getDate().getTime(), fromUs, st)) { st.held.push(id); st.answeredFor = id; return save_(); }
          send(holdingHtml_(name, now), 'Holding email');
          st.held.push(id);
          remind_(thread, lastCustomer, 'replied to you an hour ago');
        }
      }

      const hour = Number(Utilities.formatDate(now, ESC_TZ, 'H'));
      if (hour >= REMIND_HOUR && hour < CLOSE_HOUR && st.remindedDay !== today) {
        remind_(thread, lastCustomer, 'is still waiting on a reply from you today');
        st.remindedDay = today;
      }
      save_();
    } catch (err) {
      console.error(thread.getFirstMessageSubject() + ': ' + err);
    }
  });
}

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
    htmlBody: '<p><b>' + who + '</b> ' + what + '.</p><p><a href="' + link + '">Open the thread</a></p>' +
      '<p style="color:#666">Reply to them, or label the thread "' + ESC.resolved + '" (done) or "' + ESC.handBack +
      '" (let the support agent take it back).</p>',
  });
}

function ackHtml_(name, app, open) {
  const when = open ? 'within the hour' : 'first thing in the morning';
  return '<p>Hi ' + name + ',</p>' +
    '<p>Thank you for reaching out to the ' + app.name + ' team, and we apologize for the trouble you\'re running into.</p>' +
    '<p>Our support team wasn\'t able to fully diagnose or fix this one, so we\'ve escalated it to the app\'s designer and lead developer. He\'ll reach back out to you ' + when +
    ', either with a solution or to let you know the issue has been resolved. If it isn\'t resolved by then, he or our team will reach out to let you know the next steps.</p>' +
    '<p>Thank you for your patience, and for being a loyal ' + app.member + '.</p>';
}

function followUpHtml_(name, now) {
  return '<p>Hi ' + name + ',</p>' +
    '<p>We wanted to let you know we\'re still looking into your issue and haven\'t forgotten about you. ' +
    'Our team is on it, and you\'ll hear back from us no later than ' + byWhen_(now) + '.</p>' +
    '<p>Thank you again so much for your patience as we work to resolve this.</p>';
}

function holdingHtml_(name, now) {
  return '<p>Hi ' + name + ',</p>' +
    '<p>Thanks for your reply. Our team has your message and is looking into it. You\'ll hear back from us no later than ' +
    byWhen_(now) + '.</p>' +
    '<p>Thank you for your patience.</p>';
}

function byWhen_(now) {
  return Number(Utilities.formatDate(now, ESC_TZ, 'H')) < REMIND_HOUR + 1 ? 'the end of the day' : 'tomorrow morning';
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
