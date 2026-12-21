import SoraLogo from '../components/SoraLogo'
import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Bell,
  UserRound,
  ShieldCheck,
  BookOpen,
  House,
  LogOut,
  ArrowUpRight,
  RotateCcw,
} from 'lucide-react'
import '../index.css'
import './preview.css'
import Admin from './Admin'
import Auth from './Auth'
import Personal from './Personal'
import { seed, key, read, commit } from './model'

const params = new URLSearchParams(location.search)
if (!read()) localStorage.setItem(key, JSON.stringify(seed()))
const remembered = sessionStorage.getItem('sora.preview.remember')
const start = params.get('view') || remembered || 'admin'
let initial = read()
if (
  start === 'phone' &&
  !['pending', 'approved'].includes(initial.request.status) &&
  !initial.locked &&
  !initial.temporary
) {
  // A new simulated browser profile starts its own approval request.
  initial = await commit({ type: 'request', actor: 'user' })
}
const scenario = {
  admin: { role: 'admin', id: 'admin', page: 'admin' },
  user: { role: 'user', id: 'laptop', page: 'personal' },
  login: { page: 'login' },
  error: { page: 'error' },
  phone:
    initial.locked || initial.temporary
      ? { page: 'login' }
      : { page: 'waiting', id: initial.request.id },
}
function Preview() {
  const [s, set] = useState(initial)
  const [view, go] = useState(scenario[start] || scenario.login)
  const { role, id, page } = view
  const admin = role === 'admin'
  const r = s.request
  const valid =
    role &&
    s.devices[role].some((d) => d.id === id && d.active && d.trusted) &&
    (admin || (!s.locked && !s.temporary))
  const send = async (cmd) => {
    const next = await commit({ actor: role || 'user', ...cmd })
    set(next)
    return next
  }
  const exit = () => {
    sessionStorage.removeItem('sora.preview.remember')
    window.history.replaceState(null, '', '?view=login')
    go(scenario.login)
  }
  useEffect(() => {
    const sync = (e) => {
      if (e.key === key) set(read())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  useEffect(() => {
    if (role && !valid) exit()
    if (page === 'waiting' && id === r.id && r.status === 'approved') {
      send({ type: 'claim', id }).then((next) => {
        if (next.request.status === 'used' && next.request.id === id)
          go({ role: 'user', page: 'home', id })
        else exit()
      })
    }
  }, [valid, role, page, id, r.id, r.status])
  useEffect(() => {
    if (r.status !== 'pending') return
    const timer = setTimeout(
      () => send({ type: 'expire' }),
      Math.max(0, r.expires - Date.now() + 20),
    )
    return () => clearTimeout(timer)
  }, [r.id, r.status, r.expires])
  async function phone() {
    const next = await send({ type: 'request', actor: 'user' })
    if (next.locked || next.temporary) return exit()
    go({ page: 'waiting', id: next.request.id })
  }
  async function login(as, remember) {
    const device = scenario[as].id
    if (as === 'user' && !s.devices.user.find((d) => d.id === device)?.trusted)
      return phone()
    const next = await send({ actor: as, type: 'login', id: device })
    if (next.devices[as].find((d) => d.id === device)?.active) {
      if (remember) sessionStorage.setItem('sora.preview.remember', as)
      window.history.replaceState(
        null,
        '',
        remember ? location.pathname : '?view=login',
      )
      go({ ...scenario[as], page: 'home' })
    }
  }
  const change = async (value) => {
    sessionStorage.removeItem('sora.preview.remember')
    window.history.replaceState(
      null,
      '',
      '?view=' + (value === 'reset' ? 'admin' : value),
    )
    if (value === 'reset') {
      set(await commit({ type: 'seed' }))
      location.reload()
    } else if (value === 'phone') await phone()
    else if (['admin', 'user'].includes(value)) {
      const v = scenario[value]
      const next = await send({ type: 'login', actor: value, id: v.id })
      go(
        next.devices[value].find((d) => d.id === v.id)?.active
          ? v
          : scenario.login,
      )
    } else go(scenario[value])
  }
  const tab = (next) => go({ ...view, page: next })
  const logout = async () => {
    sessionStorage.removeItem('sora.preview.remember')
    await send({ type: 'end', id })
    exit()
  }
  const nav = [
    ['home', 'Tổng quan', House],
    ['personal', 'Tài khoản của tôi', UserRound],
    ...(admin
      ? [
          ['admin', 'Quản trị tài khoản', ShieldCheck],
          ['audit', 'Nhật ký bảo mật', BookOpen],
        ]
      : []),
  ]
  const action = (type) => (device) => send({ type, id: device })
  return (
    <>
      <div className="demo-tools">
        <b>SORA · BẢN THỬ</b>
        <select
          aria-label="Kịch bản thử"
          value={role || { waiting: 'phone' }[page] || page}
          onChange={(e) => change(e.target.value)}
        >
          <option value="admin">Admin</option>
          <option value="user">Chủ nhà</option>
          <option value="phone">Điện thoại mới</option>
          <option value="login">Đăng nhập</option>
          <option value="error">Lỗi kết nối</option>
        </select>
        {admin && (
          <a href="?view=phone" target="_blank" rel="noreferrer">
            Mở điện thoại <ArrowUpRight size={15} />
          </a>
        )}
        <button
          onClick={() => change('reset')}
          aria-label="Đặt lại bản thử"
          title="Đặt lại bản thử"
        >
          <RotateCcw size={17} />
        </button>
      </div>
      {!valid ? (
        <Auth
          key={page}
          mode={page === 'waiting' || page === 'error' ? page : 'login'}
          onLogin={login}
          locked={s.locked}
          temporary={s.temporary}
          onPasswordChanged={(actor) => send({ type: 'password', actor })}
          request={id === r.id ? r : { ...r, status: 'expired' }}
          onCancel={exit}
          onCheck={() => (page === 'error' ? exit() : set(read()))}
          onCancelRequest={() => send({ type: 'cancelled', id })}
        />
      ) : (
        <div className="access-shell" key={role + id}>
          <header>
            <b className="wordmark"><SoraLogo size={26} /> Sora Home</b>
            <div>
              {admin && (
                <button
                  aria-label="Yêu cầu chờ duyệt"
                  onClick={() => tab('admin')}
                >
                  <Bell />
                  {r.status === 'pending' && <sup>1</sup>}
                </button>
              )}
              <button onClick={() => tab('personal')}>
                <span className="initials">
                  {s.profiles[role].name
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(-2)}
                </span>
                {admin ? 'Admin' : 'Chủ nhà'}
              </button>
            </div>
          </header>
          <div className="layout">
            <nav>
              <span className="eyebrow">Cài đặt</span>
              {nav.map(([k, label, Icon]) => (
                <button
                  key={k}
                  aria-current={page === k ? 'page' : undefined}
                  onClick={() => tab(k)}
                >
                  <Icon />
                  {label}
                </button>
              ))}
              <button onClick={logout}>
                <LogOut />
                Đăng xuất
              </button>
            </nav>
            <main>
              {admin && ['admin', 'audit'].includes(page) ? (
                <div className="access-panel">
                  <Admin state={s} send={send} audit={page === 'audit'} />
                </div>
              ) : page === 'personal' ? (
                <Personal
                  role={role}
                  profile={s.profiles[role]}
                  currentId={id}
                  devices={s.devices[role].filter((d) => d.trusted)}
                  history={s.history.filter(
                    (h) => h.actor === role && h.action === 'Đăng nhập',
                  )}
                  onSave={(profile) => send({ type: 'save', profile })}
                  onPasswordChanged={() => send({ type: 'password' })}
                  onEnd={action('end')}
                  onRevoke={action('revoke')}
                  onEndOthers={() => send({ type: 'others', id })}
                  onLogout={logout}
                />
              ) : (
                <div className="access-panel">
                  <h1>Chào mừng về nhà</h1>
                  <section className="surface owner">
                    <div className="owner-img" />
                    <div className="owner-copy">
                      <h2>Phòng khách</h2>
                      <p>24°C · Độ ẩm 62% · Dữ liệu mô phỏng</p>
                      <button onClick={() => tab('personal')}>
                        Tài khoản của tôi
                      </button>
                    </div>
                  </section>
                </div>
              )}
            </main>
          </div>
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<Preview />)
