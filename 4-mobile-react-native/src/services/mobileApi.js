// =========================================================================
// [MẢNG 4 - MOBILE REACT NATIVE] Kết nối REST API & SignalR với Backend C#
// Đồng bộ 100% hợp đồng API với 3-frontend-react/src/services/apiClient.js
// =========================================================================

import { NativeModules, Platform } from 'react-native';
import {
  extractServerHost,
  joinServerPath,
  normalizeServerUrl
} from './serverUrl';

// Tự động phát hiện địa chỉ IP Wi-Fi LAN của máy tính đang chạy Expo Metro Bundler
function detectExpoHostIp() {
  try {
    const scriptURL = NativeModules?.SourceCode?.scriptURL;
    if (typeof scriptURL === 'string') {
      const match = scriptURL.match(/^https?:\/\/([^:/]+)(?::\d+)?\//i);
      if (match && match[1] && match[1] !== 'localhost' && match[1] !== '127.0.0.1') {
        return match[1];
      }
    }
  } catch {
    // Fallback
  }
  return '192.168.1.119';
}

export const REQUIRES_HTTPS = Platform.OS === 'android' && !__DEV__;
const STAGE6_SERVER_URL = 'https://smarthome-4ae.duckdns.org';

export const DEFAULT_SERVER_IP = REQUIRES_HTTPS ? STAGE6_SERVER_URL : detectExpoHostIp();
export const DEFAULT_SERVER_PORT = '5000';
export const MOBILE_EXPORT_CSV_FILE_NAME = 'smarthome-report.csv';
const REQUEST_TIMEOUT_MS = 5000;
let accessToken = '';
let onUnauthorized = null;
export function setMobileAccessToken(token) { accessToken = token || ''; }
export function getMobileAccessToken() { return accessToken; }
export function setMobileUnauthorizedHandler(handler) { onUnauthorized = handler; }

export async function loginMobile(serverIp, username, password) {
  const data = await fetchJsonWithTimeout(
    joinServerPath(buildBaseUrl(serverIp), '/api/auth/login'),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    },
    false
  );
  if (!data?.accessToken) throw new Error('Server không trả về mã đăng nhập.');
  return data;
}

export function normalizeServerInput(rawInput = DEFAULT_SERVER_IP) {
  return normalizeServerUrl(rawInput, DEFAULT_SERVER_IP);
}

export function extractHostOnly(rawInput = DEFAULT_SERVER_IP) {
  return extractServerHost(rawInput, DEFAULT_SERVER_IP);
}

export function buildBaseUrl(serverIp = DEFAULT_SERVER_IP) {
  const baseUrl = normalizeServerInput(serverIp);
  if (REQUIRES_HTTPS && !baseUrl.startsWith('https://')) {
    throw new Error('Nhập địa chỉ máy chủ bắt đầu bằng https://.');
  }
  return baseUrl;
}

export function buildSignalRUrl(serverIp = DEFAULT_SERVER_IP) {
  return joinServerPath(buildBaseUrl(serverIp), '/hubs/smarthome');
}

export function getMobileExportCsvUrl(serverIp = DEFAULT_SERVER_IP) {
  return joinServerPath(buildBaseUrl(serverIp), '/api/analytics/export-csv');
}

async function requestWithTimeout(url, options = {}, authenticated = true) {
  const requestToken = authenticated ? accessToken : '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        ...(requestToken ? { Authorization: `Bearer ${requestToken}` } : {})
      },
      signal: controller.signal
    });

    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }

    if (!res.ok) {
      if (res.status === 401 && authenticated && requestToken === accessToken) {
        setMobileAccessToken('');
        onUnauthorized?.();
      }
      const msg = data?.error || data?.message || `HTTP ${res.status}`;
      const error = new Error(msg);
      error.status = res.status;
      throw error;
    }

    return { res, text, data };
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error(
        'Quá thời gian phản hồi từ Server C# (5s). Hãy kiểm tra địa chỉ HTTPS hoặc IP LAN.'
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJsonWithTimeout(url, options = {}, authenticated = true) {
  const { data } = await requestWithTimeout(url, options, authenticated);
  return data;
}

export async function fetchServerRootInfo(serverIp) {
  try {
    return await fetchJsonWithTimeout(
      joinServerPath(buildBaseUrl(serverIp), '/api/system/info'),
      {},
      false
    );
  } catch {
    return null;
  }
}

export function resolveServerAuthState(root) {
  if (typeof root?.authRequired !== 'boolean') {
    return { reachable: false, authRequired: null };
  }
  return { reachable: true, authRequired: root.authRequired };
}

export async function fetchMobileExportCsv(serverIp = DEFAULT_SERVER_IP) {
  const { text } = await requestWithTimeout(
    joinServerPath(buildBaseUrl(serverIp), '/api/analytics/export-csv')
  );
  return { text, fileName: MOBILE_EXPORT_CSV_FILE_NAME };
}

export async function fetchMobileDeviceStatus(serverIp) {
  return fetchJsonWithTimeout(
    joinServerPath(buildBaseUrl(serverIp), '/api/device/status')
  );
}

export async function fetchMobileConnectionInfo(serverIp) {
  return fetchJsonWithTimeout(
    joinServerPath(buildBaseUrl(serverIp), '/api/device/connection')
  );
}

export async function sendMobileCommand(serverIp, cmd, value) {
  const data = await fetchJsonWithTimeout(
    joinServerPath(buildBaseUrl(serverIp), '/api/device/command'),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cmd, value })
    }
  );

  if (data && data.success === false) {
    throw new Error(data.error || 'Lệnh điều khiển không hợp lệ');
  }
  return data;
}

export async function fetchMobileAnalyticsSummary(serverIp) {
  return fetchJsonWithTimeout(
    joinServerPath(buildBaseUrl(serverIp), '/api/analytics/summary')
  );
}

export async function fetchMobileSensorHistory(serverIp, limit = 50) {
  return fetchJsonWithTimeout(
    joinServerPath(
      buildBaseUrl(serverIp),
      `/api/analytics/history?limit=${limit}`
    )
  );
}

export async function fetchMobileEventLogs(
  serverIp,
  category = 'ALL',
  limit = 100,
  keyword = ''
) {
  const params = new URLSearchParams({
    category: category || 'ALL',
    limit: String(limit)
  });
  if (keyword && keyword.trim()) {
    params.set('keyword', keyword.trim());
  }
  return fetchJsonWithTimeout(
    joinServerPath(
      buildBaseUrl(serverIp),
      `/api/analytics/logs?${params.toString()}`
    )
  );
}

/**
 * Thử gọi DELETE /api/analytics/logs nếu Backend hỗ trợ;
 * nếu Backend trên nhánh master chưa mở endpoint DELETE (trả 404/405),
 * trả về { supported: false } để giao diện đặt lại danh sách hiển thị trên phiên Mobile mà không báo lỗi.
 */
export async function clearMobileEventLogs(serverIp) {
  try {
    const data = await fetchJsonWithTimeout(
      joinServerPath(buildBaseUrl(serverIp), '/api/analytics/logs'),
      { method: 'DELETE' }
    );
    return { supported: true, ...(data || {}) };
  } catch {
    return { supported: false };
  }
}
