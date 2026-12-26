import { fireStatus, acceptPacket, liveWindow } from './fireStatus.mjs';
import AccountLogin from './components/AccountLogin';
import { readPreference, savePreference } from './utils/display';
import './components/shell.css';
import { accountRequest } from './services/accounts';
import LoginScreen from './components/LoginScreen';
import React, { useEffect, useState, useRef } from 'react';
import {
  HUB_EVENTS,
  createHubConnection,
  fetchServerRootInfo,
  fetchDeviceStatus,
  fetchConnectionInfo,
  sendDeviceCommand,
  fetchAnalyticsSummary,
  fetchSensorHistory,
  fetchEventLogs,
  clearEventLogs,
  login,
  setAccessToken,
} from './services/apiClient';
import {
  dedupeEventLogs,
  mergeEventLogs,
  upsertEventLog
} from './utils/eventLogs';
import { nextFireDismissed, shouldShowFireAlert } from './utils/fireAlert';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import HomePanels from './components/DeviceControlPanels';
import { confirmed, feedback } from './utils/commandFeedback';
import AnalyticsView from './components/AnalyticsView';
import SettingsView from './components/SettingsView';
import {
  ShieldAlert,
  Volume2,
  VolumeX,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

// Phát tiếng còi cảnh báo cháy qua Web Audio API
function playBrowserAlarmBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(860, ctx.currentTime);
    osc.frequency.setValueAtTime(640, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.07, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.28);
    setTimeout(() => ctx.close().catch(() => {}), 350);
  } catch {
    // Trình duyệt chưa tương tác âm thanh
  }
}

