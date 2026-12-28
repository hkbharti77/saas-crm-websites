/**
 * Centralized URL, Attribution, Referrer & 404 Navigation Privacy Utility.
 *
 * Strictly SSR-safe: never accesses window, document, or navigator at import time.
 * Enforces allowlist-only query handling, strict value validation, PII/token redaction,
 * and hash stripping so raw URLs never leak sensitive data into GA4, Vercel Analytics,
 * or the first-party telemetry beacon.
 */

export const APPROVED_CANONICAL_ORIGIN = 'https://www.gyanvaniai.com';

// Strict legacy query allowlist retained for Vercel Analytics beforeSend compatibility
export const STRICT_QUERY_KEYS = new Set(['page', 'tab', 'sort', 'filter']);

// Legitimate GA4 marketing attribution keys (value-validated strictly)
export const GA4_ATTRIBUTION_QUERY_KEYS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
]);

// Canonical /pricing view mode mapping (mirrors engineeringPartnershipsConfig.js)
export const PRICING_VIEW_PARAM_MAP = Object.freeze({
  saas: 'saas',
  plans: 'saas',
  platform: 'saas',
  partnerships: 'partnerships',
});

// PII & Sensitive Identifiers
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const UUID_REGEX = /[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/g;
const JWT_REGEX = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]+)?\b/g;
const HEX_TOKEN_REGEX = /\b[0-9a-fA-F]{24,64}\b/g;
const PHONE_INTL_REGEX = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
const PHONE_IN_REGEX = /(?:\+?91[-.\s]?)?[6-9]\d{9}\b/g;
const CARD_NUM_REGEX = /\b(?:\d{4}[-\s]?){3}\d{1,4}\b|\b\d{13,19}\b/g;
const BASE64_TOKEN_REGEX = /\b[A-Za-z0-9+/=]{28,}\b/g;

