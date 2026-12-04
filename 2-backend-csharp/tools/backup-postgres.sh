#!/usr/bin/env bash
# OPS-003 cross-platform backup (Linux/macOS). Windows: use backup-postgres.ps1.
#
# Environment:
#   DATABASE (required), HOST=127.0.0.1, PORT=5432, USERNAME=smarthome,
#   PGPASSWORD (local mode), OUT_DIR (required), PG_BIN (optional),
#   MODE=local|docker|compose (default local),
#   DOCKER_CONTAINER=smarthome-plan-postgres-5433,
#   COMPOSE_FILE=compose.postgres.yml, COMPOSE_SERVICE=postgres.
set -euo pipefail

: "${DATABASE:?Set DATABASE}"
: "${OUT_DIR:?Set OUT_DIR}"
HOST="${HOST:-127.0.0.1}"
PORT="${PORT:-5432}"
USERNAME="${USERNAME:-smarthome}"
MODE="${MODE:-local}"
DOCKER_CONTAINER="${DOCKER_CONTAINER:-smarthome-plan-postgres-5433}"
COMPOSE_FILE="${COMPOSE_FILE:-compose.postgres.yml}"
COMPOSE_SERVICE="${COMPOSE_SERVICE:-postgres}"
COMPRESS="${COMPRESS:-9}"

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
FILE="${DATABASE}_${STAMP}.dump"
mkdir -p "$OUT_DIR"
OUT="$(cd "$OUT_DIR" && pwd)/${FILE}"

pg_tool() {
  local name="$1"
  if [ -n "${PG_BIN:-}" ] && [ -x "${PG_BIN}/${name}" ]; then
    echo "${PG_BIN}/${name}"
  elif command -v "$name" >/dev/null 2>&1; then
    command -v "$name"
  else
    echo "Cannot find $name. Set PG_BIN." >&2
    exit 1
  fi
}

echo "[OPS-003] mode=$MODE db=$DATABASE out=$OUT"

case "$MODE" in
  local)
    : "${PGPASSWORD:?Local mode needs PGPASSWORD}"
    "$(pg_tool pg_dump)" --format=custom --compress="$COMPRESS" --no-owner --no-privileges \
      --file="$OUT" --host="$HOST" --port="$PORT" --username="$USERNAME" --dbname="$DATABASE"
    "$(pg_tool pg_restore)" --list "$OUT" >/dev/null
    ;;
  docker)
    [ "$(docker inspect -f '{{.State.Running}}' "$DOCKER_CONTAINER" 2>/dev/null || true)" = "true" ] \
      || { echo "Container $DOCKER_CONTAINER is not running or Docker is unavailable." >&2; exit 1; }
    TMP="/tmp/${FILE}"
    docker exec -e "PGPASSWORD=${PGPASSWORD:-}" "$DOCKER_CONTAINER" pg_dump \
      --format=custom --compress="$COMPRESS" --no-owner --no-privileges \
      --username "$USERNAME" --dbname "$DATABASE" --file "$TMP"
    docker exec -e "PGPASSWORD=${PGPASSWORD:-}" "$DOCKER_CONTAINER" pg_restore --list "$TMP" >/dev/null
    docker cp "${DOCKER_CONTAINER}:${TMP}" "$OUT"
    docker exec "$DOCKER_CONTAINER" rm -f "$TMP" >/dev/null 2>&1 || true
    ;;
  compose)
    TMP="/tmp/${FILE}"
    docker compose -f "$COMPOSE_FILE" exec -T -e "PGPASSWORD=${PGPASSWORD:-}" "$COMPOSE_SERVICE" pg_dump \
      --format=custom --compress="$COMPRESS" --no-owner --no-privileges \
      --username "$USERNAME" --dbname "$DATABASE" --file "$TMP"
    docker compose -f "$COMPOSE_FILE" exec -T -e "PGPASSWORD=${PGPASSWORD:-}" "$COMPOSE_SERVICE" pg_restore --list "$TMP" >/dev/null
    docker compose -f "$COMPOSE_FILE" cp "${COMPOSE_SERVICE}:${TMP}" "$OUT"
    docker compose -f "$COMPOSE_FILE" exec -T "$COMPOSE_SERVICE" rm -f "$TMP" >/dev/null 2>&1 || true
    ;;
  *)
    echo "MODE must be local, docker, or compose." >&2
    exit 1
    ;;
esac

[ -s "$OUT" ] || { echo "Backup archive is missing or empty." >&2; exit 1; }
HASH="$(sha256sum "$OUT" | awk '{print $1}')"
printf '%s  %s\n' "$HASH" "$FILE" > "${OUT}.sha256"

echo "[OPS-003] BACKUP_OK $OUT"
echo "[OPS-003] SHA256 $HASH"
