#!/usr/bin/env bash
set -euo pipefail
: "${DATABASE_URL:?DATABASE_URL is required}"
: "${BACKUP_FILE:?BACKUP_FILE is required}"
if [[ "${CONFIRM_RESTORE:-}" != "YES_REPLACE_DATABASE" ]]; then
  echo "Refusing restore. Set CONFIRM_RESTORE=YES_REPLACE_DATABASE after verifying the target database." >&2
  exit 2
fi
[[ -f "$BACKUP_FILE" ]] || { echo "BACKUP_NOT_FOUND" >&2; exit 2; }
pg_restore --list "$BACKUP_FILE" >/dev/null
pg_restore --clean --if-exists --no-owner --no-acl --exit-on-error --dbname="$DATABASE_URL" "$BACKUP_FILE"
echo "RESTORE_OK $BACKUP_FILE"
