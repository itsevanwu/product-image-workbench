#!/usr/bin/env bash
set -euo pipefail
umask 027

if [[ ! ${SSH_ORIGINAL_COMMAND:-} =~ ^deploy\ ([0-9a-f]{40})$ ]]; then
  echo 'Expected a deployment revision.' >&2
  exit 1
fi

revision=${BASH_REMATCH[1]}
root=/srv/product-image-workbench
service=product-image-workbench.service
health=http://127.0.0.1:3100/workbench/api/health

exec 9>"$root/.deploy.lock"
flock -w 90 9

release=$(mktemp -d "$root/releases/$revision.XXXXXX")
pending_link="$root/.current-$$"
previous=$(readlink "$root/current" || true)
keep_release=false
cleanup() {
  rm -f -- "$pending_link"
  if [[ $keep_release == false ]]; then
    rm -rf -- "$release"
  fi
}
trap cleanup EXIT

tar -xzf - --no-same-owner --no-same-permissions -C "$release"
test -f "$release/server.js"
test -d "$release/.next/static"
test "$(cat "$release/revision.txt")" = "$revision"

activate() {
  ln -s -- "$1" "$pending_link"
  mv -Tf -- "$pending_link" "$root/current"
}

healthy() {
  local status
  for ((attempt=0; attempt<20; attempt++)); do
    status=$(curl --silent --max-time 2 --output /dev/null --write-out '%{http_code}' "$health") || true
    if [[ $status == 200 ]]; then
      return 0
    fi
    sleep 1
  done
  return 1
}

activate "$release"
if sudo -n /usr/bin/systemctl restart "$service" && healthy; then
  keep_release=true
  printf 'Activated %s\n' "$revision"
  exit 0
fi

echo 'New release failed its local health check.' >&2
if [[ -n $previous ]]; then
  activate "$previous"
  sudo -n /usr/bin/systemctl restart "$service"
else
  rm -f -- "$root/current"
fi
exit 1
