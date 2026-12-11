#!/bin/sh
# MQTT TLS/ACL probe matrix. Runs INSIDE the eclipse-mosquitto container
# (busybox sh) against localhost:8883, using the broker's own CA and accounts.
#
# Expected env: BU, BP, DU, DP, TEL, CMD. Certs mounted at /mosquitto/certs.
# No hardware is involved; this proves the broker accepts/denies the exact
# directions in docs/MQTT_API_CONTRACT.md section 9.
set -u

CA=/mosquitto/certs/ca.crt
H=localhost
P=8883
PASS=0
FAIL=0

pass() { echo "PASS  $1"; PASS=$((PASS + 1)); }
fail() { echo "FAIL  $1"; FAIL=$((FAIL + 1)); }

# A permitted publish must reach a permitted subscriber with the sent payload.
roundtrip() {
    name=$1; su=$2; sp=$3; st=$4; pu=$5; pp=$6; pt=$7; msg=$8
    out=$(mktemp)
    mosquitto_sub -h "$H" -p "$P" --cafile "$CA" -u "$su" -P "$sp" -t "$st" -C 1 -W 4 >"$out" 2>/dev/null &
    cpid=$!
    sleep 1
    mosquitto_pub -h "$H" -p "$P" --cafile "$CA" -u "$pu" -P "$pp" -t "$pt" -m "$msg" >/dev/null 2>&1
    pub=$?
    wait "$cpid"; sub=$?
    got=$(cat "$out"); rm -f "$out"
    if [ "$pub" -eq 0 ] && [ "$sub" -eq 0 ] && [ "$got" = "$msg" ]; then
        pass "$name"
    else
        fail "$name (pub=$pub sub=$sub got='$got')"
    fi
}

# A forbidden direction must not deliver, even if a subscriber is listening.
no_message() {
    name=$1; su=$2; sp=$3; st=$4; pu=$5; pp=$6; pt=$7; msg=$8
    out=$(mktemp)
    mosquitto_sub -h "$H" -p "$P" --cafile "$CA" -u "$su" -P "$sp" -t "$st" -C 1 -W 3 >"$out" 2>/dev/null &
    cpid=$!
    sleep 1
    mosquitto_pub -h "$H" -p "$P" --cafile "$CA" -u "$pu" -P "$pp" -t "$pt" -m "$msg" >/dev/null 2>&1 || true
    wait "$cpid"; sub=$?
    got=$(cat "$out"); rm -f "$out"
    if [ "$sub" -ne 0 ] && [ -z "$got" ]; then
        pass "$name"
    else
        fail "$name (sub=$sub got='$got')"
    fi
}

expect_reject() {
    name=$1; shift
    if "$@" >/dev/null 2>&1; then
        fail "$name (connection unexpectedly succeeded)"
    else
        pass "$name"
    fi
}

echo "== Positive: allowed directions =="
roundtrip "device -> broker -> backend telemetry" \
    "$BU" "$BP" "$TEL" "$DU" "$DP" "$TEL" '{"temp":30.5,"note":"smoke"}'
roundtrip "backend -> broker -> device command" \
    "$DU" "$DP" "$CMD" "$BU" "$BP" "$CMD" '{"cmd":"LIGHT","value":"ON"}'

echo "== Denied: cross-role and foreign topic access =="
no_message "backend cannot publish telemetry" \
    "$BU" "$BP" "$TEL" "$BU" "$BP" "$TEL" '{"temp":99}'
no_message "device cannot publish command" \
    "$DU" "$DP" "$CMD" "$DU" "$DP" "$CMD" '{"cmd":"PUMP","value":"START"}'
no_message "device cannot subscribe telemetry" \
    "$DU" "$DP" "$TEL" "$DU" "$DP" "$TEL" '{"temp":31}'
no_message "backend cannot subscribe command" \
    "$BU" "$BP" "$CMD" "$BU" "$BP" "$CMD" '{"cmd":"LIGHT","value":"OFF"}'
no_message "device cannot access foreign topic" \
    "$BU" "$BP" "smarthome/unauthorized/probe" "$DU" "$DP" "smarthome/unauthorized/probe" 'denied'

echo "== Denied: connection security =="
expect_reject "anonymous connection rejected" \
    mosquitto_pub -h "$H" -p "$P" --cafile "$CA" -t "$TEL" -m x
expect_reject "wrong password rejected" \
    mosquitto_pub -h "$H" -p "$P" --cafile "$CA" -u "$BU" -P "definitely-wrong" -t "$CMD" -m x
expect_reject "plaintext on 8883 rejected" \
    mosquitto_pub -h "$H" -p "$P" -u "$BU" -P "$BP" -t "$CMD" -m x

echo "== Summary: $PASS passed, $FAIL failed =="
[ "$FAIL" -eq 0 ]
