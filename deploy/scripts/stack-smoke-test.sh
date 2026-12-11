#!/usr/bin/env bash
# End-to-end VPS stack smoke test WITHOUT ESP32 hardware.
# Verifies:
#   1. Preflight & port isolation (db/api internal only, no 1883 exposed)
#   2. HTTPS SPA + security headers + /api/system/info (authRequired=true)
#   3. Auth & RBAC (401 unauth, 401 bad login, 200 operator, optional 403 viewer)
#   4. WSS / SignalR negotiate (401 unauth, 200 auth) + live wss:// 101 upgrade
#   5. MQTT TLS + ACL matrix (10/10 probes via mqtt-probe.sh)
#   6. Simulated ESP32 telemetry (15-field contract) -> API -> Postgres -> Command (202)
#   7. PostgreSQL backup + non-destructive restore verify
#   8. Optional restart resilience (--with-restart)
#
# Never prints passwords or JWT access tokens.
#
# Usage:
#   sudo deploy/scripts/stack-smoke-test.sh
#   sudo deploy/scripts/stack-smoke-test.sh --with-restart
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPLOY_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="${ENV_FILE:-$DEPLOY_DIR/.env}"
COMPOSE_FILE="${COMPOSE_FILE:-$DEPLOY_DIR/compose.yml}"
GEN_DIR="${GEN_DIR:-$DEPLOY_DIR/mosquitto/generated}"
WITH_RESTART=0
SKIP_BACKUP=0

for arg in "$@"; do
  case "$arg" in
    --with-restart) WITH_RESTART=1 ;;
    --skip-backup)  SKIP_BACKUP=1 ;;
    *) echo "Usage: $0 [--with-restart] [--skip-backup]" >&2; exit 2 ;;
  esac
done

PASS=0
FAIL=0
pass() { echo "PASS  $1"; PASS=$((PASS + 1)); }
fail() { echo "FAIL  $1"; FAIL=$((FAIL + 1)); }
die()  { echo "ERROR: $*" >&2; exit 1; }

for bin in docker curl python3; do
  command -v "$bin" >/dev/null 2>&1 || die "$bin not found"
done
[ -f "$ENV_FILE" ] || die "missing $ENV_FILE"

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

for v in DOMAIN POSTGRES_PASSWORD AUTH_OPERATOR_USER AUTH_OPERATOR_PASSWORD AUTH_SIGNING_KEY \
         MQTT_HOST MQTT_BACKEND_USER MQTT_BACKEND_PASSWORD MQTT_DEVICE_USER MQTT_DEVICE_PASSWORD \
         MQTT_TELEMETRY_TOPIC MQTT_COMMAND_TOPIC; do
  [ -n "${!v:-}" ] || die "$v not set in $ENV_FILE"
done

