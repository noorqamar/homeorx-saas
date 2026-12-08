#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/home/noorulqamar/homeorx-saas}"
BACKUP_DIR="${BACKUP_DIR:-/home/noorulqamar/homeorx-backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

if [ ! -f "$APP_DIR/.env" ]; then
  echo "ERROR: $APP_DIR/.env not found" >&2
  exit 1
fi

set -a
. "$APP_DIR/.env"
set +a

mkdir -p "$BACKUP_DIR"
chmod 750 "$BACKUP_DIR"

STAMP=$(date -u +"%Y%m%d_%H%M%SZ")
OUT_FILE="$BACKUP_DIR/homeorx_prod_${STAMP}.json.gz"
SHA_FILE="${OUT_FILE}.sha256"

# Single-threaded psql logical dump of all public tables (avoids CloudLinux LVE Tokio thread limits)
TMP_JSON=$(mktemp)
trap 'rm -f "$TMP_JSON"' EXIT

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -tA <<'SQL' > "$TMP_JSON"
SELECT '{' || string_agg(
  to_json(tablename)::text || ':' ||
  COALESCE(
    (
      SELECT (xpath('//*[local-name()="r"]/text()', query_to_xml(
        format('SELECT COALESCE(json_agg(t), ''[]''::json)::text AS r FROM public.%I t', tablename),
        false, true, ''
      )))[1]::text
    ),
    '[]'
  ),
  ','
  ORDER BY tablename
) || '}'
FROM pg_tables
WHERE schemaname = 'public';
SQL

gzip -9 -c "$TMP_JSON" > "$OUT_FILE"
chmod 600 "$OUT_FILE"
sha256sum "$OUT_FILE" > "$SHA_FILE"
chmod 600 "$SHA_FILE"

# Verify archive integrity
gzip -t "$OUT_FILE"
sha256sum -c "$SHA_FILE" >/dev/null

# Retention cleanup
find "$BACKUP_DIR" -maxdepth 1 -name 'homeorx_prod_*' -mtime "+$RETENTION_DAYS" -delete

SIZE_BYTES=$(wc -c < "$OUT_FILE")
echo "Backup verified: $OUT_FILE ($SIZE_BYTES bytes)"

if [ -x "$APP_DIR/scripts/hostlico-maintenance.sh" ]; then
  "$APP_DIR/scripts/hostlico-maintenance.sh" || true
fi
