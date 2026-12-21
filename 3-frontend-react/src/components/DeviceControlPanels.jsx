import React, { memo } from 'react';
import {
  Lock,
  Unlock,
  Droplets,
  RotateCcw,
  Bell,
  BellOff,
  Volume2,
  VolumeX
} from 'lucide-react';
import deviceLightingPhoto from '../assets/device-lighting.jpg';
import deviceBalconyPhoto from '../assets/device-balcony.jpg';
import deviceGardenPhoto from '../assets/device-garden.jpg';
import deviceSecurityPhoto from '../assets/device-security.jpg';

/**
 * Reusable Apple/Scandinavian SmartToggle Component
 */
export const SmartToggle = memo(function SmartToggle({
  checked,
  disabled = false,
  onChange,
  ariaLabel
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onChange}
      style={{
        backgroundColor: checked ? 'var(--olive-green)' : 'var(--soft-green)',
        borderColor: checked ? 'var(--olive-green)' : 'var(--border-color)'
      }}
      className="relative w-12 h-7 rounded-full border p-0.5 flex items-center transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:opacity-60 shrink-0"
    >
      <span
        style={{
          backgroundColor: '#FFFFFF',
          transform: checked ? 'translateX(20px)' : 'translateX(0px)'
        }}
        className="w-5 h-5 rounded-full shadow-md transition-transform duration-300 ease-out"
      />
    </button>
  );
});

// ============================================================================
// 1. 3D MATTE PENDANT LAMP CARD (CHIẾU SÁNG PHÒNG KHÁCH IO32 & PIR IO27)
// ============================================================================
export const LightingControlCard = memo(function LightingControlCard({
  telemetry,
  pendingCmd,
  onCommand
}) {
  const isLightOn = Boolean(telemetry.lightOn);
  const isPirLocked = Boolean(telemetry.pirLocked);
  const hasMotion = Boolean(telemetry.pir);
  const isLightBusy = pendingCmd === 'LIGHT:ON' || pendingCmd === 'LIGHT:OFF';
  const isPirBusy =
    pendingCmd === 'PIR_LOCK:LOCK' || pendingCmd === 'PIR_LOCK:UNLOCK';

  return (
    <article className="aura-card aura-card-interactive p-5 flex flex-col justify-between space-y-4">
      {/* Top Header + SmartToggle */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3
            style={{ color: 'var(--text-primary)' }}
            className="text-[15px] font-semibold leading-tight"
          >
            Chiếu sáng phòng khách
          </h3>
          <p style={{ color: 'var(--text-secondary)' }} className="text-[11px] mt-0.5">
            {isLightOn ? 'Đang bật sáng' : 'Đang tắt'}
          </p>
        </div>

        <SmartToggle
          checked={isLightOn}
          disabled={isLightBusy}
          ariaLabel={isLightOn ? 'Tắt đèn phòng khách' : 'Bật đèn phòng khách'}
          onChange={() =>
            onCommand(
              'LIGHT',
              isLightOn ? 'OFF' : 'ON',
              isLightOn
                ? 'Đã gửi lệnh tắt đèn phòng khách (khóa tạm PIR 5s)'
                : 'Đã gửi lệnh bật đèn phòng khách'
            )
          }
        />
      </div>

      {/* Editorial Scandinavian Living Room Lighting Photo */}
      <div className="relative overflow-hidden rounded-[16px] h-[138px] bg-[#252525]">
        <img
          src={deviceLightingPhoto}
          alt={
            isLightOn
              ? 'Phòng khách tối giản với đèn trần đang bật sáng ấm áp'
              : 'Phòng khách tối giản khi đèn đang tắt'
          }
          loading="lazy"
          className={`w-full h-full object-cover transition-all duration-500 ${
            isLightOn ? 'brightness-105 saturate-105' : 'brightness-90 saturate-75'
          }`}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isLightOn
              ? 'linear-gradient(180deg, rgba(242,193,102,0.16) 0%, rgba(28,36,27,0.34) 100%)'
              : 'linear-gradient(180deg, rgba(28,36,27,0.08) 0%, rgba(28,36,27,0.38) 100%)'
          }}
        />
        <span
          className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-medium backdrop-blur-md"
          style={{
            backgroundColor: isLightOn ? 'rgba(250, 252, 249, 0.88)' : 'rgba(28, 36, 27, 0.62)',
            color: isLightOn ? '#252525' : '#FFFFFF'
          }}
        >
          {isLightOn ? 'Đèn đang sáng' : 'Đèn đang tắt'}
        </span>
      </div>

      {/* Bottom PIR Sync & Quick Action Row */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span style={{ color: 'var(--text-secondary)' }}>
            {isPirLocked
              ? 'Cảm biến người: Đang khóa'
              : hasMotion
              ? 'Cảm biến người: Có người'
              : 'Cảm biến người: Tự động'}
          </span>
          <button
            type="button"
            disabled={isPirBusy}
            onClick={() =>
              onCommand(
                'PIR_LOCK',
                isPirLocked ? 'UNLOCK' : 'LOCK',
                isPirLocked
                  ? 'Đã mở khóa cảm biến chuyển động PIR'
                  : 'Đã khóa cảm biến PIR (Chế độ ngủ)'
              )
            }
            style={{
              backgroundColor: isPirLocked
                ? 'var(--warning-soft)'
                : 'var(--soft-green)',
              color: isPirLocked ? 'var(--warning)' : 'var(--olive-green)'
            }}
            className="px-2.5 py-1 rounded-[10px] font-semibold flex items-center gap-1 aura-btn"
          >
            {isPirLocked ? (
              <>
                <Unlock className="w-3 h-3" strokeWidth={1.8} aria-hidden="true" />
                <span>Mở PIR</span>
              </>
            ) : (
              <>
                <Lock className="w-3 h-3" strokeWidth={1.8} aria-hidden="true" />
                <span>Khóa PIR</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
});

// ============================================================================
// 2. 3D MATTE CLOTHESLINE CARD (GIÀN PHƠI QUẦN ÁO SERVO IO33 & MƯA IO23)
// ============================================================================
export const ClotheslineAnimation = memo(function ClotheslineAnimation({
  isRetracted,
  isRaining
}) {
  return (
    <div className="relative w-full h-full overflow-hidden rounded-[16px] bg-[#252525]">
      <img
        src={deviceBalconyPhoto}
        alt={
          isRetracted
            ? 'Ban công sáng với giàn phơi đã thu gọn dưới mái hiên'
            : 'Ban công đón nắng với giàn phơi đang đưa ra ngoài'
        }
        loading="lazy"
        className={`w-full h-full object-cover transition-all duration-500 ${
          isRaining ? 'brightness-90 saturate-75' : 'brightness-100'
        }`}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(28,36,27,0.06) 0%, rgba(28,36,27,0.38) 100%)'
        }}
      />
      <span
        className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-medium backdrop-blur-md"
        style={{
          backgroundColor: isRaining
            ? 'rgba(57, 68, 56, 0.84)'
            : 'rgba(250, 252, 249, 0.88)',
          color: isRaining ? '#FFFFFF' : '#252525'
        }}
      >
        {isRetracted ? 'Đã thu vào mái hiên' : 'Đang phơi ngoài nắng'}
      </span>
    </div>
  );
});

