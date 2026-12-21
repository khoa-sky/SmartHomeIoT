import SoraLogo from '../components/SoraLogo'
import React, { useEffect, useState } from 'react'
import {
  ArrowRight,
  Eye,
  EyeOff,
  MonitorSmartphone,
  RefreshCw,
  WifiOff,
} from 'lucide-react'
import room from '../assets/scandinavian-living-room.jpg'
import './Auth.css'

function Password({ label, name, current = false }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="sa-field">
      <label htmlFor={name}>{label}</label>
      <div className="sa-secret">
        <input
          id={name}
          name={name}
          type={visible ? 'text' : 'password'}
          required
          autoComplete={current ? 'current-password' : 'new-password'}
          minLength={current ? 1 : 8}
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </div>
  )
}

function Waiting({ request, onCheck, onCancelRequest, onCancel }) {
  const [now, setNow] = useState(Date.now)
  const left = Math.max(0, Math.ceil((request.expires - now) / 1000))
  const status =
    !left && request.status === 'pending' ? 'expired' : request.status
  const pending = status === 'pending'
  useEffect(() => {
    if (!pending) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [pending])
  const titles = {
    pending: 'Chờ duyệt thiết bị',
    approved: 'Thiết bị đã được duyệt',
    expired: 'Yêu cầu đã hết hạn',
    cancelled: 'Đã hủy yêu cầu',
    rejected: 'Yêu cầu bị từ chối',
  }
  return (
    <>
      <h1 role="status">{titles[status]}</h1>
      <p>
        {pending
          ? 'Đối chiếu mã này với Admin để xác nhận đúng thiết bị của bạn.'
          : status === 'approved'
            ? 'Đang xác nhận phiên đăng nhập…'
            : 'Đăng nhập lại để tạo một yêu cầu mới.'}
      </p>
      <div className="sa-device">
        <MonitorSmartphone size={24} />
        <div>
          <strong>{request.name}</strong>
          <br />
          {request.platform} ·{' '}
          {new Date(request.created).toLocaleString('vi-VN')}
        </div>
      </div>
      {pending && (
        <div className="sa-code">
          <span>Mã đối chiếu</span>
          <b>{request.code}</b>
          Còn {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
        </div>
      )}
      {(pending || status === 'approved') && (
        <button className="sa-primary" onClick={() => onCheck()}>
          <RefreshCw size={17} />
          Kiểm tra lại
        </button>
      )}
      <button
        className="sa-link"
        onClick={() => (pending ? onCancelRequest() : onCancel())}
      >
        {pending ? 'Hủy yêu cầu' : 'Về đăng nhập'}
      </button>
    </>
  )
}

function Login({ onLogin, locked, temporary, onPasswordChanged }) {
  const [step, setStep] = useState('login')
  const [remember, setRemember] = useState(false)
  const [account, setAccount] = useState('')
  const [notice, setNotice] = useState('')
  const [otp, setOtp] = useState(null)
  const go = (next) => {
    setStep(next)
    setNotice('')
  }
  function issueCode() {
    setOtp({
      code: otp ? String(Number(otp.code) + 1).padStart(6, '0') : '123456',
      expires: Date.now() + 300000,
    })
    go('verify')
  }
  function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const code = data.get('code')?.trim()
    if (step === 'login') {
      const role = data.get('username').trim().toLowerCase()
      const temp = role === 'user' && temporary
      if (
        !['admin', 'user'].includes(role) ||
        data.get('password') !== (temp ? 'Sora-Temp-26' : 'demo123')
      ) {
        return setNotice('Tên đăng nhập hoặc mật khẩu chưa đúng.')
      }
      if (role === 'user' && locked)
        return setNotice('Tài khoản đã khóa. Vui lòng liên hệ Admin.')
      setAccount(role)
      if (role === 'admin') return go('admin')
      if (temp) return go('temporary')
      return onLogin(role, remember)
    }
    if (step === 'admin') {
      if (!['123456', 'SORA-2026'].includes(code))
        return setNotice('Mã xác thực không hợp lệ.')
      return onLogin('admin', remember)
    }
    if (step === 'forgot') {
      setAccount(data.get('recovery').trim().toLowerCase())
      return issueCode()
    }
    if (step === 'verify') {
      if (Date.now() >= otp.expires || code !== otp.code)
        return setNotice(
          'Mã không đúng hoặc đã hết hạn. Hãy kiểm tra hoặc gửi lại mã.',
        )
      setOtp(null)
      return go('reset')
    }
    if (data.get('next') !== data.get('repeat'))
      return setNotice('Hai mật khẩu chưa khớp nhau.')
    if (['admin', 'user'].includes(account)) onPasswordChanged(account)
    setRemember(false)
    go('done')
  }
  const titles = {
    login: 'Đăng nhập',
    admin: 'Xác thực Admin',
    forgot: 'Quên mật khẩu',
    verify: 'Kiểm tra email',
    reset: 'Đặt lại mật khẩu',
    temporary: 'Đổi mật khẩu tạm',
    done: 'Đã đặt lại mật khẩu',
  }
  return (
    <form key={step} onSubmit={submit}>
      <h1>{titles[step]}</h1>
      {step === 'login' && (
        <>
          <p>Đăng nhập để quản lý ngôi nhà của bạn.</p>
          <label className="sa-field">
            Tên đăng nhập
            <input
              name="username"
              autoComplete="username"
              required
              autoCapitalize="none"
              spellCheck={false}
            />
          </label>
          <Password current label="Mật khẩu" name="password" />
          <div className="sa-row">
            <label>
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Ghi nhớ đăng nhập
            </label>
            <button
              className="sa-link"
              type="button"
              onClick={() => go('forgot')}
            >
              Quên mật khẩu?
            </button>
          </div>
        </>
      )}
      {step === 'forgot' && (
        <>
          <p>Nhập tên đăng nhập để nhận mã qua email khôi phục đã xác minh.</p>
          <label className="sa-field">
            Tên đăng nhập
            <input
              required
              name="recovery"
              autoComplete="username"
              autoCapitalize="none"
            />
          </label>
          <p className="sa-hint">
            Mất quyền truy cập email? Chủ nhà cần liên hệ Admin. Admin dùng quy
            trình khôi phục riêng.
          </p>
        </>
      )}
      {['admin', 'verify'].includes(step) && (
        <>
          <p>
            {step === 'admin'
              ? 'Dùng mã từ ứng dụng xác thực hoặc mã dự phòng.'
              : 'Nếu tài khoản hợp lệ, mã sẽ được gửi đến email đã xác minh.'}
          </p>
          <label className="sa-field">
            Mã xác thực
            <input
              required
              name="code"
              autoComplete="one-time-code"
              inputMode={step === 'verify' ? 'numeric' : 'text'}
            />
          </label>
          <p className="sa-hint" role="status">
            {step === 'admin'
              ? 'Mã mẫu 123456 · Mã dự phòng SORA-2026'
              : 'Mã mẫu ' +
                otp.code +
                ' · Hiệu lực 5 phút. Không gửi email thật.'}
          </p>
          {step === 'verify' && (
            <button type="button" className="sa-link" onClick={issueCode}>
              Gửi lại mã
            </button>
          )}
        </>
      )}
      {['reset', 'temporary'].includes(step) && (
        <>
          <p>
            Đặt mật khẩu mới trước khi đăng nhập lại. Các phiên cũ sẽ kết thúc.
          </p>
          <Password label="Mật khẩu mới (từ 8 ký tự)" name="next" />
          <Password label="Xác nhận mật khẩu" name="repeat" />
        </>
      )}
      {step === 'done' && (
        <p role="status">
          Bản thử không lưu mật khẩu vừa nhập. Hãy dùng mật khẩu mẫu demo123 để
          đăng nhập lại.
        </p>
      )}
      {notice && (
        <div className="sa-alert" role="alert">
          {notice}
        </div>
      )}
      {step !== 'done' && (
        <button className="sa-primary" type="submit">
          {step === 'login'
            ? 'Đăng nhập'
            : step === 'forgot'
              ? 'Gửi mã xác thực'
              : ['admin', 'verify'].includes(step)
                ? 'Xác minh'
                : 'Lưu mật khẩu mới'}
          <ArrowRight size={18} />
        </button>
      )}
      {step !== 'login' && (
        <button
          type="button"
          className="sa-link"
          onClick={() => {
            setOtp(null)
            go('login')
          }}
        >
          Về đăng nhập
        </button>
      )}
      {step === 'login' && (
        <p className="sa-hint">
          Tài khoản mẫu <b>admin</b> hoặc <b>user</b> · Mật khẩu <b>demo123</b>
        </p>
      )}
    </form>
  )
}

export default function Auth(props) {
  return (
    <section className="sora-access-auth">
      <div className="sa-shell">
        <img src={room} alt="" className="sa-room" />
        <div className="sa-panel">
          <div className="sa-brand">
            <SoraLogo size={23} /> SORA HOME
          </div>
          {props.mode === 'error' ? (
            <>
              <WifiOff size={28} />
              <h1>Chưa thể kết nối</h1>
              <p>
                Không xác định được phiên đăng nhập. Kiểm tra mạng rồi thử lại.
              </p>
              <button className="sa-primary" onClick={() => props.onCheck()}>
                Thử lại
              </button>
            </>
          ) : props.mode === 'waiting' && props.request ? (
            <Waiting {...props} />
          ) : (
            <Login {...props} />
          )}
        </div>
      </div>
    </section>
  )
}
