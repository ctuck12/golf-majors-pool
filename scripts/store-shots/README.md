# App Store screenshots (iPhone 6.9", 1290×2796)

Makes the 10 captioned App Store screenshots from a local test copy of the app: a made-up "Demo League"
(commissioner Pat Sullivan, 12 sample members) during a live second round of the 2026 U.S. Open, built
from the real final results. Captions and upload order: `docs/marketing/APP_STORE_LISTING.md`.
Nothing here touches production. Run every command from the repo root.

## 1. Services (Postgres on 5433, Redis on 6380)

```
mkdir -p /var/lib/pgshots && chown postgres /var/lib/pgshots
su postgres -c "/usr/lib/postgresql/16/bin/initdb -D /var/lib/pgshots/data -A trust -U postgres"
su postgres -c "/usr/lib/postgresql/16/bin/pg_ctl -D /var/lib/pgshots/data -o '-p 5433 -k /tmp' -l /var/lib/pgshots/log start"
redis-server --port 6380 --daemonize yes --save ''
psql -h /tmp -p 5433 -U postgres -c "create database shots"
```
(Keep the Postgres data out of the session scratchpad: its permissions get reset and Postgres stops.)

## 2. Real 2026 U.S. Open results

```
scripts/store-shots/start.sh 2026-06-22T12:00:00Z      # dev server on :3600, server clock faked
curl -s localhost:3600/ >/dev/null                      # first load creates the tables
curl -s -H "Authorization: Bearer testsecret" localhost:3600/api/cron/refresh-scores
# If the U.S. Open comes back as season 2027, set it to 2026:
redis-cli -p 6380 -n 3 set live-season:us-open '{"season":2026,"espnEventId":"401811952"}'
redis-cli -p 6380 -n 3 set espn-event-ids:v1 '{"401811952":{"tournamentId":"us-open","season":2026}}'
```

## 3. Demo league and commissioner

```
Q="psql -h /tmp -p 5433 -U postgres shots -qc"
$Q "insert into users (id,email,display_name,password_hash,password_salt,email_verified_at,venmo,created_at,tips,phone_declined) values ('commish','commish@example.com','Pat Sullivan','x','x',now(),'Pat-Sullivan','2026-01-01','{\"off\":true,\"seen\":[\"welcome\"]}',true)"
$Q "insert into leagues (id,name,join_code,plan,member_limit,paid_season,created_by,venmo_enabled,payout_plan) values ('demo-video','Demo League','BIRDIE26','thirty',30,2026,'commish',true,'{\"places\":[{\"mode\":\"percent\",\"value\":70},{\"mode\":\"rest\",\"value\":0},{\"mode\":\"fee\",\"value\":2}],\"roundTo\":5}')"
$Q "update users set active_league_id='demo-video' where id='commish'; insert into league_members (league_id,user_id,role) values ('demo-video','commish','commissioner')"
REDIS_URL=redis://127.0.0.1:6380/3 DATABASE_URL=postgres://postgres@127.0.0.1:5433/shots USER_DATA_BACKEND=postgres \
  FAKE_NOW=2026-06-22T12:00:00Z NODE_OPTIONS="--require $PWD/scripts/store-shots/fakedate.cjs" \
  npx tsx --tsconfig tsconfig.json scripts/store-shots/fill.mts
# Salaries for the live U.S. Open (from the demo league's stand-in list):
psql -h /tmp -p 5433 -U postgres shots -Atc "select demo_salaries->'us-open' from leagues where id='demo-video'" | python3 -c "
import json,sys,subprocess; d=json.loads(sys.stdin.read()); m={k:{'salary':v,'worldRank':None} for k,v in d.items()}
subprocess.run(['redis-cli','-p','6380','-n','3','set','salary-overrides:v3:us-open',json.dumps({'map':m,'updatedAt':'2026-06-15T12:00:00Z','count':len(m)})])"
# Sign-in cookie for Playwright (writes state-commish.json):
cd scripts/store-shots && python3 -c "
import json,secrets,hashlib,subprocess; t=secrets.token_hex(32); h=hashlib.sha256(t.encode()).hexdigest()
subprocess.run(['psql','-h','/tmp','-p','5433','-U','postgres','shots','-qc',f\"insert into sessions (token_hash,user_id,expires_at) values ('{h}','commish',now()+interval '2 years')\"])
json.dump({'cookies':[{'name':'golf-pool-session','value':t,'domain':'localhost','path':'/','httpOnly':True,'secure':False,'sameSite':'Lax','expires':-1}],'origins':[]},open('state-commish.json','w'))"; cd ../..
```