export const ClotheslineControlCard = memo(function ClotheslineControlCard({
  telemetry,
  pendingCmd,
  onCommand
}) {
  const angle = Number(telemetry.servoAngle) ?? 15;
  const isRetracted = angle > 90;
  const mode = telemetry.servoMode || 'AUTO';
  const isRaining = Boolean(telemetry.rain);

  const MODES = [
    {
      id: 'AUTO',
      label: 'Tự động',
      toast: 'Đã bật chế độ giàn phơi tự động theo mưa'
    },
    {
      id: 'OUT',
      label: 'Đưa ra 15°',
      toast: 'Đã điều khiển đưa giàn phơi ra ngoài (15°)'
    },
    {
      id: 'IN',
      label: 'Thu vào 165°',
      toast: 'Đã điều khiển thu giàn phơi vào mái hiên (165°)'
    }
  ];

  return (
    <article className="aura-card aura-card-interactive p-5 flex flex-col justify-between space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3
            style={{ color: 'var(--text-primary)' }}
            className="text-[15px] font-semibold leading-tight"
          >
            Giàn phơi quần áo
          </h3>
          <p style={{ color: 'var(--text-secondary)' }} className="text-[11px] mt-0.5">
            Góc {angle}° • {isRaining ? 'Phát hiện mưa' : 'Trời khô ráo'}
          </p>
        </div>

        <span
          style={{
            backgroundColor: 'var(--soft-green)',
            color: 'var(--olive-green)'
          }}
          className="px-2.5 py-1 rounded-full text-[11px] font-semibold tabular-nums"
        >
          {mode}
        </span>
      </div>

      {/* Editorial Sunny Balcony Photo Container */}
      <div className="relative overflow-hidden h-[138px]">
        <ClotheslineAnimation isRetracted={isRetracted} isRaining={isRaining} />
      </div>

      {/* Segmented Control: Auto / Out / In */}
      <div
        role="group"
        aria-label="Điều khiển chế độ giàn phơi"
        style={{ backgroundColor: 'var(--soft-green)' }}
        className="p-1 rounded-[13px] grid grid-cols-3 gap-1"
      >
        {MODES.map((m) => {
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              disabled={pendingCmd === `SERVO:${m.id}`}
              onClick={() => onCommand('SERVO', m.id, m.toast)}
              style={{
                backgroundColor: active ? 'var(--olive-green)' : 'transparent',
                color: active ? 'var(--bg-card)' : 'var(--text-primary)'
              }}
              className="py-1.5 px-2 rounded-[10px] text-[11px] font-semibold transition-colors"
            >
              {m.label}
            </button>
          );
        })}
      </div>
    </article>
  );
});

