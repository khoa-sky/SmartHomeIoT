#!/bin/sh
set -eu
umask 077
test ! -e broker/mosquitto.conf || exit 0
mkdir -p broker
chmod 755 broker
openssl req -x509 -newkey rsa:2048 -nodes -days 365 -subj /CN=preview-broker -addext subjectAltName=DNS:preview-broker -keyout broker/server.key -out broker/ca.crt 2>/dev/null
cat /etc/ssl/certs/ca-certificates.crt broker/ca.crt > ca-bundle.crt
chmod 644 broker/ca.crt ca-bundle.crt
# Hash only newly generated preview accounts in the isolated broker.
. ./.env
printf 'sim:%s\npreview:%s\n' "$SIM_PASS" "$API_PASS" > broker/passwd
docker run --rm --user 0 --entrypoint mosquitto_passwd -v "$PWD/broker:/cfg" eclipse-mosquitto:2 -U /cfg/passwd
cat >broker/acl <<'ACL'
user preview
topic read preview/telemetry
topic write preview/command
user sim
topic read preview/command
topic write preview/telemetry
ACL
cat >broker/mosquitto.conf <<'CONF'
listener 8883
allow_anonymous false
certfile /mosquitto/config/ca.crt
keyfile /mosquitto/config/server.key
password_file /mosquitto/config/passwd
acl_file /mosquitto/config/acl
persistence false
CONF
chown 1883:1883 broker/server.key broker/passwd
chmod 644 broker/acl broker/mosquitto.conf
