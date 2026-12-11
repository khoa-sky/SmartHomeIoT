#!/usr/bin/env bash
# Create a compressed PostgreSQL custom-format backup (.dump) with SHA-256
# checksum and automatic retention pruning (default: 14 days).
#
# Usage:
#   sudo deploy/scripts/backup-postgres.sh
#   BACKUP_DIR=/tmp/sh-backup RETENTION_DAYS=7 deploy/scripts/backup-postgres.sh
set -euo pipefail
umask 077

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPLOY_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="${ENV_FILE:-$DEPLOY_DIR/.env}"
COMPOSE_FILE="${COMPOSE_FILE:-$DEPLOY_DIR/compose.yml}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/smarthome}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

die() { echo "ERROR: $*" >&2; exit 1; }
command -v docker    >/dev/null 2>&1 || die "docker not found"
command -v sha256sum >/dev/null 2>&1 || die "sha256sum not found"
[ -f "$ENV_FILE" ] || die "missing $ENV_FILE"

dc() { docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"; }

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

ts="$(date -u +%Y%m%dT%H%M%SZ)"
tmp_file="$(mktemp "$BACKUP_DIR/smarthome-${ts}-XXXXXXXX.tmp")"
dump_file="${tmp_file%.tmp}.dump"
trap 'rm -f "$tmp_file"' EXIT

echo "[backup] dumping PostgreSQL database 'smarthome' -> $dump_file" >&2
dc exec -T db pg_dump -U smarthome -d smarthome -Fc --no-owner --no-privileges > "$tmp_file"
[ -s "$tmp_file" ] || die "pg_dump produced an empty file"

mv "$tmp_file" "$dump_file"
chmod 600 "$dump_file"
(cd "$BACKUP_DIR" && sha256sum "$(basename "$dump_file")" > "$(basename "$dump_file").sha256")
chmod 600 "${dump_file}.sha256"

# Prune old backups to protect the 30 GB VPS disk.
if [ "$RETENTION_DAYS" -gt 0 ] 2>/dev/null; then
  find "$BACKUP_DIR" -maxdepth 1 -type f \( -name 'smarthome-*.dump' -o -name 'smarthome-*.dump.sha256' \) \
    -mtime "+$RETENTION_DAYS" -delete
fi

size_bytes="$(wc -c < "$dump_file" | tr -d '[:space:]')"
echo "[backup] OK: $dump_file (${size_bytes} bytes)" >&2
printf '%s\n' "$dump_file"