// ============================================================================
// 3. 3D MATTE BOTANICAL PLANTER & IRRIGATION CARD (MÁY BƠM IO26 & ĐẤT IO35)
// ============================================================================
export const IrrigationAnimation = memo(function IrrigationAnimation({
  isPumpOn,
  isPumpLocked
}) {
  return (
    <div className="relative w-full h-full overflow-hidden rounded-[16px] bg-[#252525]">
      <img
        src={deviceGardenPhoto}
        alt={
          isPumpOn
            ? 'Chậu cây xanh trong nắng sáng đang được tưới nước'
            : 'Chậu cây xanh tối giản trong ánh nắng tự nhiên'
        }
        loading="lazy"
        className={`w-full h-full object-cover transition-all duration-500 ${
          isPumpOn ? 'scale-[1.03] saturate-110' : 'scale-100'
        }`}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(28,36,27,0.06) 0%, rgba(28,36,27,0.38) 100%)'
        }}
      />
      <span
        className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-medium backdrop-blur-md"
        style={{
          backgroundColor: isPumpLocked
            ? 'rgba(200, 92, 92, 0.88)'
            : isPumpOn
            ? 'rgba(47, 62, 46, 0.88)'
            : 'rgba(250, 252, 249, 0.88)',
          color: isPumpLocked || isPumpOn ? '#FFFFFF' : '#252525'
        }}
      >
        {isPumpLocked
          ? 'Đang khóa bảo vệ'
          : isPumpOn
          ? 'Đang tưới nước...'
          : 'Sẵn sàng tưới'}
      </span>
    </div>
  );
});

