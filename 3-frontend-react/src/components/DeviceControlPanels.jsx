import { friendlyMessage } from '../utils/display';
import React, { useState } from 'react';
import { ArrowRight, WifiOff, CloudRain, Droplets, Flame, Lamp, Sprout, Thermometer, UserRound, Power, Square, BellRing, LoaderCircle } from 'lucide-react';
import room from '../assets/scandinavian-living-room.jpg';
import balcony from '../assets/device-balcony.jpg';
import garden from '../assets/device-garden.jpg';

import RoundSwitch from './RoundSwitch';
import './family.css';

const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const time = new Intl.DateTimeFormat('vi-VN', { hour:'2-digit', minute:'2-digit', day:'2-digit', month:'2-digit' });
const reading = (v, unit) => Number.isFinite(v) ? number.format(v) + unit : '—';

function Panel({ online, title, icon: Icon, image, status, control, children }) {
  return <article className="aura-card family-panel">
    <div className="family-photo">
      {image ? <img src={image} alt="" /> : <div className="fire-illustration" aria-hidden><Flame size={78} strokeWidth={1.4}/></div>}
      <span className="family-badge">
        {online ? <><i aria-hidden />{status}</> : <><WifiOff size={15} aria-hidden />Mất kết nối</>}
      </span>
    </div>
    <div className="family-body">
      <div className="family-line"><h2><Icon size={20} aria-hidden />{title}</h2>{control}</div>
      {children}
    </div>
  </article>;
}

import Confirm from './ConfirmAction';

function Light({ data, send, busy, pending }) {
  const [confirm, setConfirm] = useState(false);
  React.useEffect(() => { if (busy || !data.online) setConfirm(false); }, [busy, data.online]);
  return <Panel icon={Lamp} image={room} title="Đèn phòng khách" online={data.online}
    status={data.lightOn ? 'Đang bật' : 'Đang tắt'}
    control={<RoundSwitch label="Đèn phòng khách" checked={!!data.lightOn} disabled={busy}
      waiting={pending?.startsWith('LIGHT:')} onChange={() => send('LIGHT', data.lightOn ? 'OFF' : 'ON')} />}>
    <div className="family-line family-secondary">
      <span>Tự bật khi có chuyển động</span>
      <RoundSwitch small label="Tự bật khi có chuyển động" checked={!data.pirLocked} disabled={busy}
        waiting={pending?.startsWith('PIR_LOCK:')}
        onChange={() => data.pirLocked ? send('PIR_LOCK','UNLOCK') : setConfirm(true)} />
    </div>
    {!data.pirLocked && data.online && <p>Đèn giữ sáng đến khi bạn tắt.</p>}
    {confirm && !busy && !data.pirLocked && <Confirm text="Đèn sẽ tắt ngay và không tự bật khi có chuyển động."
      action="Tắt đèn và chế độ tự bật" cancel={() => setConfirm(false)}
      accept={() => { setConfirm(false); send('PIR_LOCK','LOCK'); }} />}
  </Panel>;
}

const modes = [['IN','Thu vào'],['AUTO','Tự động'],['OUT','Đưa ra']];
function Rack({ data, busy, send, pending }) {
  const [confirm, setConfirm] = useState(false);
  React.useEffect(() => { if (busy || !data.online) setConfirm(false); }, [busy, data.online]);
  return <Panel icon={CloudRain} image={balcony} title="Giàn phơi" online={data.online}
    status={data.servoAngle === 15 ? 'Đang ở ngoài' : data.servoAngle === 165 ? 'Đã thu vào' : 'Chưa rõ vị trí'}>
    <div className="rack-modes" role="group" aria-label="Chế độ giàn phơi">
      {modes.map(([mode, label]) => <button key={mode} aria-label={label}
        aria-pressed={data.online && data.servoMode === mode}
        disabled={busy || (data.online && data.servoMode === mode)} onClick={() => setConfirm(mode)}>
        {pending === 'SERVO:' + mode ? <LoaderCircle className="control-spin" size={18} aria-hidden /> : label}
      </button>)}
    </div>
    {confirm && !busy && data.online && data.servoMode !== confirm && <Confirm title="Di chuyển giàn phơi"
      text={confirm === 'OUT' && data.rain ? 'Trời đang mưa. Giàn sẽ ở ngoài đến khi bạn thu vào hoặc bật lại tự động.' : 'Giàn có thể di chuyển ngay. Hãy kiểm tra vùng chuyển động trước khi tiếp tục.'}
      action={confirm === 'OUT' && data.rain ? 'Vẫn đưa ra' : modes.find(([mode]) => mode === confirm)[1]}
      cancel={() => setConfirm(false)} accept={() => { setConfirm(false); send('SERVO',confirm); }} />}
  </Panel>;
}

