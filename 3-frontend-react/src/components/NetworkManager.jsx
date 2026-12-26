import React, { memo, useEffect, useMemo, useRef, useState } from 'react'
import { LockKeyhole, Settings2, ArrowDown, ArrowUp, ChevronDown, Eye, EyeOff, Plus, RefreshCw, Trash2, Wifi } from 'lucide-react'
import { accessIssue, createNetworkClient, canRemove, canMove, validateSave, separateNetworks } from '../services/network'
import { BrowserLink, Recovery } from './BrowserLink'
import './network.css'

const messages = {
  ACTIVE_NETWORK: 'Chuyển sang mạng khác trước khi quên mạng đang dùng.',
  STORAGE_ERROR: 'Thiết bị chưa lưu được thay đổi. Hãy thử lại.',
  UPDATED: 'Đã cập nhật cài đặt mạng Wi-Fi.',
  UNKNOWN_REQUEST: 'Bộ điều khiển đã làm mới phiên làm việc. Hãy kiểm tra lại mạng đang dùng trước khi tiếp tục.',
  INVALID_PASSWORD: 'Mật khẩu Wi-Fi cần từ 8 đến 63 ký tự.',
  WIFI_SCAN_FAILED: 'Chưa tìm được danh sách Wi-Fi. Hãy bấm quét lại hoặc tự nhập tên mạng.',
  DISABLED: 'Đổi Wi-Fi từ xa chưa được kích hoạt trên trình duyệt này. Bạn có thể thiết lập ngay khi ở gần bộ điều khiển.',
  FORBIDDEN: 'Bạn cần nhờ quản trị viên của nhà đổi Wi-Fi.',
  DEVICE_OFFLINE: 'Chưa liên lạc được với bộ điều khiển. Hãy đứng gần thiết bị để kết nối lại Wi-Fi.',
  UNLINKED: 'Cần cấp quyền để đổi Wi-Fi từ xa. Kiểm tra liên kết của trình duyệt.',
  VERSION_UNSUPPORTED: 'Cần cập nhật phần mềm bộ điều khiển để đổi Wi-Fi từ xa.',
  SESSION_BUSY: 'Bộ điều khiển đang xử lý một thao tác mạng khác. Vui lòng thử lại sau ít giây.',
  NETWORK_LIMIT: 'Đã lưu tối đa 5 mạng Wi-Fi. Hãy xóa bớt một mạng dự phòng trước khi thêm mới.',
  UNKNOWN: 'Chưa xác nhận được kết quả từ bộ điều khiển. Hãy bấm Kiểm tra lại kết quả.',
  CONNECTING: 'Đang thử mạng mới…',
  RECONNECTING: 'Đã vào Wi-Fi · Đang kết nối lại với Sora Home…',
  ONLINE: 'Đã kết nối thành công với mạng Wi-Fi mới.',
  ROLLED_BACK: 'Chưa vào được mạng mới. Đã giữ cấu hình cũ.',
  UNVERIFIED: 'Đã lưu mạng dự phòng. Nhà sẽ tự dùng khi mạng này phát sóng.',
  REMOVED: 'Đã xóa mạng Wi-Fi dự phòng.',
  SAVED: 'Đã cập nhật thứ tự ưu tiên mạng Wi-Fi.',
}

const requestStore = {
  get(id) {
    try {
      return JSON.parse(sessionStorage.getItem('sora.network.' + id) || 'null')
    } catch {
      return null
    }
  },
  set(id, value) {
    sessionStorage.setItem('sora.network.' + id, JSON.stringify(value))
  },
  delete(id) {
    sessionStorage.removeItem('sora.network.' + id)
  },
}

function getSignalInfo(rssi) {
  if (!Number.isFinite(rssi)) return { label: 'Chưa rõ tín hiệu', bars: 0 }
  if (rssi >= -60) return { label: 'Sóng mạnh', bars: 3 }
  if (rssi >= -73) return { label: 'Sóng ổn định', bars: 2 }
  return { label: 'Sóng yếu', bars: 1 }
}

