# Phase 0 Implementation & Release QA Report

**Project:** GyanVaniAI Technologies (`saas-crm-websites`)  
**Canonical Production URL:** `https://www.gyanvaniai.com`  
**Review Date:** 2026-12-28  
**Reviewer Role:** Independent Senior QA & Production Release Reviewer  
**Base Commit (`HEAD`):** `13df327` (`fix(ui): make GuidesAndResources.css theme-aware across light and dark modes`)  
**Deployment Action:** **None** (no automatic deployment executed)

---

## Executive Summary & Final Recommendation

### Final Decision: **NO-GO for direct production promotion / GO for Vercel Preview deployment first**

Local code quality, privacy safeguards, analytics sanitization, routing parity, and automated Phase 0 test suites are strong:
- **Phase 0 targeted automated tests:** **56/56 assertions/tests passed** (`consent-lifecycle`: 22/22 internal checks, `conversion-tracking`: 11/11, `page-tracking`: 6/6, `cms-feeds`: 7/7, `routing-regressions`: 4/4, `contact-ux`: 6/6).
- **ESLint (`npm.cmd run lint`):** **0 errors** (2 pre-existing warnings).
- **Production build (`npm.cmd run build`):** **Exit 0**, **60 prerendered HTML pages**, `audit:seo` **0 issues** (`57/57` unique canonicals, titles, descriptions synced with `public/sitemap.xml` and `seoRouteRegistry.js`).
- **Route parity:** **42/42** `<Route>` paths match exactly between `src/App.jsx` and `src/entry-server.jsx`.
- **Defect caught & fixed during this QA pass:** Removed static `Cache-Control` overrides for `/blog-sitemap.xml`, `/api/blog-sitemap`, and `/rss.xml` in `vercel.json` so Vercel does not cache upstream `502`/`504` XML error responses for 30–60 minutes (handlers already emit explicit `Cache-Control` per response status).

**Why direct production promotion is NO-GO right now (must clear on Preview + Backend first):**
1. **Browser QA is `BLOCKED`:** Visual regression, mobile layout (`390x844`), live Tab/focus traversal, and runtime browser console checks could not run because Chrome DevTools remote debugging was unavailable (`ENOENT` on `DevToolsActivePort`).
2. **No Preview deployment has been verified yet:** Edge behavior of `/api/blog-post` (`includeFiles: "dist/{index.html,404.html}"`), `/unsubscribe` response headers, `/admin` HTTP `404`, and preview-hostname analytics blocking must be verified on a live Vercel Preview URL.
3. **External CMS uptime & feed shadowing (`SEO-001`):** A prior probe observed `https://api-cms.gyanvaniai.info/api/public/posts?limit=3` timing out (`10006ms`). In addition, `public/rss.xml` (4,559 bytes, referenced by `audit-aeo.js` and `audit-regressions.test.mjs`) shadows Vercel's `/rss.xml -> /api/rss` rewrite in production.
4. **Automated unsubscribe backend missing (`ROUTE-001`):** No RFC 8058 one-click or token-verified unsubscribe endpoint exists in the backend; `/unsubscribe` honestly logs manual DPDP Act 2023 consent-withdrawal tickets via `POST /api/public/privacy-requests`.

Once those Preview checks pass, Chrome visual/console checks run cleanly, and backend CMS uptime is confirmed, the release is ready for production promotion.

---

## Status Legend

- **PASS:** Fully implemented and verified within the stated environment scope.
- **PARTIAL:** Implementation is complete locally, but an external dependency, backend capability, or live Preview/Production check remains open.
- **FAIL:** Known defect or mismatch requiring action.
- **BLOCKED:** Verification could not be executed due to environment/tooling availability.
- **NOT APPLICABLE:** Outside Phase 0 scope or not present in this repository.

---

## Mandatory P0 Issues

