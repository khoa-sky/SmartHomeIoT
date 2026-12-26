import React, { useEffect, useMemo, useState } from 'react'
import { ChevronRight, Copy, ExternalLink, ShieldCheck } from 'lucide-react'
import { beginBrowserLink, browserRelay, browserStore, verifyBrowserLink } from '../services/browserRelay'

export function Recovery({ login = false }) {
  return (
    <details className="net-help net-local">
      <summary>
        <span>{login ? 'Thiết lập Wi-Fi cho bộ điều khiển' : 'Hướng dẫn tại chỗ'}</span>
        <ChevronRight size={16} aria-hidden="true" />
      </summary>
      <div className="net-help-cards">
        <div className="net-help-card">
          <h3>Dùng trình duyệt ở gần thiết bị</h3>
          <p>1. Khi màn hình hiện <strong>MK AP</strong>, chọn mạng <strong>SoraHome-XXXX</strong> khớp với thiết bị và nhập 10 số ở dòng đó. Chọn giữ kết nối dù không có Internet.</p>
          <p>2. Trên cùng máy, mở trang bên dưới. Nhập 6 số ở dòng <strong>Ma web</strong>. Nếu hết phiên, chờ mạng tạm mở lại và xem mã mới.</p>
          <a href="http://192.168.4.1/" target="_blank" rel="noopener noreferrer">
            <ExternalLink size={17} aria-hidden="true" />
            Mở trang thiết lập 192.168.4.1
          </a>
          <p>3. Chọn Wi-Fi nhà, nhập mật khẩu và nhấn <strong>Kết nối</strong>. Kết nối lại Internet rồi mở Sora Home để kiểm tra.</p>
        </div>
        {!login && <div className="net-help-card">
          <h3>Đổi mạng trên Android và iPhone</h3>
          <p>Chọn mạng đã lưu để kết nối lại. Với mạng mới, chọn tên mạng rồi nhập mật khẩu. Bật Tự động kết nối nếu muốn dùng lại lần sau.</p>
          <p>Nếu màn hình chỉ hiện Ma Wi-Fi, hãy dùng mật khẩu mạng tạm được cấp cùng bo và mã trên LCD. Không dùng mật khẩu Wi-Fi gia đình để vào mạng tạm.</p>
          <p>Quyền đổi Wi-Fi từ xa gắn với từng trình duyệt. Khi đổi điện thoại hoặc cài lên màn hình chính, bạn có thể cần cấp quyền lại.</p>
        </div>}
      </div>
    </details>
  )
}

