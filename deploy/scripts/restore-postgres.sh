#!/usr/bin/env bash
# Verify or apply a PostgreSQL backup created by backup-postgres.sh.
#
# Modes:
#   --verify <backup.dump>
#       Non-destructive check: verifies SHA-256, restores into a temporary DB
#       unique to this run, checks tables and row counts, then drops
#       the temporary DB. Safe to run on a live VPS.
#
#   --apply <backup.dump> --yes-overwrite-live
#       Disaster recovery: stops api, recreates the live 'smarthome' database,
#       restores the dump, verifies tables, and starts api again.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPLOY_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="${ENV_FILE:-$DEPLOY_DIR/.env}"
COMPOSE_FILE="${COMPOSE_FILE:-$DEPLOY_DIR/compose.yml}"

MODE=""
DUMP_FILE=""
CONFIRM_OVERWRITE=0

while [ $# -gt 0 ]; do
  case "$1" in
    --verify) MODE="verify"; DUMP_FILE="${2:-}"; shift 2 ;;
    --apply)  MODE="apply";  DUMP_FILE="${2:-}"; shift 2 ;;
    --yes-overwrite-live) CONFIRM_OVERWRITE=1; shift ;;
    *) echo "Usage: $0 (--verify <dump> | --apply <dump> --yes-overwrite-live)" >&2; exit 2 ;;
  esac
done

die() { echo "ERROR: $*" >&2; exit 1; }
command -v docker >/dev/null 2>&1 || die "docker not found"
[ -n "$MODE" ] || die "Specify --verify <dump> or --apply <dump> --yes-overwrite-live"
[ -f "$ENV_FILE" ] || die "missing $ENV_FILE"
[ -f "$DUMP_FILE" ] || die "missing backup file: $DUMP_FILE"

dc() { docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"; }

[ -f "${DUMP_FILE}.sha256" ] || die "missing checksum: ${DUMP_FILE}.sha256"
echo "[restore] verifying SHA-256 checksum"
read -r expected_hash _ < "${DUMP_FILE}.sha256"
[[ "$expected_hash" =~ ^[0-9a-f]{64}$ ]] || die "invalid SHA-256 checksum"
actual_hash="$(sha256sum < "$DUMP_FILE")"
[ "${actual_hash%% *}" = "$expected_hash" ] || die "SHA-256 checksum mismatch"

query_counts() {
  local target_db="$1"
  dc exec -T db psql -U smarthome -d "$target_db" -v ON_ERROR_STOP=1 -Atc \
    'SELECT (SELECT count(*) FROM "Readings"), (SELECT count(*) FROM "Logs"), (SELECT count(*) FROM "State"), (SELECT count(*) FROM "__EFMigrationsHistory");'
}

if [ "$MODE" = "apply" ]; then
  [ "$CONFIRM_OVERWRITE" -eq 1 ] || die "--apply requires --yes-overwrite-live"
fi

verify_dump() (
  TEMP_DB="smarthome_restore_verify_${BASHPID}_${RANDOM}"
  cleanup() {
    dc exec -T db psql -U smarthome -d postgres -v ON_ERROR_STOP=1 -c \
      "DROP DATABASE IF EXISTS ${TEMP_DB};" >/dev/null 2>&1 || true
  }

  echo "[restore] creating temporary database ${TEMP_DB}"
  dc exec -T db psql -U smarthome -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE ${TEMP_DB} OWNER smarthome;"
  trap cleanup EXIT

  echo "[restore] restoring dump into ${TEMP_DB}"
  dc exec -T db pg_restore -U smarthome -d "$TEMP_DB" --no-owner --no-privileges --exit-on-error < "$DUMP_FILE"

  restored_counts="$(query_counts "$TEMP_DB")"
  echo "[restore] row counts (Readings|Logs|State|Migrations):"
  echo "  restored : $restored_counts"

  # Ensure State singleton row (1) and at least one EF migration exist in dump.
  state_rows="$(printf '%s' "$restored_counts" | cut -d'|' -f3)"
  mig_rows="$(printf '%s' "$restored_counts" | cut -d'|' -f4)"
  [ "$state_rows" -ge 1 ] || die "restored State table is empty"
  [ "$mig_rows" -ge 1 ]   || die "restored __EFMigrationsHistory table is empty"

  dc exec -T db psql -U smarthome -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE ${TEMP_DB};"
  trap - EXIT
  echo "[restore] VERIFY PASSED"
)
verify_dump

if [ "$MODE" = "apply" ]; then

  echo "[restore] stopping api service"
  dc stop api

  echo "[restore] recreating live database 'smarthome'"
  dc exec -T db psql -U smarthome -d postgres -v ON_ERROR_STOP=1 -c \
    "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'smarthome' AND pid <> pg_backend_pid();"
  dc exec -T db psql -U smarthome -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS smarthome;"
  dc exec -T db psql -U smarthome -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE smarthome OWNER smarthome;"

  echo "[restore] restoring dump into live 'smarthome'"
  dc exec -T db pg_restore -U smarthome -d smarthome --no-owner --no-privileges --exit-on-error < "$DUMP_FILE"

  counts="$(query_counts smarthome)"
  echo "[restore] live row counts (Readings|Logs|State|Migrations): $counts"

  echo "[restore] starting api service"
  dc start api
  echo "[restore] APPLY COMPLETED"
fi
