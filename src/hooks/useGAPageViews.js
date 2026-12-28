import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { BACKEND_URL } from '../config/apiConfig.js';
import { getConsentCapabilities } from '../utils/privacyConsent.js';
import {
  APPROVED_CANONICAL_ORIGIN,
  redactPII,
  sanitizeUrlPath,
  sanitizePathOnly,
  sanitizeGaPagePath,
  sanitizeGaPageLocation,
  sanitizeReferrer,
  getSafeAttributionParams,
  buildSanitizedPageContext,
  recordSpaRoute,
  resetSpaNavigationState,
} from '../utils/urlPrivacy.js';
import {
  ROUTE_META_READY_EVENT,
  DEFAULT_SITE_TITLE,
  resolveRouteSeoMeta,
} from '../utils/routeSeoMeta.js';

export {
  redactPII,
  sanitizeUrlPath,
  sanitizePathOnly,
  sanitizeGaPagePath,
  sanitizeGaPageLocation,
  sanitizeReferrer,
  getSafeAttributionParams,
  buildSanitizedPageContext,
  recordSpaRoute,
  resetSpaNavigationState,
};

/**
 * Fires sanitized GA4 `page_view` and first-party beacon once per eligible navigation:
 * - Explicitly sets sanitized `page_location`, `page_path`, and `page_referrer` on both
 *   `gtag('set', ...)` (protecting automatic SDK events) and `gtag('event', 'page_view', ...)`.
 * - Resolves route-specific SEO titles reliably (never emitting stale titles from prior routes
 *   or `"Loading article..."` on async dynamic blog/category pages).
 * - Deduplicates `?view=` tab switches on `/pricing` so `pricing_view_mode_change` never causes
 *   duplicate `page_view` hits.
 * - Cancels pending callbacks cleanly during rapid navigation and React StrictMode double-mounts.
 */
