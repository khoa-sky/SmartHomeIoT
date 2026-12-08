#!/usr/bin/env bash
# Bring up (or reuse) the Mosquitto service and run the TLS/ACL probe matrix
# against it. No ESP32 hardware and no public broker are involved.
#
# Usage:
#   deploy/scripts/mqtt-smoke-test.sh
#   deploy/scripts/mqtt-smoke-test.sh --recreate
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPLOY_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="${ENV_FILE:-$DEPLOY_DIR/.env}"
COMPOSE_FILE="${COMPOSE_FILE:-$DEPLOY_DIR/compose.yml}"
GEN_DIR="${GEN_DIR:-$DEPLOY_DIR/mosquitto/generated}"
PROBE="$SCRIPT_DIR/mqtt-probe.sh"
RECREATE=0

for arg in "$@"; do
  case "$arg" in
    --recreate) RECREATE=1 ;;
    *) echo "Usage: $0 [--recreate]" >&2; exit 2 ;;
  esac
done

die() { echo "ERROR: $*" >&2; exit 1; }
[ -f "$ENV_FILE" ] || die "missing $ENV_FILE"
[ -f "$PROBE" ] || die "missing $PROBE"

for f in "$GEN_DIR/acl" "$GEN_DIR/passwd" "$GEN_DIR/certs/ca.crt" "$GEN_DIR/certs/server.crt" "$GEN_DIR/certs/server.key"; do
  [ -f "$f" ] || die "missing generated broker file: $f (run deploy/scripts/setup-mosquitto.sh first)"
done

# Read KEY=VALUE literally (no shell expansion) so secrets with $, #, etc. work.
load_env() {
  while IFS= read -r line || [ -n "$line" ]; do
    line=$(printf '%s' "$line" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')
    case "$line" in ''|\#*) continue ;; esac
    case "$line" in *=*) ;; *) continue ;; esac
    key=${line%%=*}; val=${line#*=}
    case "$key" in ''|*[!A-Za-z0-9_]*) continue ;; esac
    case "$val" in
      \"*\") val=${val#\"}; val=${val%\"} ;;
      \'*\') val=${val#\'}; val=${val%\'} ;;
    esac
    export "$key=$val"
  done < "$ENV_FILE"
}
load_env
for v in MQTT_BACKEND_USER MQTT_BACKEND_PASSWORD MQTT_DEVICE_USER MQTT_DEVICE_PASSWORD MQTT_TELEMETRY_TOPIC MQTT_COMMAND_TOPIC; do
  [ -n "${!v:-}" ] || die "$v not set in $ENV_FILE"
done

dc() { docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"; }

echo "[smoke] ensuring mosquitto is running"
if [ "$RECREATE" -eq 1 ]; then
  dc up -d --force-recreate mosquitto
else
  dc up -d mosquitto
fi

echo "[smoke] waiting for broker"
ready=0
for _ in $(seq 1 20); do
  if dc exec -T \
      -e "BU=$MQTT_BACKEND_USER" -e "BP=$MQTT_BACKEND_PASSWORD" -e "CMD=$MQTT_COMMAND_TOPIC" \
      mosquitto sh -c 'mosquitto_pub -h localhost -p 8883 --cafile /mosquitto/certs/ca.crt -u "$BU" -P "$BP" -t "$CMD" -m ready >/dev/null 2>&1'; then
    ready=1; break
  fi
  sleep 1
done
if [ "$ready" -ne 1 ]; then
  echo "[smoke] broker did not become ready; recent logs:" >&2
  dc logs --tail 50 mosquitto >&2 || true
  exit 1
fi

dc exec -T \
  -e "BU=$MQTT_BACKEND_USER" -e "BP=$MQTT_BACKEND_PASSWORD" \
  -e "DU=$MQTT_DEVICE_USER" -e "DP=$MQTT_DEVICE_PASSWORD" \
  -e "TEL=$MQTT_TELEMETRY_TOPIC" -e "CMD=$MQTT_COMMAND_TOPIC" \
  mosquitto sh -s < "$PROBE"
