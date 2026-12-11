#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../.."
env_file=deploy/.env
if [ ! -f "$env_file" ]; then
  echo "Không tìm thấy deploy/.env" >&2
  exit 1
fi

printf 'Nhập mật khẩu mới cho tài khoản operator (ít nhất 12 chữ/số): '
IFS= read -r -s new_password
printf '\n'
if [[ ! "$new_password" =~ ^[A-Za-z0-9]{12,}$ ]]; then
  unset new_password
  echo 'Mật khẩu chưa đổi: cần ít nhất 12 ký tự, chỉ dùng chữ không dấu và số.' >&2
  exit 1
fi

backup="$(mktemp deploy/.env.backup.XXXXXXXX)"
temp="$(mktemp deploy/.env.update.XXXXXXXX)"
chmod 600 "$backup" "$temp"
cp "$env_file" "$backup"
awk -v value="$new_password" '
  BEGIN { found = 0 }
  /^AUTH_OPERATOR_PASSWORD=/ { print "AUTH_OPERATOR_PASSWORD=" value; found = 1; next }
  { print }
  END { if (!found) print "AUTH_OPERATOR_PASSWORD=" value }
' "$env_file" > "$temp"
unset new_password
mv "$temp" "$env_file"
chmod 600 "$env_file"

healthy=0
if docker compose --env-file "$env_file" -f deploy/compose.yml up -d --no-deps api; then
  for _ in $(seq 1 30); do
    if docker compose --env-file "$env_file" -f deploy/compose.yml ps api | grep -q 'healthy'; then
      healthy=1
      break
    fi
    sleep 2
  done
fi
if [ "$healthy" -eq 1 ]; then
  rm -f "$backup"
  echo 'Đã đổi mật khẩu. Đăng nhập app bằng tên owner và mật khẩu mới.'
else
  mv "$backup" "$env_file"
  chmod 600 "$env_file"
  docker compose --env-file "$env_file" -f deploy/compose.yml up -d --no-deps api
  echo 'Đổi mật khẩu thất bại; đã phục hồi cấu hình cũ.' >&2
  exit 1
fi