| Issue ID | Original Problem | Root Cause | Implemented Solution | Modified / Added Files | Verification Evidence | Test Result | Remaining Dependency | Deployment Readiness |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **GA-001** | Conversion helpers dispatched only to `@vercel/analytics`, not GA4 (`G-RN6FQWDQ6M`). | `src/utils/analytics.js` lacked consent-aware `window.gtag('event', ...)` dispatch and centralized event mapping. | Added centralized mapping (`src/utils/analyticsMap.js`), upgraded `trackEvent()` to dual-dispatch to Vercel + GA4 with strict allowlist/PII sanitization and dedup (`800ms`, `3000ms` lead), gated `generate_lead` on confirmed backend success, blocked fake `externalOnly` outcomes (`book_demo`, `start_trial`, `sign_up`, `purchase`) unless `verifiedOutcome` is explicitly set. Documented in `docs/analytics-events.md`. | `src/utils/analytics.js`, `src/utils/analyticsMap.js`, `src/utils/blogAnalytics.js`, `docs/analytics-events.md`, `src/components/ContactModal.jsx`, `src/components/ContactSection.jsx`, `src/components/Pricing.jsx`, `src/pages/PlanDetailPage.jsx`, CTA pages | `conversion-tracking.test.mjs`: **11/11 passed**; single `gtag/js` load verified in `dist/index.html` (`1` gtag, `0` GTM); zero duplicate GA4 dispatches (`blog_share` uses `skipGA4: true`). | **PASS** *(Local)* | Mark GA4 key events in GA4 Admin; verify external outcomes separately in `connect.gyanvaniai.com`. | Ready (requires GA4 Admin setup post-deploy) |
| **GA-002** | Manual `page_view` omitted `page_location`; raw query/path/referrer values risked leaking secrets/PII. | `useGAPageViews.js` and `index.html` did not enforce allowlisted `page_location`, `page_path`, and `page_referrer` on both `gtag('set', ...)` and `page_view`. | Added `src/utils/urlPrivacy.js` and inline sanitizer mirror in `index.html`; strips sensitive params (`token`, `password`, `email`, `phone`, `auth`, `otp`, etc.), validates allowlisted UTMs and `/pricing?view=`, redacts PII/tokens in path segments, sanitizes referrers, keeps functional URLs intact. | `src/utils/urlPrivacy.js`, `src/hooks/useGAPageViews.js`, `index.html`, `src/utils/analytics.js` | `page-tracking.test.mjs`: **6/6 passed** including synthetic `/pricing?token=TEST_SECRET&utm_source=facebook`, `/blog/search?q=test@example.com`, `/unsubscribe?token=TEST_SECRET`. Zero `TEST_SECRET` / `test@example.com` leakage. | **PASS** *(Local)* | Verify real network `collect` requests in GA4 DebugView on production post-deploy. | Ready |
| **SEO-001** | Serverless feeds (`api/blog-sitemap.js`, `api/rss.js`) fell back to `http://localhost:5000` and returned empty `200` XML on CMS failure. | Missing shared server CMS resolver and upstream error handling. | Added shared `api/_cms.js` with `https://api-cms.gyanvaniai.info` production fallback, localhost blocking in production/cloud, `8s` timeout, published-only filter, URL dedup, XML escaping, warm-instance last-good cache, and `502`/`504` error responses (`no-store, max-age=0`). **QA fix applied:** removed static `Cache-Control` headers on `/blog-sitemap.xml`, `/api/blog-sitemap`, and `/rss.xml` in `vercel.json` so edge caches do not persist `502`/`504` errors. | `api/_cms.js`, `api/blog-sitemap.js`, `api/rss.js`, `src/config/apiConfig.js`, `vercel.json` | `cms-feeds.test.mjs`: **7/7 passed** (valid CMS, missing env vars, empty collection, timeout, 500, invalid JSON, malformed schema, cache fallback, XML escaping). | **PARTIAL** | 1) Confirm `https://api-cms.gyanvaniai.info` health/latency (earlier probe timed out at `10006ms`). 2) `public/rss.xml` (4,559 B) shadows `/rss.xml -> /api/rss` on Vercel — kept because `scripts/audit-aeo.js:223` and `tests/audit-regressions.test.mjs:481` read it. 3) Verify Vercel env vars. | Preview verification required |
| **ROUTE-001** | `/unsubscribe` was removed in commit `8e8ced9` while Vercel headers and historical email links still referenced it. | Newsletter cleanup deleted the route without restoring a safe fallback for historical links. | Restored `src/pages/Unsubscribe.jsx` in `src/App.jsx`, `src/entry-server.jsx`, `src/config/seoRouteRegistry.js` (`indexable: false`, `includeInSitemap: false`, `prerender: true`), excluded from `scripts/ping-indexnow.js`, moved `/unsubscribe` and `/unsubscribe/(.*)` headers **after** `/(.*)` in `vercel.json`, added `isSensitivePrivacyRoute()` suppression in `privacyConsent.js` and `index.html`. Submits manual DPDP consent-withdrawal tickets to `POST /api/public/privacy-requests` only on user submit; never reads/transmits `?token=`. | `src/pages/Unsubscribe.jsx`, `src/App.jsx`, `src/entry-server.jsx`, `src/config/seoRouteRegistry.js`, `src/utils/privacyConsent.js`, `index.html`, `vercel.json`, `scripts/ping-indexnow.js` | `routing-regressions.test.mjs`: **4/4 passed**; `dist/unsubscribe/index.html` verified: `noindex, nofollow`, `referrer=no-referrer`, zero canonical, zero JSON-LD; `sitemap.xml` excludes `/unsubscribe`; `vercel.json` header order verified. | **PARTIAL** | **Backend gap:** No automated token-verification or RFC 8058 one-click unsubscribe endpoint exists in the backend repo. Also confirm `privacy-requests` returns safe user-facing `data.error` strings (`Unsubscribe.jsx` displays `data?.error` with fallback). | Ready as honest manual opt-out page; automated backend pending |
| **PRIV-001** | Global Privacy Control (`navigator.globalPrivacyControl === true`) was not detected or enforced. | Consent initialization did not evaluate GPC before loading optional trackers or superseding stored consent. | Added strict `navigator.globalPrivacyControl === true` check (separate from legacy DNT) in both `index.html` and `src/utils/privacyConsent.js`. Defaults optional categories to denied when GPC is active and prevents prior stored consent from silently overriding GPC unless explicitly re-confirmed (`gpcOverride === true`). Updated `CookieConsentBanner.jsx` and `legalDocumentsConfig.js`. | `index.html`, `src/utils/privacyConsent.js`, `src/components/CookieConsentBanner.jsx`, `src/config/legalDocumentsConfig.js` | `consent-lifecycle.test.mjs`: **22/22 passed** (Scenarios 6–7 GPC with/without prior consent, DNT ignored, explicit post-GPC override). | **PASS** *(Local)* | Confirm runtime GPC behavior on live Vercel Preview/Production using a GPC-enabled browser. | Ready |
| **UX-001** | `ContactSection.jsx` used native `alert()` and exposed developer port `5000` errors on failure. | No shared customer-friendly error classifier or inline error banner existed. | Created `src/utils/contactErrors.js` with exact customer-friendly messages, backend code-to-field mapping, and `isConfirmedContactSuccess()`. Removed `alert()`, port `5000`, and `console.error` leaks from `ContactSection.jsx` and `ContactModal.jsx`. Added accessible inline `role="alert"` / `aria-live="assertive"` banners (`#dc2626` light / `#fca5a5` dark), `aria-invalid` / `aria-describedby` (including `PhoneInput` and consent error), offline check, form preservation, double-submit guards, and WhatsApp/email fallbacks. | `src/utils/contactErrors.js`, `src/components/ContactSection.jsx`, `src/components/ContactSection.css`, `src/components/ContactModal.jsx`, `src/components/ContactModal.css` | `contact-ux.test.mjs`: **6/6 passed** (mocked offline, network throw, 400, 429, 500, concurrent duplicate clicks, retry, success). Zero `alert(` / `localhost:5000` in diff. Live browser visual/console test **BLOCKED** (Chrome DevTools unavailable). | **PARTIAL** *(Logic PASS, browser visual BLOCKED)* | Execute live browser visual/mobile/keyboard check once Chrome remote debugging is active. | Ready after visual smoke check on Preview |

