#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

API_READY_URL="${API_READY_URL:-http://localhost:4000/health/ready}"
COMPOSE_LOG="$(mktemp -t md-learning-verify-dev.XXXXXX.log)"

cleanup() {
  rm -f "$COMPOSE_LOG"
}
trap cleanup EXIT

log() {
  printf '\n[%s] %s\n' "$(date '+%H:%M:%S')" "$*"
}

require_docker() {
  if ! docker info >/dev/null 2>&1; then
    echo "Docker daemon is not running. Start Docker Desktop, then rerun this script." >&2
    exit 1
  fi
}

wait_for_service() {
  local service="$1"
  local timeout="${2:-120}"
  local started_at
  started_at="$(date +%s)"

  while true; do
    local container_id status now
    container_id="$(docker compose ps -q "$service" 2>/dev/null || true)"
    if [[ -n "$container_id" ]]; then
      status="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$container_id" 2>/dev/null || true)"
      if [[ "$status" == "healthy" || "$status" == "running" ]]; then
        echo "$service is $status"
        return 0
      fi
    fi

    now="$(date +%s)"
    if (( now - started_at > timeout )); then
      echo "Timed out waiting for $service to become healthy." >&2
      docker compose ps "$service" >&2 || true
      exit 1
    fi
    sleep 2
  done
}

require_docker

if [[ ! -f .env ]]; then
  echo "Missing .env. Create it with: cp .env.example .env" >&2
  exit 1
fi

log "Starting postgres, redis, and minio"
set +e
docker compose up -d postgres redis minio 2>&1 | tee "$COMPOSE_LOG"
compose_status="${PIPESTATUS[0]}"
set -e
if [[ "$compose_status" -ne 0 ]]; then
  if grep -Eqi 'failed to resolve|failed to copy|pull|registry|EOF|timeout|TLS|i/o timeout|network' "$COMPOSE_LOG"; then
    cat >&2 <<'EOF'

Docker failed while pulling middleware images.

Try one of these options:
1. Configure a Docker Desktop registry mirror for your network.
2. Override only the affected public images, for example:
   POSTGRES_IMAGE=postgres:13 MINIO_IMAGE=<reachable-minio-image> pnpm verify:dev
3. Put local overrides in .env; do not commit private registry URLs.

EOF
  fi
  exit "$compose_status"
fi

log "Waiting for Docker services"
wait_for_service postgres
wait_for_service redis
wait_for_service minio

log "Syncing database schema"
pnpm db:push

log "Seeding database"
pnpm db:seed

log "Checking API readiness if the API is already running"
if curl -fsS --max-time 5 "$API_READY_URL"; then
  printf '\nAPI is ready at %s\n' "$API_READY_URL"
else
  printf '\nAPI is not running or not ready at %s.\n' "$API_READY_URL"
  printf 'This does not mean PostgreSQL or Redis failed. Start the app with `pnpm dev`, then check the URL again.\n'
fi

log "Development middleware verification completed"
