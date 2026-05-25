#!/usr/bin/env bash
set -euo pipefail

docker run --rm --network jiagou_default minio/mc:RELEASE.2024-12-18T13-15-44Z \
  sh -c "mc alias set local http://minio:9000 ${MINIO_ROOT_USER:-minioadmin} ${MINIO_ROOT_PASSWORD:-minioadmin} && mc mb -p local/${S3_BUCKET:-md-learning} || true"
