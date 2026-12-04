const DEFAULT_LAN_PORT = '5000';
const FALLBACK_SERVER_INPUT = '192.168.1.119';
const SCHEME_PATTERN = /^([a-z][a-z0-9+.-]*):\/\//i;
const IPV4_PATTERN = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function isIpv4Host(host) {
  const match = IPV4_PATTERN.exec(host);
  if (!match) return false;
  return match.slice(1).every((part) => Number(part) <= 255);
}

function isPrivateIpv4Host(host) {
  if (!isIpv4Host(host)) return false;
  const [first, second] = host.split('.').map(Number);
  return (
    first === 10 ||
    first === 127 ||
    (first === 192 && second === 168) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 169 && second === 254)
  );
}

function isLegacyLanHost(host) {
  const normalized = String(host || '').toLowerCase();
  return (
    normalized === 'localhost' ||
    normalized === '10.0.2.2' ||
    normalized === '::1' ||
    isPrivateIpv4Host(normalized)
  );
}

function stripTrailingSlashes(value) {
  return String(value || '').replace(/\/+$/, '');
}

function stripLeadingSlashes(value) {
  return String(value || '').replace(/^\/+/, '');
}

function splitAuthorityAndPath(value) {
  const input = String(value || '');
  const queryIndex = input.search(/[?#]/);
  const clean = queryIndex >= 0 ? input.slice(0, queryIndex) : input;
  const slashIndex = clean.indexOf('/');
  if (slashIndex === -1) {
    return { authority: clean, path: '' };
  }
  return {
    authority: clean.slice(0, slashIndex),
    path: clean.slice(slashIndex + 1)
  };
}

function splitHostAndPort(authority) {
  const input = String(authority || '');
  if (input.startsWith('[')) {
    const endIndex = input.indexOf(']');
    if (endIndex === -1) return { host: input, port: '' };
    const host = input.slice(1, endIndex);
    const remainder = input.slice(endIndex + 1);
    return {
      host,
      port: remainder.startsWith(':') ? remainder.slice(1) : ''
    };
  }

  const colonIndex = input.lastIndexOf(':');
  const colonCount = (input.match(/:/g) || []).length;
  if (colonIndex > -1 && colonCount === 1) {
    const maybePort = input.slice(colonIndex + 1);
    return {
      host: input.slice(0, colonIndex),
      port: /^\d+$/.test(maybePort) ? maybePort : ''
    };
  }

  return { host: input, port: '' };
}

function formatHost(host) {
  const value = String(host || '');
  if (value.includes(':') && !value.startsWith('[')) {
    return `[${value}]`;
  }
  return value;
}

export function normalizeServerUrl(
  rawInput = '',
  fallbackInput = FALLBACK_SERVER_INPUT
) {
  let input = String(rawInput || '').trim();
  if (!input) input = String(fallbackInput || FALLBACK_SERVER_INPUT).trim();
  if (!input) input = FALLBACK_SERVER_INPUT;
  input = stripTrailingSlashes(input);

  const schemeMatch = SCHEME_PATTERN.exec(input);
  let scheme = '';
  let rest = input;

  if (schemeMatch) {
    scheme = schemeMatch[1].toLowerCase();
    rest = input.slice(schemeMatch[0].length);
  } else {
    const { authority } = splitAuthorityAndPath(input);
    const { host } = splitHostAndPort(authority);
    scheme = isLegacyLanHost(host) ? 'http' : 'https';
  }

  if (scheme !== 'http' && scheme !== 'https') {
    scheme = 'https';
  }

  const { authority, path } = splitAuthorityAndPath(rest);
  let { host, port } = splitHostAndPort(authority);
  host = String(host || '').trim();

  if (!host) {
    return normalizeServerUrl(fallbackInput, FALLBACK_SERVER_INPUT);
  }

  if (!port && scheme === 'http' && isLegacyLanHost(host)) {
    port = DEFAULT_LAN_PORT;
  }

  if (port && (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535)) {
    port = '';
  }

  const authorityWithPort = port
    ? `${formatHost(host)}:${port}`
    : formatHost(host);
  const cleanPath = stripTrailingSlashes(stripLeadingSlashes(path));

  return `${scheme}://${authorityWithPort}${cleanPath ? `/${cleanPath}` : ''}`;
}

export function extractServerHost(
  rawInput = '',
  fallbackInput = FALLBACK_SERVER_INPUT
) {
  const normalized = normalizeServerUrl(rawInput, fallbackInput);
  const schemeIndex = normalized.indexOf('://');
  const rest = schemeIndex >= 0 ? normalized.slice(schemeIndex + 3) : normalized;
  const { authority } = splitAuthorityAndPath(rest);
  return splitHostAndPort(authority).host;
}

export function joinServerPath(baseUrl, path = '') {
  const base = normalizeServerUrl(baseUrl);
  const cleanPath = stripTrailingSlashes(stripLeadingSlashes(path));
  return cleanPath ? `${base}/${cleanPath}` : base;
}
