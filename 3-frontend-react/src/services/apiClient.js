import * as signalR from '@microsoft/signalr';

let accessToken = '';
export function setAccessToken(token) { accessToken = token || ''; }
export function getAccessToken() { return accessToken; }

function authOptions(options = {}) {
  return {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {})
    }
  };
}

async function authorizedFetch(fetchImpl, url, options) {
  const res = await fetchImpl(url, authOptions(options));
  if (res.status === 401 && typeof window !== 'undefined') {
    setAccessToken('');
    window.dispatchEvent(new Event('smarthome:unauthorized'));
  }
  return res;
}

export async function login(username, password, { baseUrl = API_BASE_URL, fetchImpl = fetch } = {}) {
  const res = await fetchImpl(buildApiUrl('/api/auth/login', baseUrl), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.accessToken) throw new Error(data.error || `Đăng nhập thất bại (HTTP ${res.status})`);
  return data;
}

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

function isLoopbackHost(hostname = '') {
  return LOOPBACK_HOSTS.has(String(hostname).toLowerCase());
}

function stripBaseSuffix(value) {
  return value.replace(/[?#].*$/, '').replace(/\/+$/, '');
}

function isSchemeOnly(value) {
  return /^[a-z][a-z0-9+.-]*:$/i.test(value);
}

function getDefaultEnv() {
  const metaEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : undefined;
  return {
    VITE_API_BASE_URL: metaEnv
      ? import.meta.env.VITE_API_BASE_URL
      : typeof process !== 'undefined'
      ? process.env?.VITE_API_BASE_URL
      : undefined,
    DEV: metaEnv ? Boolean(import.meta.env.DEV) : false
  };
}

function getDefaultLocation() {
  return typeof window !== 'undefined' && window.location ? window.location : undefined;
}

/**
 * Chuẩn hóa giá trị VITE_API_BASE_URL:
 * - Rỗng / '/' / 'same-origin' => '' (dùng đường dẫn tương đối same-origin / Vite dev proxy)
 * - Đường dẫn tương đối '/prefix/' => '/prefix'
 * - URL đầy đủ 'https://api.example.com/' => 'https://api.example.com'
 * - Nếu trang đang mở qua HTTPS mà cấu hình nhầm 'http://...', tự động bảo vệ khỏi lỗi Mixed Content:
 *   + Nếu trỏ về loopback hoặc cùng hostname hiện tại => dùng '' (same-origin HTTPS)
 *   + Nếu trỏ tới domain khác => nâng cấp giao thức lên 'https://'
 */
export function normalizeApiBaseUrl(rawBaseUrl, location = getDefaultLocation()) {
  if (typeof rawBaseUrl !== 'string') return '';
  const trimmed = rawBaseUrl.trim();
  if (!trimmed || trimmed === '/' || trimmed.toLowerCase() === 'same-origin') {
    return '';
  }

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) {
      const proto = location?.protocol === 'http:' ? 'http:' : 'https:';
      const candidate = stripBaseSuffix(`${proto}${trimmed}`);
      return isSchemeOnly(candidate) ? '' : candidate;
    }
    return stripBaseSuffix(trimmed);
  }

  const stripped = stripBaseSuffix(trimmed);
  if (isSchemeOnly(stripped)) return '';

  if (location?.protocol === 'https:' && /^http:\/\//i.test(stripped)) {
    try {
      const parsed = new URL(stripped);
      const pageHost = location.hostname || '';
      if (
        (isLoopbackHost(parsed.hostname) && pageHost && !isLoopbackHost(pageHost)) ||
        (pageHost && parsed.hostname.toLowerCase() === pageHost.toLowerCase())
      ) {
        return '';
      }
      parsed.protocol = 'https:';
      return parsed.toString().replace(/\/+$/, '');
    } catch {
      return stripped.replace(/^http:\/\//i, 'https://');
    }
  }

  return stripped;
}

/**
 * Xác định base URL thống nhất cho toàn bộ REST API, SignalR Hub, Root Info và PDF Export:
 * 1. Ưu tiên VITE_API_BASE_URL nếu được cấu hình.
 * 2. Khi không cấu hình VITE_API_BASE_URL: mặc định dùng '' (same-origin) để:
 *    - Đi qua Vite Reverse Proxy (/api & /hubs) khi chạy dev/preview (cổng 5173/5174/4173)
 *    - Hoạt động an toàn trên HTTPS / Reverse Proxy cùng origin mà không bị lỗi Mixed Content hay lệch cổng :5000.
 */
export function resolveApiBaseUrl({ env = getDefaultEnv(), location = getDefaultLocation() } = {}) {
  const configured = env?.VITE_API_BASE_URL;
  if (typeof configured === 'string' && configured.trim() !== '') {
    return normalizeApiBaseUrl(configured, location);
  }
  return '';
}

/**
 * Ghép đường dẫn endpoint với base URL đã chuẩn hóa.
 */
export function buildApiUrl(path = '/', baseUrl = API_BASE_URL, location = getDefaultLocation()) {
  const normalizedBase =
    baseUrl === API_BASE_URL && location === getDefaultLocation()
      ? API_BASE_URL
      : normalizeApiBaseUrl(String(baseUrl ?? ''), location);
  const rawPath = String(path || '/').trim() || '/';
  const normalizedPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  return normalizedBase ? `${normalizedBase}${normalizedPath}` : normalizedPath;
}

export const API_BASE_URL = resolveApiBaseUrl();

export function getSignalRHubUrl(baseUrl = API_BASE_URL, location = getDefaultLocation()) {
  return buildApiUrl('/hubs/smarthome', baseUrl, location);
}

export function getServerRootUrl(baseUrl = API_BASE_URL, location = getDefaultLocation()) {
  return buildApiUrl('/api/system/info', baseUrl, location);
}

export function getExportPdfUrl(baseUrl = API_BASE_URL, location = getDefaultLocation()) {
  return buildApiUrl('/api/analytics/export-pdf', baseUrl, location);
}

export async function fetchReport(from, to, signal) {
  const url = buildApiUrl('/api/analytics/report?' + new URLSearchParams({from,to}), API_BASE_URL);
  const res = await authorizedFetch(fetch, url, { signal });
  if (!res.ok) throw new Error('Chưa tải được báo cáo.');
  return res.json();
}

export async function downloadReport({ baseUrl = API_BASE_URL, fetchImpl = fetch, from, to, format = 'xlsx' } = {}) {
  const excel = format === 'xlsx';
  const endpoint = excel ? buildApiUrl('/api/analytics/export-xlsx', baseUrl) : getExportPdfUrl(baseUrl);
  const res = await authorizedFetch(fetchImpl, endpoint + (from ? '?' + new URLSearchParams({from,to}) : ''));
  if (!res.ok) throw new Error(`Không thể tải báo cáo (HTTP ${res.status})`);
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = `SoraHome_${from ? from + "_" + to : new Date().toISOString().slice(0, 10)}.${excel ? 'xlsx' : 'pdf'}`;
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}

export const SIGNALR_HUB_URL = getSignalRHubUrl(API_BASE_URL);

export const HUB_EVENTS = {
  TELEMETRY: 'ReceiveTelemetry',
  SUMMARY: 'ReceiveSummary',
  EVENT_LOG: 'NewEventLog'
};

export function createHubConnection({ baseUrl = API_BASE_URL, location = getDefaultLocation() } = {}) {
  let hubUrl = getSignalRHubUrl(baseUrl, location);
  // Trong môi trường không có DOM (Node test / Worker), SignalR cần URL tuyệt đối để phân giải đường dẫn tương đối
  if (hubUrl.startsWith('/') && typeof document === 'undefined') {
    const fallbackOrigin = location?.origin || 'http://localhost:5000';
    hubUrl = `${fallbackOrigin.replace(/\/+$/, '')}${hubUrl}`;
  }

  return new signalR.HubConnectionBuilder()
    .withUrl(hubUrl, {
      withCredentials: false,
      accessTokenFactory: () => accessToken
    })
    .withAutomaticReconnect([0, 1500, 3000, 5000])
    .build();
}

export function getLanDirectBackendUrl(baseUrl = API_BASE_URL, location = getDefaultLocation()) {
  const normalized =
    baseUrl === API_BASE_URL ? API_BASE_URL : normalizeApiBaseUrl(String(baseUrl ?? ''), location);
  if (normalized) return normalized;
  return location?.origin || '';
}

/**
 * Địa chỉ Web hiển thị cho người dùng:
 * - Trang đang mở từ host công khai / IP LAN => origin hiện tại (giữ đúng https:// và port).
 * - Trang đang mở từ localhost (dev) => dạng http://<lanIp>:5173 để mở trên điện thoại cùng Wi-Fi.
 */
export function getWebAccessUrl(lanIp = '', location = getDefaultLocation()) {
  const host = String(location?.hostname || '').toLowerCase();
  if (location?.origin && !isLoopbackHost(host)) return location.origin;
  const target = lanIp || host || 'localhost';
  return `http://${target}:5173`;
}

export async function fetchServerRootInfo({ baseUrl = API_BASE_URL, fetchImpl = fetch } = {}) {
  try {
    const res = await authorizedFetch(fetchImpl, getServerRootUrl(baseUrl), {
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) return null;
    const contentType = res.headers?.get?.('content-type') || '';
    if (contentType && !contentType.toLowerCase().includes('application/json')) {
      return null;
    }
    const data = await res.json();
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

export async function fetchDeviceStatus({ baseUrl = API_BASE_URL, fetchImpl = fetch } = {}) {
  const res = await authorizedFetch(fetchImpl, buildApiUrl('/api/device/status', baseUrl));
  if (!res.ok) throw new Error('Không thể tải trạng thái thiết bị');
  return res.json();
}

export async function fetchConnectionInfo({ baseUrl = API_BASE_URL, fetchImpl = fetch } = {}) {
  const res = await authorizedFetch(fetchImpl, buildApiUrl('/api/device/connection', baseUrl));
  if (!res.ok) throw new Error('Không thể tải trạng thái kết nối MQTT');
  return res.json();
}

export async function sendDeviceCommand(
  cmd,
  value,
  { baseUrl = API_BASE_URL, fetchImpl = fetch } = {}
) {
  const res = await authorizedFetch(fetchImpl, buildApiUrl('/api/device/command', baseUrl), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cmd, value })
  });
  const data = await res.json();
  if (!res.ok || data.success === false) {
    throw new Error(data.error || 'Gửi lệnh điều khiển thất bại');
  }
  return data;
}

export async function fetchAnalyticsSummary({ baseUrl = API_BASE_URL, fetchImpl = fetch } = {}) {
  const res = await authorizedFetch(fetchImpl, buildApiUrl('/api/analytics/summary', baseUrl));
  if (!res.ok) throw new Error('Không thể tải thống kê KPI');
  return res.json();
}

export async function fetchSensorHistory(
  limit = 30,
  { baseUrl = API_BASE_URL, fetchImpl = fetch } = {}
) {
  const params = new URLSearchParams({ limit: String(limit) });
  const res = await authorizedFetch(fetchImpl, buildApiUrl(`/api/analytics/history?${params.toString()}`, baseUrl));
  if (!res.ok) throw new Error('Không thể tải lịch sử cảm biến');
  return res.json();
}

export async function fetchEventLogs(
  category = 'ALL',
  limit = 100,
  keyword = '',
  { baseUrl = API_BASE_URL, fetchImpl = fetch } = {}
) {
  const params = new URLSearchParams({
    category,
    limit: String(limit)
  });
  if (keyword && keyword.trim()) {
    params.set('keyword', keyword.trim());
  }
  const res = await authorizedFetch(fetchImpl, buildApiUrl(`/api/analytics/logs?${params.toString()}`, baseUrl));
  if (!res.ok) throw new Error('Không thể tải nhật ký sự kiện');
  return res.json();
}

/**
 * Thử gọi DELETE /api/analytics/logs nếu Backend hỗ trợ;
 * nếu Backend trên nhánh master chưa mở endpoint DELETE (trả 404/405),
 * trả về { supported: false } để giao diện đặt lại danh sách hiển thị trên phiên Web mà không báo lỗi.
 */
export async function clearEventLogs({ baseUrl = API_BASE_URL, fetchImpl = fetch } = {}) {
  try {
    const res = await authorizedFetch(fetchImpl, buildApiUrl('/api/analytics/logs', baseUrl), {
      method: 'DELETE'
    });
    if (res.status === 404 || res.status === 405) {
      return { supported: false };
    }
    if (!res.ok) {
      return { supported: false };
    }
    const data = await res.json().catch(() => ({}));
    return { supported: true, ...data };
  } catch {
    return { supported: false };
  }
}