---

## Related P1 Issues

| Issue ID | Original Problem | Root Cause | Implemented Solution | Modified / Added Files | Verification Evidence | Test Result | Remaining Dependency | Deployment Readiness |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **GA-003** | Production tracking could execute on localhost, previews, staging, or automated test browsers. | Checks relied on `import.meta.env.PROD` instead of exact hostname allowlisting. | Enforced exact HTTPS `www.gyanvaniai.com` allowlist plus webdriver/Cypress/Playwright/jsdom blocking in `index.html` and `src/utils/privacyConsent.js`, applied across GA4, Clarity, Cloudflare, Vercel Analytics/SpeedInsights, first-party beacon, blog analytics, and chat widget. | `index.html`, `src/utils/privacyConsent.js`, `src/App.jsx`, `src/hooks/useGAPageViews.js`, `src/utils/analytics.js`, `src/utils/blogAnalytics.js` | `consent-lifecycle.test.mjs` Scenarios 8–10 and `conversion-tracking.test.mjs` passed. | **PASS** *(Local)* | Confirm zero GA4/Clarity/Cloudflare hits on a real Vercel Preview (`*.vercel.app`). | Ready |
| **GA-004** | SPA `page_view` could emit stale `document.title` before React Helmet updated. | Effect fired before async route/Helmet metadata settled. | Added `src/utils/routeSeoMeta.js` and `ROUTE_META_READY_EVENT` handshake; `useGAPageViews.js` resolves static route titles immediately, waits for dynamic `/blog/:slug` and `/category/:slug` titles, ignores temporary error states, and cancels stale callbacks on rapid navigation. | `src/utils/routeSeoMeta.js`, `src/hooks/useGAPageViews.js`, `src/pages/BlogPost.jsx`, `src/pages/CategoryPage.jsx` | `page-tracking.test.mjs`: **6/6 passed** covering `Home → Pricing → Starter → Blog → Blog Post → Home`. | **PASS** *(Local)* | Spot-check titles in GA4 DebugView post-deploy. | Ready |
| **GA-005** | Pricing mode switches, blog filters, and raw search queries lacked safe structured tracking. | Missing mode/filter helpers; `BlogSearch` tracked raw search text. | Added `trackPricingViewModeChange`, `trackBlogFilter`, and sanitized `trackBlogSearch` sending only `{ search_performed, search_length, results_count }`. Deduplicated `/pricing?view=` switches from `page_view`. | `src/pages/PricingPage.jsx`, `src/pages/Blog.jsx`, `src/pages/BlogSearch.jsx`, `src/utils/analytics.js`, `src/utils/blogAnalytics.js` | `page-tracking.test.mjs`: **6/6 passed**. | **PASS** *(Local)* | None. | Ready |
| **GA-006** | Live demo modal open and launch (`connect.gyanvaniai.com`) lacked reliable deduplicated tracking. | Triggers dispatched without `source` and `DemoModal` lacked open/launch tracking. | Added `source` across Header, Hero, Footer, Pricing triggers; added `wasOpenRef` single-fire `live_demo_modal_open` and `demo_launch_click` in `DemoModal.jsx`. Does not misclassify clicks as `start_trial` or `sign_up`. | `src/components/DemoModal.jsx`, `src/components/Header.jsx`, `src/components/Hero.jsx`, `src/components/Footer.jsx`, `src/components/Pricing.jsx`, `src/App.jsx` | `conversion-tracking.test.mjs`: **11/11 passed** (confirmed `DemoModal.jsx` contains no `start_trial` or `sign_up`). | **PARTIAL** | Verify separately whether external app `https://connect.gyanvaniai.com/` shares the same GA4 measurement stream `G-RN6FQWDQ6M`. | Ready (external app alignment pending) |
| **GA-007** | Hero WhatsApp button (`#btn-hero-whatsapp`) lacked conversion click tracking. | Missing `onClick` handler on CTA. | Wired `onClick={() => trackWhatsAppClick('hero')}` while preserving existing link navigation. | `src/components/Hero.jsx` | `git diff` + `conversion-tracking.test.mjs` assertion verified. | **PASS** *(Local)* | None. | Ready |
| **GA-008** | 404 events and missing blog articles were not monitored cleanly. | `NotFound.jsx` and `BlogPost.jsx` emitted no structured `page_not_found` event. | Added `trackPageNotFound()` with sanitized `requested_path`, `referrer_path`, `navigation_type` (SPA/external/direct), and `source` (`unknown_route`, `blog_missing`, `invalid_plan`). Guards prevent firing during loading or CMS/network outages. | `src/pages/NotFound.jsx`, `src/pages/BlogPost.jsx`, `src/pages/PlanDetailPage.jsx`, `src/utils/analytics.js`, `src/utils/urlPrivacy.js` | `page-tracking.test.mjs`: **6/6 passed**; `BlogPost.jsx` line 331–339 verified to gate on `fetchStatus === 'not_found'`. | **PASS** *(Local)* | Review 404 volume in GA4 Explorations post-deploy. | Ready |
| **ROUTE-002** | Missing dynamic blog slugs served SPA HTTP `200` soft-404s and risked stale canonicals/schema. | `/blog/:path*` rewrote directly to `/index.html` and `SeoHead` retained stale tags when `noindex`. | Added `api/blog-post.js` (genuine HTTP `404` for confirmed missing slugs, `200` for static/CMS published articles, `503` + `Retry-After: 30` on CMS outage), updated `vercel.json` (`/blog/search` -> `/index.html`, `/blog/:path*` -> `/api/blog-post?slug=:path*`, `includeFiles: "dist/{index.html,404.html}"`), updated `SeoHead.jsx` to strip stale canonical/JSON-LD when `noindex`, updated `BlogPost.jsx` with `8s` abort & distinct timeout/network/server UI. | `api/blog-post.js`, `api/_cms.js`, `vercel.json`, `src/components/SeoHead.jsx`, `src/pages/BlogPost.jsx` | `routing-regressions.test.mjs`: **4/4 passed** (200/404/503 + `SeoHead` canonical/JSON-LD stripping). | **PARTIAL** | Must verify real Vercel serverless bundling (`includeFiles: dist/{index.html,404.html}`) and upstream `api-cms.gyanvaniai.info` responsiveness on Preview before Production. | Preview verification required |
| **ROUTE-003** | Unused `/admin` and `/admin/:path*` rewrites served SPA shell soft-404s. | Obsolete rewrite rules left in `vercel.json`. | Removed `/admin` and `/admin/:path*` rewrites while retaining `noindex, nofollow` headers, API/upload/feed rewrites, Telegram redirects, canonical host redirects, and blog/category routes. | `vercel.json` | `routing-regressions.test.mjs`: **4/4 passed**. | **PASS** *(Local)* | Verify live HTTP `404` for `/admin` and `/admin/test` on Preview. | Ready |
| **SEO-002** | `public/robots.txt` did not declare `blog-sitemap.xml`. | Missing second `Sitemap:` directive. | Added `Sitemap: https://www.gyanvaniai.com/blog-sitemap.xml` once while preserving all directives and leaving the 57-URL static `public/sitemap.xml` untouched. | `public/robots.txt` | `cms-feeds.test.mjs` verified exact single line; `sitemap_count: 57`, `registry_sitemap_true_count: 57`, zero diff. | **PASS** *(Local)* | Confirm live `robots.txt` & submit `blog-sitemap.xml` in Search Console post-deploy. | Ready |
| **PRIV-002** | `<Analytics />`, `/api/public/analytics/hit`, `chat-widget.js`, and Cloudflare beacon executed unconditionally or inconsistently. | Missing unified gating across React components and bootstrap script. | Unified all optional telemetry behind `getConsentCapabilities()` / `__gyanvaniPrivacy`: `<Analytics />` + `<SpeedInsights />` gated in `App.jsx`, first-party beacon gated in `useGAPageViews.js`, Cloudflare re-checks consent/GPC before async injection, `chat-widget.js` loads only on `functional` consent or explicit `open-chat-widget`, revocation removes widget DOM & disables GA4/Clarity. | `index.html`, `src/App.jsx`, `src/hooks/useGAPageViews.js`, `src/components/CookieConsentBanner.jsx`, `src/utils/privacyConsent.js` | `consent-lifecycle.test.mjs`: **22/22 passed**. | **PASS** *(Local)* | Confirm on Preview/Production via DevTools Network tab. | Ready |
| **UX-002** | Pricing plan CTAs opened `ContactModal` without preselecting `inquiryType` or clearing stale plan state. | Missing shared inquiry config and modal reset props in `App.jsx`. | Added `src/config/contactInquiryConfig.js`, wired `buildPlanModalDetail` across `Pricing.jsx` and `PlanDetailPage.jsx`, passed/cleared `modalPlanName` & `modalBillingCycle` in `App.jsx`, and preserved customer edits via `values.inquiryType ?? prefillInquiryType` and `isPlanContextActive`. | `src/config/contactInquiryConfig.js`, `src/components/Pricing.jsx`, `src/pages/PlanDetailPage.jsx`, `src/components/ContactModal.jsx`, `src/App.jsx` | `contact-ux.test.mjs`: **6/6 passed**; checked all 40 `open-demo-modal` triggers (pricing triggers all use shared builder; others clear cleanly). | **PASS** *(Local)* | Backend note: `contact_leads` DB schema has no dedicated `planName`/`billingCycle` columns — carried in `subject`, `message`, and GA4/Vercel events. | Ready |

