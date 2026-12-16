#!/bin/bash
# usage: start.sh <FAKE_NOW>
SD=$(cd "$(dirname "$0")" && pwd)
cd "$SD/../.."
pkill -f "next dev -p 3600" ; sleep 1; rm -rf .next/dev
(REDIS_URL=redis://127.0.0.1:6380/3 DATABASE_URL=postgres://postgres@127.0.0.1:5433/shots USER_DATA_BACKEND=postgres CRON_SECRET=testsecret FAKE_NOW=$1 NODE_OPTIONS="--require $SD/fakedate.cjs" nohup npx next dev -p 3600 > /tmp/store-shots-server.log 2>&1 &)
for i in $(seq 1 60); do curl -s -o /dev/null http://localhost:3600/api/health 2>/dev/null && break; sleep 1; done
