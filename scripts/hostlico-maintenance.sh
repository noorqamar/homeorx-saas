#!/usr/bin/env bash
set -euo pipefail

# HomeoRX Safe Automated Maintenance Script (Hostlico / CloudLinux jailshell safe)
# Runs off-peak (02:30 daily, after 02:15 backup).
# Never deletes patient/clinical data, .env, active app files, or the latest verified backup.

APP_DIR="${APP_DIR:-/home/noorulqamar/homeorx-saas}"
BACKUP_DIR="${BACKUP_DIR:-/home/noorulqamar/homeorx-backups}"
LOG_DIR="${LOG_DIR:-/home/noorulqamar/logs}"
MAINT_LOG="$LOG_DIR/homeorx-maintenance.log"
ALERT_LOG="$LOG_DIR/homeorx-alerts.log"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
LOG_RETENTION_DAYS="${LOG_RETENTION_DAYS:-30}"
LOG_MAX_BYTES="${LOG_MAX_BYTES:-5242880}" # 5 MB
CACHE_MAX_MB="${CACHE_MAX_MB:-100}"
ACCOUNT_QUOTA_MB="${ACCOUNT_QUOTA_MB:-5000}" # 4.88 GB Diamond Starter quota
DISK_ALERT_PCT="${DISK_ALERT_PCT:-80}"

mkdir -p "$LOG_DIR" "$BACKUP_DIR"
NOW_UTC=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

log_info() {
  printf '[%s] [INFO] %s\n' "$NOW_UTC" "$*" >> "$MAINT_LOG"
  printf '[%s] [INFO] %s\n' "$NOW_UTC" "$*"
}

log_alert() {
  printf '[%s] [ALERT] %s\n' "$NOW_UTC" "$*" >> "$ALERT_LOG"
  printf '[%s] [ALERT] %s\n' "$NOW_UTC" "$*" >> "$MAINT_LOG"
  printf '[%s] [ALERT] %s\n' "$NOW_UTC" "$*"
}

log_info "=== HomeoRX Safe Maintenance Started ==="

# 1. Verify latest backup exists, is recent (<= 26h), and passes integrity checks
LATEST_BACKUP=$(ls -1t "$BACKUP_DIR"/homeorx_prod_*.json.gz 2>/dev/null | head -n 1 || true)
LATEST_BASENAME=""
if [ -z "$LATEST_BACKUP" ] || [ ! -s "$LATEST_BACKUP" ]; then
  log_alert "BACKUP_MISSING: No non-empty backup archive found in $BACKUP_DIR"
else
  LATEST_BASENAME=$(basename "$LATEST_BACKUP")
  LATEST_SHA="${LATEST_BACKUP}.sha256"
  BACKUP_AGE_SEC=$(( $(date +%s) - $(stat -c %Y "$LATEST_BACKUP") ))
  if ! gzip -t "$LATEST_BACKUP" 2>/dev/null; then
    log_alert "BACKUP_CORRUPT: gzip integrity check failed for $LATEST_BASENAME"
  elif [ -f "$LATEST_SHA" ] && ! (cd "$BACKUP_DIR" && sha256sum -c "$(basename "$LATEST_SHA")" >/dev/null 2>&1); then
    log_alert "BACKUP_CHECKSUM_FAIL: sha256 mismatch for $LATEST_BASENAME"
  elif [ "$BACKUP_AGE_SEC" -gt 93600 ]; then
    log_alert "BACKUP_STALE: Latest verified backup $LATEST_BASENAME is older than 26 hours (${BACKUP_AGE_SEC}s)"
  else
    LATEST_SIZE=$(wc -c < "$LATEST_BACKUP")
    log_info "BACKUP_OK: Latest verified backup $LATEST_BASENAME (${LATEST_SIZE} bytes, age ${BACKUP_AGE_SEC}s)"
  fi
fi

# 2. Prune expired backups >14 days (NEVER delete latest backup or its .sha256)
PRUNED_BACKUPS=0
if [ -n "$LATEST_BASENAME" ]; then
  EXPIRED_LIST=$(find "$BACKUP_DIR" -maxdepth 1 -type f -name 'homeorx_prod_*' -mtime "+$RETENTION_DAYS" ! -name "$LATEST_BASENAME" ! -name "${LATEST_BASENAME}.sha256" -delete -print 2>/dev/null || true)
  if [ -n "$EXPIRED_LIST" ]; then
    PRUNED_BACKUPS=$(printf '%s\n' "$EXPIRED_LIST" | wc -l)
    log_info "CLEANUP_EXPIRED_BACKUP: Removed $PRUNED_BACKUPS expired files (>${RETENTION_DAYS}d)"
  fi
fi

# Clean zero-byte failed dump artifacts (never touches valid backups)
PRUNED_ZERO=0
EMPTY_LIST=$(find "$BACKUP_DIR" -maxdepth 1 -type f -name 'homeorx_prod_*.dump' -size 0 -delete -print 2>/dev/null || true)
if [ -n "$EMPTY_LIST" ]; then
  PRUNED_ZERO=$(printf '%s\n' "$EMPTY_LIST" | wc -l)
  log_info "CLEANUP_EMPTY_DUMP: Removed $PRUNED_ZERO 0-byte .dump artifact(s)"
fi

