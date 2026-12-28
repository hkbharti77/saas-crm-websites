/**
 * Centralized Privacy, Consent Governance, GPC, and Environment Eligibility Utility.
 *
 * - Strictly SSR-safe: never reads window, document, navigator, or localStorage at import time.
 * - Enforces exact production hostname matching (www.gyanvaniai.com only) and blocks local,
 *   preview (*.vercel.app), staging, unknown, and automated testing environments.
 * - Detects W3C Global Privacy Control (navigator.globalPrivacyControl === true) separately
 *   from legacy Do Not Track signals and prevents old stored consent from silently overriding GPC.
 */

export const GA_MEASUREMENT_ID = 'G-RN6FQWDQ6M';
export const CLARITY_PROJECT_ID = 'xfxahvnxk7';
export const CLOUDFLARE_BEACON_TOKEN = 'e68d0475ffde4e0ba1f1c7e1250d9e69';
export const COOKIE_CONSENT_KEY = 'gyanvaniai_cookie_consent';

export const APPROVED_PRODUCTION_HOSTNAMES = Object.freeze(['www.gyanvaniai.com']);

export const ESSENTIAL_PREFS = Object.freeze({
  necessary: true,
  functional: false,
  analytics: false,
  sessionReplay: false,
  marketing: false,
});

export const ALL_PREFS = Object.freeze({
  necessary: true,
  functional: true,
  analytics: true,
  sessionReplay: true,
  marketing: true,
});

export const BALANCED_PREFS = Object.freeze({
  necessary: true,
  functional: true,
  analytics: true,
  sessionReplay: false,
  marketing: false,
});

function getRuntimeWindow(ctx) {
  if (ctx && Object.prototype.hasOwnProperty.call(ctx, 'windowObj')) {
    return ctx.windowObj;
  }
  return typeof window !== 'undefined' ? window : undefined;
}

function getRuntimeNavigator(ctx) {
  if (ctx && Object.prototype.hasOwnProperty.call(ctx, 'navigatorObj')) {
    return ctx.navigatorObj;
  }
  const win = getRuntimeWindow(ctx);
  if (win && typeof win.navigator !== 'undefined') {
    return win.navigator;
  }
  return typeof navigator !== 'undefined' ? navigator : undefined;
}

function getRuntimeStorage(ctx) {
  if (ctx && Object.prototype.hasOwnProperty.call(ctx, 'storage')) {
    return ctx.storage;
  }
  const win = getRuntimeWindow(ctx);
  if (!win) return undefined;
  try {
    return win.localStorage;
  } catch {
    return undefined;
  }
}

function getRuntimeProcess(ctx) {
  if (ctx && Object.prototype.hasOwnProperty.call(ctx, 'processObj')) {
    return ctx.processObj;
  }
  return typeof process !== 'undefined' ? process : undefined;
}

