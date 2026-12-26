#!/bin/sh
# Install an independent HTTPS virtual host. Run only after checking the live web container.
set -eu
cd /opt/SmartHomeIoT/deploy
target=$(docker compose ps -q web)
test -n "$target"
stage=/opt/sora130
orig=$stage/Caddyfile.before
test ! -e "$orig"
docker cp "$target:/etc/caddy/Caddyfile" "$orig"
cmp "$orig" Caddyfile
cp "$orig" "$stage/Caddyfile.preview"
cat >> "$stage/Caddyfile.preview" <<'SITE'

preview.smarthome-4ae.duckdns.org {
    encode zstd gzip
    header X-Robots-Tag "noindex, nofollow"
    request_body {
        max_size 1MB
    }
    reverse_proxy preview-static:80 {
        flush_interval -1
    }
}
SITE
docker cp "$stage/Caddyfile.preview" "$target:/tmp/preview.Caddyfile"
docker exec "$target" caddy validate --config /tmp/preview.Caddyfile --adapter caddyfile
docker network connect sora130_edge "$target"
if ! docker exec "$target" caddy reload --config /tmp/preview.Caddyfile --adapter caddyfile; then
    docker network disconnect sora130_edge "$target"
    exit 1
fi
docker cp "$stage/Caddyfile.preview" "$target:/etc/caddy/Caddyfile"
