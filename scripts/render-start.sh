#!/bin/sh
# Render test server start: put the secret key files where the code looks, add starting data, run.
set -e
put() { # secret file name, path under build/
  if [ -f "/etc/secrets/$1" ]; then mkdir -p "$(dirname "build/$2")"; cp "/etc/secrets/$1" "build/$2"; cp "/etc/secrets/$1" "src/$2" 2>/dev/null || true;
  else echo "Missing Render secret file $1"; exit 1; fi
}
put firebase-admin.json private-keys/firebase/lookalikematch-firebase-adminsdk-fbsvc-0517da363c.json
put in-app-purchase.json private-keys/in-app-purchase/lookalikematch-5f22e16df54d.json
node build/scripts/seed.js
exec node build/server.js
