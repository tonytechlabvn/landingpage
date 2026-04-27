#!/bin/sh
# Phase 07 — production entrypoint.
# Red Team #3: NO `|| true` masking failures. set -euo pipefail.
# Migrations run in a separate one-shot service (landingpage-migrate)
# in production (Red Team #12). This entrypoint runs idempotent
# bootstrap + integrity check then execs the server.
set -eu

echo "[entrypoint] bootstrap (idempotent INSERT ON CONFLICT DO NOTHING)..."
node dist/scripts/bootstrap.js

echo "[entrypoint] integrity check..."
node dist/scripts/integrity-check.js

echo "[entrypoint] starting server..."
exec node dist/index.js