---

## 20-Point Release Verification Checklist

| # | Check | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Production build successful | **PASS** | `npm.cmd run build` exited `0` (Vite built in `502ms`; `postbuild` IndexNow failed offline with expected `fetch failed`, exit `0`). |
| 2 | Existing prerendered pages preserved | **PASS** | `60` distinct HTML pages in `dist/` (57 indexable + 3 policy-excluded: `/unsubscribe`, `/seo/ai-visibility`, `/404`). |
| 3 | Client and server route parity maintained | **PASS** | `42` routes in `src/App.jsx` vs `42` routes in `src/entry-server.jsx`; `in_app_not_ssr: []`, `in_ssr_not_app: []`. |
| 4 | Static sitemap and registry remain synchronized | **PASS** | `public/sitemap.xml`: `57` unique URLs; `seoRouteRegistry.js` (`includeInSitemap: true`): `57` URLs; `only_in_sitemap: []`, `only_in_registry: []`; `audit:seo`: `0` issues. |
| 5 | No duplicate analytics initialization | **PASS** | `dist/index.html` contains `1` `googletagmanager.com/gtag/js` loader reference, `0` GTM scripts, `1` `G-RN6FQWDQ6M` ID declaration. |
| 6 | No duplicate conversion events | **PASS** | `conversion-tracking.test.mjs` **11/11 passed** (dedup windows, `skipGA4: true` on `blog_share`, `wasOpenRef` in `DemoModal`, `isSubmittingRef`/`hasSucceededRef` in forms). |
| 7 | No production tracking from previews | **PASS** *(Local)* | Unit-tested in `consent-lifecycle.test.mjs` Scenarios 8–9 (`localhost`, `127.0.0.1`, `[::1]`, `*.vercel.app`, staging, apex, HTTP, webdriver). Live Vercel Preview check still pending. |
| 8 | No sensitive analytics URL leakage | **PASS** | `page-tracking.test.mjs` **6/6 passed**; `TEST_SECRET` and `test@example.com` stripped from `page_location`, `page_path`, `page_referrer`, and event payloads. |
| 9 | Consent rejection and revocation work | **PASS** | `consent-lifecycle.test.mjs` Scenarios 1, 3, 4, 5 passed (`22/22`). |
| 10 | GPC behavior works | **PASS** | `consent-lifecycle.test.mjs` Scenarios 6–7 passed (strict `globalPrivacyControl === true`, DNT ignored, old consent cannot silently override). |
| 11 | Lead generation events require backend success | **PASS** | Both forms gate `trackContactFormSubmit()` inside `isConfirmedContactSuccess(response, data)`; `contact-ux.test.mjs` **6/6** and `conversion-tracking.test.mjs` **11/11** passed. |
| 12 | Correct page titles during SPA navigation | **PASS** | `page-tracking.test.mjs` tested `Home → Pricing → Starter → Blog → Blog Post → Home` (`6/6`). |
| 13 | Proper unsubscribe behavior | **PARTIAL** | Page restored, prerendered `noindex, nofollow`, `no-referrer`, `no-store`, zero tracking, manual DPDP ticket submission. Automated RFC 8058 / token endpoint does not exist in backend. |
| 14 | Missing pages handled correctly | **PARTIAL** | Local unit tests pass (`NotFound.jsx`, `BlogPost.jsx`, `api/blog-post.js`, `/admin` rewrite removed). Live Vercel HTTP `404`/`503` verification pending Preview deploy. |
| 15 | CMS feeds handle failure correctly | **PARTIAL** | Local tests pass (`cms-feeds.test.mjs` **7/7**) and `vercel.json` static `Cache-Control` conflict fixed. Live `public/rss.xml` shadowing + upstream `api-cms.gyanvaniai.info` timeout remain open. |
| 16 | Contact forms preserve data after errors | **PASS** | Verified in `ContactSection.jsx`, `ContactModal.jsx`, and `contact-ux.test.mjs` (`6/6`); state resets only on `handleClose` (modal) or unmount. |
| 17 | Pricing inquiry fields are preselected | **PASS** | Verified in `Pricing.jsx`, `PlanDetailPage.jsx`, `App.jsx`, `ContactModal.jsx`, and `contact-ux.test.mjs` (`6/6`). |
| 18 | No unrelated visual regression | **BLOCKED** | Chrome DevTools remote debugging unavailable (`ENOENT` on `DevToolsActivePort`); zero screenshots captured. |
| 19 | No new browser console errors | **BLOCKED** | Same Chrome DevTools connection blocker; could not inspect live browser console. |
| 20 | No unauthorized production changes | **PASS** | No deployment run, no pricing/theme/copy redesign, no destructive Git commands, and all pre-existing user changes preserved. |

