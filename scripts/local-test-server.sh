#!/bin/sh
# Run this PC as the test server for test APKs (Git Bash): backend + Cloudflare tunnel,
# then publish the tunnel's address so the APKs find it. Leave the window open; Ctrl+C stops both.
# Needs: Postgres and Redis running locally, `npm run build` done, cloudflared installed.
cd "$(dirname "$0")/.."
CF="${CLOUDFLARED:-/c/Program Files (x86)/cloudflared/cloudflared.exe}"
LOG="${TMPDIR:-/tmp}/lal-tunnel.log"

TEST_OTP=123456 TEST_PURCHASES=true AWS_REKOGNITION_COLLECTION_ID=users-collection-test \
TS_NODE_TRANSPILE_ONLY=true TS_NODE_PROJECT=tsconfig.json NODE_ENV=development \
  node --no-experimental-strip-types -r ts-node/register build/server.js &
SERVER=$!
"$CF" tunnel --no-autoupdate --url http://localhost:3002 > "$LOG" 2>&1 &
TUNNEL=$!
trap 'kill $SERVER $TUNNEL 2>/dev/null' INT TERM EXIT

URL=""
for i in $(seq 1 60); do
  URL=$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$LOG" | head -1)
  [ -n "$URL" ] && break; sleep 1
done
[ -z "$URL" ] && { echo "Tunnel did not start; see $LOG"; exit 1; }
sh scripts/publish-tunnel-url.sh "$URL"
echo "Test server is live at $URL. Restart the app on the phones to pick it up."
wait $SERVER
