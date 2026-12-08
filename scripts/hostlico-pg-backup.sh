#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/home/noorulqamar/homeorx-saas}"
BACKUP_DIR="${BACKUP_DIR:-/home/noorulqamar/homeorx-backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
NODE_BIN="${NODE_BIN:-/opt/alt/alt-nodejs22/root/usr/bin/node}"

if [ ! -f "$APP_DIR/.env" ]; then
  echo "ERROR: $APP_DIR/.env not found" >&2
  exit 1
fi

export APP_DIR BACKUP_DIR RETENTION_DAYS
"$NODE_BIN" "$APP_DIR/scripts/hostlico-pg-backup.js"