---

## Automated Test & Script Execution Summary

`package.json` inspection note: `"test"` is currently a no-op placeholder (`echo "No tests specified" && exit 0`), so tests were executed directly with `node --test`. `audit:aeo`, `audit:indexing`, and `audit:technical-seo` were **not** re-run in this final QA pass because each overwrites its corresponding tracked/untracked JSON report (`aeo-readiness-report.json`, `indexing-audit-report.json`, `technical-seo-audit-report.json`), which the user explicitly instructed to preserve.

| Command | Exit | Result |
| --- | --- | --- |
| `node --test tests/consent-lifecycle.test.mjs` | `0` | **22/22 internal checks passed** (node test wrapper: `1/1`) |
| `node --test tests/conversion-tracking.test.mjs` | `0` | **11/11 passed** |
| `node --test tests/page-tracking.test.mjs` | `0` | **6/6 passed** |
| `node --test tests/cms-feeds.test.mjs` *(re-run after `vercel.json` fix)* | `0` | **7/7 passed** |
| `node --test tests/routing-regressions.test.mjs` *(re-run after `vercel.json` fix)* | `0` | **4/4 passed** |
| `node --test tests/contact-ux.test.mjs` | `0` | **6/6 passed** |
| `node --test tests/audit-regressions.test.mjs` | `1` | **12/22 passed, 10 pre-existing baseline failures** (detailed below) |
| `npm.cmd run lint` | `0` | **0 errors, 2 pre-existing warnings** (`src/hooks/useCampaignStatus.js:201`, `src/utils/iconMap.jsx:1`) |
| `npm.cmd run audit:seo` | `0` | **60 pages checked, 57/57 unique canonicals/titles/descriptions, 0 issues** |
| `npm.cmd run build` | `0` | **60 prerendered HTML pages**, `57` IndexNow URLs scanned (`fetch failed` offline, expected) |

