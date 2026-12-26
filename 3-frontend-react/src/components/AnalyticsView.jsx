import React, { useEffect, useState, useMemo, memo } from 'react';
import { Thermometer, Droplets, Sprout, ShieldCheck, Download, RefreshCw, Search } from 'lucide-react';
import { downloadCsvReport, fetchReport } from '../services/apiClient';
import { getEventLogId } from '../utils/eventLogs';
import { average, dayBefore, reportTime, searchText, vietnamDay } from '../utils/report';
import './audit-log.css';

const number = value => value == null ? '—' : value.toLocaleString('vi-VN',{maximumFractionDigits:1});
const MinimalAreaChart = memo(function MinimalAreaChart({
  title,
  mode,
  unit,
  data,
  dataKey,
  strokeColor,
  gradientId,
  minDomain = 0,
  maxDomain = 100,
  thresholds = []
}) {
  const [hoverIndex, setHoverIndex] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="aura-card p-5 flex flex-col justify-between h-[260px]">
        <div>
          <h3 style={{ color: 'var(--text-primary)' }} className="text-[15px] font-semibold">
            {title}
          </h3>

        </div>
        <div
          style={{ color: 'var(--text-secondary)' }}
          className="flex-1 flex items-center justify-center text-[13px]"
        >
          Chưa có số liệu trong khoảng này.
        </div>
      </div>
    );
  }

  const width = 400;
  const height = 160;
  const padX = 36;
  const padY = 18;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;
  const range = Math.max(1, maxDomain - minDomain);

  const points = data.map((item, idx) => {
    const rawVal = Number(item[dataKey]) || 0;
    const clamped = Math.min(maxDomain, Math.max(minDomain, rawVal));
    const x =
      data.length === 1
        ? width / 2
        : padX + (idx / (data.length - 1)) * usableW;
    const y = padY + usableH - ((clamped - minDomain) / range) * usableH;
    return {
      x,
      y,
      value: rawVal,
      time: reportTime(item.timestamp,mode)
    };
  });

  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${points[0].x.toFixed(1)},${height - padY} ${polyline} ${points[
    points.length - 1
  ].x.toFixed(1)},${height - padY}`;

  const activePoint =
    hoverIndex !== null && points[hoverIndex]
      ? points[hoverIndex]
      : points[points.length - 1];

  return (
    <div className="aura-card p-5 flex flex-col justify-between space-y-4 report-chart">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 style={{ color: 'var(--text-primary)' }} className="text-[15px] font-semibold">
            {title}
          </h3>

        </div>

        {activePoint ? (
          <div
            style={{ backgroundColor: 'var(--bg-elevated)' }}
            className="px-3 py-1.5 rounded-[10px] text-right shrink-0"
          >
            <p
              style={{ color: 'var(--text-primary)' }}
              className="text-[14px] font-semibold tabular-nums leading-tight"
            >
              { number(activePoint.value) }
              {unit === '°C' ? ' °C' : unit}
            </p>
            <p
              style={{ color: 'var(--text-secondary)' }}
              className="text-[10px] tabular-nums"
            >
              {activePoint.time}
            </p>
          </div>
        ) : null}
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-40 overflow-visible"
          role="img"
          aria-label={title}
          onMouseLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.24" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Rules */}
          {[0, 0.5, 1].map((ratio, idx) => {
            const y = padY + usableH * ratio;
            const labelVal = Math.round(maxDomain - ratio * range);
            return (
              <g key={idx}>
                <line
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="currentColor"
                  strokeWidth="1"
                  style={{ color: 'var(--border-color)' }}
                />
                <text
                  x={padX - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="14"
                  fill="currentColor"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {labelVal}
                </text>
              </g>
            );
          })}

          {/* Optional Reference Threshold Lines */}
          {thresholds.map((th, idx) => {
            const yTh =
              padY + usableH - ((th.value - minDomain) / range) * usableH;
            return (
              <g key={idx}>
                <line
                  x1={padX}
                  y1={yTh}
                  x2={width - padX}
                  y2={yTh}
                  stroke={th.color}
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
              </g>
            );
          })}

          {/* Area & Line */}
          <polygon points={area} fill={`url(#${gradientId})`} />
          <polyline
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />

          {/* Interactive Data Points */}
          {points.map((pt, idx) => {
            const isHovered = hoverIndex === idx;
            return (
              <g key={idx}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered || points.length === 1 ? '5' : points.length>50 ? '1.5' : '3'}
                  fill={strokeColor}
                  stroke="var(--bg-card)"
                  strokeWidth="1.5"
                />
                <rect
                  x={pt.x - usableW / (points.length * 2)}
                  y={0}
                  width={usableW / points.length}
                  height={height}
                  fill="transparent"
                  className="cursor-pointer"
                  onPointerDown={() => setHoverIndex(idx)}
                  onMouseEnter={() => setHoverIndex(idx)}
                />
              </g>
            );
          })}
        </svg>

        {thresholds.length>0 && <div className="flex flex-wrap gap-3 justify-center text-xs">
          {thresholds.map(th=><span key={th.value}><b style={{color:th.color}} aria-hidden>━ </b>{th.label}</span>)}
        </div>}
        {/* Bottom Time Axis */}
        <div
          style={{ color: 'var(--text-muted)' }}
          className="flex items-center justify-between text-[11px] tabular-nums px-2 pt-1"
        >
          <span>{points[0]?.time}</span>
          {points.length > 2 && mode !== "both" ? (
            <span>{points[Math.floor(points.length / 2)]?.time}</span>
          ) : null}
          {points.length > 1 && <span>{points[points.length - 1]?.time}</span>}
        </div>
      </div>
    </div>
  );
});

