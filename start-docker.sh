#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

if ! docker compose version >/dev/null 2>&1; then
  echo "Docker Compose is unavailable. Start Docker and verify: docker compose version" >&2
  exit 1
fi

echo "Starting the app and Cloudflare Quick Tunnel with Compose Watch."
echo "Press Ctrl+C to stop the Compose services."
docker compose up --build --watch
