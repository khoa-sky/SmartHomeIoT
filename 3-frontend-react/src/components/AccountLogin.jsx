import React, { useState, useEffect, useRef } from 'react';
import {
  AlertCircle,
  KeyRound,
  LockKeyhole,
  MonitorSmartphone,
  RefreshCw,
  ShieldCheck,
  UserRound
} from 'lucide-react';
import { accountRequest, browserLabel } from '../services/accounts';
import LoginScreen, { LoginStudioFrame } from './LoginScreen';

function formatCodeSpaced(code = '') {
  const s = String(code || '').trim();
  return s.length === 6 ? `${s.slice(0, 3)} ${s.slice(3)}` : s;
}

export default function AccountLogin({ onSession, emailRecoveryEnabled = true }) {
  const [stage, setStage] = useState('login');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());
  const pending = useRef({});
  const running = useRef(false);

  function move(to, message = '') {
    setStage(to);
    setNotice(message);
  }

  function back(message = '') {
    pending.current = {};
    move('login', message);
  }

  async function run(fn) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setNotice('');
    try {
      await fn();
    } catch (e) {
      if (e.status === 409) {
        back('Yêu cầu không còn hiệu lực. Hãy đăng nhập lại.');
      } else {
        setNotice(e.message);
      }
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  async function login(input) {
    const result = await accountRequest('auth/login', input);
    if (result.accessToken) return onSession(result);
    if (result.status === 'awaiting_approval') return move('submitted');
    if (result.status === 'mfa_required') {
      pending.current = input;
      move('mfa');
    } else if (result.status === 'pending') {
      pending.current = { ...result, remember: input.remember };
      setNowMs(Date.now());
      move('pending');
    } else if (result.status === 'change_required') {
      pending.current = { ticket: result.ticket, username: input.username };
      move('temporary');
    } else {
      back('Không xác định được trạng thái tài khoản.');
    }
  }

  function check() {
    return run(async () => {
      const { id, remember } = pending.current;
      const result = await accountRequest('auth/approval/status', {
        id,
        remember
      });
      if (result.accessToken) return onSession(result);
      if (result.status !== 'pending') {
        back('Yêu cầu đã bị từ chối hoặc hủy.');
      }
    });
  }

  useEffect(() => {
    if (stage !== 'pending') return;
    const pollTimer = setInterval(check, 4000);
    const clockTimer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      clearInterval(pollTimer);
      clearInterval(clockTimer);
    };
  }, [stage]);

  function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => {
      if (stage === 'register') {
        if (data.password.trim().length < 12) return setNotice('Mật khẩu cần ít nhất 12 ký tự.');
        try {
          await accountRequest('auth/register', data);
          move('submitted');
        } catch (error) {
          setNotice(error.status === 409 ? 'Tên đăng nhập đã dùng hoặc danh sách chờ đã đầy.' : error.message);
        }
        return;
      }
      if (stage === 'login') return login({ ...data, device: browserLabel() });
      if (stage === 'mfa') return login({ ...pending.current, ...data });
      if (stage === 'forgot') {
        await accountRequest('auth/recovery/request', data);
        pending.current = data;
        move(
          'verify',
          'Nếu tài khoản hợp lệ, mã sẽ được gửi đến email khôi phục.'
        );
      } else if (stage === 'verify') {
        const result = await accountRequest('auth/recovery/verify', {
          ...pending.current,
          ...data
        });
        pending.current.ticket = result.ticket;
        move('reset');
      } else {
        if (data.newPassword !== data.confirm) {
          throw Error('Hai mật khẩu chưa khớp.');
        }
        await accountRequest(
          stage === 'temporary' ? 'auth/temporary' : 'auth/recovery/reset',
          { ...pending.current, newPassword: data.newPassword }
        );
        back('Đã đổi mật khẩu. Vui lòng đăng nhập lại.');
      }
    });
  }

  if (stage === 'login') {
    return (
      <LoginScreen
        status={true}
        busy={busy}
        error={notice}
        onSubmit={submit}
        onRegister={() => move('register')}
        onForgot={() => move(emailRecoveryEnabled ? 'forgot' : 'help')}
      />
    );
  }

  if (stage === 'submitted') return <LoginStudioFrame>
    <h1 id="login-title">Chờ Admin duyệt</h1>
    <p className="login-subtitle">Báo cho Admin tên đăng nhập của bạn. Sau khi được duyệt, bạn có thể đăng nhập trên mọi thiết bị.</p>
    <button className="login-submit" onClick={() => back()}>Về đăng nhập</button>
  </LoginStudioFrame>;

  if (stage === 'register') return <LoginStudioFrame>
    <form onSubmit={submit}>
      <h1 id="login-title">Đăng ký thành viên</h1>
      <p className="login-subtitle">Admin sẽ duyệt một lần trước khi bạn điều khiển thiết bị.</p>
      <div className="login-fields">
        <label className="login-field-group">Họ và tên
          <span className="login-field"><UserRound size={18}/><input name="name" autoComplete="name" required maxLength={80}/></span>
        </label>
        <label className="login-field-group">Tên đăng nhập
          <span className="login-field"><UserRound size={18}/><input name="username" required minLength={3} maxLength={32}
            autoComplete="username" autoCapitalize="none" pattern="[a-zA-Z0-9][a-zA-Z0-9._\-]{2,31}" placeholder="Ví dụ: nguyenvan01"/></span>
          <small>3–32 ký tự, bắt đầu bằng chữ không dấu hoặc số. Có thể dùng dấu chấm, gạch dưới và gạch ngang.</small>
        </label>
        <label className="login-field-group">Mật khẩu
          <span className="login-field"><LockKeyhole size={18}/><input name="password" type="password" required minLength={12}
            maxLength={256} autoComplete="new-password" placeholder="Ít nhất 12 ký tự"/></span>
        </label>
      </div>
      {notice && <p className="login-alert" role="alert">{notice}</p>}
      <button className="login-submit" disabled={busy}>Gửi yêu cầu</button>
      <button type="button" className="login-secondary-btn" disabled={busy} onClick={() => back()}>Về đăng nhập</button>
    </form>
  </LoginStudioFrame>;

  const entry = pending.current;
  const leftSec = entry.expires
    ? Math.max(0, Math.ceil((new Date(entry.expires).getTime() - nowMs) / 1000))
    : 0;
  const countdown = `${Math.floor(leftSec / 60)}:${String(leftSec % 60).padStart(2, '0')}`;

  return (
    <LoginStudioFrame>
      <h1 id="login-title">
        {
          {
            mfa: 'Xác thực Admin',
            pending: 'Chờ duyệt thiết bị',
            help: 'Khôi phục tài khoản',
            forgot: 'Quên mật khẩu',
            verify: 'Kiểm tra email',
            reset: 'Đặt mật khẩu mới',
            temporary: 'Đổi mật khẩu tạm'
          }[stage]
        }
      </h1>

      {stage === 'help' ? (
        <>
          <p className="login-subtitle">
            Khôi phục qua email đang tắt.
          </p>

          <div className="login-role-cards">
            <div className="login-role-card">
              <div className="login-role-title">
                <UserRound size={16} aria-hidden="true" />
                <span>Dành cho thành viên</span>
              </div>
              <p>
                Liên hệ Admin để nhận mật khẩu tạm dùng một lần tại{' '}
                <strong>Cài đặt → Quản lý thành viên → Cấp mật khẩu tạm</strong>.
                Sau khi đăng nhập, bạn sẽ đặt mật khẩu cá nhân mới.
              </p>
            </div>

            <div className="login-role-card">
              <div className="login-role-title">
                <ShieldCheck size={16} aria-hidden="true" />
                <span>Dành cho Admin</span>
              </div>
              <p>
                Đăng nhập bằng mật khẩu và xác thực bằng ứng dụng{' '}
                <strong>Authenticator</strong> hoặc mã dự phòng ngoại tuyến trên
                thiết bị mới. Nếu mất cả hai, hãy liên hệ người vận hành hệ thống.
              </p>
            </div>
          </div>

          <button type="button" className="login-submit" onClick={() => back()}>
            Quay lại đăng nhập
          </button>
        </>
      ) : stage === 'pending' ? (
        <>
          <p className="login-subtitle">
            Đọc mã này cho Admin để duyệt thiết bị.
          </p>

          <div className="login-code-card">
            <span className="login-code-device">
              <MonitorSmartphone size={15} aria-hidden="true" />
              {entry.label}
            </span>
            <strong className="login-code-digits tabular-nums">
              {formatCodeSpaced(entry.code)}
            </strong>
            <span className="login-code-timer tabular-nums">
              Tự kiểm tra mỗi 4 giây · Còn {countdown}
            </span>
          </div>

          {notice && (
            <div className="login-alert" role="status">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{notice}</span>
            </div>
          )}

          <button
            type="button"
            className="login-submit"
            disabled={busy}
            onClick={check}
          >
            <RefreshCw size={17} aria-hidden="true" />
            {busy ? 'Đang kiểm tra…' : 'Kiểm tra lại'}
          </button>

          <button
            type="button"
            className="login-secondary-btn"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await accountRequest('auth/approval/cancel', {
                  id: entry.id
                });
                back();
              })
            }
          >
            Hủy yêu cầu
          </button>
        </>
      ) : (
        <form key={stage} onSubmit={submit}>
          <p className="login-subtitle">
            {stage === 'mfa'
              ? 'Nhập mã 6 chữ số trên ứng dụng Authenticator hoặc mã dự phòng ngoại tuyến (SORA-…).'
              : stage === 'forgot'
              ? 'Nhập tên đăng nhập để nhận mã xác minh một lần.'
              : stage === 'verify'
              ? 'Nhập mã 6 chữ số vừa được gửi tới email khôi phục.'
              : 'Mật khẩu mới cần có ít nhất 12 ký tự để bảo vệ ngôi nhà của bạn.'}
          </p>

          <div className="login-fields">
            {stage === 'forgot' ? (
              <div className="login-field-group">
                <label htmlFor="recovery-username">Tên đăng nhập</label>
                <div className="login-field">
                  <UserRound size={18} aria-hidden="true" />
                  <input
                    id="recovery-username"
                    required
                    name="username"
                    autoCapitalize="none"
                    autoComplete="username"
                    spellCheck={false}
                    placeholder="Nhập tên tài khoản…"
                  />
                </div>
              </div>
            ) : ['mfa', 'verify'].includes(stage) ? (
              <div className="login-field-group">
                <label htmlFor="security-code">
                  {stage === 'mfa'
                    ? 'Mã ứng dụng xác thực hoặc mã dự phòng'
                    : 'Mã xác minh'}
                </label>
                <div className="login-field">
                  <KeyRound size={18} aria-hidden="true" />
                  <input
                    id="security-code"
                    required
                    name="code"
                    inputMode={stage === 'verify' ? 'numeric' : 'text'}
                    autoCapitalize="none"
                    autoComplete="one-time-code"
                    spellCheck={false}
                    placeholder={
                      stage === 'mfa' ? '123456 hoặc SORA-XXXX-…' : 'Nhập mã 6 chữ số…'
                    }
                  />
                </div>
              </div>
            ) : (
              ['newPassword', 'confirm'].map((k, i) => (
                <div className="login-field-group" key={k}>
                  <label htmlFor={`pwd-${k}`}>
                    {i ? 'Nhập lại mật khẩu' : 'Mật khẩu mới (ít nhất 12 ký tự)'}
                  </label>
                  <div className="login-field">
                    <LockKeyhole size={18} aria-hidden="true" />
                    <input
                      id={`pwd-${k}`}
                      required
                      minLength={12}
                      maxLength={256}
                      name={k}
                      type="password"
                      autoComplete="new-password"
                      placeholder={
                        i ? 'Nhập lại mật khẩu mới…' : 'Tối thiểu 12 ký tự…'
                      }
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          {notice && (
            <div className="login-alert" role="status">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{notice}</span>
            </div>
          )}

          <button className="login-submit" type="submit" disabled={busy}>
            {busy ? 'Đang xử lý…' : 'Tiếp tục'}
          </button>

          <div className="login-inline-actions">
            {stage === 'verify' && (
              <button
                type="button"
                className="login-secondary-btn"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await accountRequest('auth/recovery/request', {
                      username: pending.current.username
                    });
                    setNotice('Nếu tài khoản hợp lệ, hãy dùng mã mới nhất.');
                  })
                }
              >
                Gửi lại mã
              </button>
            )}
            <button
              type="button"
              className="login-secondary-btn"
              disabled={busy}
              onClick={() => back()}
            >
              Về đăng nhập
            </button>
          </div>
        </form>
      )}
    </LoginStudioFrame>
  );
}