const LOG_FILTER_TABS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'BAO_CHAY', label: 'Báo cháy' },
  { id: 'TUOI_CAY', label: 'Tưới cây' },
  { id: 'GIAN_PHOI', label: 'Giàn phơi' },
  { id: 'PIR', label: 'Chuyển động' },
  { id: 'DEN', label: 'Đèn phòng khách' },
  { id: 'DIEU_KHIEN', label: 'Điều khiển từ xa' }
];

const periods = [[1,'Hôm nay'],[7,'7 ngày'],[30,'30 ngày'],[0,'Tùy chọn']];
const empty = [];

function Metric({icon: Icon,title,value,children}) {
  return <div className="aura-card report-metric">
    <h3><Icon size={18} aria-hidden/>{title}</h3>
    <strong>{value}</strong>
    <div>{children}</div>
  </div>;
}

const AnalyticsView = memo(function AnalyticsView({latestEvent}) {
  const [today,setToday] = useState(vietnamDay);
  const [period,setPeriod] = useState(1);
  const [start,setStart] = useState(today);
  const [end,setEnd] = useState(today);
  const [report,setReport] = useState(null);
  const [refresh,reload] = useState(0);
  const [error,setError] = useState('');
  const [exporting,setExporting] = useState(false);
  const [logFilter,setLogFilter] = useState('ALL');
  const [searchKeyword,setSearchKeyword] = useState('');
  const [hidden,setHidden] = useState(false);
  const [limit,setLimit] = useState(50);
  const from = period ? dayBefore(today,period-1) : start;
  const to = period ? today : end;
  const days = 1 + (Date.parse(to)-Date.parse(from))/86400000;
  const valid = days >= 1 && days <= 31 && to <= today && from >= '2000-01-01' && from.length === 10 && to.length === 10;
  const mode = days === 1 ? 'hour' : days <= 7 ? 'both' : 'day';
  const onRefresh = () => reload(v=>v+1);
  useEffect(()=>{
    const timer=setInterval(()=>{
      setToday(vietnamDay());
      if (!document.hidden && to===vietnamDay()) reload(v=>v+1);
    },60000);
    return ()=>clearInterval(timer);
  },[to]);
  useEffect(()=>{
    if (!valid) return;
    const controller=new AbortController();
    setError('');
    fetchReport(from,to,controller.signal).then(data=>{
      if (!controller.signal.aborted) setReport({...data,from,to});
    }).catch(()=>{if (!controller.signal.aborted) setError('Chưa tải được báo cáo. Vui lòng thử lại.')});
    return ()=>controller.abort();
  },[from,to,valid,refresh,latestEvent]);
  const current = report?.from === from && report?.to === to && valid;
  const visibleHistory = report?.history || empty;
  const logs = report?.logs || empty;
  const counts = report?.counts || {};
  const filteredLogs = useMemo(()=>{
    const query=searchText(searchKeyword);
    return logs.filter(item=>(logFilter==='ALL'||logFilter===item.category) &&
      searchText([item.group,item.source,item.message].join(' ')).includes(query));
  },[logs,logFilter,searchKeyword]);
  async function download() {
    setExporting(true);
    try { await downloadCsvReport({from,to}); }
    catch { setError('Không tải được tệp báo cáo. Vui lòng thử lại.'); }
    finally { setExporting(false); }
  }
  const last = visibleHistory.at(-1)?.latest;
  const recent = logs.slice(0,5);
  return (
    <div className="report-page space-y-5">
      <div className="report-tools">
        <div className="report-period" role="group" aria-label="Thời gian báo cáo">
          {periods.map(([key,label])=><button key={key} aria-pressed={period===key}
            onClick={()=>setPeriod(key)}>{label}</button>)}
        </div>
        <button className="report-button" disabled={!current||exporting} onClick={download}>
          <Download size={17} aria-hidden/>{exporting?'Đang tải…':'Tải báo cáo'}
        </button>
      </div>
      {!period && <div className="report-dates">
        <label>Từ ngày<input type="date" min="2000-01-01" max={today} value={start} onChange={e=>setStart(e.target.value)}/></label>
        <label>Đến ngày<input type="date" min={start} max={today} value={end} onChange={e=>setEnd(e.target.value)}/></label>
      </div>}
      {!valid ? <p role="alert">Chọn từ 1 đến 31 ngày, đến hết hôm nay.</p> :
        error ? <p role="alert">{error} <button className="report-link" onClick={onRefresh}>Thử lại</button></p> :
        !current && <p role="status">Đang tải báo cáo…</p>}
      {current && <>
      <div className="report-heading">
        <h2>Tổng quan</h2>
        <p>{from.split('-').reverse().join('/')}{to!==from && ' – '+to.split('-').reverse().join('/')} · Giờ Việt Nam
          {last && ' · Lần đo cuối '+reportTime(last,days===1?'hour':'both')}</p>
      </div>
      <div className="report-metrics">
        <Metric icon={Thermometer} title="Nhiệt độ phòng" value={last ? <>{number(average(visibleHistory,'temp'))} °C<small>Trung bình</small></> : '—'}>
          {last ? 'Từ '+number(Math.min(...visibleHistory.map(p=>p.low)))+' đến '+number(Math.max(...visibleHistory.map(p=>p.high)))+'\u00a0°C' : 'Chưa có số liệu'}
        </Metric>
        <Metric icon={Droplets} title="Độ ẩm không khí" value={last ? <>{number(average(visibleHistory,'hum'))}%<small>Trung bình</small></> : '—'}>
          {last ? 'Độ ẩm đất '+number(average(visibleHistory,'soil'))+'%' : 'Chưa có số liệu'}
        </Metric>
        <Metric icon={Sprout} title="Tưới cây" value={(counts.pumps||0)+' lần'}>
          Ước tính {number((counts.pumps||0)*65)} ml nước
        </Metric>
        <Metric icon={ShieldCheck} title="Chuyển động" value={(counts.motion||0)+' lần'}>
          <span>Mưa {counts.rain||0} lần</span> <span>Báo cháy {counts.fire||0} lần</span>
        </Metric>
      </div>
      <div className="report-heading"><h2>Biểu đồ</h2><p>Trung bình theo {days===1?'15 phút':days<=7?'giờ':'ngày'} · Chỉ hiển thị khoảng có dữ liệu</p></div>
      {/* 3 Time-Series Charts (Temperature, Air Humidity, Soil Moisture) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <MinimalAreaChart
          title="Nhiệt độ phòng"
          mode={mode}
          unit="°C"
          data={visibleHistory}
          dataKey="temp"
          strokeColor="var(--accent)"
          gradientId="tempChartGrad"
          minDomain={Math.min(15,...visibleHistory.map(p=>Math.floor(p.temp)))}
          maxDomain={Math.max(45,...visibleHistory.map(p=>Math.ceil(p.temp)))}
        />

        <MinimalAreaChart
          title="Độ ẩm không khí"
          mode={mode}
          unit="%"
          data={visibleHistory}
          dataKey="hum"
          strokeColor="#28734B"
          gradientId="humChartGrad"
          minDomain={0}
          maxDomain={100}
        />

        <MinimalAreaChart
          title="Độ ẩm đất"
          mode={mode}
          unit="%"
          data={visibleHistory}
          dataKey="soil"
          strokeColor="#0D4D41"
          gradientId="soilChartGrad"
          minDomain={0}
          maxDomain={100}
          thresholds={[
            { value: 30, label: 'Mốc tưới 30%', color: '#B42332' },
            { value: 40, label: 'Đủ ẩm 40%', color: '#28734B' }
          ]}
        />
      </div>
      <section className="aura-card p-5 report-recent">
        <h2>Hoạt động gần đây</h2>
        {!recent.length && <p>Chưa có hoạt động trong khoảng này.</p>}
        {recent.map(item=><div key={item.id}><span>{item.message}</span><time>{reportTime(item.timestamp)}</time></div>)}
      </section>
      {counts.total>logs.length && <p>Nhật ký và tệp tải về hiển thị {logs.length} hoạt động gần nhất trong {counts.total} hoạt động.</p>}
      {/* The same event data is laid out as a compact list on phones. */}
      <div className="audit-log aura-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3
              style={{ color: 'var(--text-primary)' }}
              className="text-[16px] font-semibold"
            >
              Nhật ký hoạt động
            </h3>
            <p style={{ color: 'var(--text-secondary)' }} className="text-[12px]">
              {filteredLogs.length} sự kiện
            </p>
          </div>

          <div className="audit-actions flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)'
              }}
              className="px-3 py-2 rounded-[10px] text-[12px] font-medium flex items-center gap-1.5 transition-opacity hover:opacity-90"
            >
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Làm mới</span>
            </button>

            <button type="button" className="report-link" onClick={()=>setHidden(!hidden)}>
              {hidden ? 'Hiện nhật ký' : 'Ẩn nhật ký'}
            </button>
          </div>
        </div>
        {hidden ? <p>Nhật ký chỉ ẩn trên màn hình này. Dữ liệu vẫn được lưu.</p> : <>
        {/* Category Filter Pills & Search Input */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="audit-select">
            <span className="sr-only">Danh mục sự kiện</span>
            <select value={logFilter} onChange={e => setLogFilter(e.target.value)}>
              {LOG_FILTER_TABS.map(tab => <option key={tab.id} value={tab.id}>{tab.id === 'ALL' ? 'Tất cả hoạt động' : tab.label}</option>)}
            </select>
          </label>
          <div className="audit-tabs flex flex-wrap items-center gap-1.5">
            {LOG_FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                aria-pressed={logFilter === tab.id}
                type="button"
                onClick={() => setLogFilter(tab.id)}
                style={{
                  backgroundColor:
                    logFilter === tab.id ? 'var(--text-primary)' : 'var(--bg-elevated)',
                  color:
                    logFilter === tab.id ? 'var(--bg-card)' : 'var(--text-secondary)'
                }}
                className="px-3 py-1.5 rounded-[8px] text-[12px] font-medium transition-colors"
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <label htmlFor="audit-search-input" className="sr-only">
              Tìm kiếm sự kiện
            </label>
            <Search
              className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
              style={{ color: 'var(--text-secondary)' }}
              aria-hidden="true"
            />
            <input
              id="audit-search-input"
              name="auditSearch"
              type="search"
              autoComplete="off"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="Tìm hoạt động hoặc thiết bị…"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)'
              }}
              className="w-full pl-8 pr-3 py-1.5 rounded-[10px] border text-[12px] focus:outline-none focus:ring-2 focus:ring-[#C5B56B]"
            />
          </div>
        </div>

        {/* Table */}
        <div
          style={{ borderColor: 'var(--border-color)' }}
          className="audit-scroll overflow-x-auto max-h-96 overflow-y-auto rounded-[12px] border"
        >
          <table aria-label="Nhật ký sự kiện" className="w-full text-left text-[12px]">
            <thead
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
                borderColor: 'var(--border-color)'
              }}
              className="sticky top-0 border-b"
            >
              <tr>
                <th className="py-3 px-4 font-medium">Thời gian</th>
                <th className="py-3 px-4 font-medium">Nhóm</th>
                <th className="py-3 px-4 font-medium">Nguồn</th>
                <th className="py-3 px-4 font-medium">Hoạt động</th>
              </tr>
            </thead>
            <tbody
              style={{ borderColor: 'var(--border-color)' }}
              className="divide-y"
            >
              {filteredLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    style={{ color: 'var(--text-secondary)' }}
                    className="py-8 text-center"
                  >
                    Không tìm thấy sự kiện phù hợp.
                  </td>
                </tr>
              ) : (
                filteredLogs.slice(0,limit).map((item, idx) => (
                  <tr
                    key={getEventLogId(item) ?? idx}
                    style={{ borderColor: 'var(--border-color)' }}
                    className="hover:bg-black/[0.015] dark:hover:bg-white/[0.015] transition-colors"
                  >
                    <td
                      style={{ color: 'var(--text-secondary)' }}
                      className="py-2.5 px-4 tabular-nums"
                    >
                      {reportTime(item.timestamp)}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span
                        style={{
                          backgroundColor:
                            item.category === 'BAO_CHAY'
                              ? 'var(--danger-soft)'
                              : item.category === 'TUOI_CAY'
                              ? 'var(--success-soft)'
                              : 'var(--bg-elevated)',
                          color:
                            item.category === 'BAO_CHAY'
                              ? 'var(--danger)'
                              : item.category === 'TUOI_CAY'
                              ? 'var(--success)'
                              : 'var(--text-primary)'
                        }}
                        className="px-2 py-0.5 rounded-[6px] text-[11px] font-medium"
                      >
                        {item.group}
                      </span>
                    </td>
                    <td
                      style={{ color: 'var(--text-secondary)' }}
                      className={item.group === item.source ? 'audit-repeat py-2.5 px-4' : 'py-2.5 px-4'}
                    >
                      <span className="audit-source-label">Nguồn · </span>{item.source}
                    </td>
                    <td
                      style={{ color: 'var(--text-primary)' }}
                      className="py-2.5 px-4"
                    >
                      {item.message}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {filteredLogs.length>limit && <button className="report-link" onClick={()=>setLimit(limit+50)}>Xem thêm hoạt động</button>}
        </>}
      </div>
      </>}
    </div>
  );
});

export default AnalyticsView;
