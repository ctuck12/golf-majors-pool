const { open } = require('./lib.cjs');
const OUT = process.env.OUT;
const X = (p) => p.locator('button:has(svg.lucide-x):visible, button:text-is("✕"):visible').last();
(async () => {
  const { b, p } = await open({ clock: '2026-06-19T19:00:00Z', wait: 14000, device: 'iPhone 15 Pro Max', viewport: { width: 430, height: 932 }, state: 'state-commish.json' });
  const notNow = p.getByRole('button', { name: 'Not now' }); if (await notNow.isVisible().catch(() => false)) { await notNow.click(); await p.waitForTimeout(800); }
  const shot = async (n) => { await p.waitForTimeout(2500); await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('shot', n); };
  const step = async (name, fn) => { try { await fn(); } catch (e) { console.log('FAIL', name, e.message.split('\n')[0]); } };
  const closeAll = async () => { for (let i = 0; i < 4; i++) { if (await X(p).isVisible().catch(() => false)) { await X(p).click(); await p.waitForTimeout(600); } } };
  await shot('a-standings');
  const member = process.env.MEMBER;
  await step('roster', async () => { await (member ? p.getByText(member).first() : p.locator('tr[data-entry-id]').first()).click({ timeout: 8000 }); await shot('b-roster'); });
  const golfer = process.env.GOLFER;
  await step('breakdown', async () => { await (golfer ? p.locator('.breakdown-golfer-name', { hasText: golfer }) : p.locator('.breakdown-golfer-name')).first().click({ timeout: 8000 }); await shot('c-breakdown'); await X(p).click(); await p.waitForTimeout(800); });
  await step('scorecard', async () => { const card = golfer ? p.locator('button', { has: p.locator('.breakdown-golfer-name', { hasText: golfer }) }).first() : p.locator('body'); await card.getByRole('button', { name: /round 2/i }).first().click({ timeout: 8000 }); await shot('d-scorecard'); });
  await step('prev', async () => { await p.getByText('Previous Rounds').first().click({ timeout: 8000 }); await shot('e-prev'); });
  await step('close', closeAll);
  await step('leaderboard', async () => {
    const h = p.getByText(/Leaderboard$/).first(); await h.evaluate((el) => { const y = el.getBoundingClientRect().top + window.scrollY - 24; window.scrollTo(0, y); }); await shot('f-leaderboard');
  });
  await step('info', async () => { await p.getByRole('button', { name: /^Player info:/ }).first().click({ timeout: 8000 }); await p.waitForTimeout(8000); await shot('g-info'); });
  await step('close2', closeAll);
  await step('commish', async () => { await p.evaluate(() => window.scrollTo(0, 0)); await p.getByRole('button', { name: /^Commish/ }).first().click({ timeout: 8000 }); await p.waitForTimeout(3000); await shot('j-commish'); });
  await b.close();
})();