// Sensitive keyword markers in path segments or query values
export const SENSITIVE_PATH_KEYWORDS = /(?:password|passwd|secret|token|bearer|apikey|api_key|credential|auth|authorization|session|ssn|aadhaar|pan|license|otp)/i;
const SENSITIVE_VALUE_KEYWORDS = /(?:password|passwd|secret|token|bearer|apikey|api_key|credential|auth|authorization|session|customer_id|session_id|ssn|aadhaar|pan|license|otp|unsubscribe)/i;
const FORBIDDEN_VALUE_CHARS = /[:;@%<>{}[\]\\^`~|/?=&#"']/;
const SAFE_MARKETING_VALUE_REGEX = /^[a-zA-Z0-9._+\- ]{1,64}$/;
const SAFE_SLUG_VALUE_REGEX = /^[a-zA-Z0-9_-]{1,32}$/;
const LONG_DIGIT_RUN_REGEX = /\d{7,}/;

/**
 * Redacts personal data, telephone numbers, card numbers, JWTs, UUIDs, and tokens.
 */
export function redactPII(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(EMAIL_REGEX, '[redacted_email]')
    .replace(JWT_REGEX, '[redacted_token]')
    .replace(UUID_REGEX, '[redacted_id]')
    .replace(HEX_TOKEN_REGEX, '[redacted_token]')
    .replace(BASE64_TOKEN_REGEX, '[redacted_token]')
    .replace(CARD_NUM_REGEX, '[redacted_num]')
    .replace(PHONE_INTL_REGEX, '[redacted_phone]')
    .replace(PHONE_IN_REGEX, '[redacted_phone]');
}

function decodeOnceSafe(value) {
  if (typeof value !== 'string') return null;
  try {
    const decoded = decodeURIComponent(value);
    // Reject double-encoded payloads attempting to smuggle encoded delimiters/PII
    if (decoded.includes('%')) return null;
    return decoded;
  } catch {
    return null;
  }
}

function isHighEntropySecret(str) {
  if (typeof str !== 'string' || str.length < 20) return false;
  if (/[\s_-]/.test(str)) return false;
  const hasUpper = /[A-Z]/.test(str);
  const hasLower = /[a-z]/.test(str);
  const hasDigit = /\d/.test(str);
  return hasUpper && hasLower && hasDigit;
}

function hasControlChars(str) {
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

/**
 * Detects whether a string appears to contain PII, secrets, or encoded control chars.
 */
export function containsSensitiveOrPersonalData(value) {
  if (typeof value !== 'string') return true;
  if (hasControlChars(value)) return true;
  if (SENSITIVE_VALUE_KEYWORDS.test(value)) return true;
  if (/(?:https?|javascript|data|mailto|tel):/i.test(value)) return true;
  if (LONG_DIGIT_RUN_REGEX.test(value)) return true;
  if (isHighEntropySecret(value)) return true;
  const scrubbed = redactPII(value);
  return scrubbed !== value;
}

/**
 * Strict semantic validator for query parameter values (functional keys).
 */
export function isSafeQueryValue(key, rawVal, pathname = '/') {
  if (typeof rawVal !== 'string' || !rawVal) return false;
  const decoded = decodeOnceSafe(rawVal);
  if (decoded === null) return false;
  const trimmed = decoded.trim();
  if (!trimmed || trimmed.length > 32) return false;
  if (SENSITIVE_VALUE_KEYWORDS.test(trimmed)) return false;
  if (FORBIDDEN_VALUE_CHARS.test(trimmed)) return false;
  if (containsSensitiveOrPersonalData(trimmed)) return false;

  switch (key) {
    case 'page':
      return /^\d{1,4}$/.test(trimmed);
    case 'tab':
    case 'sort':
    case 'filter':
      return SAFE_SLUG_VALUE_REGEX.test(trimmed);
    case 'view': {
      const normalizedPath = normalizePathOnly(pathname);
      if (normalizedPath !== '/pricing') return false;
      return Object.prototype.hasOwnProperty.call(PRICING_VIEW_PARAM_MAP, trimmed.toLowerCase());
    }
    default:
      return false;
  }
}

/**
 * Strict semantic validator for UTM marketing attribution values.
 */
export function isSafeMarketingValue(rawVal) {
  if (typeof rawVal !== 'string' || !rawVal) return false;
  const decoded = decodeOnceSafe(rawVal);
  if (decoded === null) return false;
  const trimmed = decoded.trim().replace(/\s+/g, ' ');
  if (!trimmed || trimmed.length > 64) return false;
  if (FORBIDDEN_VALUE_CHARS.test(trimmed)) return false;
  if (!SAFE_MARKETING_VALUE_REGEX.test(trimmed)) return false;
  if (containsSensitiveOrPersonalData(trimmed)) return false;
  return true;
}

function normalizePathOnly(pathname = '/') {
  if (!pathname || typeof pathname !== 'string') return '/';
  const withoutQuery = pathname.split('?')[0].split('#')[0];
  const segments = withoutQuery
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .split('/')
    .filter((seg) => seg && seg !== '.' && seg !== '..');
  return '/' + segments.join('/');
}

/**
 * Sanitizes pathname segments only (no query string, no hash).
 * Redacts sensitive keywords, emails, phones, UUIDs, JWTs, hex/base64 tokens, and card numbers.
 */
export function sanitizePathOnly(pathname = '/') {
  if (!pathname || typeof pathname !== 'string') return '/';
  const withoutQuery = pathname.split('?')[0].split('#')[0];

  const rawSegments = withoutQuery
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .split('/')
    .filter((seg) => seg && seg !== '.' && seg !== '..');

  const cleanSegments = rawSegments.map((rawSeg) => {
    const decoded = decodeOnceSafe(rawSeg);
    const segment = decoded !== null ? decoded : rawSeg;
    if (
      SENSITIVE_PATH_KEYWORDS.test(segment) ||
      isHighEntropySecret(segment) ||
      segment.length > 96
    ) {
      return '[redacted_sensitive]';
    }
    const redacted = redactPII(segment);
    return redacted.slice(0, 80);
  });

  return '/' + cleanSegments.join('/');
}

/**
 * Strict Vercel Analytics & legacy path sanitizer.
 * Allows only page, tab, sort, and filter query keys.
 */
export function sanitizeUrlPath(pathname, search) {
  const safePathname = sanitizePathOnly(pathname);
  if (!search) return safePathname;

  try {
    const rawQuery = typeof search === 'string' ? search.split('#')[0] : '';
    const params = new URLSearchParams(rawQuery);
    const cleanParams = new URLSearchParams();

    for (const [key, val] of params.entries()) {
      const lowerKey = key.toLowerCase();
      if (STRICT_QUERY_KEYS.has(lowerKey) && isSafeQueryValue(lowerKey, val, safePathname)) {
        const decoded = decodeOnceSafe(val);
        cleanParams.set(lowerKey, redactPII((decoded ?? val).trim()));
      }
    }

    const queryStr = cleanParams.toString();
    return queryStr ? `${safePathname}?${queryStr}` : safePathname;
  } catch {
    return safePathname;
  }
}

/**
 * Sanitizes GA4 page_path preserving only safe functional route parameters
 * (including validated canonical `view` on /pricing). Drops UTMs, search queries, tokens, and hashes.
 */
export function sanitizeGaPagePath(pathname, search = '') {
  const safePathname = sanitizePathOnly(pathname);
  if (!search) return safePathname;

  try {
    const rawQuery = typeof search === 'string' ? search.split('#')[0] : '';
    const params = new URLSearchParams(rawQuery);
    const cleanParams = new URLSearchParams();

    for (const [key, val] of params.entries()) {
      const lowerKey = key.toLowerCase();
      if (lowerKey === 'view' && isSafeQueryValue('view', val, safePathname)) {
        const canonicalView = PRICING_VIEW_PARAM_MAP[val.trim().toLowerCase()];
        cleanParams.set('view', canonicalView);
      } else if (STRICT_QUERY_KEYS.has(lowerKey) && isSafeQueryValue(lowerKey, val, safePathname)) {
        const decoded = decodeOnceSafe(val);
        cleanParams.set(lowerKey, redactPII((decoded ?? val).trim()));
      }
    }

    const queryStr = cleanParams.toString();
    return queryStr ? `${safePathname}?${queryStr}` : safePathname;
  } catch {
    return safePathname;
  }
}

/**
 * Builds an absolute sanitized GA4 page_location from the approved origin,
 * sanitized path, validated functional params, and validated UTM marketing params.
 */
export function sanitizeGaPageLocation(pathname, search = '', approvedOrigin = APPROVED_CANONICAL_ORIGIN) {
  const origin =
    typeof approvedOrigin === 'string' && /^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(approvedOrigin)
      ? approvedOrigin.replace(/\/+$/, '')
      : APPROVED_CANONICAL_ORIGIN;

  const safePathname = sanitizePathOnly(pathname);
  if (!search) return `${origin}${safePathname}`;

  try {
    const rawQuery = typeof search === 'string' ? search.split('#')[0] : '';
    const params = new URLSearchParams(rawQuery);
    const cleanParams = new URLSearchParams();

    for (const [key, val] of params.entries()) {
      const lowerKey = key.toLowerCase();
      if (lowerKey === 'view' && isSafeQueryValue('view', val, safePathname)) {
        const canonicalView = PRICING_VIEW_PARAM_MAP[val.trim().toLowerCase()];
        cleanParams.set('view', canonicalView);
      } else if (STRICT_QUERY_KEYS.has(lowerKey) && isSafeQueryValue(lowerKey, val, safePathname)) {
        const decoded = decodeOnceSafe(val);
        cleanParams.set(lowerKey, redactPII((decoded ?? val).trim()));
      } else if (GA4_ATTRIBUTION_QUERY_KEYS.has(lowerKey) && isSafeMarketingValue(val)) {
        const decoded = decodeOnceSafe(val);
        cleanParams.set(lowerKey, (decoded ?? val).trim().replace(/\s+/g, ' '));
      }
    }

    const queryStr = cleanParams.toString();
    return queryStr ? `${origin}${safePathname}?${queryStr}` : `${origin}${safePathname}`;
  } catch {
    return `${origin}${safePathname}`;
  }
}

/**
 * Extracts strictly validated marketing attribution fields for first-party beacons.
 */
export function getSafeAttributionParams(search = '') {
  const result = {
    utmSource: null,
    utmMedium: null,
    utmCampaign: null,
    utmContent: null,
    utmTerm: null,
  };
  if (!search || typeof search !== 'string') return result;

  try {
    const params = new URLSearchParams(search.split('#')[0]);
    const mapping = {
      utm_source: 'utmSource',
      utm_medium: 'utmMedium',
      utm_campaign: 'utmCampaign',
      utm_content: 'utmContent',
      utm_term: 'utmTerm',
    };
    for (const [key, prop] of Object.entries(mapping)) {
      const val = params.get(key);
      if (val && isSafeMarketingValue(val)) {
        const decoded = decodeOnceSafe(val);
        result[prop] = (decoded ?? val).trim().replace(/\s+/g, ' ');
      }
    }
  } catch {
    // ignore malformed query string
  }

  return result;
}

/**
 * Sanitizes document.referrer:
 * - Same-origin referrers keep sanitized path + safe functional params (no UTMs/secrets/hashes).
 * - External referrers keep origin only (`https://domain.com/`) so external paths/queries never leak.
 * - Non-HTTP(S) schemes or URLs with embedded credentials return empty string.
 */
export function sanitizeReferrer(rawReferrer, approvedOrigin = APPROVED_CANONICAL_ORIGIN) {
  if (!rawReferrer || typeof rawReferrer !== 'string') return '';
  try {
    const url = new URL(rawReferrer);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    if (url.username || url.password) return '';

    const normalizedHost = url.hostname.toLowerCase();
    let approvedHost = 'www.gyanvaniai.com';
    try {
      approvedHost = new URL(approvedOrigin).hostname.toLowerCase();
    } catch {
      approvedHost = 'www.gyanvaniai.com';
    }

    if (normalizedHost === approvedHost) {
      return `${approvedOrigin}${sanitizeGaPagePath(url.pathname, url.search)}`;
    }

    // External origin only (strip path, query, and hash completely)
    if (!/^[a-z0-9.-]+$/i.test(normalizedHost)) return '';
    const portPart = url.port ? `:${url.port}` : '';
    return `${url.protocol}//${normalizedHost}${portPart}/`;
  } catch {
    return '';
  }
}

/**
 * Convenience bundle for page_view payloads.
 */
export function buildSanitizedPageContext(
  pathname = '/',
  search = '',
  rawReferrer = '',
  approvedOrigin = APPROVED_CANONICAL_ORIGIN
) {
  return {
    safePathname: sanitizePathOnly(pathname),
    page_path: sanitizeGaPagePath(pathname, search),
    page_location: sanitizeGaPageLocation(pathname, search, approvedOrigin),
    page_referrer: sanitizeReferrer(rawReferrer, approvedOrigin),
  };
}

// ─── SPA Navigation History Tracking (for 404 referrer & navigation_type) ───
let _previousSpaRoute = null;
let _currentSpaRoute = null;

export function resetSpaNavigationState() {
  _previousSpaRoute = null;
  _currentSpaRoute = null;
}

export function recordSpaRoute(pathname = '/') {
  const safePath = sanitizePathOnly(pathname);
  if (_currentSpaRoute === safePath) {
    return { previous: _previousSpaRoute, current: _currentSpaRoute };
  }
  _previousSpaRoute = _currentSpaRoute;
  _currentSpaRoute = safePath;
  return { previous: _previousSpaRoute, current: _currentSpaRoute };
}

export function getPreviousSpaRoute(currentPathname = '/') {
  const safeCurrent = sanitizePathOnly(currentPathname);
  if (_currentSpaRoute === safeCurrent) {
    return _previousSpaRoute;
  }
  return _currentSpaRoute;
}

/**
 * Resolves sanitized parameters for GA4 `page_not_found` events.
 * Distinguishes in-app SPA navigation from external referrers and direct visits.
 */
export function resolveNotFoundNavigation(
  requestedPathname = '/',
  rawReferrer = '',
  approvedOrigin = APPROVED_CANONICAL_ORIGIN
) {
  const requested_path = sanitizePathOnly(requestedPathname);
  const previousSpa = getPreviousSpaRoute(requested_path);

  if (previousSpa && previousSpa !== requested_path) {
    return {
      requested_path,
      referrer_path: previousSpa,
      navigation_type: 'spa',
    };
  }

  const safeRef = sanitizeReferrer(rawReferrer, approvedOrigin);
  if (safeRef) {
    return {
      requested_path,
      referrer_path: safeRef,
      navigation_type: 'external',
    };
  }

  return {
    requested_path,
    referrer_path: 'direct',
    navigation_type: 'direct',
  };
}
