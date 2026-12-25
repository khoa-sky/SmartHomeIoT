import React, { memo, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, RefreshCw, Trash2, Wifi } from 'lucide-react'
import { accessIssue, createNetworkClient, canRemove, canMove, validateSave } from '../services/network'
import './network.css'

const messages = {
  DISABLED: 'Điều khiển Wi-Fi từ xa chưa được kích hoạt. Bạn có thể thiết lập ngay bên cạnh thiết bị.',
  FORBIDDEN: 'Cần phiên Admin có quyền quản lý thiết bị này.',
  DEVICE_OFFLINE: 'ESP32 đang ngoại tuyến. Hãy kết nối tại chỗ để khôi phục Wi-Fi.',
  UNLINKED: 'Cần liên kết và xác minh lại thiết bị bằng ứng dụng Android ở gần.',
  VERSION_UNSUPPORTED: 'Cần cập nhật phần mềm ESP32 trước khi quản lý từ xa.',
  SESSION_BUSY: 'Thiết bị đang được cấu hình. Vui lòng kiểm tra lại sau.',
  NETWORK_LIMIT: 'Đã lưu đủ 5 mạng. Hãy xóa một mạng dự phòng trước.',
  UNKNOWN: 'Chưa xác nhận được kết quả. Kiểm tra lại theo mã yêu cầu, không gửi lại thao tác.',
  CONNECTING: 'Đang thử mạng mới…',
  RECONNECTING: 'Đang kết nối lại với Sora Home…',
  ONLINE: 'ESP32 đã xác nhận kết nối với Sora Home.',
  ROLLED_BACK: 'ESP32 đã quay về cấu hình trước.',
  UNVERIFIED: 'Đã lưu mạng dự phòng. Chờ xác minh khi mạng phát sóng.',
  REMOVED: 'Đã xóa mạng dự phòng.',
  SAVED: 'Đã cập nhật thứ tự ưu tiên.',
}
const requestStore = {
  get(id) {
    try { return JSON.parse(sessionStorage.getItem('sora.network.' + id) || 'null') }
    catch { return null } // set() still has to succeed before permitting any write.
  },
  set(id, value) { sessionStorage.setItem('sora.network.' + id, JSON.stringify(value)) },
  delete(id) { sessionStorage.removeItem('sora.network.' + id) },
}

function Recovery() {
  return <details>
    <summary>Khôi phục kết nối tại chỗ</summary>
    <p>Đến gần ESP32, mở ứng dụng Android và chọn Thiết lập thiết bị qua Bluetooth.</p>
    <p>Nếu không dùng được Bluetooth, khi an toàn hãy nhấn RESET một lần. Trong 5 phút, kết nối mạng SoraHome-XXXX bằng mật khẩu riêng, mở http://192.168.4.1 và xác minh mã thiết bị.</p>
  </details>
}

export default memo(function NetworkManager({ session, online, transport, lastSeen }) {
  const [open, setOpen] = useState(false)
  const issue = accessIssue(session, transport?.device, online)
  return <section className="net-panel" aria-label="Kết nối thiết bị">
    <h2>Kết nối thiết bị</h2>
    <div className="aura-card">
      <button type="button" className="net-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="net-mark"><Wifi aria-hidden="true" size={21}/></span>
        <span>Quản lý Wi-Fi</span>
        <ChevronDown aria-hidden="true" size={20} style={{ transform: open ? 'rotate(180deg)' : undefined }}/>
      </button>
      {open && <div className="net-body">
        {issue ? <div role="status"><p>{messages[issue]}</p>
          {issue !== 'FORBIDDEN' && !online && <p>ESP32 ngoại tuyến · Cập nhật lần cuối {formatTime(lastSeen)}</p>}
        </div> : <Networks key={transport.device.id} session={session} transport={transport}/>}
        {issue !== 'FORBIDDEN' && <Recovery/>}
      </div>}
    </div>
  </section>
})

function formatTime(value) {
  return value && Number.isFinite(Date.parse(value))
    ? new Date(value).toLocaleString('vi-VN') : 'chưa có dữ liệu'
}