---

## Known Pre-Existing Test Drift & Baseline Failures (Do NOT Confuse with Phase 0 Regressions)

### 1. `cssCodeSplit` Drift (`vite.config.js` vs `tests/audit-regressions.test.mjs:516`)
- **History confirmed via `git log -L 275,285:vite.config.js`:**
  - Commit `039abd6` (2026-11-23) set `cssCodeSplit: false` for atomic CSS loading and added the assertion in `tests/audit-regressions.test.mjs:516`.
  - Commit `7cf489d` (2026-12-24, `perf(web-vitals): fix PageSpeed desktop/mobile, a11y, and llms.txt issues`) intentionally changed `vite.config.js` to `cssCodeSplit: true` + `target: 'es2022'` without updating the older test assertion.
- **Action taken:** Preserved `cssCodeSplit: true` per release rules — did **not** regress build performance settings to satisfy an outdated test. Recommend updating `audit-regressions.test.mjs:516` in a dedicated follow-up cleanup PR once desired Web Vitals behavior is confirmed.

### 2. All 10 Pre-Existing Failures in `tests/audit-regressions.test.mjs`
1. Line 44 (`Global CSS maintains typography scale...`): 8 pre-existing sub-12px `font-size` declarations in `NewYearAnnouncement.css`, `NewYearPopup.css`, `BlogPost.css`, and `GuidesAndResources.css`.
2. Line 99 (`landingPageService` dedup): Node 24 ESM `ERR_MODULE_NOT_FOUND` on extensionless import `../config/apiConfig`.
3. Line 132 (`Page transitions`): Node 24 ESM `ERR_MODULE_NOT_FOUND` on extensionless import `../lib/motion.config`.
4. Line 185 (`useScrollReveal`): Pre-existing assertion mismatch (`false !== true` at line 195).
5. Line 296 (`Pricing page`): Node 24 ESM `ERR_MODULE_NOT_FOUND` on extensionless import `../utils/formatPricing`.
6. Line 451 (`Comparison config`): Node 24 ESM `ERR_MODULE_NOT_FOUND` on extensionless import `../utils/formatPricing`.
7. Line 499 (`Browser SEO & SERP Readiness`): Node 24 ESM `ERR_MODULE_NOT_FOUND` on extensionless import `../config/seoRouteRegistry` (also contains the outdated `cssCodeSplit: false` check at line 516).
8. Line 735 (`Client-side legal PDF exporter`): Node 24 ESM `ERR_MODULE_NOT_FOUND` on extensionless import `../config/legalDocumentsConfig`.
9. Line 837 (`Telegram bot`): Node 24 ESM `ERR_MODULE_NOT_FOUND` on extensionless import `../config/entityIdentityConfig`.
10. Line 911 (`Centralized SEO route registry`): Node 24 ESM `ERR_MODULE_NOT_FOUND` on extensionless import `../config/seoRouteRegistry`.