function SignalBars({ bars = 3 }) {
  return (
    <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'flex-end', gap: 2, height: 13 }}>
      {[5, 9, 13].map((h, idx) => (
        <span
          key={h}
          style={{
            width: 3,
            height: h,
            borderRadius: 2,
            background: idx < bars ? 'currentColor' : 'var(--border-color)',
          }}
        />
      ))}
    </span>
  )
}

export default memo(function NetworkManager({ session, online, transport, lastSeen, onDashboard }) {
  const [open, setOpen] = useState(false)
  const access = accessIssue(session, transport?.device, online)
  const issue = !online && access !== 'FORBIDDEN' ? 'DEVICE_OFFLINE' : access
  const subtitle = online ? 'Đổi mạng 2,4 GHz hoặc thiết lập tại chỗ' : 'Chưa liên lạc được với bộ điều khiển'

  return (
    <section className="net-panel" aria-label="Kết nối thiết bị">
      <h2>Kết nối thiết bị</h2>
      <div className="aura-card">
        <button type="button" className="net-toggle" aria-label="Kết nối Wi-Fi" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="net-mark">
            <Wifi aria-hidden="true" size={20} />
          </span>
          <span className="net-toggle-meta">
            <span className="net-toggle-title">Kết nối Wi-Fi</span>
            <span className="net-toggle-sub">{subtitle}</span>
          </span>
          <ChevronDown
            className="net-chevron"
            aria-hidden="true"
            size={20}
            style={{ transform: open ? 'rotate(180deg)' : undefined }}
          />
        </button>

        {open && (
          <div className="net-body">
            {issue === 'DISABLED' && session.username && session.accessToken && window.isSecureContext ? (
              <BrowserLink key={session.username} session={session} online={online}>
                {relay => <Networks onDashboard={onDashboard} key={relay.device.id} session={session} transport={relay} />}
              </BrowserLink>
            ) : issue ? (
              <div role="status">
                <p>{messages[issue]}</p>
                {issue !== 'FORBIDDEN' && !online && (
                  <p style={{ marginTop: 4 }}>Lần liên lạc cuối · {formatTime(lastSeen)}</p>
                )}
              </div>
            ) : (
              <Networks onDashboard={onDashboard} key={transport.device.id} session={session} transport={transport} />
            )}
            {issue !== 'FORBIDDEN' && <Recovery />}
          </div>
        )}
      </div>
    </section>
  )
})

function formatTime(value) {
  return value && Number.isFinite(Date.parse(value))
    ? new Date(value).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    : 'Chưa có dữ liệu'
}