export function BrowserLink({ session, online, children }) {
  const user = session.username
  const [record, setRecord] = useState()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [confirm, setConfirm] = useState(false)
  const relay = useMemo(() => (record?.key ? browserRelay(record, session) : null), [record, session])

  useEffect(() => {
    let active = true
    browserStore(user)
      .then(value => {
        if (active) setRecord(value || null)
      })
      .catch(() => {
        if (active) setMessage('Trình duyệt đang chặn lưu dữ liệu. Hãy bật quyền lưu dữ liệu trang rồi thử lại.')
      })
    return () => {
      active = false
    }
  }, [user])

  async function save(create) {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      const next = await create()
      await browserStore(user, next)
      setRecord(next)
      setConfirm(false)
    } catch (e) {
      setMessage(
        e.message === 'DEVICE_OFFLINE'
          ? 'Chưa liên lạc được với bộ điều khiển. Hãy kiểm tra mạng của nhà rồi thử lại.'
          : e.message === 'FORBIDDEN'
          ? 'Phiên đăng nhập Quản trị viên đã hết hạn hoặc không đủ quyền.'
          : e.message === 'INVALID_PIN'
          ? 'Mã xác nhận chưa đúng. Hãy dán đầy đủ chuỗi bắt đầu bằng SoraHome-… từ trang thiết lập.'
          : 'Chưa lưu được liên kết. Vui lòng kiểm tra mã xác nhận và kết nối mạng.'
      )
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(record.publicKey)
      setMessage('Đã sao chép mã liên kết. Tiếp theo hãy dán vào trang thiết lập 192.168.4.1.')
    } catch {
      setMessage('Hãy chạm giữ vào ô mã liên kết và chọn Sao chép.')
    }
  }

  return (
    <>
      {relay ? (
        <>
          {online ? (
            children(relay)
          ) : (
            <div className="net-surface">
              <h3>{record.name} đang mất kết nối mạng</h3>
              <p>Hãy đứng gần bộ điều khiển và dùng điện thoại để kết nối lại Wi-Fi cho nhà.</p>
            </div>
          )}
          <details className="net-help">
            <summary>Quyền trình duyệt <ChevronRight size={16} aria-hidden="true" /></summary>
          {confirm ? (
            <div className="net-form">
              <h3>Gỡ quyền đổi Wi-Fi trên trình duyệt này?</h3>
              <p>
                Các mạng Wi-Fi đã lưu trong nhà vẫn giữ nguyên. Bạn có thể cấp quyền lại bất cứ lúc nào khi đứng gần thiết bị.
              </p>
              <div className="net-actions">
                <button className="net-danger" disabled={busy} onClick={() => save(() => null)}>
                  Xác nhận quên
                </button>
                <button disabled={busy} onClick={() => setConfirm(false)}>
                  Hủy
                </button>
              </div>
            </div>
          ) : (
            <div className="net-actions">
              <button className="net-ghost" onClick={() => setConfirm(true)}>
                Quên liên kết trên trình duyệt này
              </button>
            </div>
          )}
          </details>
        </>
      ) : record === null ? (
        <div className="net-surface">
          <h3>Cần cấp quyền để đổi Wi-Fi từ xa</h3>
          <p>Bạn vẫn có thể điều khiển thiết bị theo quyền tài khoản. Chỉ liên kết trình duyệt cá nhân khi cần đổi mạng từ xa.</p>
          <details className="net-help">
            <summary><ShieldCheck size={17} aria-hidden="true" /> Hướng dẫn cấp quyền <ChevronRight size={16} aria-hidden="true" /></summary>
            <p>Đứng gần bộ điều khiển. Cần mạng tạm SoraHome-XXXX để trao đổi mã một lần. Nếu mạng tạm chưa mở, dùng thiết bị đã liên kết.</p>
            <div className="net-actions">
              <button className="net-primary" disabled={busy} onClick={() => save(beginBrowserLink)}>
                Tạo mã liên kết
              </button>
            </div>
          </details>
        </div>
      ) : record?.privateKey ? (
        <form
          className="net-form"
          onSubmit={event => {
            event.preventDefault()
            const pin = new FormData(event.currentTarget).get('pin')
            save(() => verifyBrowserLink(record, pin, session))
          }}
        >
          <h3>Cấp quyền đổi Wi-Fi cho trình duyệt (3 bước)</h3>

          <div className="net-step-list">
            <div className="net-step-item">
              <span className="net-step-num">1</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <label>
                  Sao chép mã yêu cầu của trình duyệt
                  <input readOnly value={record.publicKey} onFocus={e => e.target.select()} />
                </label>
                <div className="net-actions" style={{ marginTop: 8 }}>
                  <button type="button" onClick={copy}>
                    <Copy size={16} aria-hidden="true" />
                    Sao chép mã
                  </button>
                </div>
              </div>
            </div>

            <div className="net-step-item">
              <span className="net-step-num">2</span>
              <div>
                <p>
                  Kết nối Wi-Fi <strong>SoraHome-…</strong> (mật khẩu 10 số <strong>MK AP</strong> trên màn hình thiết bị), mở
                  <strong> 192.168.4.1</strong>, đăng nhập bằng 6 số <strong>Ma web</strong>, dán mã trên vào mục <em>Cấp quyền đổi Wi-Fi từ xa</em> rồi chép mã phản hồi.
                </p>
              </div>
            </div>

            <div className="net-step-item">
              <span className="net-step-num">3</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <label>
                  Kết nối lại Internet và dán mã xác nhận vào đây
                  <input
                    required
                    name="pin"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    autoComplete="off"
                    maxLength={120}
                    placeholder="SoraHome-XXXX.…"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="net-actions">
            <button className="net-primary" disabled={busy}>
              {busy ? 'Đang xác minh…' : 'Xác minh và liên kết'}
            </button>
            <button type="button" disabled={busy} onClick={() => save(() => null)}>
              Hủy liên kết
            </button>
          </div>
        </form>
      ) : (
        !message && <p>Đang kiểm tra trạng thái liên kết…</p>
      )}
      {message && <p role="status">{message}</p>}
    </>
  )
}
