/**
 * Centralized analytics utility for Gyan VaniAi
 * Dual-dispatches consent-verified, environment-gated, PII-sanitized events
 * to both Vercel Analytics (@vercel/analytics) and Google Analytics 4 (window.gtag).
 *
 * Usage:
 *   import { trackEvent, trackBookDemo } from '../utils/analytics';
 *   trackBookDemo('hero-slide-1');
 */

import { track } from '@vercel/analytics';
import {
  EVENT_CATEGORIES,
  FUNNEL_STAGES,
  GA4_EVENT_MAPPING,
  resolveEventTarget,
  sanitizeEventParams,
} from './analyticsMap.js';
import {
  APPROVED_CANONICAL_ORIGIN,
  sanitizeGaPageLocation,
  sanitizeGaPagePath,
  resolveNotFoundNavigation,
} from './urlPrivacy.js';
import { getConsentCapabilities } from './privacyConsent.js';

const DEFAULT_DEDUPE_WINDOW_MS = 800;
const _recentEvents = new Map();

/**
 * Resets recent-event deduplication cache (primarily for unit testing).
 */
export function resetAnalyticsDedup() {
  _recentEvents.clear();
}

function isDuplicateDispatch(dedupeKey, windowMs) {
  if (!dedupeKey || windowMs <= 0) return false;
  const now = Date.now();
  const prev = _recentEvents.get(dedupeKey);
  if (typeof prev === 'number' && now - prev < windowMs) {
    return true;
  }
  _recentEvents.set(dedupeKey, now);
  if (_recentEvents.size > 100) {
    for (const [k, ts] of _recentEvents.entries()) {
      if (now - ts >= 10000) {
        _recentEvents.delete(k);
      }
    }
  }
  return false;
}

/**
 * Fire a custom analytics event through both Vercel Analytics and GA4
 * strictly when running on the approved production hostname with affirmative
 * analytics consent (and not overridden by GPC).
 *
 * @param {string} eventName - Event helper name or GA4 event name.
 * @param {Record<string, string|number|boolean>} [properties] - Optional metadata (strictly sanitized).
 * @param {Object} [options] - Optional dispatch behavior controls.
 * @param {boolean} [options.skipGA4] - Skip GA4 gtag dispatch.
 * @param {boolean} [options.skipVercel] - Skip Vercel Analytics dispatch.
 * @param {boolean} [options.dedupe] - Deduplicate identical overlapping events (default true).
 * @param {number} [options.dedupeWindowMs] - Deduplication cooldown window in ms (default 800).
 * @param {string} [options.dedupeKey] - Custom deduplication key.
 * @param {boolean} [options.verifiedOutcome] - Explicit flag required only for confirmed externalOnly outcomes.
 * @returns {boolean} True if at least one provider accepted the event, false otherwise.
 */
export function trackEvent(eventName, properties = {}, options = {}) {
  try {
    const caps = getConsentCapabilities();
    if (!caps.canTrackAnalytics) {
      return false;
    }

    const target = resolveEventTarget(eventName);
    if (!target || !target.ga4Event) {
      return false;
    }
    if (target.externalOnly && !options.verifiedOutcome) {
      return false;
    }

    const enrichedProps = { ...(properties && typeof properties === 'object' ? properties : {}) };
    if (typeof window !== 'undefined' && window.location) {
      if (!enrichedProps.page_path && !enrichedProps.pagePath) {
        enrichedProps.page_path = sanitizeGaPagePath(
          window.location.pathname,
          window.location.search || ''
        );
      }
      if (!enrichedProps.page_location && !enrichedProps.pageLocation) {
        enrichedProps.page_location = sanitizeGaPageLocation(
          window.location.pathname,
          window.location.search || '',
          APPROVED_CANONICAL_ORIGIN
        );
      }
    }

    const cleanParams = sanitizeEventParams(enrichedProps);
    const shouldDedupe = options.dedupe !== false;
    const dedupeWindowMs =
      typeof options.dedupeWindowMs === 'number' ? options.dedupeWindowMs : DEFAULT_DEDUPE_WINDOW_MS;
    const dedupeKey = options.dedupeKey || `${target.ga4Event}:${JSON.stringify(cleanParams)}`;

    if (shouldDedupe && isDuplicateDispatch(dedupeKey, dedupeWindowMs)) {
      return false;
    }

    let vercelSent = false;
    if (!options.skipVercel && typeof track === 'function') {
      try {
        track(target.vercelEvent, cleanParams);
        vercelSent = true;
      } catch {
        vercelSent = false;
      }
    }

    let ga4Sent = false;
    if (!options.skipGA4 && typeof window !== 'undefined' && typeof window.gtag === 'function') {
      try {
        window.gtag('event', target.ga4Event, cleanParams);
        ga4Sent = true;
      } catch {
        ga4Sent = false;
      }
    }

    return Boolean(vercelSent || ga4Sent);
  } catch {
    return false;
  }
}

// ─── Convenience helpers (backwards-compatible signatures) ──────────────────

/** Fired when any primary CTA (Book Demo / Request Consultation) is clicked. */
export const trackBookDemo = (source = 'unknown', extra = {}) =>
  trackEvent('book_demo_click', { source, ...(extra || {}) });