function Networks({ transport, session, onDashboard }) {
  const limited = transport.firmwareRelay
  const alive = useRef(false)
  const running = useRef(false)
  const intended = useRef(null)
  const [busy, setBusy] = useState(false)
  const [list, setList] = useState(null)
  const [form, setForm] = useState(null)
  const [ssidInput, setSsidInput] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [visible, setVisible] = useState([])
  const [scanState, setScanState] = useState('idle')
  const [openNetwork, setOpenNetwork] = useState(false)
  const [replacement, setReplacement] = useState('')
  const formPanel = useRef(null)
  const [notice, setNotice] = useState('')
  const [status, setStatus] = useState('')

  const client = useMemo(
    () =>
      createNetworkClient(
        transport,
        () => (alive.current ? accessIssue(session, transport.device, true) : 'DEVICE_OFFLINE'),
        requestStore
      ),
    [session, transport]
  )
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
      setNotice(
        client.pending()
          ? messages.UNKNOWN
          : messages[e.message] || 'Chưa nhận được phản hồi từ bộ điều khiển. Vui lòng thử lại.'
      )
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  async function refresh() {
    const data = await client.send('wifi.list')
    if (
      !Array.isArray(data.networks) ||
      data.networks.length > 5 ||
      data.networks.some(n => !n?.id || !n.ssid) ||
      new Set(data.networks.map(n => n.id)).size !== data.networks.length ||
      !data.networks.some(n => n.id === data.activeId)
    ) {
      throw Error('INVALID_REQUEST')
    }
    setList(data)
    return data
  }

  useEffect(() => {
    alive.current = true
    if (client.pending()) lookup()
    else run(async () => {
      const data = await refresh()
      if (data.profileOptions) await readScan()
    })
    return () => {
      alive.current = false
    }
  }, [client])

  async function result(response) {
    const { state, reason } = response
    if (client.pending() && !['CONNECTING', 'RECONNECTING'].includes(state)) throw Error('UNKNOWN')
    const updated = !client.pending() ? await refresh() : null
    const current = updated?.networks.find(n => n.id === updated.activeId)?.ssid
    const confirmed = current && (!transport.firmwareRelay || (
      response.ssid === current && response.serviceConnected === true
    ))
    if (state === 'ONLINE' && (!confirmed || (intended.current && current !== intended.current))) {
      setStatus('')
      setNotice('Chưa xác nhận được mạng mới. Hãy kiểm tra lại tên Wi-Fi đang dùng.')
      return
    }
    setStatus(state)
    const detail = {
      WIFI_AUTH_FAILED: ' Kiểm tra mật khẩu Wi-Fi.',
      SERVICE_UNREACHABLE: ' Chưa kết nối được máy chủ.',
      WIFI_TIMEOUT: ' Hãy kiểm tra sóng Wi-Fi 2,4 GHz.',
      STORAGE_ERROR: ' Thiết bị chưa lưu được cấu hình.',
    }[reason] || ''
    const restored = state === 'ROLLED_BACK' && confirmed && list?.activeId &&
      list.networks.some(n => n.id === list.activeId && n.ssid === current)
    const summary = restored ? 'Đã trở về mạng trước.' : messages[state] || messages.UNKNOWN
    setNotice(summary + detail)
  }

  function lookup() {
    run(async () => {
      try {
        await result(await client.status())
      } catch (error) {
        if (error.message === 'UNKNOWN_REQUEST') await refresh()
        throw error
      }
    })
  }

  useEffect(() => {
    if (!busy && pending && ['CONNECTING', 'RECONNECTING'].includes(status)) {
      const timer = setTimeout(lookup, 2000)
      return () => clearTimeout(timer)
    }
  }, [busy, pending?.requestId, status, client])

  function openForm(nextForm) {
    setStatus('')
    setForm(nextForm)
    if (!enhanced && nextForm && !nextForm.edit && !nextForm.test && !nextForm.remove) scan()
    setSsidInput(nextForm?.edit ?? nextForm?.chosen?.ssid ?? '')
    setOpenNetwork(nextForm?.chosen?.secured === false)
    setReplacement('')
    setShowPass(false)
    setNotice('')
  }

  function change(operation, data) {
    setForm(null)
    intended.current = data.ssid || form?.test?.ssid || null
    run(async () => result(await client.send(operation, data)))
  }

  function move(index, target) {
    if (!canMove(list, index, target)) return
    const ids = list.networks.map(n => n.id)
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    change('wifi.reorder', { ids })
  }

  async function readScan() {
    setVisible([])
    setScanState('scanning')
    try {
      const { scanId } = await client.send('wifi.scan')
      const rows = []
      for (let page = 0; page < 10; page++) {
        const data = await client.send('wifi.scan.result', { scanId, page })
        rows.push(...data.networks)
        if (!data.hasMore) break
        if (page === 9) throw Error('WIFI_SCAN_FAILED')
      }
      setVisible(rows)
      setScanState('ready')
      if (!rows.length) setNotice('Chưa thấy mạng 2,4 GHz nào. Bạn có thể nhập tên Wi-Fi khác.')
    } catch (error) {
      setScanState('failed')
      throw error
    }
  }

  function scan() { run(readScan) }

  useEffect(() => {
    if (!form || !formPanel.current) return
    formPanel.current.focus({preventScroll:true})
    formPanel.current.scrollIntoView({block:'nearest'})
  }, [form])

  function save(e) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const ssid = String(data.get('ssid') ?? ssidInput)
    const replace = enhanced && list.networks.length === 5 && !list.networks.some(n => n.ssid === ssid)
    if (replace && (!replacement || replacement === list.activeId || data.get('confirm') !== 'on'))
      return setNotice('Hãy chọn mạng dự phòng và xác nhận thay thế.')
    const error = validateSave(replace ? {networks:list.networks.filter(n => n.ssid !== replacement)} : list, ssid, !form.backup)
    if (error) return setNotice(limited && list.networks.length >= 5 && !list.networks.some(n => n.ssid === ssid)
      ? 'Đã đủ 5 mạng. Hãy dùng ứng dụng ở gần thiết bị hoặc trang tại chỗ để xóa một mạng dự phòng.' : error)
    const password = String(data.get('password') || '')
    const length = new TextEncoder().encode(password).length
    if (!openNetwork && (length < 8 || length > 63)) return setNotice('Mật khẩu Wi-Fi cần từ 8 ký tự trở lên (tối đa 63 ký tự).')
    change('wifi.save', { ssid, password, verifyNow: !form.backup,
      ...(enhanced && {autoConnect:data.get('autoConnect') === 'on', open:openNetwork}),
      ...(replace && {replaceSsid:replacement, confirm:true}) })
  }

  const active = list?.networks.find(n => n.id === list.activeId)
  const signal = getSignalInfo(active?.rssi)
  const enhanced = list?.profileOptions === true
  const { byName, available } = separateNetworks(visible, list?.networks || [])
  const needsReplacement = enhanced && list.networks.length === 5 && !list.networks.some(n => n.ssid === ssidInput)
  function configure(network, options) {
    change('wifi.reorder', { networkId:network.id, verifyNow:false, ...options })
  }
  function profile(network, i) {
    const isCurrent = network.id === list.activeId
    return <details className="net-profile">
      <summary aria-label={'Cài đặt ' + network.ssid}><Settings2 size={18} aria-hidden/>Cài đặt mạng</summary>
      <label className="net-choice"><input type="checkbox" checked={network.autoConnect !== false} disabled={locked}
        onChange={event => configure(network,{autoConnect:event.target.checked})}/>Tự động kết nối</label>
      <label>Thứ tự ưu tiên
        <select className="net-select" disabled={locked} value={i} onChange={event => configure(network, {priority:Number(event.target.value)})}>
          {list.networks.map((item, index) => <option key={item.id} value={index}>{index + 1}{index === 0 ? ' · Cao nhất' : ''}</option>)}
        </select>
      </label>
      <div className="net-actions">
        <button disabled={locked} onClick={() => openForm({ edit:network.ssid, autoConnect:network.autoConnect })}>Đổi mật khẩu</button>
        <button disabled={locked || !canRemove(list,network.id)} onClick={() => openForm({ remove:network })}>Quên mạng</button>
      </div>
      {isCurrent && <p>Để giữ kết nối từ xa, hãy chuyển sang Wi-Fi khác trước khi quên mạng này.</p>}
    </details>
  }
  const isProgress = Boolean(pending) && ['CONNECTING', 'RECONNECTING'].includes(status)

  return (
    <>
      {/* Status & Fluid 3-Step Commissioning Bar */}
      <div role="status" aria-live="polite">
        {busy
          ? isProgress ? messages[status] : scanState === 'scanning' ? 'Đang tìm Wi-Fi gần thiết bị…' : 'Đang kiểm tra kết nối…'
          : notice || (pending && messages.UNKNOWN)}
        {isProgress && (
          <div className="net-steps" aria-hidden="true">
            <span className="net-step-bar is-active" />
            <span className={`net-step-bar ${status === 'CONNECTING' || status === 'RECONNECTING' ? 'is-active' : ''}`} />
            <span className={`net-step-bar ${status === 'RECONNECTING' ? 'is-active' : ''}`} />
          </div>
        )}
      </div>

      {pending && (
        <div className="net-actions">
          <button disabled={busy} onClick={lookup}>
            Kiểm tra lại kết quả
          </button>
        </div>
      )}

      {/* Balanced 2-Column Bento: Current Wi-Fi Hero + Saved Networks */}
      <div className="net-bento">
        {/* Left Card: Active Home Wi-Fi */}
        <div className="net-surface">
          <div className="net-hero-top">
            <div>
              <span className={active && !pending ? 'net-pill net-pill-live' : 'net-pill'}>
                {active && !pending && <span className="net-dot" />}
                {pending ? 'Mạng gần nhất' : active ? (enhanced ? 'Đang kết nối' : 'Trực tuyến') : 'Chưa xác nhận'}
              </span>
              <h3 className="net-ssid">{active?.ssid || 'Chưa rõ tên mạng'}</h3>
            </div>

            <button className="net-ghost" disabled={locked} onClick={() => run(refresh)}>
              <RefreshCw aria-hidden="true" size={15} />
              Làm mới
            </button>
          </div>

          {active && !pending && <div className="net-meta-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--olive-green)', fontWeight: 600 }}>
              <SignalBars bars={signal.bars} />
              {signal.label}
            </span>
            <span>•</span>
            <span>{transport.device.name}</span>
            <span>•</span>
            <span>Cập nhật {formatTime(list?.updatedAt)}</span>
          </div>}

          {enhanced && active && !pending && !form && <>
            <p>{list.serviceConnected ? 'Đã vào Wi-Fi · Đã kết nối máy chủ' : 'Đã vào Wi-Fi · Chưa xác nhận máy chủ'}</p>
            {profile(active, list.networks.indexOf(active))}
          </>}
          {list && !form && (
            <div className="net-actions" style={{ marginTop: 4 }}>
              {status === 'ONLINE' && onDashboard && (
                <button className="net-primary net-connect" onClick={onDashboard}>Mở bảng điều khiển</button>
              )}
              {!enhanced && <button className={status === 'ONLINE' ? 'net-ghost' : 'net-primary net-connect'} disabled={locked} onClick={() => openForm({})}>
                Đổi Wi-Fi
              </button>}
            </div>
          )}
        </div>

        {/* Right Card: Saved Wi-Fi Profiles (Inset Grouped List) */}
        {enhanced && !form && <section className="net-groups">
          <h4>Mạng đã lưu</h4>
          {list.networks.length === 1 && <p>Chưa có mạng dự phòng.</p>}
          {list.networks.map((network,i) => {
            if (network.id === list.activeId) return null
            const seen = byName.get(network.ssid)
            return <div className="net-item" key={network.id}>
              <button disabled={locked} className="net-name" onClick={() => openForm({test:network})}>
                <Wifi size={18} aria-hidden/><span translate="no">{network.ssid}</span>
              </button>
              <p>{seen ? getSignalInfo(seen.rssi).label : scanState === 'ready' ? 'Ngoài vùng phủ sóng' : 'Chưa rõ tín hiệu'} · {network.autoConnect === false ? 'Chỉ nối thủ công' : 'Tự động kết nối'}</p>
              {profile(network,i)}
            </div>
          })}
          <div className="net-line"><h4>Mạng khả dụng</h4><button disabled={locked} onClick={scan}><RefreshCw aria-hidden size={16}/>Quét lại</button></div>
          {scanState === 'ready' && !available.length && <p>Không thấy mạng mới gần thiết bị.</p>}
          {scanState === 'failed' && <p>Quét chưa thành công. Hãy chọn Quét lại.</p>}
          {available.map(row => <button className="net-name" key={row.ssid} disabled={locked}
            aria-label={'Kết nối ' + row.ssid} onClick={() => openForm({chosen:row})}>
            <SignalBars bars={getSignalInfo(row.rssi).bars}/>
            <span><span translate="no">{row.ssid}</span><small>{getSignalInfo(row.rssi).label} · {row.secured === true ? 'Bảo mật' : row.secured === false ? 'Mạng mở' : 'Chưa rõ bảo mật'}</small></span>
            {row.secured === true && <LockKeyhole size={16} aria-hidden/>}
          </button>)}
          <button disabled={locked} onClick={() => openForm({})}><Plus size={17} aria-hidden/>Thêm mạng khác</button>
        </section>}
        {list && !enhanced && !form && (
          <details className="net-options">
            <summary>Tùy chọn khác · Mạng đã lưu ({list.networks.length}/5)</summary>
            {!limited && (
              <button disabled={locked || list.networks.length >= 5} onClick={() => openForm({ backup: true })}>
                <Plus aria-hidden="true" size={16} />
                Thêm mạng dự phòng
              </button>
            )}
            <div className="net-saved-header">
              <h4>
                <strong>Mạng đã lưu ({list.networks.length}/5)</strong>
              </h4>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Tự chuyển theo thứ tự ưu tiên
              </span>
            </div>

            <ol className="net-saved-list">
              {list.networks.map((n, i) => {
                const isCurrent = n.id === list.activeId
                return (
                  <li key={n.id}>
                    <div className="net-line">
                      <div className="net-row-title">
                        <strong>
                          {i + 1}. {n.ssid}
                        </strong>
                        <span className={`net-pill ${isCurrent ? 'net-pill-live' : !n.verified ? 'net-pill-warn' : ''}`}>
                          {isCurrent ? 'Đang dùng' : n.verified ? 'Sẵn sàng' : 'Chờ xác minh'}
                        </span>
                      </div>

                      {!limited && (
                        <div className="net-actions">
                          <button
                            aria-label={'Tăng ưu tiên ' + n.ssid}
                            title="Đưa lên ưu tiên cao hơn"
                            disabled={locked || !canMove(list, i, i - 1)}
                            onClick={() => move(i, i - 1)}
                          >
                            <ArrowUp aria-hidden="true" size={16} />
                          </button>
                          <button
                            aria-label={'Giảm ưu tiên ' + n.ssid}
                            title="Hạ thứ tự ưu tiên"
                            disabled={locked || !canMove(list, i, i + 1)}
                            onClick={() => move(i, i + 1)}
                          >
                            <ArrowDown aria-hidden="true" size={16} />
                          </button>
                          <button
                            aria-label={'Xóa ' + n.ssid}
                            title="Xóa mạng này"
                            disabled={locked || !canRemove(list, n.id)}
                            onClick={() => openForm({ remove: n })}
                          >
                            <Trash2 aria-hidden="true" size={16} />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="net-actions">
                      <button className="net-ghost" disabled={locked} onClick={() => openForm({ edit: n.ssid })}>
                        Đổi mật khẩu
                      </button>
                      {!isCurrent && (
                        <button className="net-ghost" disabled={locked} onClick={() => openForm({ test: n })}>
                          Thử kết nối
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ol>
          </details>
        )}

        {/* Right / Expanded Sheet: Edit / Add / Confirm Form */}
        {form && (
          <div className="net-form" ref={formPanel} tabIndex={-1}>
            {form.remove || form.test ? (
              <>
                <h4>
                  <strong>
                    {form.remove ? 'Xóa mạng Wi-Fi ' : 'Chuyển sang dùng '}
                    {(form.remove || form.test).ssid}?
                  </strong>
                </h4>
                <p>
                  {form.remove
                    ? 'Bộ điều khiển sẽ quên mật khẩu của mạng Wi-Fi dự phòng này.'
                    : 'Bộ điều khiển sẽ thử kết nối vào mạng này. Nếu không thành công, nhà vẫn giữ mạng đang dùng.'}
                </p>
                <div className="net-actions">
                  <button
                    disabled={locked}
                    className={form.remove ? 'net-danger' : 'net-primary'}
                    onClick={() =>
                      form.test
                        ? change('wifi.test', { networkId: form.test.id })
                        : canRemove(list, form.remove.id) && change('wifi.delete', { networkId: form.remove.id, confirm:true })
                    }
                  >
                    Xác nhận
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => {
                      setForm(null)
                      setNotice('')
                    }}
                  >
                    Hủy
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={save}>
                <div className="net-line">
                  <h4>
                    <strong>
                      {form.backup ? 'Thêm mạng Wi-Fi dự phòng' : form.edit ? 'Đổi mật khẩu Wi-Fi' : 'Kết nối mạng Wi-Fi mới'}
                    </strong>
                  </h4>
                  {!enhanced && !form.edit && (
                    <button type="button" onClick={scan} disabled={locked}>
                      <Wifi aria-hidden="true" size={15} />
                      Quét lại
                    </button>
                  )}
                </div>

                <p>
                  {form.backup
                    ? 'Lưu sẵn tên và mật khẩu (ví dụ bộ phát 4G) để nhà tự động chuyển sang khi Wi-Fi chính mất mạng.'
                    : 'Chọn Wi-Fi 2,4 GHz mà bộ điều khiển tìm thấy hoặc nhập tên mạng khác. Cấu hình cũ được giữ trong khi thử.'}
                </p>

                {!enhanced && !form.edit && visible.length > 0 && (
                  <div>
                    <p style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
                      Mạng gần bộ điều khiển
                    </p>
                    <div className="net-scan-chips">
                      {[...byName.keys()].map(name => (
                        <button
                          key={name}
                          type="button"
                          className="net-scan-chip"
                          aria-pressed={ssidInput === name}
                          onClick={() => setSsidInput(name)}
                        >
                          <Wifi aria-hidden="true" size={14} />
                          {name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <label>
                  Tên Wi-Fi
                  <input
                    name="ssid"
                    list={enhanced ? undefined : "wifi-options"}
                    autoCapitalize="none" spellCheck={false}
                    required
                    autoComplete="off"
                    readOnly={Boolean(form.edit || form.chosen)}
                    value={ssidInput}
                    onChange={e => setSsidInput(e.target.value)}
                    placeholder="Nhập tên mạng khác"
                  />
                </label>
                <datalist id="wifi-options">
                  {[...byName.keys()].map(name => (
                    <option key={name} value={name} />
                  ))}
                </datalist>

                {enhanced && !form.chosen && !form.edit && <label className="net-choice">
                  <input type="checkbox" checked={openNetwork} onChange={event=>setOpenNetwork(event.target.checked)}/>Mạng mở, không có mật khẩu
                </label>}
                {openNetwork ? <p>Đây là mạng mở. Chỉ kết nối nếu bạn tin cậy mạng này.</p> : <label>
                  Mật khẩu Wi-Fi
                  <div className="net-pass-wrap">
                    <input
                      name="password"
                      type={showPass ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      placeholder="Từ 8 ký tự trở lên"
                    />
                    <button
                      type="button"
                      aria-label={showPass ? 'Ẩn mật khẩu Wi-Fi' : 'Hiện mật khẩu Wi-Fi'}
                      onClick={() => setShowPass(s => !s)}
                    >
                      {showPass ? <EyeOff aria-hidden="true" size={16} /> : <Eye aria-hidden="true" size={16} />}
                    </button>
                  </div>
                </label>}
                {enhanced && <label className="net-choice"><input type="checkbox" name="autoConnect" defaultChecked={form.autoConnect !== false}/>Tự động kết nối</label>}
                {needsReplacement && <>
                  <label>Đã đủ 5 mạng. Chọn mạng cần thay thế
                    <select className="net-select" required value={replacement} onChange={event=>setReplacement(event.target.value)}>
                      <option value="">Chọn mạng dự phòng…</option>
                      {list.networks.filter(n=>n.id !== list.activeId).map(n=><option key={n.id} value={n.ssid}>{n.ssid}</option>)}
                    </select>
                  </label>
                  <label className="net-choice"><input key={replacement} type="checkbox" name="confirm" required/>Đồng ý thay thế sau khi kết nối thành công</label>
                </>}

                <div className="net-actions">
                  <button type="submit" disabled={locked} className="net-primary">
                    {form.backup ? 'Xác nhận lưu' : 'Kết nối'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setForm(null)
                      setNotice('')
                    }}
                  >
                    Hủy
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </>
  )
}