None of these 10 failures were introduced by Phase 0 changes.

---

## Working Tree Protection

Verified untouched via `git status --short`:
- `package-lock.json` (`M` — pre-existing user change, preserved)
- `technical-seo-audit-report.json` (`M` — pre-existing user change, preserved)
- `aeo-readiness-report.json` (`??` — pre-existing user file, preserved)
- `indexing-audit-report.json` (`M` — pre-existing user change, preserved)

No destructive Git commands (`reset`, `checkout --`, `clean`) were run.

---

## Verification Scope Separation

### 1. Locally Verified
- All 6 Phase 0 automated test suites (56/56 passing), ESLint (`0` errors), `audit:seo` (`0` issues), `npm.cmd run build` (`60` prerendered HTML pages), `42/42` client/SSR route parity, `57/57` sitemap/registry sync, `dist/unsubscribe/index.html` metadata, `dist/index.html` single GA4 snippet, `vercel.json` header precedence, and static scan confirming zero newly added `alert(`, `localhost:5000`, `console.log`, or `debugger` statements.

### 2. Preview Verified
- **None yet.** A Vercel Preview deployment has not been created or probed. Verify on Preview:
  - `*.vercel.app` blocks GA4, Clarity, Cloudflare, Vercel Analytics/SpeedInsights, `/api/public/analytics/hit`, and chat widget.
  - `/unsubscribe` & `/unsubscribe?token=INVALID_TEST_TOKEN` return `X-Robots-Tag: noindex, nofollow`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store, no-cache, must-revalidate, private`, and zero third-party tracker requests.
  - `/admin` and `/admin/test` return HTTP `404`.
  - `/blog/non-existent-test-article` returns genuine HTTP `404` (or `503` if CMS is down) — confirming `includeFiles: "dist/{index.html,404.html}"` bundles cleanly.
  - `/blog-sitemap.xml` returns valid XML (or non-cached `502`/`504` if CMS fails).
  - Chrome visual screenshots (desktop + `390x844` mobile), Tab/Escape keyboard checks, and browser console inspection.

### 3. Production Verified
- **Pre-deploy baseline observations only** (from earlier read-only probe prior to deployment; post-fix code is NOT deployed):
  - `/blog-sitemap.xml` previously returned empty `109`-byte `200` XML.
  - `/api/rss` previously returned empty `209`-byte `200` XML.
  - `/rss.xml` served static `public/rss.xml` (shadowing rewrite).
  - `/robots.txt` previously lacked `blog-sitemap.xml`.
  - `https://api-cms.gyanvaniai.info/api/public/posts?limit=3` timed out after `10006ms`.

