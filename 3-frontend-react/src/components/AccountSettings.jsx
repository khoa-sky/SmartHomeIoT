import React, { useState, useEffect, useRef } from 'react'
import { accountRequest } from '../services/accounts'
import { Laptop, ShieldCheck, ChevronRight } from 'lucide-react'
import './AccountSettings.css'

const date = (value) => new Date(value).toLocaleString('vi-VN')
const titles = {
  login: 'Đăng nhập',
  refresh: 'Gia hạn',
  request: 'Xin duyệt thiết bị',
  cancel: 'Hủy yêu cầu',
  temporary: 'Đổi mật khẩu tạm',
  'recovery/reset': 'Khôi phục mật khẩu',
  approve: 'Duyệt thiết bị',
  reject: 'Từ chối',
  lock: 'Khóa tài khoản',
  unlock: 'Mở khóa',
  reset: 'Cấp lại mật khẩu',
  'sessions/end': 'Đăng xuất phiên',
  'sessions/others': 'Đăng xuất phiên khác',
  'devices/revoke': 'Thu hồi tin cậy',
  profile: 'Sửa hồ sơ',
  password: 'Đổi mật khẩu',
  'email/request': 'Đổi email',
  'email/verify': 'Xác minh email',
  logout: 'Đăng xuất',
}
export default function AccountSettings({ role, signOut, emailRecoveryEnabled = true }) {
  const [admin, choose] = useState(false)
  const [info, load] = useState(null)
  const [modal, set] = useState(null)
  const [error, warn] = useState('')
  const [busy, wait] = useState(false)
  const ref = useRef(null)
  const path = admin ? 'admin/' : 'auth/'
  const serial = useRef(0)
  async function refresh() {
    const id = ++serial.current
    try {
      const data = await accountRequest(path + (admin ? 'overview' : 'me'))
      if (id === serial.current) load(data)
    } catch (e) {
      if (id === serial.current) {
        if (e.status === 401) signOut()
        else warn(e.message)
      }
    }
  }
  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, 15000)
    return () => {
      clearInterval(timer)
      serial.current++
    }
  }, [admin])
  useEffect(() => {
    if (modal) ref.current.showModal()
  }, [modal])
  const action = (type, item = {}) => (
    <button
      type="button"
      key={type}
      className={'ac-' + type.replace('/', '-')}
      disabled={busy}
      onClick={() => {
        warn('')
        set({ type, item })
      }}
    >
      {titles[type]}
    </button>
  )
  const type = modal?.type
  async function submit(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    if (modal.item.id) data.id = modal.item.id
    if (data.confirm !== data.newPassword) {
      warn('Hai mật khẩu chưa khớp.')
      return
    }
    delete data.confirm
    wait(true)
    warn('')
    try {
      const result = await accountRequest(path + type, data)
      if (type === 'logout' || type === 'password' || modal.item.current) {
        signOut()
        return
      }
      if (type === 'reset')
        set({ type: 'issued', password: result.temporaryPassword })
      else if (type === 'email/request') set({ type: 'email/verify', item: {} })
      else set(null)
      await refresh()
    } catch (e) {
      warn(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <section className="sora-accounts">
      <div className="ac-line">
        {[false, ...(role === 'admin' ? [true] : [])].map((value) => (
          <button
            key={String(value)}
            aria-pressed={value === admin}
            onClick={() => {
              if (value !== admin) {
                load(null)
                warn('')
                choose(value)
              }
            }}
          >
            {value ? 'Quản trị tài khoản' : 'Tài khoản của tôi'}
          </button>
        ))}
      </div>
      {!modal && error && <p role="alert">{error}</p>}
      {info && (
        <>
          {admin && (
            <article>
              <h3>Yêu cầu chờ duyệt · {info.requests.length}</h3>
              {info.requests.map((r) => (
                <div className="ac-line ac-request" key={r.id}>
                  <Laptop />
                  <div>
                    {r.label}
                    <small>
                      {date(r.created)} · Hết hạn {date(r.expires)}
                    </small>
                  </div>
                  <b aria-label={'Mã đối chiếu ' + r.code}>
                    {r.code.slice(0, 3)} {r.code.slice(3)}
                  </b>
                  {action('reject', r)}
                  {action('approve', r)}
                </div>
              ))}
            </article>
          )}
          <article>
            <h3>{info.name}</h3>
            <p>
              {info.email} ·{' '}
              {admin
                ? info.locked
                  ? 'Đã khóa'
                  : 'Đang hoạt động'
                : role === 'admin'
                  ? 'Admin'
                  : 'Chủ nhà'}
            </p>
            <div className="ac-line">
              {(admin
                ? ['reset', info.locked ? 'unlock' : 'lock']
                : ['profile', ...(emailRecoveryEnabled ? ['email/request'] : []), 'password', 'logout']
              ).map((k) => action(k))}
            </div>
          </article>
          <article>
            <h3>
              Thiết bị tin cậy · {new Set(info.devices.map((d) => d.id)).size}
            </h3>
            {info.devices.map((d) => (
              <div className="ac-line" key={d.session || d.id}>
                <Laptop />
                <div>
                  {d.label}
                  {d.current ? ' · Phiên hiện tại' : ''}
                  <small>
                    {date(d.last_seen)} ·{' '}
                    {d.session ? 'Đang đăng nhập' : 'Đã đăng xuất'}
                  </small>
                </div>
                {d.session && action('sessions/end', { ...d, id: d.session })}
                {action('devices/revoke', {
                  ...d,
                  current: info.devices.some((x) => x.current && x.id === d.id),
                })}
              </div>
            ))}
            {!admin && action('sessions/others')}
          </article>
          <article>
            <details>
              <summary>
                <ShieldCheck />
                {admin ? 'Nhật ký bảo mật' : 'Lịch sử đăng nhập'}
                <ChevronRight />
              </summary>
              {info.history.map((h, i) => (
                <div key={i} className="ac-line">
                  {date(h.at)} · {h.actor} · {titles[h.action] || h.action} ·{' '}
                  {h.target} ·{' '}
                  {{
                    ok: 'Thành công',
                    denied: 'Từ chối',
                    pending: 'Chờ duyệt',
                    delivery_failed: 'Không gửi được email',
                  }[h.result] || h.result}
                </div>
              ))}
            </details>
          </article>
        </>
      )}
      {modal && (
        <dialog
          ref={ref}
          onCancel={(e) => {
            if (busy) e.preventDefault()
            else set(null)
          }}
          aria-labelledby="ac-title"
        >
          <h3 id="ac-title">{titles[type] || 'Mật khẩu tạm'}</h3>
          {type === 'issued' ? (
            <>
              <p>
                Chỉ hiển thị một lần. Chuyển riêng cho chủ nhà trong 15 phút.
              </p>
              <strong>{modal.password}</strong>
              <button onClick={() => set(null)}>Đóng</button>
            </>
          ) : (
            <form onSubmit={submit} key={type}>
              <p>{modal.item.label || info.name}</p>
              {['lock', 'reset', 'password'].includes(type) && (
                <p>
                  Các phiên hiện tại sẽ bị đóng và yêu cầu đang chờ sẽ bị hủy.
                </p>
              )}
              {type === 'devices/revoke' && (
                <p>Thiết bị này sẽ phải xác thực lại trước khi truy cập.</p>
              )}
              {type === 'approve' && (
                <label>
                  <input type="checkbox" required /> Đã đối chiếu mã{' '}
                  {modal.item.code} với chủ nhà
                </label>
              )}
              {type === 'profile' && (
                <label>
                  Tên hiển thị
                  <input
                    required
                    name="name"
                    defaultValue={info.name}
                    maxLength={80}
                  />
                </label>
              )}
              {type === 'email/request' && (
                <label>
                  Email mới
                  <input type="email" name="email" required />
                </label>
              )}
              {type === 'email/verify' && (
                <label>
                  Mã gửi đến email mới
                  <input name="code" required />
                </label>
              )}
              {['password', 'reset', 'email/request'].includes(type) && (
                <label>
                  Mật khẩu hiện tại của bạn
                  <input
                    type="password"
                    name="password"
                    autoComplete="current-password"
                    required
                  />
                </label>
              )}
              {type === 'password' &&
                ['newPassword', 'confirm'].map((k, i) => (
                  <label key={k}>
                    {i ? 'Xác nhận' : 'Mật khẩu mới, ít nhất 12 ký tự'}
                    <input
                      type="password"
                      name={k}
                      autoComplete="new-password"
                      minLength={12}
                      required
                    />
                  </label>
                ))}
              {error && <p role="alert">{error}</p>}
              <div className="ac-line">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    warn('')
                    set(null)
                  }}
                >
                  Hủy
                </button>
                <button disabled={busy} type="submit">
                  Xác nhận
                </button>
              </div>
            </form>
          )}
        </dialog>
      )}
    </section>
  )
}