import { disablePush } from './services/pwa'
export default function App({ networkTransport = null, PreviewPanel }) {
  const [authRequired, setAuthRequired] = useState(null);
  const [accessToken, updateAccessToken] = useState('');
  const [accountName, setAccountName] = useState('');
  const [emailRecoveryEnabled, setEmailRecoveryEnabled] = useState(true);
  const [accounts,setAccounts] = useState(false);
  const [session,setSession] = useState(null);
  const renew = useRef(null);
  function accept(result) {
    if (!result.accessToken || !['admin','user'].includes(result.role)) return;
    setSession(result);
    setAccountName(result.username);
    setAccessToken(result.accessToken);
    updateAccessToken(result.accessToken);
  }
  function signOut() {
    setAccessToken('');
    window.location.reload();
  }
  const [attempt, setAttempt] = useState(0);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    let active = true;
    const timeout = setTimeout(() => { if (active) setAuthRequired('error'); }, 12000);
    fetchServerRootInfo().then(async (root) => {
      clearTimeout(timeout);
      if (!active) return;
      setEmailRecoveryEnabled(root?.emailRecoveryEnabled !== false);
      if(root?.accountAccess===true) {
        setAccounts(true);
        try {
          renew.current ??= accountRequest('auth/refresh', {});
          const restored = await renew.current;
          if(active) accept(restored);
        } catch { /* No remembered session */ }
        if (!active) return;
      }
      setAuthRequired(typeof root?.authRequired === 'boolean' ? root.authRequired : 'error');
    });
    const unauthorized = () => {
      if (renew.current) return signOut();
      setAccessToken('');
      setAccountName('');
      updateAccessToken('');
      setAuthRequired(true);
    };
    window.addEventListener('smarthome:unauthorized', unauthorized);
    return () => { active = false; clearTimeout(timeout); window.removeEventListener('smarthome:unauthorized', unauthorized); };
  }, [attempt]);

  useEffect(() => {
    if (!session) return;
    let live=true;
    const verify=async()=>{
      if(document.hidden)return;
      try{ await accountRequest('auth/me'); }
      catch(e){if(live&&e.status===401)signOut();}
    };
    const timer=setTimeout(async()=>{
      try{const next=await accountRequest('auth/refresh',{}); if(live)accept(next);}
      catch{if(live)signOut();}
    },Math.max(0,Date.parse(session.expiresAt)-Date.now()-15000));
    window.addEventListener('online',verify);
    document.addEventListener('visibilitychange',verify);
    return ()=>{live=false;clearTimeout(timer);window.removeEventListener('online',verify);document.removeEventListener('visibilitychange',verify)};
  },[session]);

  async function handleLogin(event) {
    event.preventDefault();
    if (loggingIn) return;
    const data = new FormData(event.currentTarget);
    const username = data.get('username').trim();
    setLoggingIn(true);
    setLoginError('');
    try {
      const result = await login(username, data.get('password'));
      setAccessToken(result.accessToken);
      updateAccessToken(result.accessToken);
      setAccountName(username);
    } catch (error) {
      setLoginError(error.message);
    } finally {
      setLoggingIn(false);
    }
  }
  // Quản lý Light / Dark Mode lưu trong localStorage (mặc định Warm Beige)
  const [theme, setTheme] = useState(() => {
    try {
      const saved = window.localStorage.getItem('smarthome_theme_beige');
      return saved === 'dark' || saved === 'light' ? saved : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#060606' : '#F8F7F4');
    }
    try {
      window.localStorage.setItem('smarthome_theme_beige', theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  const [activeNav, setActiveNav] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hubStatus, setHubStatus] = useState('connecting');

  const [lanIp, setLanIp] = useState('192.168.1.119');
  const [connMeta, setConnMeta] = useState({
    brokerConnected: false,
    brokerHost: 'broker.emqx.io',
    brokerPort: 1883,
    telemetryTopic: 'smarthome/khoa2026/telemetry',
    commandTopic: 'smarthome/khoa2026/command',
    lastPacketReceived: null
  });

  const [firstLoad, setFirstLoad] = useState(true);
  const [packet, setTelemetry] = useState({
    temp: null,
    hum: null,
    soil: null,
    flame: null,
    fireAlert: false,
    pir: false,
    pirLocked: false,
    rain: false,
    servoAngle: 15,
    servoMode: 'AUTO',
    lightOn: false,
    redLedOn: false,
    pumpOn: false,
    pumpLocked: false,
    pumpCount: 0,
    online: false,
    lastUpdated: null
  });

  const [summary, setSummary] = useState({
    maxTemp: 0,
    minTemp: 0,
    avgTemp: 0,
    avgHum: 0,
    avgSoil: 0,
    totalPumpRuns: 0,
    estimatedWaterMl: 0,
    totalPirDetections: 0,
    totalRainEvents: 0,
    totalFireAlerts: 0
  });

  const [history, setHistory] = useState([]);
  const [logs, setLogs] = useState([]);

  const telemetry = fireStatus(packet);
  useEffect(() => {
    if (!packet.online) return;
    const remaining = Date.parse(packet.lastUpdated) + liveWindow - Date.now();
    if (!(remaining > 0 && remaining <= liveWindow * 2)) return;
    const timer = setTimeout(() => {
      setTelemetry(current => current === packet ? { ...current, online: false } : current);
    }, remaining);
    return () => clearTimeout(timer);
  }, [packet]);
  const [fireDismissed, setFireDismissed] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [pendingCmd, setPendingCmd] = useState(null);
  const [toast, setToast] = useState(null);
  const [section, setSection] = useState('network');
  const preferenceKey = 'sora.user.' + encodeURIComponent(accountName || '') + '.' + (session?.role || 'local');
  const [photo, setPhoto] = useState(null);
  useEffect(() => {
    setPhoto({ key:preferenceKey, value:readPreference(preferenceKey + '.photo',0) });
  },[preferenceKey]);
  const avatar = photo?.key === preferenceKey ? photo.value : 0;
  function saveAvatar(value) {
    if (!savePreference(preferenceKey + '.photo',value)) return false;
    setPhoto({key:preferenceKey,value});
    return true;
  }
  async function logout() {
    if (!window.confirm('Đăng xuất khỏi Sora Home trên trình duyệt này?')) return;
    try {
      await disablePush().catch(() => {});
      if (session) await accountRequest('auth/logout',{});
      signOut();
    } catch { showToast('Chưa đăng xuất được. Hãy kiểm tra kết nối.', 'warning'); }
  }
  const [confirmClearModal, setConfirmClearModal] = useState(false);

  const prevTelemetryRef = useRef(null);
  const toastTimerRef = useRef(null);
  const inFlightLogFetchCountRef = useRef(0);
  const inFlightRealtimeLogsRef = useRef([]);

  function showToast(message, tone = 'default') {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, tone, id: Date.now() });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  }

  useEffect(() => {
    if (authRequired === null || (authRequired && !accessToken)) return;
    let disposed = false;
    let retryTimer = null;
    loadInitialData();

    const connection = createHubConnection();

    connection.on(HUB_EVENTS.TELEMETRY, (data) => {
      if (disposed || !data || !acceptPacket(prevTelemetryRef.current, data)) return;
      prevTelemetryRef.current = data;

      setTelemetry(data);
      setConnMeta((c) => ({
        ...c,
        brokerConnected: true,
        lastPacketReceived: data.lastUpdated || new Date().toISOString()
      }));

      setHistory((prevHist) => {
        const next = [
          ...prevHist,
          {
            id: Date.now(),
            timestamp: data.lastUpdated || new Date().toISOString(),
            temp: data.temp,
            hum: data.hum,
            soil: data.soil
          }
        ];
        return next.slice(-30);
      });
    });

    connection.on(HUB_EVENTS.SUMMARY, (sum) => {
      if (!disposed && sum) setSummary(sum);
    });

    connection.on(HUB_EVENTS.EVENT_LOG, (logItem) => {
      if (disposed || !logItem) return;
      if (inFlightLogFetchCountRef.current > 0) {
        inFlightRealtimeLogsRef.current.push(logItem);
      }
      setLogs((prevLogs) => upsertEventLog(prevLogs, logItem));
      fetchAnalyticsSummary().then(setSummary).catch(() => {});
    });

    connection.onreconnecting(() => {
      if (!disposed) setHubStatus('reconnecting');
    });
    connection.onreconnected(() => {
      if (!disposed) {
        setHubStatus('connected');
        loadInitialData();
      }
    });
    connection.onclose(() => {
      if (!disposed) {
        setHubStatus('disconnected');
        retryTimer = setTimeout(startHub, 3500);
      }
    });

    let startPromise = Promise.resolve();
    function startHub() {
      if (disposed) return;
      startPromise = connection
        .start()
        .then(() => {
          if (!disposed) {
            setHubStatus('connected');
            loadInitialData();
          }
        })
        .catch(() => {
          if (!disposed) {
            setHubStatus('disconnected');
            retryTimer = setTimeout(startHub, 3500);
          }
        });
    }

    startHub();

    // Đồng bộ dự phòng mỗi 1.8 giây để giao diện luôn tự cập nhật số liệu mới từ MQTTX mà không bao giờ cần bấm F5
    const livePollTimer = setInterval(async () => {
      if (disposed) return;
      try {
        const latest = await fetchDeviceStatus();
        if (disposed || !latest) return;
        const prev = prevTelemetryRef.current;
        const hasNewTimestamp =
          latest.lastUpdated && (!prev || prev.lastUpdated !== latest.lastUpdated);
        const hasValueDiff =
          !prev ||
          prev.temp !== latest.temp ||
          prev.hum !== latest.hum ||
          prev.soil !== latest.soil ||
          prev.flame !== latest.flame ||
          prev.fireAlert !== latest.fireAlert ||
          prev.rain !== latest.rain ||
          prev.pir !== latest.pir ||
          prev.pirLocked !== latest.pirLocked ||
          prev.lightOn !== latest.lightOn ||
          prev.servoAngle !== latest.servoAngle ||
          prev.servoMode !== latest.servoMode ||
          prev.pumpOn !== latest.pumpOn ||
          prev.pumpLocked !== latest.pumpLocked ||
          prev.online !== latest.online;

        if ((hasNewTimestamp || hasValueDiff) && acceptPacket(prev, latest)) {
          prevTelemetryRef.current = latest;
          setTelemetry(latest);
          if (hasValueDiff) {
            setHistory((prevHist) =>
              [
                ...prevHist,
                {
                  id: Date.now(),
                  timestamp: latest.lastUpdated || new Date().toISOString(),
                  temp: latest.temp,
                  hum: latest.hum,
                  soil: latest.soil
                }
              ].slice(-30)
            );
          }
        }
      } catch {
        // Server C# chưa phản hồi
      }
    }, 1800);

    return () => {
      disposed = true;
      clearInterval(livePollTimer);
      if (retryTimer) clearTimeout(retryTimer);
      startPromise.finally(() => connection.stop());
    };
  }, [authRequired, accessToken]);

  // Một lần xác nhận chỉ áp dụng cho đợt cháy hiện tại. Đặt lại ngay khi cảm biến
  // trở lại an toàn, bất kể gói tin đến từ SignalR hay REST polling dự phòng.
  useEffect(() => {
    setFireDismissed((dismissed) => nextFireDismissed(telemetry.fireAlert, dismissed));
  }, [telemetry.fireAlert]);

  // Phát chuông báo cháy trên trình duyệt khi có đợt cháy chưa được xác nhận
  useEffect(() => {
    if (!shouldShowFireAlert(telemetry.fireAlert, fireDismissed) || !soundEnabled) return;
    playBrowserAlarmBeep();
    const timer = setInterval(() => {
      playBrowserAlarmBeep();
    }, 950);
    return () => clearInterval(timer);
  }, [telemetry.fireAlert, fireDismissed, soundEnabled]);

  async function loadInitialData() {
    inFlightLogFetchCountRef.current += 1;
    try {
      const [rootInfo, st, conn, sum, hist, evLogs] = await Promise.all([
        fetchServerRootInfo(),
        fetchDeviceStatus().catch(() => null),
        fetchConnectionInfo().catch(() => null),
        fetchAnalyticsSummary().catch(() => null),
        fetchSensorHistory(30).catch(() => null),
        fetchEventLogs('ALL', 120).catch(() => null)
      ]);

      if (rootInfo?.lanIpAddress && rootInfo.lanIpAddress !== '127.0.0.1') {
        setLanIp(rootInfo.lanIpAddress);
      } else if (
        typeof window !== 'undefined' &&
        window.location.hostname &&
        window.location.hostname !== 'localhost'
      ) {
        setLanIp(window.location.hostname);
      }

      if (st && acceptPacket(prevTelemetryRef.current, st)) {
        prevTelemetryRef.current = st;
        setTelemetry(st);
      }
      if (conn) setConnMeta((prev) => ({ ...prev, ...conn }));
      if (sum) setSummary(sum);
      if (Array.isArray(hist)) setHistory(hist);
      if (Array.isArray(evLogs)) {
        const bufferedRealtime = inFlightRealtimeLogsRef.current.slice();
        if (evLogs.length === 0) {
          setLogs(dedupeEventLogs(bufferedRealtime));
        } else {
          setLogs((prevLogs) => mergeEventLogs(evLogs, [...bufferedRealtime, ...prevLogs]));
        }
      }
    } catch {
      // Đợi Backend C# khởi động
    } finally {
      setFirstLoad(false);
      inFlightLogFetchCountRef.current = Math.max(0, inFlightLogFetchCountRef.current - 1);
      if (inFlightLogFetchCountRef.current === 0) {
        inFlightRealtimeLogsRef.current = [];
      }
    }
  }

  const request = useRef(null);
  const [waiting, setWaiting] = useState(null);
  const [testing, setTesting] = useState(false);
  const alarmTimer = useRef(null);

  function finishCommand() {
    clearTimeout(request.current?.timer);
    request.current = null;
    setWaiting(null);
    setPendingCmd(null);
  }

  useEffect(() => {
    finishCommand();
    setTesting(false);
    return () => {
      clearTimeout(alarmTimer.current);
      clearTimeout(request.current?.timer);
      request.current = null;
    };
  }, [Boolean(accessToken)]);

  useEffect(() => {
    if (!waiting || waiting !== request.current || !confirmed(waiting, fireStatus(packet))) return;
    finishCommand();
    showToast(feedback[waiting.key][1], 'success');
  }, [waiting, packet]);

  async function handleCommand(cmd, value) {
    const key = cmd + ':' + value;
    const device = fireStatus(prevTelemetryRef.current ?? packet);
    const pending = request.current?.key;
    if (!device.online) {
      showToast('Chưa có dữ liệu mới. Hãy kiểm tra kết nối của thiết bị.', 'warning');
      return;
    }
    if (pending === key || (device.fireAlert && key !== 'PUMP:STOP') ||
        (pending && key !== 'PUMP:STOP' && key !== 'ALARM_TEST:OFF') ||
        (key === 'PUMP:START' && (device.pumpLocked || device.pumpOn))) {
      showToast(device.fireAlert ? 'Đang có cảnh báo cháy.' : pending ? 'Đang chờ thiết bị phản hồi.' : 'Hãy kiểm tra trạng thái thiết bị.', 'warning');
      return;
    }
    clearTimeout(request.current?.timer);
    const op = { key, cmd, value, after: Date.parse(device.lastUpdated) };
    request.current = op;
    setWaiting(null);
    setPendingCmd(key);
    op.timer = setTimeout(() => {
      if (request.current !== op) return;
      finishCommand();
      showToast('Chưa xác nhận được kết quả. Hãy kiểm tra thiết bị trước khi thử lại.', 'warning');
    }, 8000);
    showToast(feedback[key][0]);
    try {
      const res = await sendDeviceCommand(cmd, value);
      if (request.current !== op) return;
      if (res?.brokerDelivered !== true) throw new Error();
      if (cmd === 'ALARM_TEST') {
        clearTimeout(alarmTimer.current);
        setTesting(value === 'ON');
        if (value === 'ON') alarmTimer.current = setTimeout(() => setTesting(false), 2000);
        finishCommand();
        showToast(value === 'ON' ? 'Đã gửi yêu cầu thử còi.' : 'Đã gửi yêu cầu dừng thử còi.');
        return;
      }
      const snapshot = Date.parse(res.latestState?.lastUpdated);
      if (Number.isFinite(snapshot)) op.after = Math.max(op.after, snapshot);
      setWaiting(op);
    } catch {
      if (request.current !== op) return;
      finishCommand();
      showToast('Chưa xác nhận được yêu cầu. Hãy kiểm tra kết nối và trạng thái thiết bị.', 'warning');
    }
  }

  async function handleConfirmClearLogs() {
    try {
      const res = await clearEventLogs();
      if (res?.supported) {
        inFlightRealtimeLogsRef.current = [];
        if (Array.isArray(res?.logs)) setLogs(dedupeEventLogs(res.logs));
        else setLogs([]);
        if (res?.summary) setSummary(res.summary);
        setConfirmClearModal(false);
        showToast('Đã đặt lại nhật ký sự kiện và bộ đếm thống kê.', 'success');
      } else {
        inFlightRealtimeLogsRef.current = [];
        setLogs([]);
        setConfirmClearModal(false);
        showToast(
          'Đã làm mới danh sách nhật ký hiển thị trên phiên trình duyệt hiện tại.',
          'warning'
        );
      }
    } catch {
      showToast('Chưa đặt lại được nhật ký. Hãy kiểm tra kết nối.', 'danger');
    }
  }

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  function handleSelectNav(id, group = 'network') {
    if (id === 'settings') setSection(group);
    window.scrollTo(0,0);
    setActiveNav(id);
    if (id === 'analytics') loadInitialData();
  }

  useEffect(() => {
    if (!accessToken || !navigator.serviceWorker) return
    function openAlert(event) {
      if (event?.data === 'sora-alert' || location.hash === '#sora-alert') {
        setActiveNav('security')
        if (location.hash === '#sora-alert') window.history.replaceState(null,'',location.pathname)
      }
    }
    openAlert()
    navigator.serviceWorker.addEventListener('message',openAlert)
    return () => navigator.serviceWorker.removeEventListener('message',openAlert)
  },[accessToken])

  if (authRequired !== false && !accessToken) {
    if(accounts && authRequired===true) return <>
      {PreviewPanel && <div className="preview-note">Mô phỏng · Chỉ dùng tài khoản thử</div>}
      <AccountLogin emailRecoveryEnabled={emailRecoveryEnabled} onSession={accept}/>
    </>;
    return <LoginScreen status={authRequired} busy={loggingIn} error={loginError}
      onSubmit={handleLogin} onRetry={() => { setAuthRequired(null); setAttempt(n => n + 1); }} />;
  }

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-main)',
        color: 'var(--text-primary)'
      }}
      className="min-h-screen flex transition-colors duration-300"
    >
      <Sidebar
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        mobileOpen={mobileMenuOpen}
        onOpenMobile={() => setMobileMenuOpen(true)}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* MAIN CONTENT AREA */}
      <div inert={mobileMenuOpen ? '' : undefined} className="flex-1 flex flex-col min-w-0">
        {PreviewPanel && <PreviewPanel admin={session?.role === "admin"} />}
        <Header
          accountName={accountName}
          activeNav={activeNav}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          avatar={avatar} preferenceKey={preferenceKey}
          onLogout={accessToken ? logout : null}
          telemetry={telemetry}
          hubStatus={hubStatus}
          recentLogs={logs}
          onSelectNav={handleSelectNav}
        />

        {telemetry.lastFireNotice && (
          <aside role="alert" className="mx-4 mt-3 sm:mx-6 lg:mx-8 rounded-xl border border-amber-400 bg-amber-50 px-5 py-4 text-amber-950">
            <p className="text-sm leading-6">{telemetry.lastFireNotice}</p>
          </aside>
        )}
        <main id="dashboard" className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4 pb-10 space-y-4">
          {activeNav === 'overview' && firstLoad && !packet.lastUpdated ? (
            <div className="loading-home" role="status"><span>Đang tải dữ liệu ngôi nhà…</span>
              <div aria-hidden="true"><i/><i/><i/></div>
            </div>
          ) : ['overview','devices','garden','security'].includes(activeNav) && (
            <HomePanels key={activeNav} page={activeNav} data={telemetry} send={handleCommand}
              pending={pendingCmd} history={history} logs={logs} onSelect={handleSelectNav} testing={testing} />
          )}
          {activeNav === 'analytics' ? (
            <div className="aura-page-enter">
              <AnalyticsView
                summary={summary}
                history={history}
                logs={logs}
                onRefresh={loadInitialData}
                onRequestClearLogs={() => setConfirmClearModal(true)}
              />
            </div>
          ) : null}

          {/* ================================================================
              6. SETTINGS VIEW: APPLE-SETTINGS GROUPED CONFIGURATION
              ================================================================ */}
          {activeNav === 'settings' ? (
            <SettingsView busy={!!pendingCmd} key={preferenceKey} section={section} setSection={setSection}
              accountName={accountName} avatar={avatar} saveAvatar={saveAvatar}
              signOut={signOut} emailRecoveryEnabled={emailRecoveryEnabled}
              session={session}
              networkTransport={networkTransport}
              onDashboard={() => handleSelectNav('overview')}
              theme={theme}
              onToggleTheme={toggleTheme}
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled((s) => !s)}
              lanIp={lanIp}
              connMeta={connMeta}
              telemetry={telemetry}
              onRequestClearLogs={() => setConfirmClearModal(true)}
            />
          ) : null}
        </main>
      </div>

      {/* TOAST FEEDBACK (ARIA-LIVE) */}
      <div
        aria-live="polite"
        className="shell-toast fixed bottom-5 right-5 z-40 max-w-sm pointer-events-none"
      >
        {toast ? (
          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor:
                toast.tone === 'danger'
                  ? 'var(--danger)'
                  : toast.tone === 'warning'
                  ? 'var(--warning)'
                  : 'var(--border-color)',
              color: 'var(--text-primary)'
            }}
            className="pointer-events-auto flex items-center gap-2.5 px-4 py-3.5 rounded-[16px] border shadow-xl text-[12px] font-medium aura-page-enter"
          >
            <CheckCircle2
              className="w-4 h-4 shrink-0"
              strokeWidth={1.8}
              style={{
                color:
                  toast.tone === 'danger'
                    ? 'var(--danger)'
                    : toast.tone === 'warning'
                    ? 'var(--warning)'
                    : 'var(--success)'
              }}
              aria-hidden="true"
            />
            <span>{toast.message}</span>
          </div>
        ) : null}
      </div>

      {/* EMERGENCY FIRE ALERT MODAL */}
      {shouldShowFireAlert(telemetry.fireAlert, fireDismissed) ? (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="emergency-fire-title"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 overscroll-contain"
        >
          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--danger)'
            }}
            className="border-2 rounded-[24px] max-w-md w-full p-7 text-center shadow-2xl space-y-4 aura-danger-pulse"
          >
            <div
              style={{
                backgroundColor: 'var(--danger-soft)',
                color: 'var(--danger)'
              }}
              className="w-14 h-14 rounded-full flex items-center justify-center mx-auto"
            >
              <ShieldAlert className="w-7 h-7" strokeWidth={1.8} aria-hidden="true" />
            </div>

            <div className="space-y-1.5">
              <p
                style={{ color: 'var(--danger)' }}
                className="text-[11px] font-semibold uppercase tracking-wider"
              >
                Cảnh báo an ninh khẩn cấp
              </p>
              <h2
                id="emergency-fire-title"
                style={{ color: 'var(--text-primary)' }}
                className="text-[20px] font-semibold"
              >
                Cảm biến phát hiện dấu hiệu cháy
              </h2>
              <p
                style={{ color: 'var(--text-secondary)' }}
                className="text-[13px] leading-relaxed"
              >
                Xác nhận chỉ đóng thông báo này. Tắt âm báo trên trình duyệt không tắt còi tại nhà.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)'
                }}
                className="flex-1 py-3 px-4 aura-btn text-[12px] font-semibold flex items-center justify-center gap-2"
              >
                {soundEnabled ? (
                  <>
                    <VolumeX className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Tắt âm báo trình duyệt</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Bật âm báo trình duyệt</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setFireDismissed(true)}
                style={{
                  backgroundColor: 'var(--danger)',
                  color: 'var(--bg-card)'
                }}
                className="flex-1 py-3 px-4 aura-btn text-[12px] font-semibold"
              >
                Đã xác nhận cảnh báo
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* CONFIRM RESET AUDIT LOGS MODAL */}
      {confirmClearModal ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-logs-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 overscroll-contain"
        >
          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)'
            }}
            className="border rounded-[24px] max-w-sm w-full p-6 space-y-4 shadow-2xl aura-page-enter"
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle
                className="w-5 h-5 shrink-0"
                strokeWidth={1.75}
                style={{ color: 'var(--warning)' }}
                aria-hidden="true"
              />
              <h2
                id="reset-logs-title"
                style={{ color: 'var(--text-primary)' }}
                className="text-[15px] font-semibold"
              >
                Đặt lại nhật ký hoạt động?
              </h2>
            </div>
            <p
              style={{ color: 'var(--text-secondary)' }}
              className="text-[12px] leading-relaxed"
            >
              Thao tác này sẽ xóa các dòng nhật ký cũ và đặt lại bộ đếm số lần tưới, mưa, PIR và báo cháy về 0.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmClearModal(false)}
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)'
                }}
                className="flex-1 py-2.5 aura-btn text-[12px] font-semibold"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmClearLogs}
                style={{
                  backgroundColor: 'var(--danger)',
                  color: 'var(--bg-card)'
                }}
                className="flex-1 py-2.5 aura-btn text-[12px] font-semibold"
              >
                Xác nhận đặt lại
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
