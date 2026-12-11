#!/usr/bin/env bash
# Generate the Mosquitto TLS material, password file and rendered ACL for the
# SmartHomeIoT private broker. Run once on the VPS before `docker compose up`.
#
# Requires: openssl on PATH and Docker (for mosquitto_passwd). Files are written
# to deploy/mosquitto/generated/ which is git-ignored. Never commit its output.
#
# Usage:
#   sudo -E deploy/scripts/setup-mosquitto.sh            # production VPS
#   ENV_FILE=deploy/.env OUT_DIR=/tmp/mqtt deploy/scripts/setup-mosquitto.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPLOY_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="${ENV_FILE:-$DEPLOY_DIR/.env}"
OUT_DIR="${OUT_DIR:-$DEPLOY_DIR/mosquitto/generated}"
ACL_TEMPLATE="$DEPLOY_DIR/mosquitto/acl.template"
CERTS_DIR="$OUT_DIR/certs"

die() { echo "ERROR: $*" >&2; exit 1; }

command -v openssl >/dev/null 2>&1 || die "openssl not found; install it (e.g. apt-get install -y openssl)."
command -v docker  >/dev/null 2>&1 || die "docker not found; it is needed to hash MQTT passwords."

[ -f "$ENV_FILE" ] || die "missing env file: $ENV_FILE (copy deploy/.env.example to deploy/.env)"
[ -f "$ACL_TEMPLATE" ] || die "missing ACL template: $ACL_TEMPLATE"

# Read KEY=VALUE literally (no shell expansion) so quoted secrets with
# $, #, & and similar characters are kept intact.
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

: "${MQTT_HOST:?Set MQTT_HOST in $ENV_FILE}"
: "${MQTT_BACKEND_USER:?Set MQTT_BACKEND_USER in $ENV_FILE}"
: "${MQTT_BACKEND_PASSWORD:?Set MQTT_BACKEND_PASSWORD in $ENV_FILE}"
: "${MQTT_DEVICE_USER:?Set MQTT_DEVICE_USER in $ENV_FILE}"
: "${MQTT_DEVICE_PASSWORD:?Set MQTT_DEVICE_PASSWORD in $ENV_FILE}"
: "${MQTT_TELEMETRY_TOPIC:?Set MQTT_TELEMETRY_TOPIC in $ENV_FILE}"
: "${MQTT_COMMAND_TOPIC:?Set MQTT_COMMAND_TOPIC in $ENV_FILE}"
MQTT_INTERNAL_HOST="${MQTT_INTERNAL_HOST:-mosquitto}"

case "$MQTT_HOST" in
  *example.com|*REPLACE*) die "MQTT_HOST ($MQTT_HOST) is still a placeholder; set your real hostname (e.g. smarthome-4ae.duckdns.org)." ;;
esac
case "$MQTT_BACKEND_PASSWORD$MQTT_DEVICE_PASSWORD" in
  *REPLACE*) die "MQTT passwords still contain REPLACE_*; set real random values first." ;;
esac
[ "${#MQTT_BACKEND_PASSWORD}" -ge 12 ] || die "MQTT_BACKEND_PASSWORD must be at least 12 characters."
[ "${#MQTT_DEVICE_PASSWORD}" -ge 12 ]  || die "MQTT_DEVICE_PASSWORD must be at least 12 characters."
[ "$MQTT_BACKEND_USER" != "$MQTT_DEVICE_USER" ] || die "backend and device must use different accounts."
case "$MQTT_TELEMETRY_TOPIC$MQTT_COMMAND_TOPIC" in
  *YOUR_PRIVATE_ID*|*REPLACE*) die "MQTT topics still contain placeholder values; set private topics first." ;;
esac
[ "$MQTT_TELEMETRY_TOPIC" != "$MQTT_COMMAND_TOPIC" ] || die "MQTT_TELEMETRY_TOPIC and MQTT_COMMAND_TOPIC must be distinct."
for topic in "$MQTT_TELEMETRY_TOPIC" "$MQTT_COMMAND_TOPIC"; do
  case "$topic" in *'+'*|*'#'*|*[[:space:]]*) die "MQTT ACLs require literal topics without whitespace or wildcards." ;; esac
done

# Guard against Docker accidentally creating directories if compose up ran before setup.
for p in "$OUT_DIR/acl" "$OUT_DIR/passwd" "$CERTS_DIR/ca.crt" "$CERTS_DIR/server.crt" "$CERTS_DIR/server.key"; do
  [ ! -d "$p" ] || die "$p is a directory (created by running docker compose before setup). Remove it and re-run setup."
done

mkdir -p "$CERTS_DIR"

# --- 1. Private root CA (kept stable so existing devices stay trusted) ----
if { [ -f "$CERTS_DIR/ca.crt" ] && [ ! -f "$CERTS_DIR/ca.key" ]; } ||
   { [ ! -f "$CERTS_DIR/ca.crt" ] && [ -f "$CERTS_DIR/ca.key" ]; }; then
  die "Incomplete CA pair; recover the missing CA file before issuing certificates."
