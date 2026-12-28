/**
 * Centralized Backend & API Configuration for GyanVaniAi Storefront & SSR
 * Connects to the approved production CMS backend or explicitly configured local dev server.
 * Production, preview, and server runtimes never silently fall back to localhost.
 */

export const PRODUCTION_CMS_BACKEND = 'https://api-cms.gyanvaniai.info';

const metaEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
const nodeEnv = typeof process !== 'undefined' && process.env ? process.env : {};

function isLocalhostEndpoint(urlStr) {
  if (typeof urlStr !== 'string' || !urlStr.trim()) return false;
  try {
    const parsed = new URL(urlStr.trim());
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '[::1]' ||
      host.endsWith('.localhost')
    );
  } catch {
    return /localhost|127\.0\.0\.1|::1/i.test(urlStr);
  }
}

function getRawBackendUrl() {
  return (
    nodeEnv.CMS_API_URL ||
    nodeEnv.BACKEND_URL ||
    metaEnv.VITE_CMS_API_URL ||
    metaEnv.VITE_BACKEND_URL ||
    metaEnv.VITE_API_URL ||
    nodeEnv.VITE_CMS_API_URL ||
    nodeEnv.VITE_BACKEND_URL ||
    nodeEnv.VITE_API_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
}

export function resolveBackendUrl({
  rawUrl = getRawBackendUrl(),
  isBrowser = typeof window !== 'undefined',
  hostname = typeof window !== 'undefined' && window.location ? window.location.hostname : '',
  isCloudOrProd =
    nodeEnv.VERCEL_ENV === 'production' ||
    nodeEnv.VERCEL_ENV === 'preview' ||
    nodeEnv.VERCEL === '1' ||
    nodeEnv.NODE_ENV === 'production',
} = {}) {
  const normalizedHost = String(hostname || '').trim().toLowerCase();
  const isBrowserLocalHost =
    isBrowser &&
    (normalizedHost === 'localhost' ||
      normalizedHost === '127.0.0.1' ||
      normalizedHost === '::1' ||
      normalizedHost === '[::1]');

  const candidate = typeof rawUrl === 'string' ? rawUrl.trim().replace(/\/+$/, '') : '';

  if (candidate) {
    let parsed;
    try {
      parsed = new URL(candidate);
    } catch {
      return PRODUCTION_CMS_BACKEND;
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return PRODUCTION_CMS_BACKEND;
    }
    if (parsed.username || parsed.password) {
      return PRODUCTION_CMS_BACKEND;
    }

    // Never call localhost from a live browser domain or production/Vercel server environment
    if ((isBrowser && !isBrowserLocalHost) || (!isBrowser && isCloudOrProd)) {
      if (isLocalhostEndpoint(candidate) || parsed.protocol !== 'https:') {
        return PRODUCTION_CMS_BACKEND;
      }
    }

    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  }

  // Local development browser fallback only (never used in server/Vercel/production builds)
  if (isBrowser && isBrowserLocalHost && !isCloudOrProd) {
    return 'http://localhost:5000';
  }

  return PRODUCTION_CMS_BACKEND;
}

export const BACKEND_URL = resolveBackendUrl();
export const API_BASE_URL = BACKEND_URL;
export const IS_BACKEND_CONFIGURED = Boolean(BACKEND_URL);

/**
 * Returns full URL for an API endpoint
 * @param {string} endpoint - Path such as '/api/public/landing-page'
 * @returns {string} Fully qualified URL
 */
export function getApiUrl(endpoint = '') {
  const base = BACKEND_URL || PRODUCTION_CMS_BACKEND;
  if (!endpoint) return base;
  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    return endpoint;
  }
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${base}${cleanEndpoint}`;
}

export default {
  BACKEND_URL,
  API_BASE_URL,
  IS_BACKEND_CONFIGURED,
  PRODUCTION_CMS_BACKEND,
  resolveBackendUrl,
  getApiUrl,
};
