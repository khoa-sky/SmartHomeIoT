import React, { useEffect, useState } from 'react'
import { BellRing, Download } from 'lucide-react'
import ConfirmAction from './ConfirmAction'
import RoundSwitch from './RoundSwitch'
import { installApp, installPrompt, waitingWorker, applyUpdate, binding, enablePush, disablePush, pushRequest } from '../services/pwa'
import './pwa.css'

const labels = { fire:'Cảnh báo cháy', offline:'Mất kết nối', online:'Kết nối trở lại' }
export default function PwaSettings({ user, busy }) {
  const [askUpdate,setAskUpdate] = useState(false)
  const [, refresh] = useState(0)
  const [pending,setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [vapid, setVapid] = useState('')
  const [prefs,setPrefs] = useState(null)
  const [id,setId] = useState(null)
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const canPush = !!(navigator.serviceWorker && window.PushManager && window.Notification && window.isSecureContext)
  useEffect(() => {
    const update = () => refresh(n => n + 1)
    window.addEventListener('sora:pwa',update)
    return () => window.removeEventListener('sora:pwa',update)
  },[])
  useEffect(() => {
    if (!canPush || !user) return
    let disposed = false
    async function load() {
      const [config,reg] = await Promise.all([pushRequest('public-key'),navigator.serviceWorker.getRegistration()])
      if (disposed) return
      if (!config.enabled || !config.publicKey) return setMessage('Máy chủ chưa bật thông báo nền.')
      const [settings,sub] = await Promise.all([pushRequest('preferences'),reg?.pushManager.getSubscription()])
      if (disposed) return
      setVapid(config.publicKey)
      setPrefs(settings)
      const saved = binding()
      if (sub && saved?.user === user && Notification.permission === 'granted') setId(saved.id)
    }
    load().catch(() => { if (!disposed) setMessage('Chưa tải được cài đặt thông báo. Hãy mở lại mục này khi có mạng.') })
    return () => { disposed = true }
  },[canPush,user])
  async function run(fn) {
    if (pending) return
    setPending(true); setMessage('')
    try { await fn() }
    catch (error) { setMessage(error.name === 'Error' ? error.message : 'Thao tác chưa thành công. Kiểm tra quyền và thử lại.') }
    finally { setPending(false) }
  }
  return <section className="sora-pwa" aria-label="Ứng dụng và thông báo">
    <h3><Download size={19} aria-hidden/>Sora Home trên điện thoại</h3>
    {installed ? <p>Đã mở từ màn hình chính.</p> : installPrompt ?
      <button className="pwa-action" onClick={() => run(installApp)}>Cài Sora Home</button> :
      <p>{apple ? 'Trong Safari, chọn Chia sẻ → Thêm vào Màn hình chính. Mở biểu tượng Sora Home để bật thông báo.' :
      'Trên Android, mở menu Chrome → Thêm vào màn hình chính → Cài đặt. Trên iPhone, dùng nút Chia sẻ trong Safari.'}</p>}
    {window.soraWorkerFailed && <p>Chưa khởi tạo được ứng dụng ngoại tuyến. Hãy tải lại trang.</p>}
    {waitingWorker && <button className="pwa-action" disabled={busy || pending} onClick={() => {
        if (Object.keys(sessionStorage).some(key => key.startsWith('sora.network.'))) {
          setMessage('Hãy kiểm tra kết quả đổi Wi-Fi trước khi cập nhật ứng dụng.')
          return
        }
        setAskUpdate(true)
    }}>Cập nhật Sora Home</button>}
    {askUpdate && !busy && <ConfirmAction title="Cập nhật Sora Home?" text="Trang sẽ tải lại để áp dụng phiên bản mới." action="Cập nhật" cancel={() => setAskUpdate(false)} accept={() => { setAskUpdate(false); applyUpdate() }}/>}
    <h3><BellRing size={19} aria-hidden/>Thông báo trên thiết bị này</h3>
    {!canPush ? <p>{apple && !installed ? 'Mở Sora Home từ màn hình chính trên iOS 16.4 trở lên.' : 'Trình duyệt hiện tại chưa hỗ trợ thông báo nền.'}</p> :
      !user ? <p>Đăng nhập để nhận thông báo.</p> :
      <><div className="pwa-line"><span>Nhận thông báo nền</span>
        <RoundSwitch label="Nhận thông báo nền" checked={!!id} disabled={pending || !vapid}
          onChange={() => run(async () => {
            if (id) { await disablePush(); setId(null) }
            else setId(await enablePush(user,vapid))
          })}/></div>
        {Notification.permission === 'denied' && <p>Thông báo bị chặn. Hãy cấp quyền trong cài đặt của trình duyệt hoặc điện thoại.</p>}
        {id && prefs && <>
          <p>Áp dụng cho các thiết bị nhận thông báo của tài khoản.</p>
          {Object.entries(labels).map(([key,label]) => <div className="pwa-line" key={key}><span>{label}</span>
            <RoundSwitch label={label} checked={!!prefs[key]} disabled={pending} onChange={() => run(async () => {
              const next = {...prefs,[key]:!prefs[key]}
              await pushRequest('preferences','PUT',next)
              setPrefs(next)
            })}/></div>)}
          <button className="pwa-action" disabled={pending} onClick={() => run(async () => {
            await pushRequest('test','POST',{id}); setMessage('Đã gửi thử. Kiểm tra thông báo trên thiết bị này.')
          })}>Gửi thông báo thử</button>
        </>}
      </>}
    <p role="status">{message}</p>
  </section>
}
