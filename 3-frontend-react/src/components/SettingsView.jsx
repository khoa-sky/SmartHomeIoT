import React from 'react';
import PwaSettings from './PwaSettings'
import { CircleHelp, Wifi, Smartphone, Server, Volume2, Moon, Trash2, Download, ChevronRight, UserRound, ShieldCheck, Users, FileText } from 'lucide-react';
import { downloadCsvReport, getWebAccessUrl } from '../services/apiClient';
import { Recovery } from './BrowserLink';
import ProfilePhoto from './ProfilePhoto';
import AccountSettings from './AccountSettings';
import NetworkManager from './NetworkManager';
import RoundSwitch from './RoundSwitch';

export default function SettingsView({ busy, section, setSection, session, emailRecoveryEnabled, signOut,
  avatar, saveAvatar, accountName, networkTransport, onDashboard, theme, onToggleTheme, soundEnabled,
  onToggleSound, lanIp, connMeta, telemetry, onRequestClearLogs }) {
  const groups = [
    ['profile','Hồ sơ cá nhân',UserRound], ['network','Mạng Wi-Fi',Wifi],
    ['appearance','Giao diện & âm báo',Moon],
    ...(session ? [['security','Bảo mật',ShieldCheck]] : []),
    ...(session?.role === 'admin' ? [['members','Quản lý tài khoản',Users]] : []),
    ['reports','Báo cáo & nhật ký',FileText], ['help','Hướng dẫn',CircleHelp]
  ];
  return <div className="settings-shell aura-page-enter">
    <nav aria-label="Nhóm cài đặt">
      {groups.map(([id,title,Icon]) => <button key={id} aria-pressed={id === section}
        onClick={() => setSection(id)}><Icon size={18} aria-hidden/>{title}</button>)}
      <small>Sora Home · Web 1.3.0 Preview</small>
    </nav>
    <div className="settings-content">
      <div hidden={section !== 'network'} className="settings-network">
      <NetworkManager
        session={session}
        online={telemetry.online}
        lastSeen={telemetry.lastUpdated}
        transport={networkTransport}
        onDashboard={onDashboard}
      />

      <details className="aura-card overflow-hidden group">
        <summary className="p-5 sm:p-6 cursor-pointer list-none flex items-center justify-between gap-3 select-none">
          <div className="flex items-center gap-3.5">
            <div
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--olive-green)'
              }}
              className="w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0"
            >
              <Wifi className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <p
                style={{ color: 'var(--text-primary)' }}
                className="text-[14px] font-semibold"
              >
                Thông tin kết nối nâng cao
              </p>
              <p style={{ color: 'var(--text-secondary)' }} className="text-[12px]">
                Địa chỉ truy cập nội bộ và kênh truyền dữ liệu kỹ thuật
              </p>
            </div>
          </div>
          <ChevronRight
            className="w-4 h-4 shrink-0 transition-transform duration-200 group-open:rotate-90"
            style={{ color: 'var(--text-secondary)' }}
            aria-hidden="true"
          />
        </summary>

        <div
          style={{ borderColor: 'var(--border-color)' }}
          className="px-5 pb-6 pt-4 border-t grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <div className="aura-subcard p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p style={{ color: 'var(--text-secondary)' }} className="text-[11px]">
                Địa chỉ mở trên điện thoại
              </p>
              <p
                translate="no"
                style={{ color: 'var(--text-primary)' }}
                className="text-[13.5px] font-semibold tabular-nums mt-1 truncate select-all"
              >
                {getWebAccessUrl(lanIp)}
              </p>
            </div>
            <Smartphone
              className="w-4 h-4 shrink-0"
              strokeWidth={1.75}
              style={{ color: 'var(--olive-green)' }}
              aria-hidden="true"
            />
          </div>

          <div className="aura-subcard p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p style={{ color: 'var(--text-secondary)' }} className="text-[11px]">
                Máy chủ dữ liệu
              </p>
              <p
                translate="no"
                style={{ color: 'var(--text-primary)' }}
                className="text-[13.5px] font-semibold tabular-nums mt-1 truncate select-all"
              >
                {connMeta.brokerHost}:{connMeta.brokerPort}
              </p>
            </div>
            <Server
              className="w-4 h-4 shrink-0"
              strokeWidth={1.75}
              style={{ color: 'var(--olive-green)' }}
              aria-hidden="true"
            />
          </div>

          <div className="aura-subcard p-4">
            <p style={{ color: 'var(--text-secondary)' }} className="text-[11px]">
              Kênh nhận dữ liệu
            </p>
            <p
              translate="no"
              style={{ color: 'var(--text-primary)' }}
              className="text-[12px] font-semibold tabular-nums mt-1 select-all"
            >
              {connMeta.telemetryTopic}
            </p>
          </div>

          <div className="aura-subcard p-4">
            <p style={{ color: 'var(--text-secondary)' }} className="text-[11px]">
              Kênh gửi lệnh
            </p>
            <p
              translate="no"
              style={{ color: 'var(--text-primary)' }}
              className="text-[12px] font-semibold tabular-nums mt-1 select-all"
            >
              {connMeta.commandTopic}
            </p>
          </div>
        </div>
      </details>
      </div>
      {section === 'help' && <section className="aura-card settings-help">
        <h2>Dùng Sora Home trên điện thoại</h2>
        <p>Trên iPhone, mở trang bằng Safari, chọn Chia sẻ rồi chọn Thêm vào Màn hình chính. Trên Android, mở menu Chrome và chọn Thêm vào màn hình chính hoặc Cài đặt ứng dụng.</p>
        <h3>Khi đổi nơi sử dụng</h3>
        <p>Thiết bị tự tìm những mạng đã lưu có bật tự động kết nối. Nếu mạng mới chưa được lưu, hãy đứng gần bộ điều khiển và làm theo hướng dẫn bên dưới.</p>
        <Recovery />
        <p>Để quản lý Wi-Fi từ xa, hãy cấp quyền cho chính trình duyệt bạn đang sử dụng trong mục Mạng Wi-Fi.</p>
      </section>}
      {section === 'appearance' && <PwaSettings user={accountName} busy={busy}/>}
      {section === 'profile' && <ProfilePhoto name={accountName || 'Sora Home'} value={avatar} save={saveAvatar}/>}
      {session && ['profile','security','members'].includes(section) && <AccountSettings key={section}
        role={session.role} section={section} signOut={signOut} emailRecoveryEnabled={emailRecoveryEnabled}/>}
      {section === 'appearance' && <section className="aura-card appearance">
        <div><Moon size={21}/><div><h2>Giao diện tối</h2><p>Đổi màu nền trên trình duyệt này.</p></div>
          <RoundSwitch label="Giao diện tối" checked={theme === 'dark'} onChange={onToggleTheme}/></div>
        <div><Volume2 size={21}/><div><h2>Âm báo trên trình duyệt</h2><p>Còi báo cháy tại nhà hoạt động độc lập.</p></div>
          <RoundSwitch label="Âm báo trên trình duyệt" checked={soundEnabled} onChange={onToggleSound}/></div>
      </section>}
      {section === 'reports' && (
      <section className="space-y-2.5">
        <p
          style={{ color: 'var(--text-secondary)' }}
          className="px-1 text-[12px] font-semibold tracking-wide"
        >
          Báo cáo &amp; Lịch sử hoạt động
        </p>

        <div className="aura-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p
              style={{ color: 'var(--text-primary)' }}
              className="text-[14px] font-semibold"
            >
              Báo cáo và nhật ký
            </p>
            <p style={{ color: 'var(--text-secondary)' }} className="text-[12.5px]">
              Tải dữ liệu cảm biến dưới dạng CSV hoặc xóa nhật ký sự kiện.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => downloadCsvReport().catch((error) => window.alert(error.message))}
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--bg-main)'
              }}
              className="px-4 py-2.5 min-h-[44px] aura-btn text-[12.5px] font-semibold flex items-center gap-2 hover:opacity-95"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />
              <span>Tải báo cáo (.CSV)</span>
            </button>

            <button
              type="button"
              onClick={onRequestClearLogs}
              style={{
                backgroundColor: 'var(--danger-soft)',
                color: 'var(--danger)'
              }}
              className="px-4 py-2.5 min-h-[44px] aura-btn text-[12.5px] font-semibold flex items-center gap-2 hover:opacity-90"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Đặt lại nhật ký</span>
            </button>
          </div>
        </div>
      </section>


      )}
    </div>
  </div>;
}
