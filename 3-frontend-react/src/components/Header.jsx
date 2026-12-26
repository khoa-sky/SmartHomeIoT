import React, { useEffect, useRef, useState } from 'react';
import { Bell, Menu, Moon, Sun, Wifi, WifiOff, TriangleAlert, X, CheckCheck, UserRound, Settings, LogOut } from 'lucide-react';
import { NAV_ITEMS } from './Sidebar';
import { Avatar } from './ProfilePhoto';
import { category, connection, friendlyMessage, readPreference, relativeTime, savePreference } from '../utils/display';

const date = new Intl.DateTimeFormat('vi-VN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const eventId = log => String(log.id ?? log.timestamp) + '/' + log.timestamp;

function Notifications({ logs, now, storageKey, open, toggle, close, history, fire, offline }) {
  const [seen, setSeen] = useState(() => {
    const saved = readPreference(storageKey,[]);
    return Array.isArray(saved) ? saved : [];
  });
  const [filter, setFilter] = useState('Tất cả');
  const recent = logs.filter(log => category(log) !== 'Hoạt động').slice(0,50);
  const unread = recent.filter(log => !seen.includes(eventId(log))).length;
  const visible = recent.filter(log => filter === 'Tất cả' || category(log) === filter);
  const mark = () => {
    const ids = recent.map(eventId);
    setSeen(ids);
    savePreference(storageKey,ids);
  };
  return <div className="head-anchor">
    <button className="head-tool" aria-label="Thông báo hệ thống" aria-expanded={open} onClick={toggle}>
      <Bell size={19}/>{unread > 0 && <b className="unread">{unread}</b>}
    </button>
    {open && <section className="head-pop notices" aria-label="Thông báo">
      <div className="head-line"><h2>Thông báo · {unread} chưa đọc</h2><button aria-label="Đóng thông báo" onClick={close}><X size={18}/></button></div>
      {offline && filter!=='Cảnh báo' && <p className="fire-note">Mất kết nối với thiết bị. Chưa xác nhận được tình trạng hiện tại.</p>}
      {fire && <p className="fire-note">Đang có cảnh báo cháy tại nhà</p>}
      <div className="head-line"><button disabled={!unread} onClick={mark}><CheckCheck size={16}/>Đã đọc tất cả</button>
        <button onClick={history}>Xem nhật ký</button></div>
      <div className="filters">{['Tất cả','Cảnh báo','Kết nối'].map(label =>
        <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>{label}</button>)}</div>
      <div className="notice-list">
        {visible.length === 0 && !(offline && filter!=='Cảnh báo') && !fire && <p>Không có cảnh báo trong nhóm này. Hoạt động thường ngày nằm trong nhật ký.</p>}
        {visible.map(log => <article key={eventId(log)} className={seen.includes(eventId(log)) ? '' : 'fresh'}>
          <small>{category(log)} · {relativeTime(log.timestamp,now)}</small>
          <p>{friendlyMessage(log.message)}</p>
        </article>)}
      </div>
    </section>}
  </div>;
}

export default function Header({accountName, avatar, activeNav, theme, onToggleTheme, onOpenMobileMenu,
  telemetry, hubStatus, recentLogs, onSelectNav, onLogout, preferenceKey}) {
  const [now,setNow] = useState(Date.now);
  const [popup,setPopup] = useState('');
  const trigger = useRef(null);
  const nav = NAV_ITEMS.find(n => n.id === activeNav);
  const [status,tone] = connection(telemetry.online,hubStatus,telemetry.fireAlert);
  const Icon = telemetry.fireAlert ? TriangleAlert : telemetry.online ? Wifi : WifiOff;
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()),30000);
    return () => clearInterval(timer);
  },[]);
  function close() { setPopup(''); trigger.current?.focus(); }
  function toggle(name,e) { trigger.current = e.currentTarget; setPopup(popup === name ? '' : name); }
  function go(id,section) { close(); onSelectNav(id,section); }
  useEffect(() => {
    if (!popup) return;
    const outside = e => {
      if (!trigger.current?.parentElement.contains(e.target)) setPopup('');
    };
    const escape = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    document.addEventListener('keydown',escape);
    return () => {
      document.removeEventListener('pointerdown',outside);
      document.removeEventListener('focusin',outside);
      document.removeEventListener('keydown',escape);
    };
  },[popup]);
  return <header className="sora-head">
    <div className="head-title">
      <button className="head-tool rail-open" aria-label="Mở menu điều hướng" onClick={onOpenMobileMenu}><Menu size={20}/></button>
      <div><h1>{activeNav === 'overview' ? 'Chào mừng về nhà' : nav.viLabel}</h1><p>{date.format(now)}</p></div>
    </div>
    <div className="head-tools">
      <button className="head-tool connection" style={{color:'var(--'+tone+')'}} onClick={() => go('settings','network')}>
        <Icon size={17}/><span role="status">{status}</span>
      </button>
      <Notifications key={preferenceKey} storageKey={preferenceKey+'.read'} logs={recentLogs} now={now}
        open={popup === 'alerts'} toggle={e => toggle('alerts',e)} close={close} fire={telemetry.fireAlert} offline={!telemetry.online}
        history={() => go('analytics','SAFETY')} />
      <button className="head-tool" aria-label={theme === 'dark' ? 'Dùng chế độ sáng' : 'Dùng chế độ tối'} onClick={onToggleTheme}>
        {theme === 'dark' ? <Sun size={19}/> : <Moon size={19}/>}
      </button>
      <div className="head-anchor">
        <button className="head-tool user-trigger" aria-expanded={popup === 'profile'} aria-label="Menu tài khoản"
          onClick={e => toggle('profile',e)}><Avatar value={avatar}/><span>{accountName || 'Sora Home'}</span></button>
        {popup === 'profile' && <div className="head-pop user-pop">
          <button onClick={() => go('settings','profile')}><UserRound size={17}/>Hồ sơ cá nhân</button>
          <button onClick={() => go('settings','network')}><Settings size={17}/>Cài đặt</button>
          {onLogout && <button onClick={() => {close();onLogout();}}><LogOut size={17}/>Đăng xuất</button>}
        </div>}
      </div>
    </div>
  </header>;
}
