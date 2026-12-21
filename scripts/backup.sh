#!/usr/bin/env bash
set -euo pipefail
: "${DATABASE_URL:?DATABASE_URL is required}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
mkdir -p "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="$BACKUP_DIR/troc-$STAMP.dump"
pg_dump --format=custom --no-owner --no-acl --file="$OUT" "$DATABASE_URL"
pg_restore --list "$OUT" >/dev/null
( cd "$BACKUP_DIR" && sha256sum "$(basename "$OUT")" > "$(basename "$OUT").sha256" )
echo "BACKUP_OK $OUT"
