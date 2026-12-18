const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const shots = [
  ['a-standings', 'Your golf pool,<br>live every shot', 'Standings and payouts move with the leaders'],
  ['f-leaderboard', 'The full leaderboard,<br>built in', 'See how many in your pool picked each golfer', '#edf2f8'],
  ['j-commish', 'Run your league<br>in minutes', 'Payouts, fees, invites and reminders built in'],
  ['b-roster', 'Tap anyone to see<br>their team', 'Every golfer, salary and live point total'],
  ['e-prev', 'Hole-by-hole<br>scorecards', 'Every birdie and bogey as it happens'],
  ['c-breakdown', 'Know where every<br>point comes from', 'Birdies, bonuses and finish, broken down'],
  ['g-info', 'Bios, stats and<br>career results', 'For every golfer in the field'],
  ['n-scoring', 'Simple scoring,<br>every shot counts', 'Birdies, bonuses and finishing position', '#edf2f8', -52],
  ['i-roster', 'Pick 6 under the<br>salary cap', 'Real fields and salaries for every major', '#edf2f8'],
  ['o-payout', 'Payouts worked<br>out for you', 'Set your plan once, every pot splits itself'],
];
const src = path.join(__dirname, 'raw');
const out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1290, height: 2796 }, deviceScaleFactor: 1 });
  for (const [i, [file, title, sub, bar, shift]] of shots.entries()) {
    // ONLY=n-scoring,o-payout re-renders just those (from their raw shots).
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(file)) continue;
    const img = 'data:image/png;base64,' + fs.readFileSync(path.join(src, file + '.png')).toString('base64');
    await p.setContent(`<!doctype html><html><head><style>
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@600;800;900&display=swap');
      *{margin:0;box-sizing:border-box} body{width:1290px;height:2796px;overflow:hidden;font-family:Inter,-apple-system,Helvetica,sans-serif;
        background:radial-gradient(120% 70% at 50% 0%,#2a6db0 0%,#16426f 45%,#0b2442 100%);position:relative}
      .glow{position:absolute;left:50%;top:1400px;width:1500px;height:1500px;transform:translateX(-50%);background:radial-gradient(circle,rgba(110,190,255,.35),transparent 60%)}
      .logo{position:absolute;top:120px;left:50%;transform:translateX(-50%);height:${i===0?150:110}px}
      h1{position:absolute;top:200px;width:100%;text-align:center;color:#fff;font-weight:900;font-size:118px;line-height:1.04;letter-spacing:-.025em;text-shadow:0 6px 30px rgba(0,0,0,.25)}
      p{position:absolute;top:470px;width:100%;text-align:center;color:#f2c94c;font-weight:800;font-size:50px;letter-spacing:-.005em}
      .phone{position:absolute;top:640px;left:50%;transform:translateX(-50%);width:1000px;height:2088px;border-radius:150px;background:#0a0f16;padding:34px;
        box-shadow:0 60px 140px rgba(0,0,0,.55),inset 0 0 0 6px #2b3644}
      .screen{width:100%;height:100%;border-radius:118px;overflow:hidden;background:#fff}
      .screen img{width:100%;display:block}
      .bar{position:absolute;left:34px;right:34px;top:34px;height:150px;border-radius:118px 118px 0 0;display:flex;align-items:center;padding:20px 0 0 110px;font-weight:700;font-size:44px;color:#0b1b2b}.island{z-index:2;position:absolute;top:62px;left:50%;transform:translateX(-50%);width:290px;height:84px;border-radius:50px;background:#000}
    </style></head><body><div class="glow"></div>
      <h1>${title}</h1><p>${sub}</p>
      <div class="phone"><div class="screen" style="background:#edf2f8"><img src="${img}" style="margin-top:${shift||0}px"></div><div class="island"></div>${bar ? `<div class="bar" style="background:${bar}"><span>9:41</span></div>` : ''}</div></body></html>`);
    await p.waitForTimeout(1200);
    await p.screenshot({ path: path.join(out, `${String(i + 1).padStart(2, '0')}-${file.slice(2)}.png`) });
  }
  await b.close();
})();