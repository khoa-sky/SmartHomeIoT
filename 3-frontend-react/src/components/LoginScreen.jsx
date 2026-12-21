import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, LockKeyhole, UserRound } from 'lucide-react';
import SoraLogo from './SoraLogo';
import room from '../assets/scandinavian-living-room.jpg';

export default function LoginScreen({ status, onRetry, onSubmit, busy, error, onForgot }) {
  const [visible, setVisible] = useState(false);
  return (
    <main className="sora-login">
      <section aria-labelledby="login-title">
        <img className="login-room" src={room} alt="" fetchPriority="high" />
        <div className="login-panel">
          <div className="login-brand"><SoraLogo size={32} /> Sora Home</div>
          {status === null || status === 'error' ? (
            <div role="status">
              <h1 id="login-title">{status === null ? 'Đang kết nối…' : 'Chưa thể kết nối'}</h1>
              {status === 'error' && <>
                <p>Kiểm tra kết nối mạng rồi thử lại.</p>
                <button className="login-submit" onClick={onRetry}>Thử lại</button>
              </>}
            </div>
          ) : (
            <form onSubmit={onSubmit} aria-busy={busy}>
              <h1 id="login-title">Chào mừng về nhà</h1>
              <p>Đăng nhập để quản lý ngôi nhà của bạn.</p>
              <label htmlFor="login-user">Tên đăng nhập</label>
              <div className="login-field">
                <UserRound size={18} aria-hidden="true" />
                <input id="login-user" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required readOnly={busy} />
              </div>
              <label htmlFor="login-password">Mật khẩu</label>
              <div className="login-field">
                <LockKeyhole size={18} aria-hidden="true" />
                <input id="login-password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required readOnly={busy} />
                <button type="button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-controls="login-password" onClick={() => setVisible(v => !v)}>
                  {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {onForgot && <div className="flex flex-wrap justify-between gap-2 text-sm mt-4">
                <label style={{margin:0}}><input name="remember" type="checkbox" value="true"/> Ghi nhớ đăng nhập</label>
                <button type="button" disabled={busy} className="underline" onClick={onForgot}>Quên mật khẩu?</button>
              </div>}
              {error && <p role="alert">{error}</p>}
              <button className="login-submit" type="submit" disabled={busy}>
                {busy ? 'Đang đăng nhập…' : 'Đăng nhập'} <ArrowRight size={19} aria-hidden="true" />
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
