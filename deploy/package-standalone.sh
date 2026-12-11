#!/usr/bin/env bash
set -euo pipefail
release=.next/standalone
test -f "$release/server.js"
mkdir -p "$release/.next" "$release/scripts" "$release/prisma"
cp -a .next/static "$release/.next/"
if [[ -d public ]]; then cp -a public "$release/"; fi
cp -a prisma/migrations "$release/prisma/"
cp scripts/migrate.mjs "$release/scripts/"
if ! grep -Fq '// Keep server.js as the stable systemd entry point' "$release/server.js"; then
  mv "$release/server.js" "$release/next-server.cjs"
fi
test -f "$release/next-server.cjs"
cp deploy/start-release.cjs "$release/server.js"
if find "$release" -type f -name '.env*' -print -quit | grep -q .; then
  echo 'Environment file found in the deployment output.' >&2
  exit 1
fi
