"""Run once locally, outside version control. Creates preview-only secrets."""
import base64, os, secrets, sys
from pathlib import Path
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.serialization import Encoding,PublicFormat

root=Path(sys.argv[1]).resolve()
if any((p/'.git').exists() for p in [root,*root.parents]): raise SystemExit('Choose a private directory outside Git.')
root.mkdir(exist_ok=False,mode=0o700)
def save(name, text):
    with os.fdopen(os.open(root/name,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600),'w',encoding='utf8',newline='\n') as f: f.write(text)
def enc(data): return base64.urlsafe_b64encode(data).decode().rstrip('=')
key=ec.generate_private_key(ec.SECP256R1())
public=enc(key.public_key().public_bytes(Encoding.X962,PublicFormat.UncompressedPoint))
private=enc(key.private_numbers().private_value.to_bytes(32,'big'))
rand=secrets.token_urlsafe
admin=rand(18)
totp=base64.b32encode(os.urandom(20)).decode()
save('.env',f"""DOMAIN=preview.smarthome-4ae.duckdns.org
DB_PASS={rand(32)}
SIM_PASS={rand(32)}
API_PASS={rand(32)}
""")
save('api.env',f"""Accounts__Enabled=true
Accounts__Bootstrap=true
Accounts__Pepper={rand(40)}
Accounts__TotpSecret={totp}
Accounts__BackupCode={rand(24)}
Accounts__admin__Username=preview
Accounts__admin__Password={admin}
Accounts__admin__Email=preview@example.invalid
Accounts__user__Username=viewer130
Accounts__user__Password={rand(22)}
Accounts__user__Email=viewer@example.invalid
Auth__SigningKey={rand(48)}
Auth__Issuer=SoraPreview
Auth__Audience=SoraPreviewBrowser
Push__Subject=https://preview.smarthome-4ae.duckdns.org/
Push__PublicKey={public}
Push__PrivateKey={private}
""")
save('Dang-nhap.txt',f"""Sora Home 1.3.0 · Chỉ dành cho môi trường mô phỏng
https://preview.smarthome-4ae.duckdns.org/
Tên đăng nhập: preview
Mật khẩu: {admin}
Khóa thiết lập ứng dụng xác thực TOTP (nhập thủ công, mã 6 số, 30 giây): {totp}
Giữ riêng tệp này. Không dùng thông tin tài khoản nhà thật trên bản thử.
""")