export function useGAPageViews() {
  const location = useLocation();
  const lastDispatchedPathRef = useRef(null);
  const navSequenceRef = useRef(0);
  const [consentVersion, setConsentVersion] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onConsentUpdate = () => {
      const caps = getConsentCapabilities();
      if (!caps.canTrackAnalytics) {
        lastDispatchedPathRef.current = null;
      }
      setConsentVersion((v) => v + 1);
    };
    window.addEventListener('cookie-consent-updated', onConsentUpdate);
    return () => window.removeEventListener('cookie-consent-updated', onConsentUpdate);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const pageCtx = buildSanitizedPageContext(
      location.pathname,
      location.search,
      typeof document !== 'undefined' ? document.referrer : '',
      APPROVED_CANONICAL_ORIGIN
    );

    // Record SPA history immediately (even if analytics consent is denied, so 404 source tracking stays accurate without storing PII)
    recordSpaRoute(pageCtx.safePathname);

    const caps = getConsentCapabilities();
    if (!caps.canTrackAnalytics) {
      lastDispatchedPathRef.current = null;
      return undefined;
    }

    // Always keep GA4 global page context sanitized so automatic SDK events never leak raw URLs
    if (typeof window.gtag === 'function') {
      try {
        window.gtag('set', {
          page_location: pageCtx.page_location,
          page_path: pageCtx.page_path,
          page_referrer: pageCtx.page_referrer || '',
        });
      } catch {
        // Non-blocking
      }
    }

    // Prevent duplicate page_view on StrictMode double-mounts or tab-only query updates (e.g. /pricing -> /pricing?view=saas)
    if (lastDispatchedPathRef.current === pageCtx.safePathname) {
      return undefined;
    }

    const activeNavId = ++navSequenceRef.current;
    let cancelled = false;
    let rafId = null;
    let usedTimeout = false;

    const dispatchPageView = (resolvedTitle) => {
      if (cancelled || activeNavId !== navSequenceRef.current) return;
      const latestCaps = getConsentCapabilities();
      if (!latestCaps.canTrackAnalytics) {
        lastDispatchedPathRef.current = null;
        return;
      }
      if (lastDispatchedPathRef.current === pageCtx.safePathname) return;
      lastDispatchedPathRef.current = pageCtx.safePathname;

      const safeTitle = redactPII(resolvedTitle || DEFAULT_SITE_TITLE);

      // 1. Google Analytics 4 Dispatch
      if (typeof window.gtag === 'function') {
        try {
          window.gtag('set', {
            page_location: pageCtx.page_location,
            page_path: pageCtx.page_path,
            page_referrer: pageCtx.page_referrer || '',
          });
          const payload = {
            page_path: pageCtx.page_path,
            page_location: pageCtx.page_location,
            page_title: safeTitle,
          };
          if (pageCtx.page_referrer) {
            payload.page_referrer = pageCtx.page_referrer;
          }
          window.gtag('event', 'page_view', payload);
        } catch {
          // Non-blocking
        }
      }

      // 2. First-Party Native Visitor Telemetry (sanitized path, referrer & validated UTMs)
      try {
        const backendBase = BACKEND_URL || 'https://api-cms.gyanvaniai.info';

        let countryCode = null;
        let countryName = null;
        try {
          const geoRaw = localStorage.getItem('gyanvaniai_visitor_geo');
          if (geoRaw) {
            const geo = JSON.parse(geoRaw);
            countryCode = geo.country || geo.countryCode || null;
            countryName = geo.countryName || null;
          }
        } catch {
          // ignore
        }

        const safeUtm = getSafeAttributionParams(location.search);

        const payload = JSON.stringify({
          path: pageCtx.page_path,
          title: safeTitle,
          referrer: pageCtx.page_referrer || null,
          hostname: window.location.hostname,
          channel: 'crm',
          consent: true,
          countryCode,
          countryName,
          utmSource: safeUtm.utmSource,
          utmMedium: safeUtm.utmMedium,
          utmCampaign: safeUtm.utmCampaign,
          event: 'pageview',
          flag: 'consent_granted',
        });

        const hitEndpoint = `${backendBase}/api/public/analytics/hit`;
        if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
          navigator.sendBeacon(hitEndpoint, new Blob([payload], { type: 'application/json' }));
        } else {
          fetch(hitEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload,
            keepalive: true,
          }).catch(() => {});
        }
      } catch {
        // Non-blocking
      }
    };

    const scheduleDispatch = (title) => {
      if (typeof window.requestAnimationFrame === 'function') {
        rafId = window.requestAnimationFrame(() => dispatchPageView(title));
      } else {
        usedTimeout = true;
        rafId = setTimeout(() => dispatchPageView(title), 0);
      }
    };

    const routeMeta = resolveRouteSeoMeta(location.pathname);

    if (!routeMeta.isDynamicPending) {
      scheduleDispatch(routeMeta.title || (typeof document !== 'undefined' ? document.title : DEFAULT_SITE_TITLE));
      return () => {
        cancelled = true;
        if (rafId !== null) {
          if (!usedTimeout && typeof window.cancelAnimationFrame === 'function') {
            window.cancelAnimationFrame(rafId);
          } else {
            clearTimeout(rafId);
          }
        }
      };
    }

    // Dynamic async routes (/blog/:slug not in static fallbacks, /category/:slug):
    // Wait until the route resolves real metadata (or confirms 404) before emitting page_view.
    const handleMetaReady = (event) => {
      if (cancelled || activeNavId !== navSequenceRef.current) return;
      const detail = event?.detail;
      if (!detail || !detail.pathname) return;
      if (sanitizePathOnly(detail.pathname) !== pageCtx.safePathname) return;
      if (detail.status === 'error') {
        // Do not emit fake article or 404 page_view during temporary CMS/network outages
        return;
      }
      scheduleDispatch(detail.title || DEFAULT_SITE_TITLE);
    };

    window.addEventListener(ROUTE_META_READY_EVENT, handleMetaReady);
    return () => {
      cancelled = true;
      window.removeEventListener(ROUTE_META_READY_EVENT, handleMetaReady);
      if (rafId !== null) {
        if (!usedTimeout && typeof window.cancelAnimationFrame === 'function') {
          window.cancelAnimationFrame(rafId);
        } else {
          clearTimeout(rafId);
        }
      }
    };
  }, [location.pathname, location.search, consentVersion]);
}
