// iPad 13" App Store screenshots (2064×2752) from the IPAD=1 captures in raw-ipad/ (see README).
// LAND=1: the landscape set (2752×2064) from the IPAD=land captures in raw-ipad-land/.
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const LAND = !!process.env.LAND;
const portraitShots = [
  ['a-standings', 'Your golf pool, live every shot', 'Standings and payouts move with the leaders'],
  ['f-leaderboard', 'The full leaderboard, built in', 'See how many in your pool picked each golfer'],
  ['j-commish', 'Run your league in minutes', 'Payouts, fees, invites and reminders built in'],
  ['b-roster', 'Tap anyone to see their team', 'Every golfer, salary and live point total'],
  ['e-prev', 'Hole-by-hole scorecards', 'Every birdie and bogey as it happens'],
  ['c-breakdown', 'Where every point comes from', 'Birdies, bonuses and finish, broken down'],
  ['g-info', 'Bios, stats and career results', 'For every golfer in the field'],
  ['n-scoring', 'Simple scoring, every shot counts', 'Birdies, bonuses and finishing position'],
  ['i-roster', 'Pick 6 under the salary cap', 'Real fields and salaries for every major'],
  ['o-payout', 'Payouts worked out for you', 'Set your plan once, every pot splits itself'],
];
// Sideways the leaderboard sits beside the standings, so it has no shot of its own.
const shots = LAND ? portraitShots.filter(([f]) => f !== 'f-leaderboard').map((s) => s[0] === 'a-standings' ? [s[0], s[1], 'Standings, the leaderboard and payouts, side by side'] : s) : portraitShots;
const W = LAND ? 2752 : 2064, H = LAND ? 2064 : 2752;
const src = path.join(__dirname, LAND ? 'raw-ipad-land' : 'raw-ipad');
const out = path.join(__dirname, LAND ? 'out-ipad-land' : 'out-ipad'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  for (const [i, [file, title, sub]] of shots.entries()) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(file)) continue;
    const img = 'data:image/png;base64,' + fs.readFileSync(path.join(src, file + '.png')).toString('base64');
    await p.setContent(`<!doctype html><html><head><style>
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@600;800;900&display=swap');
      *{margin:0;box-sizing:border-box} body{width:${W}px;height:${H}px;overflow:hidden;font-family:Inter,-apple-system,Helvetica,sans-serif;
        background:radial-gradient(120% 70% at 50% 0%,#2a6db0 0%,#16426f 45%,#0b2442 100%);position:relative}
      .glow{position:absolute;left:50%;top:1300px;width:2400px;height:2000px;transform:translateX(-50%);background:radial-gradient(circle,rgba(110,190,255,.3),transparent 60%)}
      h1{position:absolute;top:${LAND ? 95 : 150}px;width:100%;text-align:center;color:#fff;font-weight:900;font-size:124px;line-height:1.04;letter-spacing:-.025em;text-shadow:0 6px 30px rgba(0,0,0,.25)}
      p{position:absolute;top:${LAND ? 250 : 310}px;width:100%;text-align:center;color:#f2c94c;font-weight:800;font-size:60px}
      .pad{position:absolute;top:${LAND ? 420 : 470}px;left:50%;transform:translateX(-50%);width:${LAND ? 2290 : 1720}px;height:${LAND ? 1624 : 2280}px;border-radius:110px;background:#0a0f16;padding:40px;
        box-shadow:0 60px 140px rgba(0,0,0,.55),inset 0 0 0 6px #2b3644}
      .screen{width:100%;height:100%;border-radius:72px;overflow:hidden;background:#edf2f8}
      .screen img{width:100%;display:block}
    </style></head><body><div class="glow"></div><h1>${title}</h1><p>${sub}</p>
      <div class="pad"><div class="screen"><img src="${img}"></div></div></body></html>`);
    await p.waitForTimeout(1200);
    await p.screenshot({ path: path.join(out, `${String(i + 1).padStart(2, '0')}-${file.slice(2)}.png`) });
  }
  await b.close();
})();
