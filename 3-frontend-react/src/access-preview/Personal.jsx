import { useEffect, useRef, useState } from 'react'
import {
  BadgeCheck,
  BookOpen,
  KeyRound,
  Laptop,
  LogOut,
  Pencil,
  Smartphone,
  X,
} from 'lucide-react'
import './Personal.css'

const dateText = (ms) =>
  ms
    ? new Date(ms).toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : 'Chưa có hoạt động'

function AccountDialog({ task, profile, close, commit }) {
  const node = useRef(null)
  const [email, setEmail] = useState(profile.email)
  const [error, setError] = useState('')
  const edit = task.kind === 'edit'
  const password = task.kind === 'password'
  const verifyEmail = edit && email.trim() !== profile.email
  useEffect(() => {
    const dialog = node.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (edit && !data.get('name').trim())
      return setError('Vui lòng nhập tên hiển thị.')
    if ((verifyEmail || password) && data.get('current') !== 'demo123') {
      return setError('Mật khẩu hiện tại chưa đúng.')
    }
    if (verifyEmail && data.get('code') !== '123456')
      return setError('Mã xác minh chưa đúng.')
    if (password && data.get('new') !== data.get('confirm'))
      return setError('Hai mật khẩu mới chưa khớp.')
    if (password && data.get('new') === data.get('current'))
      return setError('Hãy chọn mật khẩu khác mật khẩu hiện tại.')
    commit(
      edit ? { name: data.get('name').trim(), email: email.trim() } : undefined,
    )
  }

  return (
    <dialog ref={node} onCancel={close} aria-labelledby="personal-title">
      <form onSubmit={submit} onInput={() => setError('')}>
        <header>
          <h2 id="personal-title">{task.title}</h2>
          <button type="button" aria-label="Đóng" onClick={close}>
            <X size={18} />
          </button>
        </header>
        <p>{task.detail}</p>
        {edit && (
          <>
            <label>
              Tên hiển thị
              <input
                name="name"
                required
                maxLength={60}
                autoComplete="name"
                defaultValue={profile.name}
              />
            </label>
            <label>
              Email khôi phục
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
          </>
        )}
        {(verifyEmail || password) && (
          <>
            <p className="ps-note">
              Dùng mật khẩu mẫu <strong>demo123</strong>. Không nhập mật khẩu
              thật.
            </p>
            <label>
              Mật khẩu hiện tại
              <input
                name="current"
                autoComplete="current-password"
                required
                type="password"
              />
            </label>
          </>
        )}
        {verifyEmail && (
          <label>
            Mã xác minh email mới
            <input
              name="code"
              autoComplete="one-time-code"
              required
              inputMode="numeric"
              maxLength={6}
            />
            <span>Bản thử dùng mã 123456, không gửi email.</span>
          </label>
        )}
        {password && (
          <>
            <label>
              Mật khẩu mới
              <input
                name="new"
                autoComplete="new-password"
                required
                type="password"
              />
            </label>
            <label>
              Nhập lại mật khẩu mới
              <input
                name="confirm"
                autoComplete="new-password"
                required
                type="password"
              />
            </label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <footer>
          <button type="button" onClick={close}>
            Hủy
          </button>
          <button
            className={edit || password ? 'ps-primary' : 'ps-destructive'}
            type="submit"
          >
            {task.confirm}
          </button>
        </footer>
      </form>
    </dialog>
  )
}

export default function Personal({
  role,
  profile,
  devices,
  currentId,
  onSave,
  onPasswordChanged,
  onEnd,
  onRevoke,
  onEndOthers,
  onLogout,
  history,
}) {
  const [task, setTask] = useState(null)
  const [notice, setNotice] = useState('')
  const [expand, setExpand] = useState(false)
  const others = devices.filter(
    (device) => device.id !== currentId && device.active,
  )
  const initials = profile.name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .slice(-2)
    .join('')
    .toUpperCase()
  function ask(title, detail, confirm, action, kind = 'confirm') {
    setNotice('')
    setTask({ title, detail, confirm, action, kind })
  }
  function logout() {
    ask(
      'Đăng xuất tại đây?',
      'Các thiết bị khác vẫn hoạt động. Trình duyệt này vẫn được tin cậy.',
      'Đăng xuất',
      onLogout,
    )
  }
  function commit(data) {
    task.action(data)
    setNotice(
      task.kind === 'edit'
        ? 'Đã lưu hồ sơ.'
        : 'Đã cập nhật trạng thái phiên và thiết bị.',
    )
    setTask(null)
  }
  return (
    <section className="sora-personal" aria-label="Tài khoản của tôi">
      <header>
        <h1>Tài khoản của tôi</h1>
        <button onClick={logout}>
          <LogOut size={16} /> Đăng xuất
        </button>
      </header>
      <div className="ps-profile">
        <span className="ps-avatar" aria-hidden="true">
          {initials}
        </span>
        <div className="ps-copy">
          <span>{role === 'admin' ? 'Quản trị viên' : 'Chủ nhà'}</span>
          <h2>{profile.name}</h2>
          <p>{profile.email}</p>
          <span className="ps-verified">
            <BadgeCheck size={15} /> Email khôi phục đã xác minh
          </span>
        </div>
        <div className="ps-buttons">
          <button
            className="ps-primary"
            onClick={() =>
              ask(
                'Sửa hồ sơ',
                'Đổi email cần xác minh địa chỉ mới.',
                'Lưu thay đổi',
                onSave,
                'edit',
              )
            }
          >
            <Pencil size={15} /> Sửa hồ sơ
          </button>
          <button
            onClick={() =>
              ask(
                'Đổi mật khẩu',
                'Sau khi lưu, bạn sẽ đăng xuất khỏi tất cả thiết bị. Bản thử không lưu mật khẩu mới.',
                'Đổi và đăng xuất',
                () => onPasswordChanged(role),
                'password',
              )
            }
          >
            <KeyRound size={16} /> Đổi mật khẩu
          </button>
        </div>
      </div>
      <div role="status">{notice}</div>
      <section className="ps-list">
        <header>
          <h2>Thiết bị của tôi</h2>
          {others.length > 0 && (
            <button
              onClick={() =>
                ask(
                  'Đăng xuất các phiên khác?',
                  'Giữ phiên này và quyền tin cậy của các thiết bị khác.',
                  'Đăng xuất phiên khác',
                  onEndOthers,
                )
              }
            >
              Đăng xuất các thiết bị khác
            </button>
          )}
        </header>
        {devices.map((device) => {
          const current = device.id === currentId
          const Icon = /android|ios|iphone|mobile/i.test(
            device.platform + device.name,
          )
            ? Smartphone
            : Laptop
          return (
            <div key={device.id} className="ps-row">
              <span className="ps-icon">
                <Icon size={21} />
              </span>
              <div className="ps-copy">
                <strong>{device.name}</strong>
                <p>
                  {device.platform} ·{' '}
                  {current
                    ? 'Phiên hiện tại'
                    : device.active
                      ? 'Đã đăng nhập'
                      : 'Đã đăng xuất'}
                </p>
                <p>
                  {device.trusted ? 'Tin cậy' : 'Chưa tin cậy'} ·{' '}
                  {dateText(device.last)}
                </p>
              </div>
              <div className="ps-buttons">
                {device.active && (
                  <button
                    onClick={() =>
                      current
                        ? logout()
                        : ask(
                            'Đăng xuất phiên?',
                            device.name +
                              ' sẽ ngừng nhận dữ liệu nhưng vẫn được tin cậy.',
                            'Đăng xuất',
                            () => onEnd(device.id),
                          )
                    }
                  >
                    Đăng xuất{current ? ' tại đây' : ''}
                  </button>
                )}
                {device.trusted && (
                  <button
                    className="ps-danger"
                    onClick={() =>
                      ask(
                        'Thu hồi thiết bị?',
                        'Kết thúc mọi phiên trên ' +
                          device.name +
                          '. ' +
                          (role === 'admin'
                            ? 'Lần sau cần xác thực lại.'
                            : 'Lần sau cần quản trị viên duyệt lại.'),
                        'Thu hồi',
                        () => onRevoke(device.id),
                      )
                    }
                  >
                    Thu hồi
                  </button>
                )}
              </div>
            </div>
          )
        })}
        {!devices.length && <p>Chưa có thiết bị.</p>}
      </section>
      <section className="ps-list">
        <header>
          <h2>Lịch sử đăng nhập</h2>
          <BookOpen size={18} />
        </header>
        {!history.length && <p>Chưa có lịch sử đăng nhập.</p>}
        {history.slice(0, expand ? history.length : 5).map((entry) => (
          <div className="ps-row" key={entry.id}>
            <div className="ps-copy">
              <strong>{entry.action}</strong>
              <p>
                {entry.target} · {entry.result}
              </p>
            </div>
            <time>{dateText(entry.at)}</time>
          </div>
        ))}
        {history.length > 5 && (
          <button onClick={() => setExpand(!expand)} aria-expanded={expand}>
            {expand ? 'Thu gọn' : 'Xem thêm'}
          </button>
        )}
      </section>
      {task && (
        <AccountDialog
          task={task}
          profile={profile}
          close={() => setTask(null)}
          commit={commit}
        />
      )}
    </section>
  )
}
