#!/bin/sh
# Render test server start: put the key files where the code looks, add starting data, run.
# Each key comes from a Render secret file, or else from an environment variable holding the JSON.
set -e
put() { # secret file name, env var name, path under build/
  mkdir -p "$(dirname "build/$3")" "$(dirname "src/$3")"
  if [ -f "/etc/secrets/$1" ]; then cp "/etc/secrets/$1" "build/$3";
  else
    eval "val=\${$2:-}"
    if [ -z "$val" ]; then echo "Missing key: add secret file $1 or environment variable $2"; exit 1; fi
    printf '%s' "$val" > "build/$3"
  fi
  cp "build/$3" "src/$3"
}
put firebase-admin.json FIREBASE_ADMIN_JSON private-keys/firebase/lookalikematch-firebase-adminsdk-fbsvc-0517da363c.json
put in-app-purchase.json IN_APP_PURCHASE_JSON private-keys/in-app-purchase/lookalikematch-5f22e16df54d.json
node build/scripts/seed.js
exec node build/server.js