function SoilGauge({ value, online }) {
  const valid = Number.isFinite(value) && value >= 0 && value <= 100;
  return <div className="soil-reading">
    <div className="soil-ring" role={valid ? 'meter' : undefined} aria-label={online ? 'Độ ẩm đất' : 'Độ ẩm đất lần cuối'}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={valid ? value : undefined}>
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r="26" />
        <circle className="soil-fill" cx="30" cy="30" r="26" pathLength="100" strokeDasharray={(valid ? value : 0) + ' 100'} />
      </svg>
      {valid ? Math.round(value) + '%' : '—'}
    </div>
    <span>{online ? 'Độ ẩm đất' : valid ? 'Độ ẩm đất lần cuối' : 'Chưa có số đo'}</span>
  </div>;
}

function ActionButton({ label, icon: Icon, stop, waiting, disabled, onClick }) {
  return <button className={'round-action' + (stop ? ' stop' : '')} aria-label={label} title={label}
    disabled={disabled} aria-busy={!!waiting} onClick={onClick}>
    {waiting ? <LoaderCircle className="control-spin" size={22} aria-hidden /> : <Icon size={22} aria-hidden />}
  </button>;
}

function Pump({ isAdmin, data, busy, send, compact, pending }) {
  const [confirm, setConfirm] = useState(false);
  React.useEffect(() => { if (busy || !data.online) setConfirm(false); }, [busy, data.online]);
  const { online, soil, pumpOn, pumpLocked, pumpCount, fireAlert } = data;
  const stop = pumpOn || pending === 'PUMP:START';
  const label = stop ? 'Dừng tưới' : 'Tưới 2,5 giây';
  return <Panel icon={Sprout} image={garden} title="Tưới cây" online={online}
    status={pumpOn ? 'Đang tưới' : pumpLocked ? 'Bơm đã khóa' : fireAlert ? 'Tạm dừng' : 'Bơm đang tắt'}
    control={<ActionButton label={label} icon={stop ? Square : Power} stop={stop}
      waiting={pending === 'PUMP:STOP' || pending === 'PUMP:UNLOCK'}
      disabled={stop ? pending === 'PUMP:STOP' : busy || pumpLocked}
      onClick={() => { if (stop) send('PUMP','STOP'); else setConfirm('start'); }} />}>
    {confirm === 'start' && !busy && !stop && !pumpLocked && online && <Confirm title="Bắt đầu tưới cây?"
      text="Máy bơm sẽ chạy trong 2,5 giây." action="Tưới ngay" cancel={() => setConfirm(false)}
      accept={() => { setConfirm(false); send('PUMP','START'); }}/>}
    <div className="family-line family-secondary">
      <SoilGauge value={soil} online={online} />
      {online && <span>{pumpLocked && !stop ? 'Đã khóa' : label}</span>}
    </div>
    {!isAdmin && online && pumpLocked && !stop && <p>Bơm đã khóa sau 5 lần tưới. Hãy liên hệ Admin để kiểm tra.</p>}
    {isAdmin && online && !stop && !fireAlert && (!compact || pumpLocked) && <details>
      <summary>{pumpLocked ? 'Mở khóa bơm' : 'Chi tiết tưới'} · {pumpCount ?? '—'}/5 lần</summary>
      <p>Bơm khóa sau 5 lần tưới. Hãy kiểm tra nguồn nước và máy bơm.</p>
      {confirm === true && !busy ? <Confirm text="Bộ đếm sẽ về 0. Bơm có thể tự tưới nếu đất khô."
        action="Đặt lại" cancel={() => setConfirm(false)}
        accept={() => { setConfirm(false); send('PUMP','UNLOCK'); }} />
        : <button disabled={busy} onClick={() => setConfirm(true)}>Đặt lại số lần tưới</button>}
    </details>}
  </Panel>;
}

function Alarm({ data, send, busy, testing, pending }) {
  const [confirm,setConfirm] = useState(false);
  React.useEffect(() => { if (busy || !data.online) setConfirm(false); }, [busy, data.online]);
  const stop = testing || pending === 'ALARM_TEST:ON';
  const label = stop ? 'Dừng thử còi' : 'Thử còi 2 giây';
  return <Panel icon={Flame} title="Cảnh báo cháy" online={data.online}
    status={data.fireAlert ? 'Có dấu hiệu cháy' : testing ? 'Đã yêu cầu thử còi' : 'Chưa phát hiện lửa'}
    control={!data.fireAlert && <ActionButton label={label} icon={stop ? Square : BellRing}
      stop={stop} waiting={pending === 'ALARM_TEST:OFF'} disabled={busy && !stop}
      onClick={() => { if (stop) send('ALARM_TEST','OFF'); else setConfirm(true); }} />}>
    {confirm && !busy && !stop && data.online && <Confirm title="Thử còi báo cháy?"
      text="Còi tại nhà sẽ phát âm thanh lớn trong 2 giây." action="Thử còi" cancel={() => setConfirm(false)}
      accept={() => { setConfirm(false); send('ALARM_TEST','ON'); }}/>}
    <p>{data.fireAlert ? 'Đã nhận cảnh báo từ cảm biến lửa' : label + ' tại nhà'}</p>
  </Panel>;
}