BASE_URL="https://${DOMAIN}"
dc() { docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"; }

json_get() {
  python3 -c '
import json, sys
data = json.load(sys.stdin)
val = data
for part in sys.argv[1].split("."):
    if isinstance(val, dict):
        val = val.get(part)
    else:
        val = None
        break
if isinstance(val, bool):
    print("true" if val else "false")
elif val is None:
    print("")
else:
    print(val)
' "$1"
}

echo "== 1. Preflight & port isolation =="
if [ -f "$GEN_DIR/acl" ] && [ -f "$GEN_DIR/passwd" ] && [ -f "$GEN_DIR/certs/ca.crt" ] && [ -f "$GEN_DIR/certs/server.crt" ] && [ -f "$GEN_DIR/certs/server.key" ]; then
  pass "generated Mosquitto TLS/ACL/passwd files exist"
else
  fail "missing generated Mosquitto files in $GEN_DIR"
fi

check_private_port() {
  local service="$1" port="$2" container_id result template
  if ! container_id="$(dc ps -q "$service")" || [ -z "$container_id" ]; then
    fail "cannot find running $service container to inspect TCP $port"
    return
  fi
  # Compose can print :0 with exit 0 for an unpublished port. Inspect the
  # running container's actual IPv4/IPv6 binding list instead.
  template="{{if .State.Running}}{{if index .NetworkSettings.Ports \"$port/tcp\"}}published{{else}}private{{end}}{{else}}stopped{{end}}"
  if ! result="$(docker inspect --type container --format "$template" "$container_id")"; then
    fail "cannot inspect $service TCP $port"
  elif [ "$result" = private ]; then
    pass "$service TCP $port is not published"
  else
    fail "$service TCP $port isolation check returned '$result'"
  fi
}
check_private_port db 5432
check_private_port api 8080
check_private_port mosquitto 1883

if dc exec -T mosquitto test -e /mosquitto/certs/ca.key 2>/dev/null; then
  fail "ca.key must NOT be mounted inside mosquitto container"
else
  pass "ca.key is not mounted inside mosquitto container"
fi

echo "== 2. HTTPS, SPA & security headers =="
hdr_file="$(mktemp)"
trap 'rm -f "$hdr_file"' EXIT
spa_code="$(curl -sS -o /dev/null -D "$hdr_file" -w '%{http_code}' "$BASE_URL/")"
if [ "$spa_code" = "200" ]; then
  pass "HTTPS GET / returned 200"
else
  fail "HTTPS GET / returned $spa_code"
fi

if grep -qi '^strict-transport-security:' "$hdr_file" && \
   grep -qi '^x-content-type-options: *nosniff' "$hdr_file" && \
   grep -qi '^x-frame-options: *deny' "$hdr_file"; then
  pass "security headers present (HSTS, nosniff, X-Frame-Options)"
else
  fail "missing expected security headers on $BASE_URL/"
fi

sys_info="$(curl -sS "$BASE_URL/api/system/info")"
if [ "$(printf '%s' "$sys_info" | json_get authRequired)" = "true" ]; then
  pass "GET /api/system/info reports authRequired=true"
else
  fail "GET /api/system/info did not report authRequired=true"
fi

echo "== 3. Auth & RBAC =="
unauth_code="$(curl -sS -o /dev/null -w '%{http_code}' "$BASE_URL/api/device/status")"
if [ "$unauth_code" = "401" ]; then
  pass "unauthenticated GET /api/device/status -> 401"
else
  fail "unauthenticated GET /api/device/status -> $unauth_code (expected 401)"
fi

bad_login_code="$(curl -sS -o /dev/null -w '%{http_code}' -X POST \
  -H 'Content-Type: application/json' \
  --data "$(python3 -c 'import json,os; print(json.dumps({"username": os.environ["AUTH_OPERATOR_USER"], "password": "wrong-password-1234"}))')" \
  "$BASE_URL/api/auth/login")"
if [ "$bad_login_code" = "401" ]; then
  pass "wrong password POST /api/auth/login -> 401"
else
  fail "wrong password POST /api/auth/login -> $bad_login_code (expected 401)"
fi

login_body="$(curl -sS -X POST -H 'Content-Type: application/json' \
  --data "$(python3 -c 'import json,os; print(json.dumps({"username": os.environ["AUTH_OPERATOR_USER"], "password": os.environ["AUTH_OPERATOR_PASSWORD"]}))')" \
  "$BASE_URL/api/auth/login")"
OP_TOKEN="$(printf '%s' "$login_body" | json_get accessToken)"
OP_ROLE="$(printf '%s' "$login_body" | json_get role)"
if [ -n "$OP_TOKEN" ] && [ "$OP_ROLE" = "operator" ]; then
  pass "operator login succeeded (role=operator)"
else
  fail "operator login failed (role='$OP_ROLE')"
fi

if [ -n "${AUTH_VIEWER_USER:-}" ] && [ -n "${AUTH_VIEWER_PASSWORD:-}" ]; then
  v_body="$(curl -sS -X POST -H 'Content-Type: application/json' \
    --data "$(python3 -c 'import json,os; print(json.dumps({"username": os.environ["AUTH_VIEWER_USER"], "password": os.environ["AUTH_VIEWER_PASSWORD"]}))')" \
    "$BASE_URL/api/auth/login")"
  V_TOKEN="$(printf '%s' "$v_body" | json_get accessToken)"
  v_cmd_code="$(curl -sS -o /dev/null -w '%{http_code}' -X POST \
    -H "Authorization: Bearer $V_TOKEN" -H 'Content-Type: application/json' \
    --data '{"cmd":"LIGHT","value":"ON"}' "$BASE_URL/api/device/command")"
  if [ "$v_cmd_code" = "403" ]; then
    pass "viewer POST /api/device/command -> 403"
  else
    fail "viewer POST /api/device/command -> $v_cmd_code (expected 403)"
  fi
fi

echo "== 4. WSS / SignalR =="
neg_unauth="$(curl -sS -o /dev/null -w '%{http_code}' -X POST "$BASE_URL/hubs/smarthome/negotiate?negotiateVersion=1")"
if [ "$neg_unauth" = "401" ]; then
  pass "unauthenticated SignalR negotiate -> 401"
else
  fail "unauthenticated SignalR negotiate -> $neg_unauth (expected 401)"
fi

neg_body="$(curl -sS -X POST -H "Authorization: Bearer $OP_TOKEN" "$BASE_URL/hubs/smarthome/negotiate?negotiateVersion=1")"
CONN_TOKEN="$(printf '%s' "$neg_body" | json_get connectionToken)"
if [ -n "$CONN_TOKEN" ] && printf '%s' "$neg_body" | grep -q '"WebSockets"'; then
  pass "authenticated SignalR negotiate returned connectionToken + WebSockets"
else
  fail "authenticated SignalR negotiate failed"
fi

if [ -n "$CONN_TOKEN" ] && [ -n "$OP_TOKEN" ]; then
  if DOMAIN="$DOMAIN" CONN_TOKEN="$CONN_TOKEN" OP_TOKEN="$OP_TOKEN" python3 - <<'PY'
import base64, os, socket, ssl, urllib.parse

host = os.environ["DOMAIN"]
q = urllib.parse.urlencode({"id": os.environ["CONN_TOKEN"], "access_token": os.environ["OP_TOKEN"]})
key = base64.b64encode(os.urandom(16)).decode()
req = (
    f"GET /hubs/smarthome?{q} HTTP/1.1\r\n"
    f"Host: {host}\r\n"
    "Upgrade: websocket\r\n"
    "Connection: Upgrade\r\n"
    f"Sec-WebSocket-Key: {key}\r\n"
    "Sec-WebSocket-Version: 13\r\n"
    "\r\n"
)
ctx = ssl.create_default_context()
with socket.create_connection((host, 443), timeout=10) as raw:
    with ctx.wrap_socket(raw, server_hostname=host) as s:
        s.sendall(req.encode())
        status = s.recv(1024).decode(errors="replace").splitlines()[0]
        if " 101 " not in status:
            raise SystemExit(f"unexpected status: {status}")
PY
  then
    pass "WSS /hubs/smarthome live TLS WebSocket upgrade -> 101 Switching Protocols"
  else
    fail "WSS /hubs/smarthome WebSocket upgrade failed"
  fi
fi

echo "== 5. MQTT TLS + ACL probe matrix =="
if dc exec -T \
    -e "BU=$MQTT_BACKEND_USER" -e "BP=$MQTT_BACKEND_PASSWORD" \
    -e "DU=$MQTT_DEVICE_USER" -e "DP=$MQTT_DEVICE_PASSWORD" \
    -e "TEL=$MQTT_TELEMETRY_TOPIC" -e "CMD=$MQTT_COMMAND_TOPIC" \
    mosquitto sh -s < "$SCRIPT_DIR/mqtt-probe.sh"; then
  pass "MQTT TLS/ACL probe matrix passed (10/10)"
else
  fail "MQTT TLS/ACL probe matrix failed"
fi

echo "== 6. No-ESP32 Telemetry -> API -> Postgres -> Command (202) =="
conn_json="$(curl -sS -H "Authorization: Bearer $OP_TOKEN" "$BASE_URL/api/device/connection")"
if [ "$(printf '%s' "$conn_json" | json_get brokerConnected)" = "true" ]; then
  pass "API reports brokerConnected=true over internal TLS"
else
  fail "API reports brokerConnected!=true ($conn_json)"
fi

reading_id() {
  dc exec -T db psql -XAt -v ON_ERROR_STOP=1 -U smarthome -d smarthome -c \
    'SELECT COALESCE(MAX("Id"),0) FROM "Readings" WHERE "Temp"=30.5 AND "Soil"=52 AND "Flame"=45;'
}
previous_id="$(reading_id)"
SMOKE_PAYLOAD='{"temp":30.5,"hum":65.0,"soil":52,"flame":45,"fireAlert":false,"pir":false,"pirLocked":false,"rain":false,"servoAngle":15,"servoMode":"AUTO","lightOn":false,"redLedOn":false,"pumpOn":false,"pumpLocked":false,"pumpCount":0}'
dc exec -T \
  -e "DU=$MQTT_DEVICE_USER" -e "DP=$MQTT_DEVICE_PASSWORD" \
  -e "TEL=$MQTT_TELEMETRY_TOPIC" -e "MSG=$SMOKE_PAYLOAD" \
  mosquitto sh -c 'mosquitto_pub -h localhost -p 8883 --cafile /mosquitto/certs/ca.crt -u "$DU" -P "$DP" -t "$TEL" -m "$MSG"'
for _ in $(seq 1 10); do
  current_id="$(reading_id)"
  [ "$current_id" -gt "$previous_id" ] && break
  sleep 0.25
done
if [ "$current_id" -gt "$previous_id" ]; then
  pass "PostgreSQL stored a new matching sensor reading (id=$current_id)"
else
  fail "PostgreSQL did not store a new matching sensor reading"
fi

status_json="$(curl -sS -H "Authorization: Bearer $OP_TOKEN" "$BASE_URL/api/device/status")"
if [ "$(printf '%s' "$status_json" | json_get online)" = "true" ] && \
   [ "$(printf '%s' "$status_json" | json_get soil)" = "52" ]; then
  pass "simulated 15-field telemetry reached API (online=true, soil=52)"
else
  fail "simulated telemetry not reflected in /api/device/status"
fi

cmd_out="$(mktemp)"
cmd_code="$(curl -sS -o "$cmd_out" -w '%{http_code}' -X POST \
  -H "Authorization: Bearer $OP_TOKEN" -H 'Content-Type: application/json' \
  --data '{"cmd":"LIGHT","value":"ON"}' "$BASE_URL/api/device/command")"
if [ "$cmd_code" = "202" ] && \
   [ "$(json_get brokerDelivered < "$cmd_out")" = "true" ] && \
   [ "$(json_get deviceConfirmed < "$cmd_out")" = "false" ]; then
  pass "POST /api/device/command -> 202 (brokerDelivered=true, deviceConfirmed=false)"
else
  fail "POST /api/device/command -> $cmd_code ($(cat "$cmd_out"))"
fi
rm -f "$cmd_out"

sum_code="$(curl -sS -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $OP_TOKEN" "$BASE_URL/api/analytics/summary")"
hist_code="$(curl -sS -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $OP_TOKEN" "$BASE_URL/api/analytics/history?limit=5")"
if [ "$sum_code" = "200" ] && [ "$hist_code" = "200" ]; then
  pass "GET /api/analytics/summary & /history -> 200"
