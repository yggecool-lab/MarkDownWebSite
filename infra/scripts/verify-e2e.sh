#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

API_URL="${API_URL:-http://localhost:4000}"
WEB_URL="${WEB_URL:-http://localhost:3000}"
ADMIN_URL="${ADMIN_URL:-http://localhost:3001}"

check_url() {
  local name="$1"
  local url="$2"
  if ! curl -fsS --max-time 5 "$url" >/dev/null; then
    echo "$name is not reachable at $url." >&2
    echo "Start the local stack with \`pnpm dev\`, then rerun this script." >&2
    exit 1
  fi
}

check_url "API" "$API_URL/health/ready"
check_url "Web" "$WEB_URL/login"
check_url "Admin" "$ADMIN_URL/admin/login"

pnpm --filter @md-learning/api test:e2e
pnpm --filter @md-learning/web test:e2e
pnpm --filter @md-learning/admin test:e2e