fi
if [ ! -f "$CERTS_DIR/ca.crt" ]; then
  echo "[setup] generating private root CA"
  openssl genrsa -out "$CERTS_DIR/ca.key" 4096
  openssl req -x509 -new -key "$CERTS_DIR/ca.key" -sha256 -days 3650 \
    -subj "/CN=SmartHomeIoT MQTT Root CA" \
    -addext "basicConstraints=critical,CA:TRUE" \
    -addext "keyUsage=critical,keyCertSign,cRLSign" \
    -addext "subjectKeyIdentifier=hash" \
    -out "$CERTS_DIR/ca.crt"
else
  echo "[setup] reusing existing root CA"
fi

# --- 2. Broker server certificate signed by that CA -----------------------
echo "[setup] issuing server certificate for $MQTT_HOST (SAN also: $MQTT_INTERNAL_HOST, localhost, 127.0.0.1)"
openssl genrsa -out "$CERTS_DIR/server.key" 2048
openssl req -new -key "$CERTS_DIR/server.key" -subj "/CN=$MQTT_HOST" -out "$CERTS_DIR/server.csr"
cat > "$CERTS_DIR/server.ext" <<EOF
basicConstraints=CA:FALSE
authorityKeyIdentifier=keyid,issuer
subjectAltName=DNS:$MQTT_HOST,DNS:$MQTT_INTERNAL_HOST,DNS:localhost,IP:127.0.0.1
keyUsage=digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
EOF
openssl x509 -req -in "$CERTS_DIR/server.csr" -CA "$CERTS_DIR/ca.crt" \
  -CAkey "$CERTS_DIR/ca.key" -CAcreateserial -days 825 -sha256 \
  -extfile "$CERTS_DIR/server.ext" -out "$CERTS_DIR/server.crt"
rm -f "$CERTS_DIR/server.csr" "$CERTS_DIR/server.ext"

# --- 3. Password file with two accounts -----------------------------------
echo "[setup] hashing MQTT passwords"
docker run --rm -v "$OUT_DIR:/out" \
  -e BU="$MQTT_BACKEND_USER" -e BP="$MQTT_BACKEND_PASSWORD" \
  -e DU="$MQTT_DEVICE_USER"  -e DP="$MQTT_DEVICE_PASSWORD" \
  eclipse-mosquitto:2 sh -ec '
    rm -f /out/passwd
    mosquitto_passwd -c -b /out/passwd "$BU" "$BP"
    mosquitto_passwd -b /out/passwd "$DU" "$DP"
  '

# --- 4. Render the topic ACL from the template ----------------------------
echo "[setup] rendering topic ACL"
escape() { printf '%s' "$1" | sed -e 's/[\\&|]/\\&/g'; }
sed \
  -e "s|__MQTT_BACKEND_USER__|$(escape "$MQTT_BACKEND_USER")|g" \
  -e "s|__MQTT_DEVICE_USER__|$(escape "$MQTT_DEVICE_USER")|g" \
  -e "s|__MQTT_TELEMETRY_TOPIC__|$(escape "$MQTT_TELEMETRY_TOPIC")|g" \
  -e "s|__MQTT_COMMAND_TOPIC__|$(escape "$MQTT_COMMAND_TOPIC")|g" \
  "$ACL_TEMPLATE" > "$OUT_DIR/acl"

# --- 5. Permissions -------------------------------------------------------
# Keep directories traversable (0755) even under strict root umask 077 so the
# non-root API container (uid 1654) can read ca.crt.
chmod 755 "$OUT_DIR" "$CERTS_DIR"
chmod 644 "$CERTS_DIR/ca.crt" "$CERTS_DIR/server.crt" "$OUT_DIR/acl"
if [ "$(id -u)" = "0" ]; then
  # mosquitto drops root -> uid 1883 after opening sockets.
  # Keep ca.key root-owned (0600); mosquitto never needs or mounts ca.key.
  chown 1883:1883 "$CERTS_DIR/ca.crt" "$CERTS_DIR/server.crt" "$CERTS_DIR/server.key" "$OUT_DIR/acl" "$OUT_DIR/passwd"
  chown 0:0 "$CERTS_DIR/ca.key"
  chmod 600 "$CERTS_DIR/server.key" "$CERTS_DIR/ca.key" "$OUT_DIR/passwd"
else
  # Non-root (dev machines / Docker Desktop): files must still be readable by
  # the container user. Re-run as root on the VPS for stricter ownership.
  chmod 600 "$CERTS_DIR/ca.key"
  chmod 644 "$CERTS_DIR/server.key" "$OUT_DIR/passwd"
fi

echo "[setup] done. Output: $OUT_DIR"
echo "[setup] Copy $CERTS_DIR/ca.crt into the ESP32 secrets.h (SMARTHOME_MQTT_CA_CERT)."
