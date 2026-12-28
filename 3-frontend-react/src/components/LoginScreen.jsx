import { installApp, installPrompt } from '../services/pwa';
import { Recovery } from './BrowserLink';
import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  UserRound,
  WifiOff
} from 'lucide-react';
import SoraLogo from './SoraLogo';
import room from '../assets/scandinavian-living-room.jpg';

export function LoginStudioFrame({ children }) {
  return (
    <main className="sora-login">
      <section aria-labelledby="login-title">
        <div className="login-visual">
          <img
            className="login-room"
            src={room}
            alt=""
            width="1200"
            height="1500"
            fetchPriority="high"
          />
          <div className="login-vignette" aria-hidden="true" />
          <div className="login-caption" aria-hidden="true">
            <div className="login-caption-copy">
              <span className="login-caption-title">Không gian sống tự động</span>
              <span className="login-caption-sub">
                Chiếu sáng, sân vườn &amp; an ninh gia đình
              </span>
            </div>
          </div>
        </div>

        <div className="login-panel">
          <div className="login-brand">
            <span className="login-brand-mark">
              <SoraLogo size={22} />
            </span>
            <span className="login-brand-text">
              <span className="login-brand-name">Sora Home</span>
              <span className="login-brand-tag">Nhà &amp; Vườn thông minh</span>
            </span>
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}

export default function LoginScreen({
  status,
  onRetry,
  onSubmit,
  busy,
  error,
  onForgot, onRegister
}) {
  const [visible, setVisible] = useState(false);

  return (
    <LoginStudioFrame>
      {status === null || status === 'error' ? (
        <div role="status" className="login-state-box">
          <h1 id="login-title">
            {status === null ? 'Đang kết nối máy chủ…' : 'Chưa thể kết nối máy chủ'}
          </h1>
          {status === 'error' ? (
            <>
              <p className="login-subtitle">
                Kiểm tra mạng rồi thử lại.
              </p>
              <div className="login-alert" role="alert">
                <WifiOff size={17} aria-hidden="true" />
                <span>Máy chủ Sora Home hiện chưa phản hồi.</span>
              </div>
              <button type="button" className="login-submit" onClick={onRetry}>
                <RefreshCw size={17} aria-hidden="true" />
                Thử kết nối lại
              </button>
            </>
          ) : (
            <p className="login-subtitle">
              Vui lòng chờ trong giây lát.
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={onSubmit} aria-busy={busy}>
          <h1 id="login-title">Chào mừng về nhà</h1>
          <div className="login-fields">
            <div className="login-field-group">
              <label htmlFor="login-user">Tên đăng nhập</label>
              <div className="login-field">
                <UserRound size={18} aria-hidden="true" />
                <input
                  id="login-user"
                  name="username"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Nhập tài khoản"
                  required
                  readOnly={busy}
                />
              </div>
            </div>

            <div className="login-field-group">
              <label htmlFor="login-password">Mật khẩu</label>
              <div className="login-field">
                <LockKeyhole size={18} aria-hidden="true" />
                <input
                  id="login-password"
                  name="password"
                  type={visible ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu"
                  required
                  readOnly={busy}
                />
                <button
                  type="button"
                  aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  aria-controls="login-password"
                  onClick={() => setVisible((v) => !v)}
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>

          {onForgot && (
            <div className="login-utility-row">
              <label className="login-remember">
                <input
                  name="remember"
                  type="checkbox"
                  value="true"
                  disabled={busy}
                />
                <span className="login-check-box" aria-hidden="true">
                  <Check size={13} strokeWidth={3} />
                </span>
                <span>Ghi nhớ</span>
              </label>
              <button
                type="button"
                disabled={busy}
                className="login-forgot-btn"
                onClick={onForgot}
              >
                Quên mật khẩu?
              </button>
            </div>
          )}

          {error && (
            <div className="login-alert" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button className="login-submit" type="submit" disabled={busy}>
            {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>

          {onRegister && <div className="login-inline-actions" style={{flexWrap:"wrap"}}>
            <button type="button" disabled={busy} style={{flex:1,background:"#efe9dd"}} className="login-secondary-btn" onClick={onRegister}>Đăng ký</button>
            <InstallShortcut/>
          </div>}
        </form>
      )}
      {import.meta.env.VITE_FIXED_WIFI !== 'true' && <div className="net-panel net-login"><Recovery login /></div>}
    </LoginStudioFrame>
  );
}

function InstallShortcut() {
  const [help, setHelp] = useState(false);
  const [installed, setInstalled] = useState(() => navigator.standalone || matchMedia('(display-mode: standalone)').matches);
  React.useEffect(() => {
    const done = () => setInstalled(true);
    window.addEventListener('appinstalled', done);
    return () => window.removeEventListener('appinstalled', done);
  }, []);
  if (installed) return null;
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return <>
    <button type="button" style={{flex:1}} className="login-secondary-btn" onClick={() => {
      if (installPrompt) installApp().catch(() => setHelp(true));
      else setHelp(!help);
    }}>Cài Sora Home</button>
    {help && <p role="status" style={{flexBasis:'100%',fontSize:14}}>{apple
      ? 'Mở trong Safari → Chia sẻ → Thêm vào Màn hình chính → Mở dưới dạng ứng dụng web → Thêm.'
      : 'Trong Chrome, mở menu ⋮ → Thêm vào màn hình chính → Cài đặt. Trên máy tính, chọn biểu tượng cài đặt ở thanh địa chỉ.'}</p>}
  </>;
}
