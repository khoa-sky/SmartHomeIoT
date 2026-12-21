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
            <span className="login-status-pill">
              <span className="login-status-dot" />
              Kết nối bảo mật
            </span>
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
  onForgot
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
                Kiểm tra lại kết nối mạng Wi-Fi hoặc 4G rồi thử kết nối lại.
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
              Đang kiểm tra trạng thái bảo mật của ngôi nhà…
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={onSubmit} aria-busy={busy}>
          <h1 id="login-title">Chào mừng về nhà</h1>
          <p className="login-subtitle">
            Đăng nhập để theo dõi không gian sống và điều khiển thiết bị trong nhà.
          </p>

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
                  placeholder="Nhập tên tài khoản…"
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
                  placeholder="Nhập mật khẩu của bạn…"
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
                  defaultChecked
                />
                <span className="login-check-box" aria-hidden="true">
                  <Check size={13} strokeWidth={3} />
                </span>
                <span>Ghi nhớ đăng nhập</span>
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
            {busy ? 'Đang đăng nhập…' : 'Đăng nhập vào nhà'}
          </button>

          {onForgot && (
            <div className="login-trust-note">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>
                Thiết bị mới của Chủ nhà sẽ hiển thị mã 6 số để Quản trị viên xác nhận.
              </span>
            </div>
          )}
        </form>
      )}
    </LoginStudioFrame>
  );
}
