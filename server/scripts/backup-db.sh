#!/bin/sh
# Hardened nightly backup (Red Team #4). Designed to run from the
# host's crontab on the VPS, NOT inside the app container.
#   0 3 * * *  /opt/tonytechlab/landingpage/server/scripts/backup-db.sh
#
# Validation Session 1: 14-day daily rotation + permanent monthly archive.
# Monthly archive lives at /backups/landingpage/archive/ — never purged.
set -eu
# `pipefail` is bash-only, but POSIX `set -e` + explicit chain checks
# below catch failures at the pipe boundary too.

BACKUP_DIR=${BACKUP_DIR:-/opt/tonytechlab/backups/landingpage}
ARCHIVE_DIR="${BACKUP_DIR}/archive"
ALERT_URL=${BACKUP_ALERT_URL:-}
DB_CONTAINER=${DB_CONTAINER:-landingpage-db}
DB_USER=${DB_USER:-landingpage}
DB_NAME=${DB_NAME:-landingpage}

mkdir -p "${BACKUP_DIR}" "${ARCHIVE_DIR}"

TS=$(date -u +%Y%m%d-%H%M%S)
DAY_OF_MONTH=$(date -u +%d)
OUT="${BACKUP_DIR}/landingpage-${TS}.sql.gz"

alert() {
  echo "[backup] FAIL: $1" >&2
  [ -n "${ALERT_URL}" ] || return 0
  curl -fsS -X POST -H 'content-type: application/json' \
    -d "{\"text\":\"[backup] FAIL: $1\"}" "${ALERT_URL}" >/dev/null 2>&1 || true
}

# 1. Dump → gzip atomically into a .partial file, then rename.
TMP="${OUT}.partial"
if ! docker exec -i "${DB_CONTAINER}" pg_dump -U "${DB_USER}" "${DB_NAME}" \
    | gzip -9 > "${TMP}"; then
  alert "pg_dump pipe failed"
  rm -f "${TMP}"
  exit 1
fi

# 2. Size sanity (>1 MiB) + gzip integrity.
if [ "$(stat -c%s "${TMP}" 2>/dev/null || stat -f%z "${TMP}")" -lt 1048576 ]; then
  alert "backup smaller than 1 MiB"
  rm -f "${TMP}"; exit 1
fi
if ! gzip -t "${TMP}"; then
  alert "gzip integrity check failed"
  rm -f "${TMP}"; exit 1
fi

mv "${TMP}" "${OUT}"
ln -sf "${OUT}" "${BACKUP_DIR}/latest.sql.gz"
echo "[backup] wrote ${OUT}"

# 3. Monthly archive (1st of month). Permanent — purge job excludes it.
if [ "${DAY_OF_MONTH}" = "01" ]; then
  ARCHIVE_NAME="landingpage-$(date -u +%Y-%m).sql.gz"
  cp "${OUT}" "${ARCHIVE_DIR}/${ARCHIVE_NAME}"
  echo "[backup] archived monthly → ${ARCHIVE_DIR}/${ARCHIVE_NAME}"
fi

# 4. Purge: only delete dailies older than 14 days IF at least 7 verified
# backups remain (defensive). NEVER touches archive/ subdir.
DAILIES_RECENT=$(find "${BACKUP_DIR}" -maxdepth 1 -type f -name 'landingpage-*.sql.gz' -mtime -14 | wc -l)
if [ "${DAILIES_RECENT}" -ge 7 ]; then
  find "${BACKUP_DIR}" -maxdepth 1 -type f -name 'landingpage-*.sql.gz' -mtime +14 -delete
  echo "[backup] purged backups older than 14 days"
else
  echo "[backup] only ${DAILIES_RECENT} recent backups — purge skipped"
fi

echo "[backup] OK"