function getRuntimeMetaEnv(ctx) {
  if (ctx && Object.prototype.hasOwnProperty.call(ctx, 'metaEnv')) {
    return ctx.metaEnv;
  }
  try {
    return typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Normalizes a hostname string without mutating unrelated host labels.
 */
export function normalizeHostname(rawHostname) {
  if (typeof rawHostname !== 'string') return '';
  return rawHostname.trim().toLowerCase();
}

/**
 * Exact allowlist check for approved production hostnames.
 * Intentionally rejects localhost, 127.0.0.1, ::1, [::1], *.vercel.app,
 * staging/preview subdomains, apex redirects, and unknown hosts.
 */
export function isApprovedProductionHostname(hostname) {
  const normalized = normalizeHostname(hostname);
  if (!normalized) return false;
  return APPROVED_PRODUCTION_HOSTNAMES.includes(normalized);
}

/**
 * Detects automated browser / synthetic testing harnesses.
 */
export function isAutomatedTestEnvironment(ctx = {}) {
  const win = getRuntimeWindow(ctx);
  const nav = getRuntimeNavigator(ctx);
  const proc = getRuntimeProcess(ctx);
  const metaEnv = getRuntimeMetaEnv(ctx);

  if (nav && nav.webdriver === true) return true;
  if (
    win &&
    Boolean(
      win.Cypress ||
        win.__nightmare ||
        win.__playwright__binding__ ||
        win.__pwInitScripts
    )
  ) {
    return true;
  }
  if (nav && typeof nav.userAgent === 'string' && /\bjsdom\b/i.test(nav.userAgent)) {
    return true;
  }
  if (metaEnv && metaEnv.MODE === 'test') {
    return true;
  }
  if (
    proc &&
    proc.env &&
    (proc.env.NODE_ENV === 'test' || Boolean(proc.env.VITEST) || Boolean(proc.env.JEST_WORKER_ID))
  ) {
    return true;
  }
  return false;
}

/**
 * Returns true ONLY in a non-automated browser on the exact approved HTTPS production hostname.
 * Never relies on import.meta.env.PROD alone.
 */
export function isProductionAnalyticsEligible(ctx = {}) {
  const win = getRuntimeWindow(ctx);
  if (!win || !win.location) return false;

  const protocol = typeof win.location.protocol === 'string' ? win.location.protocol.trim().toLowerCase() : '';
  if (protocol && protocol !== 'https:') return false;

  const hostname = normalizeHostname(win.location.hostname);
  if (!isApprovedProductionHostname(hostname)) return false;

  if (isAutomatedTestEnvironment(ctx)) return false;

  return true;
}

/**
 * Detects W3C Global Privacy Control (navigator.globalPrivacyControl === true).
 * Strictly distinct from legacy Do Not Track (navigator.doNotTrack).
 */
export function isGpcActive(ctx = {}) {
  const nav = getRuntimeNavigator(ctx);
  return Boolean(nav && nav.globalPrivacyControl === true);
}

/**
 * Reads and parses persisted cookie consent safely (SSR-safe).
 */
export function readStoredConsent(ctx = {}) {
  const storage = getRuntimeStorage(ctx);
  if (!storage || typeof storage.getItem !== 'function') return null;

  try {
    const raw = storage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Normalizes a partial preference map while guaranteeing necessary: true.
 */
export function normalizePreferences(rawPrefs) {
  if (!rawPrefs || typeof rawPrefs !== 'object') {
    return { ...ESSENTIAL_PREFS };
  }
  return {
    necessary: true,
    functional: Boolean(rawPrefs.functional),
    analytics: Boolean(rawPrefs.analytics),
    sessionReplay: Boolean(rawPrefs.sessionReplay),
    marketing: Boolean(rawPrefs.marketing),
  };
}

export function hasAnyOptionalConsent(preferences) {
  if (!preferences || typeof preferences !== 'object') return false;
  return Boolean(
    preferences.functional ||
      preferences.analytics ||
      preferences.sessionReplay ||
      preferences.marketing
  );
}

/**
 * Resolves effective consent state applying:
 * 1. Default-denied privacy by design when no consent is stored.
 * 2. Active GPC enforcement that prevents prior stored consent from silently
 *    overriding GPC unless explicitly re-confirmed while GPC was active (gpcOverride === true).
 * 3. Granular category preservation when consent is active and not overridden by GPC.
 */
export function resolveEffectiveConsent(ctx = {}) {
  const gpcActive =
    typeof ctx.gpcActive === 'boolean' ? ctx.gpcActive : isGpcActive(ctx);
  const savedConsent = Object.prototype.hasOwnProperty.call(ctx, 'savedConsent')
    ? ctx.savedConsent
    : readStoredConsent(ctx);

  if (!savedConsent || typeof savedConsent !== 'object' || !savedConsent.preferences) {
    return {
      status: gpcActive ? 'gpc_enforced' : 'unset',
      hasStoredConsent: false,
      gpcActive,
      gpcSupersededStoredConsent: false,
      preferences: { ...ESSENTIAL_PREFS },
    };
  }

  if (gpcActive && savedConsent.gpcOverride !== true) {
    return {
      status: 'gpc_enforced',
      hasStoredConsent: true,
      gpcActive: true,
      gpcSupersededStoredConsent: hasAnyOptionalConsent(savedConsent.preferences),
      preferences: { ...ESSENTIAL_PREFS },
    };
  }

  const preferences = normalizePreferences(savedConsent.preferences);
  return {
    status: savedConsent.status || 'custom',
    hasStoredConsent: true,
    gpcActive,
    gpcSupersededStoredConsent: false,
    preferences,
  };
}

/**
 * Detects privacy-sensitive routes (e.g. /unsubscribe) where optional analytics,
 * session replay, marketing tags, and auto-loaded widgets must remain disabled.
 */
export function isSensitivePrivacyRoute(ctx = {}) {
  const win = getRuntimeWindow(ctx);
  const rawPath =
    typeof ctx.pathname === 'string'
      ? ctx.pathname
      : win && win.location && typeof win.location.pathname === 'string'
        ? win.location.pathname
        : '';
  const normalized = rawPath.split('?')[0].split('#')[0].trim().toLowerCase().replace(/\/+$/, '');
  return normalized === '/unsubscribe' || normalized.startsWith('/unsubscribe/');
}

/**
 * Computes effective runtime telemetry & widget eligibility across environment, GPC, and consent.
 */
export function getConsentCapabilities(ctx = {}) {
  const eligible = isProductionAnalyticsEligible(ctx);
  const sensitiveRoute = isSensitivePrivacyRoute(ctx);
  const consent = resolveEffectiveConsent(ctx);
  const { preferences } = consent;

  if (sensitiveRoute) {
    return {
      eligible,
      sensitiveRoute: true,
      status: consent.status,
      hasStoredConsent: consent.hasStoredConsent,
      gpcActive: consent.gpcActive,
      gpcSupersededStoredConsent: consent.gpcSupersededStoredConsent,
      preferences: { ...ESSENTIAL_PREFS },
      canTrackAnalytics: false,
      canTrackSessionReplay: false,
      canTrackMarketing: false,
      canLoadCloudflare: false,
      canLoadChatWidget: false,
      canLoadChatWidgetOnInteraction: false,
    };
  }

  return {
    eligible,
    sensitiveRoute: false,
    status: consent.status,
    hasStoredConsent: consent.hasStoredConsent,
    gpcActive: consent.gpcActive,
    gpcSupersededStoredConsent: consent.gpcSupersededStoredConsent,
    preferences,
    canTrackAnalytics: eligible && preferences.analytics === true,
    canTrackSessionReplay: eligible && preferences.sessionReplay === true,
    canTrackMarketing: eligible && preferences.marketing === true,
    canLoadCloudflare: eligible && preferences.analytics === true,
    canLoadChatWidget: eligible && preferences.functional === true,
    canLoadChatWidgetOnInteraction: eligible,
  };
}

/**
 * Builds the 4-field Google Consent Mode v2 payload.
 */
export function buildGoogleConsentUpdatePayload(preferences) {
  const prefs = normalizePreferences(preferences);
  return {
    analytics_storage: prefs.analytics ? 'granted' : 'denied',
    ad_storage: prefs.marketing ? 'granted' : 'denied',
    ad_user_data: prefs.marketing ? 'granted' : 'denied',
    ad_personalization: prefs.marketing ? 'granted' : 'denied',
  };
}

/**
 * Builds the Microsoft Clarity Consent Mode v2 payload.
 */
export function buildClarityConsentV2Payload(preferences) {
  const prefs = normalizePreferences(preferences);
  const analyticsState = prefs.sessionReplay ? 'granted' : 'denied';
  const adState = prefs.sessionReplay && prefs.marketing ? 'granted' : 'denied';
  return {
    analytics_Storage: analyticsState,
    ad_Storage: adState,
    analytics_storage: analyticsState,
    ad_storage: adState,
  };
}
