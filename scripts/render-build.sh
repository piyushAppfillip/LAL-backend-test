#!/usr/bin/env bash
# Render build for the test server. The two Google key files are not in git:
# add them in Render as Secret Files named firebase-admin.json and in-app-purchase.json.
set -euo pipefail
pick() { for f in "/etc/secrets/$1" "./$1"; do [ -f "$f" ] && { echo "$f"; return; }; done; echo "Missing secret file $1" >&2; exit 1; }
mkdir -p src/private-keys/firebase src/private-keys/in-app-purchase
cp "$(pick firebase-admin.json)" src/private-keys/firebase/lookalikematch-firebase-adminsdk-fbsvc-0517da363c.json
cp "$(pick in-app-purchase.json)" src/private-keys/in-app-purchase/lookalikematch-5f22e16df54d.json
npm ci --include=dev
npm run build