else
  fail "analytics endpoints returned summary=$sum_code history=$hist_code"
fi

if [ "$SKIP_BACKUP" -eq 0 ]; then
  echo "== 7. PostgreSQL backup & non-destructive restore verify =="
  tmp_bkp="$(mktemp -d)"
  if dump_path="$(BACKUP_DIR="$tmp_bkp" RETENTION_DAYS=0 ENV_FILE="$ENV_FILE" COMPOSE_FILE="$COMPOSE_FILE" "$SCRIPT_DIR/backup-postgres.sh")" && \
     ENV_FILE="$ENV_FILE" COMPOSE_FILE="$COMPOSE_FILE" "$SCRIPT_DIR/restore-postgres.sh" --verify "$dump_path"; then
    pass "PostgreSQL backup & non-destructive restore verification passed"
  else
    fail "PostgreSQL backup/restore verification failed"
  fi
  rm -rf "$tmp_bkp"
fi

if [ "$WITH_RESTART" -eq 1 ]; then
  echo "== 8. Restart resilience (mosquitto + api) =="
  dc restart mosquitto api
  ok=0
  for _ in $(seq 1 30); do
    cjson="$(curl -sS -H "Authorization: Bearer $OP_TOKEN" "$BASE_URL/api/device/connection" 2>/dev/null || true)"
    if [ "$(printf '%s' "$cjson" | json_get brokerConnected 2>/dev/null || true)" = "true" ]; then
      ok=1; break
    fi
    sleep 2
  done
  if [ "$ok" -eq 1 ]; then
    pass "mosquitto + api recovered after restart (brokerConnected=true)"
  else
    fail "api did not reconnect to mosquitto within 60s after restart"
  fi
fi

echo "== Stack Smoke Summary: $PASS passed, $FAIL failed =="
[ "$FAIL" -eq 0 ]
