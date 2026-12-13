// Load ("hammer") test for a LOCAL copy of the app (never production): node scripts/load-test.cjs <playwright-state.json> [connections] [seconds] [lb,lbsmall,session,version,stats,home]
// Needs autocannon (npm i autocannon in a scratch folder, run with NODE_PATH pointing at it).
const autocannon = require('autocannon');
const fs = require('fs');
const state = JSON.parse(fs.readFileSync(process.argv[2]));
const cookie = state.cookies.map(c => `${c.name}=${c.value}`).join('; ');
const conns = Number(process.argv[3] || 200), dur = Number(process.argv[4] || 15);
const targets = (process.argv[5] || 'lb,lbsmall,session,version').split(',');
const urls = {
  lb: '/api/leaderboard?tournamentId=pga&fullField=true',
  lbsmall: '/api/leaderboard?tournamentId=masters',
  session: '/api/auth/session',
  version: '/api/version',
  stats: '/api/player-stats?name=Scottie%20Scheffler',
  home: '/',
};
(async () => {
  for (const t of targets) {
    const r = await autocannon({ url: 'http://localhost:3600' + urls[t], connections: conns, duration: dur, headers: { cookie } });
    const codes = Object.entries(r.statusCodeStats || {}).map(([k, v]) => `${k}:${v.count}`).join(' ');
    console.log(`${t.padEnd(8)} req/s avg ${Math.round(r.requests.average)}  p50 ${r.latency.p50}ms p97.5 ${r.latency.p97_5}ms p99 ${r.latency.p99}ms max ${r.latency.max}ms  errors ${r.errors} timeouts ${r.timeouts} non2xx ${r.non2xx}  [${codes}]`);
  }
})();
