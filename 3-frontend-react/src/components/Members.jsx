import React, { useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { accountRequest } from '../services/accounts'

const url = location.origin + '/'
const labels = {approve:'Duyệt', reject:'Từ chối', lock:'Khóa', unlock:'Mở khóa', reset:'Cấp mật khẩu tạm'}

export default function Members() {
  const [members, setMembers] = useState([])
  const [devices, setDevices] = useState([])
  const [notice, setNotice] = useState('')
  const [selected, setSelected] = useState(null)
  const [temporary, setTemporary] = useState('')
  const [busy, setBusy] = useState(false)
  const modal = useRef(null)
  const generation = useRef(0)
  async function refresh() {
    const request = ++generation.current
    try {
      const data = await accountRequest('admin/members')
      if (request === generation.current) {
        setMembers(data.members)
        setDevices(data.devices ?? [])
      }
    } catch (error) {
      if (request === generation.current) setNotice(error.message)
    }
  }
  useEffect(() => {
    refresh()
    const timer = setInterval(() => { if (!document.hidden) refresh() }, 5000)
    return () => { clearInterval(timer); generation.current++ }
  }, [])
  function open(action, member) {
    setSelected({action,member})
    setNotice('')
    modal.current.showModal()
  }
  async function manage(event) {
    event.preventDefault()
    if (busy) return
    const {action, member} = selected
    const password = new FormData(event.currentTarget).get('password')
    setBusy(true)
    try {
      const result = await accountRequest('admin/members/manage', {id:member.id, action, ...(password ? {password} : {})})
      if (result.temporaryPassword) setTemporary(result.temporaryPassword)
      else modal.current.close()
      setNotice(labels[action] + ' thành công · @' + member.username)
      await refresh()
    } catch (error) { setNotice(error.message) }
    finally { setBusy(false) }
  }
  const pending = members.filter(m => !m.approved).length
  return <>
    <article>
      <div className="ac-line">
        <QRCodeSVG value={url} size={138} marginSize={4} title="Quét để mở Sora Home"/>
        <div>
          <h3>Mời thành viên</h3>
          <p>Quét mã, chọn Đăng ký rồi báo tên đăng nhập cho Admin.</p>
          <small>{url}</small>
          <div className="ac-line">
            <button onClick={() => open('qr')}>Phóng to mã QR</button>
            <button onClick={async () => {
              try { await navigator.clipboard.writeText(url); setNotice('Đã sao chép liên kết.') }
              catch { setNotice('Hãy sao chép địa chỉ hiển thị bên trên.') }
            }}>Sao chép liên kết</button>
          </div>
        </div>
      </div>
    </article>
    <article>
      <h3>Thành viên · {pending} chờ duyệt</h3>
      <small>Chỉ duyệt người bạn nhận ra. Thành viên được điều khiển cả bơm, giàn phơi và còi.</small>
      {!selected && <p role="status">{notice}</p>}
      {members.map(m => <div key={m.id} className="ac-line">
        <div><strong>{m.name}</strong><small>@{m.username} · {!m.approved ? 'Chờ duyệt' : m.locked ? 'Đã khóa' : 'Đang hoạt động'}</small>
          {devices.filter(d => d.member === m.id).map((d,i) =>
            <small key={i}>{d.label} · {d.active ? 'Đang đăng nhập' : 'Đã đăng xuất'} · {new Date(d.last_seen).toLocaleString('vi-VN')}</small>)}
        </div>
        {(!m.approved ? ['reject','approve'] : [m.locked ? 'unlock' : 'lock','reset']).map(action =>
          <button key={action} onClick={() => open(action,m)}>{labels[action]}</button>)}
      </div>)}
    </article>
    <dialog ref={modal} aria-labelledby="member-title" style={selected?.action === 'qr' ? {width:'min(94vw,80dvh,780px)',textAlign:'center'} : {}}
      onCancel={e => { if (busy) e.preventDefault() }} onClose={() => { setSelected(null); setTemporary('') }}>
      {selected?.action === 'qr' ? <>
        <h3 id="member-title">Quét để tham gia Sora Home</h3>
        <QRCodeSVG value={url} size={640} style={{width:'100%',height:'auto'}} marginSize={4}/>
        <button onClick={() => modal.current.close()}>Đóng</button>
      </> : selected && <form onSubmit={manage}>
        <h3 id="member-title">{labels[selected.action]} · @{selected.member.username}</h3>
        {selected.action === 'approve' && <p>Cho phép {selected.member.name} điều khiển thiết bị thật?</p>}
        {selected.action === 'lock' && <p>Tất cả phiên đăng nhập của thành viên này sẽ kết thúc.</p>}
        {selected.action === 'reset' && (temporary ? <p>Mật khẩu dùng một lần trong 15 phút<strong>{temporary}</strong></p> :
          <label>Mật khẩu Admin<input name="password" type="password" autoComplete="current-password" required/></label>)}
        <p role="status">{notice}</p>
        <div className="ac-line">
          <button type="button" disabled={busy} onClick={() => modal.current.close()}>Đóng</button>
          {!temporary && <button type="submit" disabled={busy}>Xác nhận</button>}
        </div>
      </form>}
    </dialog>
  </>
}
