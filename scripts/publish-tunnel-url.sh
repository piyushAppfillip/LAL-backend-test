#!/bin/sh
# Publish the local test server's tunnel address, so test APKs find it.
# Writes server-url.txt alone on the `server-url` branch of the test repo (not the code branch).
# Usage: sh scripts/publish-tunnel-url.sh https://something.trycloudflare.com
set -e
URL="$1"
case "$URL" in https://*) ;; *) echo "Usage: $0 https://address"; exit 1;; esac
blob=$(printf '%s\n' "$URL" | git hash-object -w --stdin)
tree=$(printf '100644 blob %s\tserver-url.txt\n' "$blob" | git mktree)
commit=$(git commit-tree "$tree" -m "Test server address")
git -c credential.helper= -c "credential.helper=!gh auth git-credential" push --force https://github.com/piyushAppfillip/LAL-backend-test.git "$commit:refs/heads/server-url"
echo "Published $URL"
