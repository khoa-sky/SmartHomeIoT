#!/usr/bin/env bash
# OPS-003 cross-platform restore (Linux/macOS). Windows: use restore-postgres.ps1.
#
# Environment:
#   DATABASE (required), INPUT_FILE (required), HOST=127.0.0.1, PORT=5432,
#   USERNAME=smarthome, PGPASSWORD (local mode), PG_BIN, MODE=local|docker|compose,
#   DOCKER_CONTAINER, COMPOSE_FILE, COMPOSE_SERVICE,
#   ALLOW_NONEMPTY=1 to restore over existing tables, SKIP_CHECKSUM=1 to bypass.
set -euo pipefail

: "${DATABASE:?Set DATABASE}"
: "${INPUT_FILE:?Set INPUT_FILE}"
HOST="${HOST:-127.0.0.1}"
PORT="${PORT:-5432}"
USERNAME="${USERNAME:-smarthome}"
MODE="${MODE:-local}"
DOCKER_CONTAINER="${DOCKER_CONTAINER:-smarthome-plan-postgres-5433}"
COMPOSE_FILE="${COMPOSE_FILE:-compose.postgres.yml}"
COMPOSE_SERVICE="${COMPOSE_SERVICE:-postgres}"
ALLOW_NONEMPTY="${ALLOW_NONEMPTY:-0}"
SKIP_CHECKSUM="${SKIP_CHECKSUM:-0}"

[ -f "$INPUT_FILE" ] || { echo "Archive not found: $INPUT_FILE" >&2; exit 1; }
INPUT="$(cd "$(dirname "$INPUT_FILE")" && pwd)/$(basename "$INPUT_FILE")"

if [ "$SKIP_CHECKSUM" != "1" ] && [ -f "${INPUT}.sha256" ]; then
  EXPECTED="$(awk '{print $1}' "${INPUT}.sha256" | head -n1)"
  ACTUAL="$(sha256sum "$INPUT" | awk '{print $1}')"
  [ "$EXPECTED" = "$ACTUAL" ] || { echo "SHA256 mismatch." >&2; exit 1; }
  echo "[OPS-003] SHA256 verified: $ACTUAL"
fi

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

echo "[OPS-003] mode=$MODE db=$DATABASE archive=$INPUT"

case "$MODE" in
  local)
    : "${PGPASSWORD:?Local mode needs PGPASSWORD}"
    COUNT="$("$(pg_tool psql)" -h "$HOST" -p "$PORT" -U "$USERNAME" -d "$DATABASE" -t -A \
      -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';")"
    if [ "$COUNT" -gt 0 ] && [ "$ALLOW_NONEMPTY" != "1" ]; then
      echo "Target '$DATABASE' already has $COUNT public tables; set ALLOW_NONEMPTY=1 only for an intentional overwrite." >&2
      exit 1
    fi
    "$(pg_tool pg_restore)" --no-owner --no-privileges --exit-on-error --clean --if-exists \
      --host="$HOST" --port="$PORT" --username="$USERNAME" --dbname="$DATABASE" "$INPUT"
    ;;
  docker)
    [ "$(docker inspect -f '{{.State.Running}}' "$DOCKER_CONTAINER" 2>/dev/null || true)" = "true" ] \
      || { echo "Container $DOCKER_CONTAINER is not running or Docker is unavailable." >&2; exit 1; }
    TMP="/tmp/restore-$$.dump"
    docker cp "$INPUT" "${DOCKER_CONTAINER}:${TMP}"
    trap 'docker exec "$DOCKER_CONTAINER" rm -f "$TMP" >/dev/null 2>&1 || true' EXIT
    COUNT="$(docker exec -e "PGPASSWORD=${PGPASSWORD:-}" "$DOCKER_CONTAINER" psql -U "$USERNAME" -d "$DATABASE" -t -A \
      -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';")"
    if [ "$COUNT" -gt 0 ] && [ "$ALLOW_NONEMPTY" != "1" ]; then
      echo "Target '$DATABASE' already has $COUNT public tables; refusing." >&2
      exit 1
    fi
    docker exec -e "PGPASSWORD=${PGPASSWORD:-}" "$DOCKER_CONTAINER" pg_restore \
      --no-owner --no-privileges --exit-on-error --clean --if-exists \
      -U "$USERNAME" -d "$DATABASE" "$TMP"
    ;;
  compose)
    TMP="/tmp/restore-$$.dump"
    docker compose -f "$COMPOSE_FILE" cp "$INPUT" "${COMPOSE_SERVICE}:${TMP}"
    trap 'docker compose -f "$COMPOSE_FILE" exec -T "$COMPOSE_SERVICE" rm -f "$TMP" >/dev/null 2>&1 || true' EXIT
    COUNT="$(docker compose -f "$COMPOSE_FILE" exec -T -e "PGPASSWORD=${PGPASSWORD:-}" "$COMPOSE_SERVICE" psql -U "$USERNAME" -d "$DATABASE" -t -A \
      -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';")"
    if [ "$COUNT" -gt 0 ] && [ "$ALLOW_NONEMPTY" != "1" ]; then
      echo "Target '$DATABASE' already has $COUNT public tables; refusing." >&2
      exit 1
    fi
    docker compose -f "$COMPOSE_FILE" exec -T -e "PGPASSWORD=${PGPASSWORD:-}" "$COMPOSE_SERVICE" pg_restore \
      --no-owner --no-privileges --exit-on-error --clean --if-exists \
      -U "$USERNAME" -d "$DATABASE" "$TMP"
    ;;
  *)
    echo "MODE must be local, docker, or compose." >&2
    exit 1
    ;;
esac

echo "[OPS-003] RESTORE_OK Database=$DATABASE Archive=$INPUT"
