import { fillDemoLeague } from '../../app/lib/demo-league';
console.log(JSON.stringify(await fillDemoLeague('demo-video')).slice(0, 600));
process.exit(0);