function Trend({ history, metric }) {
  const series = history.slice(-24).map(point => point[metric]).filter(Number.isFinite);
  if (series.length < 2) return null;
  const low = Math.min(...series);
  const span = Math.max(...series) - low;
  const points = series.map((v,i) => [2 + 116*i/(series.length-1), span ? 33 - 28*(v-low)/span : 19].join(',')).join(' ');
  return <svg className={'family-trend ' + metric} viewBox="0 0 120 38" aria-hidden="true">
    <polygon points={'2,38 ' + points + ' 118,38'} fill="currentColor" opacity=".10" />
    <polyline points={points} stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" fill="none" />
  </svg>;
}

function Activity({ logs, onSelect, title, filter }) {
  return <section className="aura-card family-activity">
    <div className="family-line"><h2>{title}</h2>
      <button onClick={() => onSelect('analytics',filter)}>Xem lịch sử <ArrowRight size={16} aria-hidden /></button>
    </div>
    {logs.length ? <ul>{logs.map((log,i) => <li key={log.id ?? i}>
      <span>{friendlyMessage(log.message)}</span><time>{Number.isFinite(Date.parse(log.timestamp)) ? time.format(new Date(log.timestamp)) : '—'}</time>
    </li>)}</ul> : <p>Chưa có hoạt động nào.</p>}
  </section>;
}

export default function HomePanels({ isAdmin, page, data, send, pending, history, logs, onSelect, testing }) {
  const home = page === 'overview';
  const equipment = page === 'devices';
  const yard = page === 'garden';
  const safety = page === 'security';
  const props = { isAdmin, data, send, busy: Boolean(pending || data.fireAlert), compact: home, pending };
  const events = logs.filter(l => home || (safety && l.source === "BAO_VE_BOM") || (yard ? ['TUOI_CAY','GIAN_PHOI'] : safety ? ['BAO_CHAY','KET_NOI','NETWORK','MQTT','BAO_VE_BOM'] : ['DEN','PIR','GIAN_PHOI','TUOI_CAY','DIEU_KHIEN']).includes(l.category));
  const values = [
    [Thermometer, 'Nhiệt độ phòng', reading(data.temp,'°C')],
    [Droplets, 'Độ ẩm không khí', reading(data.hum,'%')],
    [CloudRain, 'Mưa', data.rain == null ? '—' : data.rain ? 'Có mưa' : 'Không mưa'],
    [UserRound, 'Chuyển động', data.pir == null ? '—' : data.pir ? 'Có chuyển động' : 'Chưa phát hiện']
  ];
  return <div className="family aura-page-enter">
    <fieldset key={String(data.online)} disabled={!data.online}
      className={'family-grid ' + (home ? 'family-home' : '')} aria-label="Điều khiển">
      {(home || equipment) && <Light {...props} />}
      {yard && <Pump {...props} />}
      {!safety && <Rack {...props} />}
      {(home || equipment) && <Pump {...props} />}
      {(safety || equipment) && <Alarm {...props} testing={data.online && testing} />}
      {safety && <article className="aura-card family-body safety-status">
        <h2><BellRing size={20} aria-hidden/>Tình trạng thiết bị</h2>
        <strong>{data.online ? 'Đã kết nối' : 'Mất kết nối'}</strong>
        <p>{data.online ? 'Đang nhận dữ liệu từ bộ điều khiển.' : 'Chưa thể xác nhận tình trạng hiện tại. Hãy kiểm tra nguồn điện và Wi-Fi.'}</p>
        <p>{data.online && data.pumpLocked ? 'Bơm đã khóa. Kiểm tra nguồn nước và máy bơm.' : ''}</p>
      </article>}
    </fieldset>
    {(home || equipment) && <section aria-label={data.online ? 'Trong nhà' : 'Lần đo gần nhất'} className="family-readings">
      {values.filter((_,i) => home || i===3).map(([Icon, name, value],i) =>
        <div className="aura-card" key={name}><h2><Icon size={18} aria-hidden />{name}</h2>
          <strong>{!data.online && (!data.lastUpdated || i>=2 || equipment) ? 'Chưa rõ' : value}</strong>
          {home && i < 2 && <Trend history={history} metric={i === 0 ? 'temp' : 'hum'} />}
          {!data.online && data.lastUpdated && home && i < 2 && <p>Lần đo gần nhất</p>}
        </div>)}
    </section>}
    <Activity logs={events.slice(0,home ? 3 : 6)} onSelect={onSelect}
      filter={yard ? 'GARDEN' : safety ? 'SAFETY' : equipment ? 'DEVICES' : 'ALL'}
      title={yard ? 'Tưới cây và giàn phơi' : safety ? 'Cảnh báo và sự cố' : 'Hoạt động gần đây'} />
  </div>;
}
