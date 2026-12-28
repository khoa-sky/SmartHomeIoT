#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../.."
env_file="deploy/.env"
if [ ! -f "$env_file" ]; then
  echo "Không tìm thấy $env_file" >&2
  exit 1
fi

echo "=================================================================="
echo "  SORA HOME — KHỞI TẠO HỆ THỐNG 2 TÀI KHOẢN (ADMIN & CHỦ NHÀ)"
echo "=================================================================="

admin_user="${1:-admin}"
home_user="${2:-user}"
admin_email="${3:-admin@sorahome.local}"
home_email="${4:-user@sorahome.local}"

printf "Nhập mật khẩu khởi tạo cho tài khoản Quản trị [%s] (>= 12 ký tự): " "$admin_user"
IFS= read -r -s admin_pass
printf "\n"
if [ "${#admin_pass}" -lt 12 ]; then
  unset admin_pass
  echo "Lỗi: Mật khẩu Admin phải có ít nhất 12 ký tự." >&2
  exit 1
fi

printf "Nhập mật khẩu khởi tạo cho tài khoản Chủ nhà [%s] (>= 12 ký tự): " "$home_user"
IFS= read -r -s home_pass
printf "\n"
if [ "${#home_pass}" -lt 12 ]; then
  unset admin_pass home_pass
  echo "Lỗi: Mật khẩu Chủ nhà phải có ít nhất 12 ký tự." >&2
  exit 1
fi

echo "[1/5] Đang sao lưu và kiểm chứng PostgreSQL trước khi nâng cấp..."
dump_file="$(deploy/scripts/backup-postgres.sh)"
deploy/scripts/restore-postgres.sh --verify "$dump_file"
echo "      Đã lưu bản backup an toàn tại: $dump_file"

echo "[2/5] Đang gắn thẻ lưu giữ Docker image hiện tại để hỗ trợ rollback tức thì..."
docker tag deploy-api:latest deploy-api:rollback-before-accounts 2>/dev/null || true
docker tag deploy-web:latest deploy-web:rollback-before-accounts 2>/dev/null || true

echo "[3/5] Đang sinh khóa mật mã (SigningKey, Pepper, TOTP Base32 & Mã dự phòng)..."
new_signing_key="$(openssl rand -hex 32)"
new_pepper="$(openssl rand -hex 32)"
totp_secret="$(python3 -c 'import base64, os; print(base64.b32encode(os.urandom(20)).decode("ascii"))')"
backup_code="$(python3 -c 'import secrets, string; a = string.ascii_uppercase + string.digits; print("SORA-" + "-".join("".join(secrets.choice(a) for _ in range(4)) for _ in range(5)))')"

backup_env="$(mktemp deploy/.env.rollback.XXXXXXXX)"
chmod 600 "$backup_env"
cp "$env_file" "$backup_env"

upsert_env() {
  local key="$1"
  local val="$2"
  local file="$3"
  local tmp
  tmp="$(mktemp deploy/.env.tmp.XXXXXXXX)"
  chmod 600 "$tmp"
  awk -v k="$key" -v v="$val" '
    BEGIN { found = 0 }
    index($0, k "=") == 1 { print k "=" v; found = 1; next }
    { print }
    END { if (!found) print k "=" v }
  ' "$file" > "$tmp"
  mv "$tmp" "$file"
  chmod 600 "$file"
}

remove_env() {
  local key="$1"
  local file="$2"
  local tmp
  tmp="$(mktemp deploy/.env.tmp.XXXXXXXX)"
  chmod 600 "$tmp"
  awk -v k="$key" 'index($0, k "=") != 1 { print }' "$file" > "$tmp"
  mv "$tmp" "$file"
  chmod 600 "$file"
}

