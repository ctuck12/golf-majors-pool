const { chromium, devices } = require('playwright');
// IPAD=1 captures at a 13" iPad screen (1032×1376 points, 2x = 2064×2752) instead of the phone.
exports.screen = () => process.env.IPAD ? { device: 'iPad Pro 11', viewport: { width: 1032, height: 1376 } } : { device: 'iPhone 15 Pro Max', viewport: { width: 430, height: 932 } };
exports.open = async (opts = {}) => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices[opts.device || 'iPhone 13'], ...(opts.viewport ? { viewport: opts.viewport } : {}), storageState: __dirname + '/' + (opts.state || 'state.json'), ...(opts.video ? { recordVideo: { dir: opts.video, size: { width: 390, height: 844 } } } : {}) });
  const p = await ctx.newPage();
  if (opts.clock) await p.clock.install({ time: new Date(opts.clock) });
  if (opts.route) await opts.route(p);
  await p.addInitScript(() => { const s = document.createElement('style'); s.textContent = 'nextjs-portal{display:none!important}'; document.addEventListener('DOMContentLoaded', () => document.head.appendChild(s)); });
  await p.goto('http://localhost:3600/'); await p.waitForTimeout(opts.wait ?? 5000);
  return { b, ctx, p };
};
