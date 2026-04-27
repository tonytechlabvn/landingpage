#!/bin/sh
# Weekly restore-test (Red Team #4). Cron suggestion:
#   0 4 * * 0  /opt/tonytechlab/landingpage/server/scripts/restore-test.sh
# Restores the latest backup into a scratch DB inside the same container,
# checks `admin_users` is non-empty, then drops the scratch DB.
set -eu

BACKUP_DIR=${BACKUP_DIR:-/opt/tonytechlab/backups/landingpage}
LATEST="${BACKUP_DIR}/latest.sql.gz"
DB_CONTAINER=${DB_CONTAINER:-landingpage-db}
DB_USER=${DB_USER:-landingpage}
SCRATCH_DB=landingpage_restore_test
ALERT_URL=${BACKUP_ALERT_URL:-}

alert() {
  echo "[restore-test] FAIL: $1" >&2
  [ -n "${ALERT_URL}" ] || return 0
  curl -fsS -X POST -H 'content-type: application/json' \
    -d "{\"text\":\"[restore-test] FAIL: $1\"}" "${ALERT_URL}" >/dev/null 2>&1 || true
}

if [ ! -e "${LATEST}" ]; then
  alert "no latest backup at ${LATEST}"
  exit 1
fi

echo "[restore-test] (re)creating scratch DB ${SCRATCH_DB}..."
docker exec "${DB_CONTAINER}" psql -U "${DB_USER}" -d postgres -c "DROP DATABASE IF EXISTS ${SCRATCH_DB};" >/dev/null
docker exec "${DB_CONTAINER}" psql -U "${DB_USER}" -d postgres -c "CREATE DATABASE ${SCRATCH_DB};" >/dev/null

echo "[restore-test] restoring ${LATEST}..."
if ! gunzip -c "${LATEST}" | docker exec -i "${DB_CONTAINER}" psql -U "${DB_USER}" -d "${SCRATCH_DB}" >/dev/null; then
  alert "psql restore failed"
  docker exec "${DB_CONTAINER}" psql -U "${DB_USER}" -d postgres -c "DROP DATABASE IF EXISTS ${SCRATCH_DB};" >/dev/null
  exit 1
fi

COUNT=$(docker exec "${DB_CONTAINER}" psql -U "${DB_USER}" -d "${SCRATCH_DB}" -tAc "SELECT count(*) FROM admin_users")
docker exec "${DB_CONTAINER}" psql -U "${DB_USER}" -d postgres -c "DROP DATABASE IF EXISTS ${SCRATCH_DB};" >/dev/null

if [ "${COUNT}" -lt 1 ]; then
  alert "restored DB has zero admin_users — backup may be corrupt"
  exit 1
fi
echo "[restore-test] OK (admin_users=${COUNT})"
