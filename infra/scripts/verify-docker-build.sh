#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

BUILD_LOG="$(mktemp -t md-learning-docker-build.XXXXXX.log)"
COMPOSE_ENV_ARGS=()

cleanup() {
  rm -f "$BUILD_LOG"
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

explain_registry_failure() {
  cat >&2 <<'EOF'

Docker build failed while pulling images or downloading build dependencies.

If the failure mentions node:22-alpine, EOF, timeout, TLS, registry, failed to resolve, ECONNRESET, or ERR_SOCKET_TIMEOUT:
1. Test the default image directly:
   docker pull node:22-alpine
2. Configure Docker Desktop registry mirrors and, if needed, npm registry settings appropriate for your network.
3. Use NODE_IMAGE to point at an equivalent public or internal base image:
   NODE_IMAGE=<reachable-node-22-alpine-image> docker compose build

Do not commit private registry URLs to the repository. Keep overrides in your local .env or shell environment.
See .env.docker.example for the supported image override variables.
EOF
}

check_url() {
  local name="$1"
  local url="$2"
  local timeout="${3:-120}"
  local started_at now
  started_at="$(date +%s)"

  while true; do
    if curl -fsS --max-time 5 "$url" >/dev/null; then
      echo "$name is reachable at $url"
      return 0
    fi

    now="$(date +%s)"
    if (( now - started_at > timeout )); then
      echo "$name did not become reachable at $url within ${timeout}s." >&2
      docker compose ps >&2 || true
      exit 1
    fi
    sleep 3
  done
}

compose() {
  if ((${#COMPOSE_ENV_ARGS[@]})); then
    docker compose "${COMPOSE_ENV_ARGS[@]}" "$@"
  else
    docker compose "$@"
  fi
}

require_docker

if [[ -f .env.docker ]]; then
  COMPOSE_ENV_ARGS=(--env-file .env.docker)
  export API_ENV_FILE=.env.docker
elif [[ ! -f .env ]]; then
  echo "Missing .env. Create one with \`cp .env.example .env\`, or create Docker-specific settings with \`cp .env.docker.example .env.docker\`." >&2
  exit 1
fi

log "Validating Docker Compose config"
compose config --quiet

log "Building Docker images"
set +e
compose build 2>&1 | tee "$BUILD_LOG"
build_status="${PIPESTATUS[0]}"
set -e

if [[ "$build_status" -ne 0 ]]; then
  if grep -Eqi 'failed to resolve|failed to copy|registry|EOF|timeout|TLS|i/o timeout|network|ECONNRESET|ERR_SOCKET_TIMEOUT' "$BUILD_LOG"; then
    explain_registry_failure
  fi
  exit "$build_status"
fi

log "Starting full Docker Compose stack"
compose up -d

log "Checking routed endpoints"
check_url "Nginx user route" "http://localhost:8080/"
check_url "Nginx admin route" "http://localhost:8080/admin/login"
check_url "Nginx Swagger route" "http://localhost:8080/swagger"
check_url "API live endpoint" "http://localhost:4000/health/live"
check_url "Web login page" "http://localhost:3000/login"
check_url "Admin login page" "http://localhost:3001/admin/login"

log "Docker build and runtime verification completed"
