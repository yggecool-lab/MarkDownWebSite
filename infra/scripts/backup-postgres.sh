#!/usr/bin/env bash
set -euo pipefail

mkdir -p infra/backups
timestamp=$(date +"%Y%m%d-%H%M%S")
container=$(docker compose ps -q postgres)

if [[ -z "${container}" ]]; then
  echo "postgres container is not running"
  exit 1
fi

docker exec "${container}" pg_dump -U "${POSTGRES_USER:-md_learning}" "${POSTGRES_DB:-md_learning}" > "infra/backups/postgres-${timestamp}.sql"
echo "created infra/backups/postgres-${timestamp}.sql"