### 4. Manual GA4 Configuration Required
- Mark key events in GA4 Admin for property `G-RN6FQWDQ6M`: `generate_lead`, `book_demo_click`, `whatsapp_click`, `telegram_click`, `pricing_plan_click`, `demo_launch_click` (and external outcome events once wired in `connect.gyanvaniai.com`).
- Register custom dimensions for event parameters (`source`, `form_name`, `plan_name`, `billing_cycle`, `inquiry_type`, `service_type`, `cta_position`, `contact_method`, `view_mode`, `from_view_mode`, `filter_type`, `filter_value`, `requested_path`, `referrer_path`, `navigation_type`).
- Verify IP/internal traffic filters and Google Signals / Consent Mode v2 diagnostics in GA4 Admin.
- Confirm whether `connect.gyanvaniai.com` sends confirmed `sign_up`, `start_trial`, `book_demo`, and `purchase` events into the same GA4 stream or a separate property.

### 5. External Backend Verification Required
- Diagnose why `https://api-cms.gyanvaniai.info` timed out during the earlier probe and verify reliable `< 8s` response times for `/api/public/posts` and `/api/public/posts/:slug`.
- Verify Vercel environment variables (`CMS_API_URL` / `BACKEND_URL` / `VITE_CMS_API_URL`) match `https://api-cms.gyanvaniai.info` with no `localhost` values.
- Decide on `public/rss.xml`: decouple `scripts/audit-aeo.js` and `tests/audit-regressions.test.mjs` if you want `/rss.xml` to serve live CMS RSS via `/api/rss` on Vercel.
- Implement a real token-verified + RFC 8058 one-click unsubscribe endpoint in the backend if automated list removal is required (currently `ROUTE-001` records manual DPDP tickets via `POST /api/public/privacy-requests`).
- Confirm `POST /api/public/privacy-requests` only returns customer-safe `error` messages.
- Optional: add dedicated `planName` and `billingCycle` columns to `contact_leads` in the backend DB if structured CRM filtering is required beyond `subject` + `message` + GA4.

---

## Defect Fixed During This QA Review

- **File:** `vercel.json`
- **Issue:** Static `Cache-Control: public, max-age=3600` (on `/blog-sitemap.xml` and `/api/blog-sitemap`) and `public, max-age=1800` (on `/rss.xml`) risked overriding the handlers' `no-store, max-age=0` header when the CMS fails (`502`/`504`), potentially caching error XML at the edge.
- **Fix:** Removed those three static `Cache-Control` overrides from `vercel.json` while keeping `Content-Type` headers untouched so `api/blog-sitemap.js` and `api/rss.js` control caching per response status (`s-maxage` on `200`, `no-store` on errors).
- **Re-verification:** `vercel.json` JSON/header check + `node --test tests/routing-regressions.test.mjs tests/cms-feeds.test.mjs` (**11/11 passed**).
