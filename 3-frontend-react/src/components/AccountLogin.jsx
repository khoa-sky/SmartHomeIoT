import React, { useState, useEffect, useRef } from 'react'
import { accountRequest, browserLabel } from '../services/accounts'
import LoginScreen from './LoginScreen'
import SoraLogo from './SoraLogo'
import room from '../assets/scandinavian-living-room.jpg'

export default function AccountLogin({ onSession, emailRecoveryEnabled = true }) {
  const [stage, setStage] = useState('login')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef({})
  const running = useRef(false)
  function move(to, message = '') {
    setStage(to)
    setNotice(message)
  }
  function back(message = '') {
    pending.current = {}
    move('login', message)
  }
  async function run(fn) {
    if (running.current) return
    running.current = true
    setBusy(true)
    setNotice('')
    try {
      await fn()
    } catch (e) {
      if (e.status === 409)
        back('Yêu cầu không còn hiệu lực. Hãy đăng nhập lại.')
      else setNotice(e.message)
    } finally {
      running.current = false
      setBusy(false)
    }
  }
  async function login(input) {
    const result = await accountRequest('auth/login', input)
    if (result.accessToken) return onSession(result)
    if (result.status === 'mfa_required') {
      pending.current = input
      move('mfa')
    } else if (result.status === 'pending') {
      pending.current = { ...result, remember: input.remember }
      move('pending')
    } else if (result.status === 'change_required') {
      pending.current = { ticket: result.ticket, username: input.username }
      move('temporary')
    } else back('Không xác định được trạng thái tài khoản.')
  }
  function check() {
    return run(async () => {
      const { id, remember } = pending.current
      const result = await accountRequest('auth/approval/status', {
        id,
        remember,
      })
      if (result.accessToken) return onSession(result)
      if (result.status !== 'pending') back('Yêu cầu đã bị từ chối hoặc hủy.')
    })
  }
  useEffect(() => {
    if (stage !== 'pending') return
    const timer = setInterval(check, 4000)
    return () => clearInterval(timer)
  }, [stage])
  function submit(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    run(async () => {
      if (stage === 'login') return login({ ...data, device: browserLabel() })
      if (stage === 'mfa') return login({ ...pending.current, ...data })
      if (stage === 'forgot') {
        await accountRequest('auth/recovery/request', data)
        pending.current = data
        move(
          'verify',
          'Nếu tài khoản hợp lệ, mã sẽ được gửi đến email khôi phục.',
        )
      } else if (stage === 'verify') {
        const result = await accountRequest('auth/recovery/verify', {
          ...pending.current,
          ...data,
        })
        pending.current.ticket = result.ticket
        move('reset')
      } else {
        if (data.newPassword !== data.confirm)
          throw Error('Hai mật khẩu chưa khớp.')
        await accountRequest(
          stage === 'temporary' ? 'auth/temporary' : 'auth/recovery/reset',
          { ...pending.current, newPassword: data.newPassword },
        )
        back('Đã đổi mật khẩu. Vui lòng đăng nhập lại.')
      }
    })
  }
  if (stage === 'login')
    return (
      <LoginScreen
        status={true}
        busy={busy}
        error={notice}
        onSubmit={submit}
        onForgot={() => move(emailRecoveryEnabled ? 'forgot' : 'help')}
      />
    )
  const entry = pending.current
  return (
    <main className="sora-login">
      <section>
        <img className="login-room" src={room} alt="" />
        <div className="login-panel">
          <div className="login-brand">
            <SoraLogo size={32} /> Sora Home
          </div>
          <h1>
            {
              {
                mfa: 'Xác thực Admin',
                pending: 'Chờ duyệt thiết bị',
                help: 'Khôi phục tài khoản',
                forgot: 'Quên mật khẩu',
                verify: 'Kiểm tra email',
                reset: 'Đặt mật khẩu mới',
                temporary: 'Đổi mật khẩu tạm',
              }[stage]
            }
          </h1>
          {stage === 'help' ? (
            <>
              <p>Khôi phục qua email đang tắt.</p>
              <p>
                <strong>Chủ nhà</strong> liên hệ Admin để nhận mật khẩu tạm dùng một lần.
                Admin có thể cấp mật khẩu tại <strong>Cài đặt → Quản trị tài khoản → Cấp lại mật khẩu</strong>.
                Sau khi đăng nhập, hãy đặt mật khẩu mới.
              </p>
              <p>
                <strong>Admin</strong> đăng nhập bằng mật khẩu và xác thực bằng
                Authenticator hoặc mã dự phòng ngoại tuyến trên thiết bị mới.
                Nếu quên mật khẩu Admin, hãy liên hệ người vận hành hệ thống.
              </p>
              <button type="button" className="login-submit" onClick={() => back()}>
                Quay lại đăng nhập
              </button>
            </>
          ) : stage === 'pending' ? (
            <>
              <p>
                {entry.label} · Hết hạn{' '}
                {new Date(entry.expires).toLocaleString('vi-VN')}
              </p>
              <p>Đối chiếu mã này với Admin</p>
              <strong className="text-3xl tracking-widest">{entry.code}</strong>
              <button className="login-submit" disabled={busy} onClick={check}>
                Kiểm tra lại
              </button>
              <button
                className="mt-4 underline"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await accountRequest('auth/approval/cancel', {
                      id: entry.id,
                    })
                    back()
                  })
                }
              >
                Hủy yêu cầu
              </button>
            </>
          ) : (
            <form key={stage} onSubmit={submit}>
              {stage === 'forgot' ? (
                <label>
                  Tên đăng nhập
                  <div className="login-field">
                    <input required name="username" autoComplete="username" />
                  </div>
                </label>
              ) : ['mfa', 'verify'].includes(stage) ? (
                <label>
                  {stage === 'mfa'
                    ? 'Mã ứng dụng xác thực hoặc mã dự phòng'
                    : 'Mã xác minh'}
                  <div className="login-field">
                    <input required name="code" autoComplete="one-time-code" />
                  </div>
                </label>
              ) : (
                <>
                  {['newPassword', 'confirm'].map((k, i) => (
                    <label key={k}>
                      {i
                        ? 'Nhập lại mật khẩu'
                        : 'Mật khẩu mới (ít nhất 12 ký tự)'}
                      <div className="login-field">
                        <input
                          required
                          minLength={12}
                          name={k}
                          type="password"
                          autoComplete="new-password"
                        />
                      </div>
                    </label>
                  ))}
                </>
              )}
              <button className="login-submit" disabled={busy}>
                Tiếp tục
              </button>
              {stage === 'verify' && (
                <button
                  type="button"
                  className="mt-4 mr-5 underline"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await accountRequest('auth/recovery/request', {
                        username: pending.current.username,
                      })
                      setNotice('Nếu tài khoản hợp lệ, hãy dùng mã mới nhất.')
                    })
                  }
                >
                  Gửi lại mã
                </button>
              )}
              <button
                type="button"
                className="mt-4 underline"
                disabled={busy}
                onClick={() => back()}
              >
                Về đăng nhập
              </button>
            </form>
          )}
          {notice && <p role="status">{notice}</p>}
        </div>
      </section>
    </main>
  )
}
