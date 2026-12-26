import React, { memo, useEffect, useRef } from 'react';
import {
  LayoutGrid,
  SlidersHorizontal,
  Sprout,
  ShieldCheck,
  BarChart2,
  Settings,
  Ellipsis, UserRound, CircleHelp, X
} from 'lucide-react';
import SoraLogo from './SoraLogo';

export const NAV_ITEMS = [
  {
    id: 'overview',
    label: 'Tổng quan',
    viLabel: 'Tổng quan ngôi nhà',
    subtitle: 'Điều khiển & theo dõi thời gian thực',
    icon: LayoutGrid
  },
  {
    id: 'devices',
    label: 'Thiết bị',
    viLabel: 'Thiết bị trong nhà',
    subtitle: 'Chiếu sáng & Giàn phơi tự động',
    icon: SlidersHorizontal
  },
  {
    id: 'garden',
    label: 'Khu vườn',
    viLabel: 'Khu vườn & Tưới cây',
    subtitle: 'Độ ẩm đất & Bảo vệ máy bơm',
    icon: Sprout
  },
  {
    id: 'security',
    label: 'An ninh',
    viLabel: 'An ninh & Báo cháy',
    subtitle: 'Cảnh báo cháy, còi & cảm biến người',
    icon: ShieldCheck
  },
  {
    id: 'analytics',
    label: 'Báo cáo',
    viLabel: 'Báo cáo',
    subtitle: 'Hoạt động và số liệu trong nhà',
    icon: BarChart2
  },
  {
    id: 'settings',
    label: 'Cài đặt',
    viLabel: 'Cài đặt hệ thống',
    subtitle: 'Kết nối & giao diện',
    icon: Settings
  }
];

export default memo(function Sidebar({ activeNav, onSelectNav, mobileOpen, onCloseMobile, onOpenMobile }) {
  const rail = useRef(null);
  useEffect(() => {
    if (!mobileOpen) return;
    const opener = document.activeElement;
    const close = rail.current.querySelector('.rail-close');
    close.focus();
    const media = matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)');
    const resize = () => { if (media.matches) close.click(); };
    media.addEventListener('change',resize);
    return () => {
      media.removeEventListener('change',resize);
      if (!media.matches) opener?.focus();
    };
  }, [mobileOpen]);
  function navigate(id, section) {
    onSelectNav(id, section);
    onCloseMobile();
  }
  function keys(e) {
    if (e.key === 'Escape') {
      onCloseMobile();
      if (!mobileOpen) e.target.blur();
    }
    if (mobileOpen && e.key === 'Tab') {
      const buttons = [...rail.current.querySelectorAll('button')].filter(b => b.offsetWidth);
      const first = buttons[0], last = buttons.at(-1);
      if (e.shiftKey && e.target === first) { e.preventDefault(); last.focus(); }
      if (!e.shiftKey && e.target === last) { e.preventDefault(); first.focus(); }
    }
  }
  const index = NAV_ITEMS.findIndex(n => n.id === activeNav);
  return <div className={'rail-slot' + (mobileOpen ? ' opened' : '')}>
    {mobileOpen && <div className="rail-shade" onClick={onCloseMobile} />}
    <nav className="phone-tabs" aria-label="Điều hướng nhanh" inert={mobileOpen ? '' : undefined}>
      {NAV_ITEMS.slice(0,4).map(({ id, icon:Icon }, i) =>
        <button key={id} aria-current={id === activeNav ? 'page' : undefined} onClick={() => navigate(id)}>
          <Icon size={21} aria-hidden/>{['Nhà','Thiết bị','Vườn','An ninh'][i]}
        </button>)}
      <button aria-expanded={mobileOpen} aria-controls="main-rail" className={index >= 4 ? 'selected' : ''} onClick={onOpenMobile}>
        <Ellipsis size={21} aria-hidden/>Thêm
      </button>
    </nav>
    <aside id="main-rail" ref={rail} className="sora-rail" aria-label="Thanh điều hướng Sora Home" onKeyDown={keys}>
      <div className="rail-top">
        <button aria-label="Sora Home" onClick={() => navigate('overview')}><SoraLogo size={24}/><span>Sora Home</span></button>
        <button className="rail-close" aria-label="Đóng thanh điều hướng" onClick={onCloseMobile}><X size={19}/></button>
      </div>
      <nav aria-label="Menu chính">
        <i className="rail-marker" style={{transform:'translateY(' + index * 54 + 'px)'}}/>
        {NAV_ITEMS.map(({ id,label,viLabel,icon:Icon }) => <button key={id} className={id === "analytics" || id === "settings" ? "more-link" : "main-link"}
          aria-current={id === activeNav ? 'page' : undefined}
          aria-label={label === viLabel ? label : label + ' — ' + viLabel} onClick={() => navigate(id)}>
          <Icon size={21} aria-hidden/><span>{label}</span>
        </button>)}
        <button className="phone-link" onClick={() => navigate('settings','profile')}><UserRound size={21} aria-hidden/>Tài khoản</button>
        <button className="phone-link" onClick={() => navigate('settings','help')}><CircleHelp size={21} aria-hidden/>Hướng dẫn</button>
      </nav>
    </aside>
  </div>;
});