# 3. Clean safe orphaned deployment tarballs & stale HomeoRX /tmp files (>1 day old)
PRUNED_TMP=0
ORPHAN_TAR=$(find /home/noorulqamar -maxdepth 1 -type f -name 'homeorx-deploy*.tar.gz' -mtime +1 -delete -print 2>/dev/null || true)
if [ -n "$ORPHAN_TAR" ]; then
  CNT=$(printf '%s\n' "$ORPHAN_TAR" | wc -l)
  PRUNED_TMP=$((PRUNED_TMP + CNT))
  log_info "CLEANUP_DEPLOY_TMP: Removed $CNT orphaned deployment tarball(s)"
fi

STALE_TMP=$(find /tmp -maxdepth 1 -user noorulqamar -type f \( -name 'homeorx_*' -o -name 'rsev.sql' -o -name 'hostlico_*' \) -mtime +1 -delete -print 2>/dev/null || true)
if [ -n "$STALE_TMP" ]; then
  CNT=$(printf '%s\n' "$STALE_TMP" | wc -l)
  PRUNED_TMP=$((PRUNED_TMP + CNT))
  log_info "CLEANUP_TMP: Removed $CNT stale temp file(s)"
fi

# 4. Safe log rotation (copytruncate + gzip) for HomeoRX logs >5 MB, prune rotated logs >30 days
ROTATED_LOGS=0
for lf in "$LOG_DIR/homeorx-backup.log" "$LOG_DIR/homeorx-maintenance.log" "$LOG_DIR/homeorx-alerts.log" "$APP_DIR/stderr.log"; do
  if [ -f "$lf" ]; then
    FSIZE=$(wc -c < "$lf")
    if [ "$FSIZE" -gt "$LOG_MAX_BYTES" ]; then
      ROT_STAMP=$(date -u +"%Y%m%d_%H%M%S")
      gzip -c "$lf" > "${lf}.${ROT_STAMP}.gz"
      : > "$lf"
      ROTATED_LOGS=$((ROTATED_LOGS + 1))
      log_info "LOG_ROTATED: Compressed $(basename "$lf") (${FSIZE} bytes)"
    fi
  fi
done

PRUNED_LOGS=0
OLD_LOGS=$(find "$LOG_DIR" -maxdepth 1 -type f -name 'homeorx-*.gz' -mtime "+$LOG_RETENTION_DAYS" -delete -print 2>/dev/null || true)
if [ -n "$OLD_LOGS" ]; then
  PRUNED_LOGS=$(printf '%s\n' "$OLD_LOGS" | wc -l)
  log_info "CLEANUP_EXPIRED_LOG: Removed $PRUNED_LOGS rotated log(s) (>${LOG_RETENTION_DAYS}d)"
fi

# 5. Safe Next.js cache check (only prune >14d stale files in .next/cache if >100 MB; never touch .next/server or .next/static)
PRUNED_CACHE=0
CACHE_DIR="$APP_DIR/.next/cache"
if [ -d "$CACHE_DIR" ]; then
  CACHE_MB=$(du -sm "$CACHE_DIR" | awk '{print $1}')
  if [ "$CACHE_MB" -gt "$CACHE_MAX_MB" ]; then
    OLD_CACHE=$(find "$CACHE_DIR" -type f -mtime +14 -delete -print 2>/dev/null || true)
    if [ -n "$OLD_CACHE" ]; then
      PRUNED_CACHE=$(printf '%s\n' "$OLD_CACHE" | wc -l)
    fi
    log_info "CACHE_PRUNE: .next/cache was ${CACHE_MB}MB (>${CACHE_MAX_MB}MB); removed $PRUNED_CACHE stale files (>14d)"
  fi
fi

# 6. Storage, Backup & Memory Monitoring + >=80% Disk Alert
APP_MB=$({ du -sm "$APP_DIR" 2>/dev/null || true; } | awk 'NR==1 {print $1+0}')
BACKUP_KB=$({ du -sk "$BACKUP_DIR" 2>/dev/null || true; } | awk 'NR==1 {print $1+0}')
LOG_KB=$({ du -sk "$LOG_DIR" 2>/dev/null || true; } | awk 'NR==1 {print $1+0}')
HOME_MB=$({ du -sm /home/noorulqamar 2>/dev/null || true; } | awk 'NR==1 {print $1+0}')
ACCT_PCT=$(( HOME_MB * 100 / ACCOUNT_QUOTA_MB ))
MEM_LINE=$(free -m 2>/dev/null | awk '/^Mem:/ {printf "used=%sMB/%sMB avail=%sMB", $3, $2, $7}' || echo "unavailable")

log_info "METRICS: account_disk=${HOME_MB}MB/${ACCOUNT_QUOTA_MB}MB (${ACCT_PCT}%), app=${APP_MB}MB, backups=${BACKUP_KB}KB, logs=${LOG_KB}KB, mem=[${MEM_LINE}], pruned=[backups=${PRUNED_BACKUPS},empty=${PRUNED_ZERO},tmp=${PRUNED_TMP},logs=${PRUNED_LOGS},cache=${PRUNED_CACHE},rotated=${ROTATED_LOGS}]"

if [ "$ACCT_PCT" -ge "$DISK_ALERT_PCT" ]; then
  log_alert "DISK_THRESHOLD_EXCEEDED: Account storage at ${ACCT_PCT}% (${HOME_MB}MB / ${ACCOUNT_QUOTA_MB}MB, threshold ${DISK_ALERT_PCT}%)"
fi

log_info "=== HomeoRX Safe Maintenance Completed ==="
