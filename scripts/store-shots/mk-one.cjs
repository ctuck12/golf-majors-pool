const { open } = require('./lib.cjs');
const OUT = process.env.OUT, MODE = process.env.MODE, CLOCK = process.env.CLOCK;
(async () => {
  const { b, p } = await open({ clock: CLOCK, wait: 14000, device: 'iPhone 15 Pro Max', viewport: { width: 430, height: 932 }, state: 'state-commish.json' });
  const nn = p.getByRole('button', { name: 'Not now' }); if (await nn.isVisible().catch(() => false)) { await nn.click(); await p.waitForTimeout(800); }
  const shot = async (n) => { await p.waitForTimeout(2500); await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('shot', n); };
  try {
  if (MODE === 'fees') {
    await p.getByRole('button', { name: /^Commish/ }).first().click(); await p.waitForTimeout(3000);
    await p.getByText('Entry Fee Tracker').first().click(); await shot('k-fees');
  } else if (MODE === 'scoring') {
    await p.getByRole('button', { name: /^Details/ }).first().click(); await p.waitForTimeout(3000);
    const h = p.getByText('Scoring System', { exact: true }).first(); await h.evaluate((el) => { window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 95); }); await shot('n-scoring');
  } else if (MODE === 'payout') {
    await p.getByRole('button', { name: /^Commish/ }).first().click(); await p.waitForTimeout(3000);
    await p.getByText('Payouts', { exact: true }).locator('visible=true').first().click({ timeout: 10000 }); await p.waitForTimeout(2000); await p.getByText('Payout Plan', { exact: true }).locator('visible=true').last().click({ timeout: 10000 }); await shot('o-payout');
  } else if (MODE === 'season') {
    await p.getByRole('button', { name: /^Reports/ }).first().click(); await p.waitForTimeout(1200);
    await p.getByText('Season Standings').first().click(); await p.waitForTimeout(3000); await p.evaluate(() => window.scrollTo(0, 0)); await shot('l-season');
    await p.getByRole('button', { name: /^Reports/ }).first().click(); await p.waitForTimeout(1200);
    await p.getByText('Hall of Champions').first().click(); await p.waitForTimeout(3000); await p.evaluate(() => window.scrollTo(0, 0)); await shot('m-hall');
  } else if (MODE === 'picks') {
    await p.getByRole('button', { name: /^My Entry/ }).first().click(); await p.waitForTimeout(2000);
    await p.getByRole('button', { name: /Make picks/i }).first().click(); await p.waitForTimeout(4000);
    const plus = (name) => { const last = name.split(' ').slice(-1)[0]; return p.locator(`xpath=//div[contains(., "${last}") and count(.//button[normalize-space()="+"])=1]//button[normalize-space()="+"]`).last(); };
    for (const n of (process.env.PICKS || 'Scottie Scheffler,Tommy Fleetwood,Sungjae Im,Wyndham Clark').split(',')) { await plus(n).click({ timeout: 6000 }).catch(() => console.log('NOT FOUND', n)); await p.waitForTimeout(600); }
    const r = p.getByText('Remaining Salary').first(); await r.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 90)); await shot('i-roster');
  }
  } catch (e) { console.log('FAIL', e.message.split('\n')[0]); }
  await b.close();
})();
