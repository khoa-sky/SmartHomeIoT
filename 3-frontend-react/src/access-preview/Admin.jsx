import React, { useState, useRef, useEffect } from 'react'
import {
  Smartphone,
  Laptop,
  ChevronRight,
  Check,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  Clock3,
  X,
} from 'lucide-react'
const time = (t) =>
  new Date(t).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  })
const titles = {
  approved: 'Duyệt thiết bị',
  rejected: 'Từ chối yêu cầu',
  lock: 'Khóa tài khoản',
  unlock: 'Mở khóa',
  reset: 'Cấp lại mật khẩu',
  end: 'Đăng xuất phiên',
  revoke: 'Thu hồi tin cậy',
}
const details = {
  approved: 'Chỉ duyệt khi chủ nhà xác nhận đúng mã bên dưới.',
  rejected: 'Chủ nhà sẽ phải tạo yêu cầu mới để đăng nhập.',
  lock: 'Đóng mọi phiên của chủ nhà và hủy yêu cầu đang chờ.',
  unlock: 'Chủ nhà phải đăng nhập lại. Các phiên cũ vẫn bị đóng.',
  reset:
    'Mật khẩu cũ, mọi phiên và yêu cầu đang chờ sẽ mất hiệu lực. Xác thực lại với mật khẩu mẫu demo123.',
  end: 'Đóng phiên này. Thiết bị vẫn được tin cậy.',
  revoke: 'Đóng phiên trên thiết bị này. Lần đăng nhập sau cần được duyệt lại.',
}
export default function Admin({ state, send, audit }) {
  const [modal, set] = useState(null)
  const dialog = useRef()
  const [note, notify] = useState('')
  const [password, pw] = useState('')
  const [busy, wait] = useState(false)
  const p = state.profiles.user,
    r = state.request,
    devices = state.devices.user.filter((d) => d.trusted)
  const ask = (type, item = p) => {
    pw('')
    set({ type, item })
  }
  useEffect(() => {
    if (modal) dialog.current.showModal()
  }, [modal])
  async function confirm(e) {
    e.preventDefault()
    const { type, item } = modal
    wait(true)
    try {
      const s = await send({ type, id: item.id, role: 'user' })
      if (item.code && (item.id !== s.request.id || s.request.status !== type))
        notify('Yêu cầu đã hết hiệu lực hoặc được xử lý ở nơi khác.')
      else notify(titles[type] + ' thành công.')
      set(type === 'reset' ? { type: 'issued' } : null)
    } finally {
      wait(false)
      pw('')
    }
  }
  if (audit)
    return (
      <>
        <h1>Nhật ký bảo mật</h1>
        <section className="surface">
          {state.history.map((h) => (
            <div className="access-row" key={h.id}>
              <ShieldCheck />
              <div>
                <b>
                  {h.action} · {h.target}
                </b>
                <small>
                  {h.actor === 'admin' ? 'Admin' : 'Chủ nhà'} · {time(h.at)} ·{' '}
                  {h.result}
                </small>
              </div>
            </div>
          ))}
        </section>
      </>
    )
  return (
    <>
      <h1>Quản trị tài khoản</h1>
      <p role="status">{note}</p>
      <div className="access-grid">
        <div>
          <section className="surface approval">
            <div className="spread">
              <h2>Yêu cầu chờ duyệt</h2>
              <span className="pill">{r.status === 'pending' ? 1 : 0}</span>
            </div>
            {r.status === 'pending' ? (
              <>
                <div className="access-row">
                  <i>
                    <Smartphone />
                  </i>
                  <div>
                    <b>{r.name}</b>
                    <small>
                      {p.name} · {r.platform}
                    </small>
                  </div>
                </div>
                <div className="code-box">
                  <span>Mã đối chiếu</span>
                  <strong>
                    {r.code.slice(0, 3)} {r.code.slice(3)}
                  </strong>
                  <small>
                    <Clock3 size={15} /> Hết hạn lúc {time(r.expires)}
                  </small>
                </div>
                <div className="actions">
                  <button onClick={() => ask('rejected', r)}>Từ chối</button>
                  <button className="solid" onClick={() => ask('approved', r)}>
                    <Check /> Duyệt thiết bị
                  </button>
                </div>
              </>
            ) : (
              <div className="access-row">
                <ShieldCheck />
                Không còn yêu cầu chờ duyệt.
              </div>
            )}
          </section>
          <section className="surface">
            <h2>Thiết bị tin cậy · {devices.length}</h2>
            {devices.map((d) => (
              <div className="access-row" key={d.id}>
                <i>{d.id === 'laptop' ? <Laptop /> : <Smartphone />}</i>
                <div>
                  <b>{d.name}</b>
                  <small>
                    {d.platform} ·{' '}
                    {d.active ? 'Đang đăng nhập' : 'Đã đăng xuất'}
                  </small>
                  <small>{time(d.last)}</small>
                </div>
                <button
                  aria-label={'Quản lý ' + d.name}
                  onClick={() => ask('device', d)}
                >
                  <ChevronRight />
                </button>
              </div>
            ))}
            {!devices.length && <p>Chưa có thiết bị tin cậy.</p>}
          </section>
        </div>
        <section className="surface owner">
          <div className="owner-img" />
          <div className="owner-copy">
            <span className="eyebrow">Tài khoản chủ nhà</span>
            <h2>{p.name}</h2>
            <p>{p.email.replace(/^(.).*@/, '$1•••@')}</p>
            <span className="pill">
              {state.locked
                ? 'Đã khóa'
                : state.temporary
                  ? 'Chờ đổi mật khẩu'
                  : 'Đang hoạt động'}
            </span>
            <button onClick={() => ask('reset')}>
              <KeyRound />
              Cấp lại mật khẩu
            </button>
            <button
              className="danger"
              onClick={() => ask(state.locked ? 'unlock' : 'lock')}
            >
              <LockKeyhole />
              {state.locked ? 'Mở khóa' : 'Khóa tài khoản'}
            </button>
          </div>
        </section>
      </div>
      {modal && (
        <dialog
          ref={dialog}
          aria-labelledby="action-title"
          onCancel={() => set(null)}
        >
          <div className="spread">
            <h2 id="action-title">
              {titles[modal.type] || modal.item?.name || 'Mật khẩu tạm'}
            </h2>
            <button aria-label="Đóng" onClick={() => set(null)}>
              <X />
            </button>
          </div>
          {modal.type === 'issued' ? (
            <>
              <p>
                Chỉ hiển thị một lần trong bản thử. Chủ nhà phải đổi mật khẩu
                trước khi vào nhà.
              </p>
              <strong>Sora-Temp-26</strong>
            </>
          ) : modal.type === 'device' ? (
            <div className="actions">
              {modal.item.active && (
                <button onClick={() => ask('end', modal.item)}>
                  Đăng xuất phiên
                </button>
              )}
              <button onClick={() => ask('revoke', modal.item)}>
                Thu hồi tin cậy
              </button>
            </div>
          ) : (
            <form onSubmit={confirm}>
              <p>
                {modal.item.name} · {details[modal.type]}
              </p>
              {modal.type === 'approved' && (
                <label>
                  <input required type="checkbox" /> Đã đối chiếu mã{' '}
                  <b>{modal.item.code}</b>
                </label>
              )}
              {modal.type === 'reset' && (
                <label>
                  Mật khẩu mẫu Admin
                  <input
                    type="password"
                    autoComplete="off"
                    value={password}
                    onChange={(e) => pw(e.target.value)}
                    required
                    pattern="demo123"
                  />
                </label>
              )}
              <div className="actions">
                <button type="button" onClick={() => set(null)}>
                  Hủy
                </button>
                <button className="solid" disabled={busy}>
                  Xác nhận
                </button>
              </div>
            </form>
          )}
        </dialog>
      )}
    </>
  )
}