function Networks({ transport, session }) {
  const alive = useRef(false)
  const running = useRef(false)
  const [busy, setBusy] = useState(false)
  const [list, setList] = useState(null)
  const [form, setForm] = useState(null)
  const [visible, setVisible] = useState([])
  const [notice, setNotice] = useState('')
  const [status, setStatus] = useState('')
  const client = useMemo(() => createNetworkClient(transport,
    () => alive.current ? accessIssue(session, transport.device, true) : 'DEVICE_OFFLINE', requestStore),
    [session, transport])
  const pending = client.pending()
  const locked = busy || Boolean(pending)

  async function run(work) {
    if (running.current) return
    running.current = true
    setBusy(true)
    setNotice('')
    try {
      await work()
    } catch (e) {
      setStatus('')
      setNotice(client.pending() ? messages.UNKNOWN :
        messages[e.message] || 'Không thể đọc kết quả từ thiết bị. Vui lòng thử lại.')
    } finally {
      running.current = false
      setBusy(false)
    }
  }
  async function refresh() {
    const data = await client.send('wifi.list')
    if (!Array.isArray(data.networks) || data.networks.length > 5 ||
        data.networks.some(n => !n?.id || !n.ssid) ||
        new Set(data.networks.map(n => n.id)).size !== data.networks.length ||
        !data.networks.some(n => n.id === data.activeId)) throw Error('INVALID_REQUEST')
    setList(data)
  }
  useEffect(() => {
    alive.current = true
    run(refresh)
    return () => { alive.current = false }
  }, [client])

  async function result(response) {
    const { state, reason } = response
    if (client.pending() && !['CONNECTING', 'RECONNECTING'].includes(state)) throw Error('UNKNOWN')
    setStatus(state)
    const detail = reason === 'WIFI_AUTH_FAILED' ? ' Mật khẩu Wi-Fi không đúng.' :
      reason === 'SERVICE_UNREACHABLE' ? ' Không thể kết nối dịch vụ.' : ''
    setNotice((messages[state] || messages.UNKNOWN) + detail)
    if (!client.pending()) await refresh()
  }
  function lookup() { run(async () => result(await client.status())) }
  useEffect(() => {
    if (!busy && pending && ['CONNECTING', 'RECONNECTING'].includes(status)) {
      const timer = setTimeout(lookup, 2000)
      return () => clearTimeout(timer)
    }
  }, [busy, pending?.requestId, status, client])
  function change(operation, data) {
    setForm(null)
    run(async () => result(await client.send(operation, data)))
  }
  function move(index, target) {
    if (!canMove(list, index, target)) return
    const ids = list.networks.map(n => n.id)
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    change('wifi.reorder', { ids })
  }
  function scan() {
    run(async () => {
      const { scanId } = await client.send('wifi.scan')
      const names = new Set()
      for (let page = 0; page < 10; page++) {
        const data = await client.send('wifi.scan.result', { scanId, page })
        data.networks.forEach(n => { if (n.ssid) names.add(n.ssid) })
        if (!data.hasMore) break
      }
      setVisible([...names])
      if (!names.size) setNotice('Không tìm thấy mạng. Bạn có thể nhập tên Wi-Fi thủ công.')
    })
  }
  function save(e) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const ssid = data.get('ssid')
    const error = validateSave(list, ssid, !form.backup)
    if (error) return setNotice(error)
    const password = data.get('password')
    const length = new TextEncoder().encode(password).length
    if (length < 8 || length > 63) return setNotice('Mật khẩu cần từ 8 đến 63 byte.')
    change('wifi.save', { ssid, password, verifyNow: !form.backup })
  }
  const active = list?.networks.find(n => n.id === list.activeId)
  return <>
    <div className="net-line">
      <div><p>{transport.device.name} · Từ xa</p>
        <h3>{active?.ssid || 'Chưa có mạng đang dùng'}</h3>
        <p>{Number.isFinite(active?.rssi) ? active.rssi + ' dBm · ' : ''}Cập nhật {formatTime(list?.updatedAt)}</p>
      </div>
      <button disabled={locked} onClick={() => run(refresh)}><RefreshCw aria-hidden="true" size={16}/>Kiểm tra kết nối</button>
    </div>
    <div role="status" aria-live="polite">
      {busy ? 'Đang liên lạc với thiết bị…' : notice || (pending && messages.UNKNOWN)}
    </div>
    {pending && <button disabled={busy} onClick={lookup}>Kiểm tra lại kết quả</button>}
    {list && !form && <>
      <div className="net-actions">
        <button className="net-primary" disabled={locked} onClick={() => setForm({})}>Đổi Wi-Fi</button>
        <button disabled={locked || list.networks.length >= 5} onClick={() => setForm({ backup: true })}>Thêm mạng dự phòng</button>
      </div>
      <h3>Mạng đã lưu · {list.networks.length}/5</h3>
      <p>Ưu tiên theo thứ tự từ trên xuống. Chỉ xóa mạng đang dùng hoặc mạng cuối tại chỗ.</p>
      <ol>{list.networks.map((n, i) => <li key={n.id}>
        <div className="net-line">
          <div><strong>{i + 1}. {n.ssid}</strong>
            <p>{n.id === list.activeId ? 'Đang dùng' : n.verified ? 'Đã xác minh' : 'Chờ xác minh'}</p>
          </div>
          <div className="net-actions">
            <button aria-label={'Tăng ưu tiên ' + n.ssid} disabled={locked || !canMove(list, i, i-1)} onClick={() => move(i, i-1)}><ArrowUp aria-hidden="true" size={18}/></button>
            <button aria-label={'Giảm ưu tiên ' + n.ssid} disabled={locked || !canMove(list, i, i+1)} onClick={() => move(i, i+1)}><ArrowDown aria-hidden="true" size={18}/></button>
            <button aria-label={'Xóa ' + n.ssid} disabled={locked || !canRemove(list, n.id)} onClick={() => setForm({ remove: n })}><Trash2 aria-hidden="true" size={18}/></button>
          </div>
        </div>
        <div className="net-actions">
          <button disabled={locked} onClick={() => setForm({ edit: n.ssid })}>Đổi mật khẩu</button>
          {n.id !== list.activeId && <button disabled={locked} onClick={() => setForm({ test: n })}>Thử kết nối</button>}
        </div>
      </li>)}</ol>
    </>}
    {form && <div className="net-form">
      {form.remove || form.test ? <>
        <h3>{form.remove ? 'Xóa mạng ' : 'Thử kết nối '}{(form.remove || form.test).ssid}?</h3>
        <button disabled={locked} className="net-primary" onClick={() => form.test ?
          change('wifi.test', { networkId: form.test.id }) :
          canRemove(list, form.remove.id) && change('wifi.delete', { networkId: form.remove.id })}>Xác nhận</button>
      </> : <form onSubmit={save}>
        <h3>{form.backup ? 'Thêm mạng dự phòng' : form.edit ? 'Đổi mật khẩu' : 'Đổi Wi-Fi'}</h3>
        <p>{form.backup ? 'Lưu để xác minh sau, kể cả khi điểm phát sóng chưa bật.' :
          'Chọn mạng 2,4 GHz trong tầm ESP32. Thiết bị sẽ thử mạng trong tối đa 60 giây.'}</p>
        {!form.edit && <button type="button" onClick={scan} disabled={locked}>Quét mạng tại nhà</button>}
        <label>Tên Wi-Fi<input name="ssid" list="wifi-options" required autoComplete="off" readOnly={Boolean(form.edit)} defaultValue={form.edit}/></label>
        <datalist id="wifi-options">{visible.map(name => <option key={name} value={name}/>)}</datalist>
        <label>Mật khẩu Wi-Fi<input name="password" type="password" required autoComplete="new-password"/></label>
        <button type="submit" disabled={locked} className="net-primary">{form.backup ? 'Xác nhận lưu' : 'Xác nhận kết nối'}</button>
      </form>}
      <button disabled={busy} onClick={() => { setForm(null); setNotice('') }}>Hủy</button>
    </div>}
  </>
}