/** Fired when a WhatsApp link is clicked anywhere on the site. */
export const trackWhatsAppClick = (source = 'unknown', extra = {}) =>
  trackEvent('whatsapp_click', { source, contact_method: 'whatsapp', ...(extra || {}) });

/** Fired when a Telegram bot link (@Gyanvaniaibot) is clicked anywhere on the site. */
export const trackTelegramClick = (source = 'unknown', extra = {}) =>
  trackEvent('telegram_click', { source, contact_method: 'telegram', ...(extra || {}) });

/**
 * Fired ONLY after a verified 2xx backend response confirming lead creation.
 * Maps to Vercel `contact_form_submit` and GA4 `generate_lead`.
 */
export const trackContactFormSubmit = (meta = {}) =>
  trackEvent(
    'contact_form_submit',
    {
      contact_method: 'form',
      ...(meta && typeof meta === 'object' ? meta : {}),
    },
    { dedupeWindowMs: 3000 }
  );

/** Fired when a pricing plan, partnership tier, or add-on CTA is clicked. */
export const trackPricingPlanClick = (plan = 'unknown', extra = {}) =>
  trackEvent('pricing_plan_click', {
    plan_name: plan,
    ...(extra && typeof extra === 'object' ? extra : {}),
  });

/** Fired when the pricing page or pricing section enters view. */
export const trackPricingView = (extra = {}) =>
  trackEvent(
    'pricing_view',
    { ...(extra && typeof extra === 'object' ? extra : {}) },
    { dedupeWindowMs: 2000 }
  );

/** Fired when the visitor switches tabs on /pricing (partnerships <-> saas). */
export const trackPricingViewModeChange = (fromViewMode = 'partnerships', viewMode = 'saas', extra = {}) =>
  trackEvent(
    'pricing_view_mode_change',
    {
      from_view_mode: fromViewMode,
      view_mode: viewMode,
      source: 'pricing_mode_switcher',
      ...(extra && typeof extra === 'object' ? extra : {}),
    },
    { dedupeWindowMs: 500 }
  );

/**
 * Fired when a visitor reaches a missing route, missing blog article, or invalid dynamic page.
 * Distinguishes in-app SPA navigation from external referrers and direct visits using sanitized paths.
 */
export const trackPageNotFound = (meta = {}) => {
  const rawPath =
    meta?.requested_path ||
    (typeof window !== 'undefined' && window.location ? window.location.pathname : '/');
  const rawReferrer = typeof document !== 'undefined' ? document.referrer || '' : '';
  const navCtx = resolveNotFoundNavigation(rawPath, rawReferrer, APPROVED_CANONICAL_ORIGIN);

  return trackEvent(
    'page_not_found',
    {
      requested_path: navCtx.requested_path,
      referrer_path: meta?.referrer_path || navCtx.referrer_path,
      navigation_type: meta?.navigation_type || navCtx.navigation_type,
      source: meta?.source || 'unknown_route',
    },
    { dedupeWindowMs: 2500 }
  );
};

/** Fired when an email link is clicked. */
export const trackEmailClick = (source = 'unknown', extra = {}) =>
  trackEvent('email_click', { source, contact_method: 'email', ...(extra || {}) });

/** Fired when the 7-Day Live Demo modal is actually opened (deduplicated per open). */
export const trackLiveDemoModalOpen = (source = 'unknown', extra = {}) =>
  trackEvent(
    'live_demo_modal_open',
    { source, ...(extra && typeof extra === 'object' ? extra : {}) },
    { dedupeWindowMs: 1500 }
  );

/** Fired when the visitor launches the external demo sandbox (connect.gyanvaniai.com). */
export const trackDemoLaunch = (source = 'unknown', extra = {}) =>
  trackEvent(
    'demo_launch_click',
    {
      source,
      contact_method: 'external_demo_portal',
      destination: 'connect.gyanvaniai.com',
      ...(extra && typeof extra === 'object' ? extra : {}),
    },
    { dedupeWindowMs: 1500 }
  );

/** Fired when the user scrolls to 50% of the page. */
export const trackScroll50 = () => trackEvent('scroll_50');

/** Fired when the user scrolls to 90% of the page. */
export const trackScroll90 = () => trackEvent('scroll_90');

/**
 * Track conversion funnel progression (sanitized & consent-gated).
 */
export const trackFunnelStage = (stage, data = {}) => {
  if (!getConsentCapabilities().canTrackAnalytics) {
    return false;
  }

  const eventName = `funnel_${stage}`;
  const dispatched = trackEvent(eventName, {
    stage,
    ...(data && typeof data === 'object' ? data : {}),
  });

  try {
    if (dispatched && typeof window !== 'undefined' && window.sessionStorage) {
      const funnel = JSON.parse(sessionStorage.getItem('funnel_stages') || '[]');
      funnel.push({ stage, time: Date.now() });
      sessionStorage.setItem('funnel_stages', JSON.stringify(funnel));
    }
  } catch {
    // Silently fail if sessionStorage is unavailable
  }

  return dispatched;
};

export { EVENT_CATEGORIES, FUNNEL_STAGES, GA4_EVENT_MAPPING };