export const GardenControlCard = memo(function GardenControlCard({
  telemetry,
  pendingCmd,
  onCommand
}) {
  const isPumpOn = Boolean(telemetry.pumpOn);
  const isPumpLocked = Boolean(telemetry.pumpLocked);
  const pumpCount = Number(telemetry.pumpCount) || 0;
  const hasSoil =
    telemetry.soil !== null &&
    telemetry.soil !== undefined &&
    Number.isFinite(Number(telemetry.soil));
  const soilText = hasSoil ? `${Number(telemetry.soil)}%` : 'Chờ dữ liệu';

  return (
    <article className="aura-card aura-card-interactive p-5 flex flex-col justify-between space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3
            style={{ color: 'var(--text-primary)' }}
            className="text-[15px] font-semibold leading-tight"
          >
            Máy bơm tưới tiêu
          </h3>
          <p style={{ color: 'var(--text-secondary)' }} className="text-[11px] mt-0.5">
            Đất {soilText} • Chu kỳ {pumpCount}/5 đợt
          </p>
        </div>

        <SmartToggle
          checked={isPumpOn}
          disabled={pendingCmd === 'PUMP:START' || pendingCmd === 'PUMP:STOP'}
          ariaLabel={isPumpOn ? 'Dừng máy bơm' : 'Kích hoạt tưới 2.5s'}
          onChange={() =>
            onCommand(
              'PUMP',
              isPumpOn ? 'STOP' : 'START',
              isPumpOn
                ? 'Đã gửi lệnh dừng máy bơm'
                : 'Đã kích hoạt máy bơm tưới ngay 1 đợt (2.5s)'
            )
          }
        />
      </div>

      {/* Editorial Botanical Garden Photo Container */}
      <div className="relative overflow-hidden h-[138px]">
        <IrrigationAnimation isPumpOn={isPumpOn} isPumpLocked={isPumpLocked} />
      </div>

      {/* Bottom Controls */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={pendingCmd === 'PUMP:START'}
          onClick={() =>
            onCommand(
              'PUMP',
              'START',
              'Đã kích hoạt máy bơm tưới ngay 1 đợt (2.5s)'
            )
          }
          style={{
            backgroundColor: 'var(--olive-green)',
            color: 'var(--bg-card)'
          }}
          className="py-2 px-3 rounded-[11px] text-[11px] font-semibold flex items-center justify-center gap-1.5 aura-btn"
        >
          <Droplets className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />
          <span>Tưới 2.5s</span>
        </button>

        <button
          type="button"
          disabled={pendingCmd === 'PUMP:UNLOCK'}
          onClick={() =>
            onCommand(
              'PUMP',
              'UNLOCK',
              'Đã mở khóa máy bơm và đặt lại bộ đếm 0/5'
            )
          }
          style={{
            backgroundColor: isPumpLocked
              ? 'var(--warning-soft)'
              : 'var(--soft-green)',
            color: isPumpLocked ? 'var(--warning)' : 'var(--olive-green)'
          }}
          className="py-2 px-3 rounded-[11px] text-[11px] font-semibold flex items-center justify-center gap-1.5 aura-btn"
        >
          <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>{isPumpLocked ? 'Mở khóa bơm' : 'Đặt lại 0/5'}</span>
        </button>
      </div>
    </article>
  );
});

// ============================================================================
// 4. 3D MATTE ARCHITECTURAL SECURITY SHIELD & HOME MODEL (IO34, IO19, IO14)
// ============================================================================
export const SecurityControlCard = memo(function SecurityControlCard({
  telemetry,
  pendingCmd,
  onCommand,
  soundEnabled,
  onToggleSound
}) {
  const isFire = Boolean(telemetry.fireAlert);
  const isAlarmLedOn = Boolean(telemetry.redLedOn);
  const isAlertActive = isFire || isAlarmLedOn;

  return (
    <article
      style={{
        borderColor: isFire ? 'var(--danger)' : 'var(--border-color)'
      }}
      className={`aura-card aura-card-interactive p-5 flex flex-col justify-between space-y-4 ${
        isFire ? 'aura-danger-pulse' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3
            style={{ color: 'var(--text-primary)' }}
            className="text-[15px] font-semibold leading-tight"
          >
            Hệ thống an ninh
          </h3>
          <p style={{ color: 'var(--text-secondary)' }} className="text-[11px] mt-0.5">
            {isFire
              ? 'Phát hiện nguy cơ cháy!'
              : isAlertActive
              ? 'Đang phát còi & đèn báo'
              : 'An toàn • Đang trực canh'}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          title="Bật/tắt âm báo cháy trên trình duyệt"
          style={{
            backgroundColor: soundEnabled
              ? 'var(--soft-green)'
              : 'var(--bg-elevated)',
            color: soundEnabled
              ? 'var(--olive-green)'
              : 'var(--text-secondary)'
          }}
          className="p-2 rounded-[11px] aura-btn"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <VolumeX className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Editorial Home Entryway & Security Photo */}
      <div className="relative overflow-hidden rounded-[16px] h-[138px] bg-[#252525]">
        <img
          src={deviceSecurityPhoto}
          alt={
            isFire
              ? 'Lối vào ngôi nhà đang ở trạng thái cảnh báo cháy khẩn cấp'
              : 'Lối vào ngôi nhà tối giản đang ở trạng thái an toàn'
          }
          loading="lazy"
          className="w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isAlertActive
              ? 'linear-gradient(180deg, rgba(200,92,92,0.22) 0%, rgba(160,45,45,0.52) 100%)'
              : 'linear-gradient(180deg, rgba(28,36,27,0.06) 0%, rgba(28,36,27,0.38) 100%)'
          }}
        />
        <span
          className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-medium backdrop-blur-md"
          style={{
            backgroundColor: isAlertActive
              ? 'rgba(200, 92, 92, 0.90)'
              : 'rgba(250, 252, 249, 0.88)',
            color: isAlertActive ? '#FFFFFF' : '#252525'
          }}
        >
          {isFire
            ? 'Cảnh báo cháy!'
            : isAlertActive
            ? 'Đang thử báo động'
            : 'Ngôi nhà an toàn'}
        </span>
      </div>

      {/* Bottom Alarm Test Controls */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={pendingCmd === 'ALARM_TEST:ON'}
          onClick={() =>
            onCommand(
              'ALARM_TEST',
              'ON',
              'Đã kích hoạt kiểm tra còi và 2 đèn đỏ trong 2 giây'
            )
          }
          style={{
            backgroundColor: 'var(--olive-green)',
            color: 'var(--bg-card)'
          }}
          className="py-2 px-2.5 rounded-[11px] text-[11px] font-semibold flex items-center justify-center gap-1.5 aura-btn"
        >
          <Bell className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />
          <span>Thử còi (2s)</span>
        </button>

        <button
          type="button"
          disabled={pendingCmd === 'ALARM_TEST:OFF'}
          onClick={() =>
            onCommand('ALARM_TEST', 'OFF', 'Đã tắt kiểm tra báo động')
          }
          style={{
            backgroundColor: 'var(--soft-green)',
            color: 'var(--olive-green)'
          }}
          className="py-2 px-2.5 rounded-[11px] text-[11px] font-semibold flex items-center justify-center gap-1.5 aura-btn"
        >
          <BellOff className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>Tắt còi</span>
        </button>
      </div>
    </article>
  );
});
