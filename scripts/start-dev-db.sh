#!/usr/bin/env bash
set -euo pipefail

project_root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
pg_bin=${WORKBENCH_PG_BIN:-"$project_root/data/tools/Postgres.app/Contents/Versions/17/bin"}
cluster="$project_root/data/dev-postgres"

if [[ ! -x "$pg_bin/pg_ctl" || ! -f "$cluster/PG_VERSION" ]]; then
  echo "This project's local PostgreSQL cluster is not initialized on this machine." >&2
  exit 1
fi

if "$pg_bin/pg_ctl" -D "$cluster" status >/dev/null 2>&1; then
  echo "Workbench development PostgreSQL is already running."
  exit 0
fi

exec "$pg_bin/pg_ctl" -D "$cluster" -l "$cluster/server.log" -w start