upsert_env "AUTH_SIGNING_KEY" "$new_signing_key" "$env_file"
upsert_env "ACCOUNTS_ENABLED" "true" "$env_file"
upsert_env "ACCOUNTS_BOOTSTRAP" "true" "$env_file"
upsert_env "ACCOUNTS_PEPPER" "$new_pepper" "$env_file"
upsert_env "ACCOUNTS_TOTP_SECRET" "$totp_secret" "$env_file"
upsert_env "ACCOUNTS_BACKUP_CODE" "$backup_code" "$env_file"
upsert_env "ACCOUNTS_ADMIN_USERNAME" "$admin_user" "$env_file"
upsert_env "ACCOUNTS_ADMIN_PASSWORD" "$admin_pass" "$env_file"
upsert_env "ACCOUNTS_ADMIN_EMAIL" "$admin_email" "$env_file"
upsert_env "ACCOUNTS_USER_USERNAME" "$home_user" "$env_file"
upsert_env "ACCOUNTS_USER_PASSWORD" "$home_pass" "$env_file"
upsert_env "ACCOUNTS_USER_EMAIL" "$home_email" "$env_file"
unset admin_pass home_pass

echo "[4/5] Đang khởi chạy API để tạo schema access_v2 và nạp 2 tài khoản..."
healthy=0
if docker compose --env-file "$env_file" -f deploy/compose.yml up -d --build api web; then
  for _ in $(seq 1 40); do
    if docker compose --env-file "$env_file" -f deploy/compose.yml ps api | grep -q "healthy"; then
      healthy=1
      break
    fi
    sleep 2
  done
fi

if [ "$healthy" -ne 1 ]; then
  echo "Lỗi: API không lên trạng thái healthy. Đang khôi phục cấu hình cũ..." >&2
  mv "$backup_env" "$env_file"
  chmod 600 "$env_file"
  docker compose --env-file "$env_file" -f deploy/compose.yml up -d api
  exit 1
fi

echo "[5/5] Đang xóa mật khẩu khởi tạo khỏi .env và khóa chế độ Bootstrap=false..."
upsert_env "ACCOUNTS_BOOTSTRAP" "false" "$env_file"
remove_env "ACCOUNTS_BACKUP_CODE" "$env_file"
remove_env "ACCOUNTS_ADMIN_USERNAME" "$env_file"
remove_env "ACCOUNTS_ADMIN_PASSWORD" "$env_file"
remove_env "ACCOUNTS_ADMIN_EMAIL" "$env_file"
remove_env "ACCOUNTS_USER_USERNAME" "$env_file"
remove_env "ACCOUNTS_USER_PASSWORD" "$env_file"
remove_env "ACCOUNTS_USER_EMAIL" "$env_file"

docker compose --env-file "$env_file" -f deploy/compose.yml up -d --no-deps api
for _ in $(seq 1 30); do
  if docker compose --env-file "$env_file" -f deploy/compose.yml ps api | grep -q "healthy"; then
    break
  fi
  sleep 2
done

otpauth_uri="otpauth://totp/SoraHome:${admin_user}?secret=${totp_secret}&issuer=SoraHome&algorithm=SHA1&digits=6&period=30"

echo ""
echo "=================================================================="
echo "  KHỞI TẠO THÀNH CÔNG! LƯU LẠI NGAY THÔNG TIN BẢO MẬT DƯỚI ĐÂY"
echo "  (Chỉ hiển thị ĐÚNG 1 LẦN DUY NHẤT trên màn hình này)"
echo "=================================================================="
echo "  1. Tài khoản Quản trị : ${admin_user}"
echo "  2. Tài khoản Chủ nhà  : ${home_user}"
echo "  3. Khóa TOTP Base32   : ${totp_secret}"
echo "     (Nhập khóa trên vào Google Authenticator / Authy, hoặc dùng URI:)"
echo "     ${otpauth_uri}"
echo "  4. MÃ DỰ PHÒNG 1 LẦN  : ${backup_code}"
echo "     (Cất ngoại tuyến để khôi phục nếu mất điện thoại cài Authenticator)"
echo "  5. Bản lưu .env cũ    : ${backup_env}"
echo "=================================================================="
