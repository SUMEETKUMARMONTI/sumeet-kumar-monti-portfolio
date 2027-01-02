#!/bin/sh
set -eu
test -f backend/target/preppath-1.0.0.jar
test -f frontend/dist/index.html
chmod -R a+rX frontend/dist
chmod a+r backend/target/preppath-1.0.0.jar frontend/nginx.conf
docker compose -f docker-compose.yml -f compose.runtime.yml up --no-build -d