## 4. Capture (Playwright is pre-installed globally: `NODE_PATH=$(npm root -g)`)

```
REDIS_URL=redis://127.0.0.1:6380/3 npx tsx --tsconfig tsconfig.json scripts/store-shots/live-uso.mts   # final → live round 2
scripts/store-shots/start.sh 2026-06-19T19:00:00Z
cd scripts/store-shots && mkdir -p raw
MEMBER="Josh Patel" GOLFER="Justin Thomas" OUT=raw NODE_PATH=$(npm root -g) node cap.cjs     # standings, roster, breakdown, scorecards, leaderboard, player info, Commish
for m in scoring payout; do OUT=raw MODE=$m CLOCK=2026-06-19T19:00:00Z NODE_PATH=$(npm root -g) node mk-one.cjs; done
cd ../..
# Pick sheet (The Players 2027, picks open):
psql -h /tmp -p 5433 -U postgres shots -qc "update leagues set paid_season=2027 where id='demo-video'; update league_tournaments set picks_open=true, state_season=2027 where league_id='demo-video' and tournament_id='players'; delete from rosters where user_id='commish' and tournament_id='players'"
REDIS_URL=redis://127.0.0.1:6380/3 npx tsx --tsconfig tsconfig.json scripts/store-shots/sal.mts
scripts/store-shots/start.sh 2027-03-09T15:00:00Z
cd scripts/store-shots && OUT=raw MODE=picks CLOCK=2027-03-09T15:00:00Z NODE_PATH=$(npm root -g) node mk-one.cjs
```
The scoring shot (#8) needs no season pool: `update leagues set season_fee=null where id='demo-video'` before capturing it.
`MEMBER` is the standings row to open (the leader works best) and `GOLFER` one of their golfers who
has finished round 2. Check the raw shots before rendering.

## 5. Render and zip

```
NODE_PATH=$(npm root -g) node make.cjs        # writes out/01-standings.png … out/10-payout.png
cd out && zip -q ../GMP-App-Store-Screenshots.zip *.png
```
App Store Connect's iPhone box ("iPhone with Dynamic Island, medium display") takes 1206×2622, not
1290×2796. Make that set from `out/` (scale to 2622 tall, crop 2px each side):
```
python3 -c "from PIL import Image;import os;os.makedirs('out-63',exist_ok=True)
[Image.open('out/'+f).convert('RGB').resize((1210,2622),Image.LANCZOS).crop((2,0,1208,2622)).save('out-63/'+f) for f in os.listdir('out')]"
```
iPad set (2064×2752 for the 13" slot, 10 shots, captured on the 11" layout): run the same captures with `IPAD=1` and `OUT=raw-ipad` (cap.cjs, then
mk-one.cjs for payout; the iPad Details and pick-sheet shots are taken scrolled to the top), then
`NODE_PATH=$(npm root -g) node make-ipad.cjs` writes `out-ipad/`. The leaderboard shot is scrolled so its card's
top sits just under the screen top. The Commish, Details and pick-sheet shots are taken on the 13" layout
(viewport 1032×1376, no `scale`): there the Commish tiles sit three across so the page fits one screen, and
the roster sits beside the pick list.

iPad landscape set (2752×2064, 9 shots: the leaderboard sits beside the standings): the same captures with
`IPAD=land` and `OUT=raw-ipad-land` (an 11" iPad held sideways, 1194×834 at 2x), then
`LAND=1 NODE_PATH=$(npm root -g) node make-ipad.cjs` writes `out-ipad-land/`.

`live-uso.mts restore` puts the final U.S. Open results back. Stop the server with `pkill -f "next dev -p 3600"`
and delete `.next/dev` afterwards.
