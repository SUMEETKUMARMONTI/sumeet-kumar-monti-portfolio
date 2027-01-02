#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
docker compose version >/dev/null
docker info >/dev/null
if [ ! -f .env ]; then
  command -v openssl >/dev/null || { echo "Install OpenSSL first." >&2; exit 1; }
  sh scripts/configure.sh
fi
docker compose config -q
docker compose up --build -d
echo "Starting PrepPath at http://localhost:8088"
if command -v curl >/dev/null; then
  for attempt in $(seq 1 60); do
    if curl --max-time 4 -fs 'http://localhost:8088/api/v1/quick/questions?company=Startup&role=SDE' >/dev/null; then
      echo "Ready. Open http://localhost:8088"
      exit 0
    fi
    sleep 2
  done
  echo "API is not ready yet. Check docker compose logs --tail=80 backend." >&2
  exit 1
fi
