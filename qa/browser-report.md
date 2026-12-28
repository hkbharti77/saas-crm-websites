# Isolated Playwright Browser QA Report

**Project:** GyanVaniAI Technologies (`saas-crm-websites`)  
**Date:** 2026-12-28  
**Browser Tooling:** Isolated `playwright-core` installed inside temporary scratch runner (`scratch/pw-runner`) — **zero modifications** to repo `package.json` or `package-lock.json`  
**Browser Binary:** Cached Playwright Chromium (`ms-playwright/chromium-1117/chrome-win/chrome.exe`), headless mode, fresh incognito context per run, zero disabled security flags, zero connection to personal Chrome (`DevToolsActivePort` bypassed cleanly)  
**Target Build:** Local production build (`dist/`, `60` prerendered HTML pages, `cssCodeSplit: true`) served via ephemeral in-process HTTP server on `127.0.0.1`  
**API Safety:** All `/api/public/*` calls mocked with deterministic synthetic responses; zero real leads submitted and zero real users unsubscribed.  
**Artifacts:**
- Console log: `qa/console-errors.json`
- Network summary: `qa/network-summary.json`
- Screenshots: `qa/screenshots/desktop/`, `qa/screenshots/tablet/`, `qa/screenshots/mobile/`

---

## Local SPA vs. Vercel Edge Routing Notice

The local `127.0.0.1` static server serves prerendered `dist/*/index.html` where present and falls back to `dist/index.html` (HTTP `200`) for dynamic/unknown SPA routes. Genuine Vercel edge HTTP status codes (`404` on `/admin` and confirmed missing `/blog/:slug`, `503` on CMS outage via `api/blog-post.js`, dynamic `/rss.xml -> /api/rss`, and `/unsubscribe` response headers) are verified separately in `tests/routing-regressions.test.mjs` and `tests/cms-feeds.test.mjs` and still require a Vercel Preview deployment check.

---

## Viewports Tested

- **Desktop:** `1440 × 900` (all 13 routes + dark/light + overlays + a11y + workflows)
- **Laptop:** `1366 × 768` (core routes: `/`, `/pricing`, `/pricing?view=saas`, `/pricing/starter`, `/unsubscribe`, missing blog)
- **Tablet:** `768 × 1024` (core routes + screenshots)
- **Mobile:** `390 × 844` (all 13 routes + dark/light + overlays + sticky scroll + screenshots)
- **Small Mobile:** `360 × 800` (core routes)

**Total page × viewport checks:** `44`  
**Horizontal overflows (`> 1px`):** **`0`**  
**Broken local images:** **`0`**

---

## Page-by-Page Verification Report

| Page / Route | Desktop (`1440×900`) | Laptop (`1366×768`) | Tablet (`768×1024`) | Mobile (`390×844`) | Small Mobile (`360×800`) | Screenshot Evidence | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/` (dark & light) | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | `desktop/home.png`, `desktop/home-light.png`, `tablet/home.png`, `mobile/home.png`, `mobile/home-light.png` | Zero overflow, sharp dark & light themes, loaded CSS. |
| `/pricing` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | `desktop/pricing.png`, `tablet/pricing.png`, `mobile/pricing.png` | Clean header, pricing mode switcher, cards aligned. |
| `/pricing?view=saas` (dark & light) | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | `desktop/pricing-saas.png`, `desktop/pricing-saas-light.png`, `tablet/pricing-saas.png`, `mobile/pricing-saas.png`, `mobile/pricing-saas-light.png` | All 4 plans clean; minor note: fixed bottom-left launchers sit over left edge on `tablet` at top scroll. |
| `/pricing/starter` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** | `desktop/pricing-starter.png`, `tablet/pricing-starter.png`, `mobile/pricing-starter.png` | CTA opens prefilled modal (`SaaS Plan / Free Trial`). |
| `/pricing/growth` | **PASS** | — | — | **PASS** | — | *(automated layout check only)* | Zero overflow, valid CSS & images. |
| `/pricing/scale` | **PASS** | — | — | **PASS** | — | *(automated layout check only)* | Zero overflow, valid CSS & images. |
| `/about` | **PASS** | — | — | **PASS** | — | `desktop/about.png`, `mobile/about.png` | Zero overflow, footer intact. |
| `/blog` | **PASS** | — | — | **PASS** | — | `desktop/blog.png`, `mobile/blog.png` | Mocked empty CMS posts handled cleanly. |
| `/blog/whatsapp-business-api-automation` | **PASS** | — | — | **PASS** | — | `desktop/blog-valid.png`, `mobile/blog-valid.png` | Prerendered static article renders cleanly (updated `0.75rem` TOC labels intact). |
| `/blog/non-existent-qa-test-article` | **PASS** *(SPA UI)* | **PASS** *(SPA UI)* | **PASS** *(SPA UI)* | **PASS** *(SPA UI)* | **PASS** *(SPA UI)* | `desktop/blog-missing.png`, `tablet/blog-missing.png`, `mobile/blog-missing.png` | Mocked CMS `404` renders Article Not Found UI with `noindex`. Edge HTTP `404` requires Vercel Preview. |
| `/unsubscribe?token=TEST_TOKEN_DO_NOT_SEND` | **PASS** *(SPA UI)* | **PASS** *(SPA UI)* | **PASS** *(SPA UI)* | **PASS** *(SPA UI)* | **PASS** *(SPA UI)* | `desktop/unsubscribe.png`, `tablet/unsubscribe.png`, `mobile/unsubscribe.png` | Clean opt-out card, zero token leakage (`leakedTokenCount: 0`), mocked ticket confirmed (`Opt-Out Request Recorded`). |
| `/privacy` | **PASS** | — | — | **PASS** | — | `desktop/privacy.png`, `mobile/privacy.png` | Zero overflow, readable Legal & Trust Center. |
| `/unknown-qa-route` | **PASS** *(SPA UI)* | — | — | **PASS** *(SPA UI)* | — | `desktop/unknown.png`, `mobile/unknown.png` | 404 UI renders cleanly without redirecting to `/`. |

---

## Detailed Test Results & Defects Fixed During This QA Pass

### Test 1 — Visual Layout: **PASS** (minor non-blocking note)
- `overflows`: **`[]`** across all 44 page×viewport checks (including `360 × 800`).
- `brokenImages`: **`[]`** (zero broken local images; external `PhoneInput` flag CDN was intentionally aborted by offline QA route filter).
- Dark (`midnight`) and Light (`light`) themes both render with strong contrast, crisp borders, and complete CSS bundles (`cssCodeSplit: true`).
- Minor non-blocking observation: fixed bottom-left launchers (Telegram / WhatsApp / `Privacy` pill) stay pinned above page content and can overlap the left edge of a card or list checkmark at specific scroll positions on `768px` tablet / `390px` mobile. Left untouched to avoid redesigning launcher placement.

### Test 2 — Overlay Conflicts: **FIXED & PASS**
- **Before (verified defect in initial Playwright run):**
  - On fresh visitors with an active campaign, `CookieConsentBanner` (`z-index: 99999`) and `NewYearPopup` (`z-index: 2100`) rendered **simultaneously** (`bothSimultaneouslyVisible: true`, `cookieOverlapsNyCard: true` on desktop & mobile).
  - Floating WhatsApp/Telegram icons (`z-index: 9998`) sat **above** `NewYearPopup` (`z-index: 2100`).
  - On mobile, `CookieConsentBanner` overlapped floating WhatsApp/Telegram launchers and `MobileStickyCTA`.
- **Fixes applied (minimal, zero redesign):**
  - `src/components/CookieConsentBanner.jsx`: toggles `body.has-cookie-banner-open` and emits `cookie-consent-ui-state` when the banner or Cookie Studio opens/closes.
  - `src/components/CookieConsentBanner.css`: hides mobile floating WhatsApp/Telegram launchers and `.mobile-sticky-bar` (`opacity: 0; pointer-events: none;`) while `body.has-cookie-banner-open` is active.
  - `src/components/NewYearPopup.jsx`: defers auto-open until a saved cookie decision exists AND no blocking dialog (`.cookie-consent-banner`, `.enterprise-modal-overlay`, `.demo-modal-overlay`) is open; also excludes `/unsubscribe`.
  - `src/components/NewYearPopup.css`: raised `.ny-popup-backdrop` `z-index` from `2100` to `100000` (above launchers at `9998`, below `ContactModal`/`DemoModal` at `100005`).
- **After (verified in re-run):**
  - `fresh_visitor_cookie_plus_popup`: **`bothSimultaneouslyVisible: false`**, **`cookieOverlapsNyCard: false`** (desktop & mobile).
  - `mobile_sticky_scroll_overlap`: **`stickyOverlapsWa: false`**, **`stickyOverlapsTg: false`**, **`stickyOverlapsCookie: false`**.
  - `desktop/overlay-cookie-and-popup.png` and `mobile/overlay-cookie-and-popup.png` visually confirmed spotless.
- **Blocked sub-check:** Live third-party `chat-widget.js` overlap check is **BLOCKED** locally because production hostname gating (`www.gyanvaniai.com` only) intentionally blocks loading `chat-widget.js` on `127.0.0.1`.
- **Timing note:** In `popup_after_consent_closed`, the popup had not yet appeared at `700ms` post-`Reject All` because `CookieConsentBanner`'s exit animation plus the popup's delay exceeds `700ms` (intentional calm UX; no abrupt double-popup flash).

### Test 3 — Keyboard & Accessibility: **FIXED & PASS**
- **Before (verified defects):**
  - `ContactModal` initial focus missed `#connect-name` right after lazy mount, lacked explicit Tab/Shift+Tab focus containment loop, and did **not** restore focus to `#btn-pricing-starter` on Escape (`contactModalFocusRestored: false`).
  - `DemoModal` had a duplicate `tabIndex={0}` on the visual `<span className="checkbox-custom">` alongside the real `<input type="checkbox">`, lacked focus containment, and lacked focus restoration.
  - `NewYearPopup` lacked focus containment and focus restoration.
- **Fixes applied:**
  - Added explicit `Tab` / `Shift+Tab` focus containment, initial focus, and `previousFocusRef` restoration on close to `ContactModal.jsx`, `DemoModal.jsx`, and `NewYearPopup.jsx`.
  - Removed duplicate `tabIndex={0}` and `onKeyDown` from `DemoModal.jsx`'s visual `<span className="checkbox-custom">` (retaining `DemoModal.css`'s existing `input:focus-visible + .checkbox-custom` ring).
- **After (verified in re-run with `reducedMotion: 'reduce'`):**
  - `openerFocusOk`: **`true`**
  - `contactModalInitialFocus`: **`{ activeId: "connect-name", insideModal: true }`**
  - `contactModalShiftTabTrapped`: **`true`**
  - `contactModalEscapeClosed`: **`true`**
  - `contactModalFocusRestored`: **`true`**
  - `demoModalDuplicateCheckboxTabStop`: **`false`**
  - `demoModalInitialFocusInside`: **`true`**

### Test 4 — Form & CTA Workflows (Mocked): **PASS**
- `nativeAlertFired`: **`false`**
- `starterPrefill`: `inquiry: "SaaS Plan / Free Trial"`, `message: "I'm interested in the Starter plan (monthly billing)."`
- `enterprisePrefill`: `"Enterprise Consultation"`
- `detailPrefill` (`/pricing/starter`): `"SaaS Plan / Free Trial"`
- `genericAfterClose`: `{ inquiry: "", message: "" }` (stale plan cleared cleanly)
- HTTP `500` banner: `"We're unable to process your request right now. Please try again or contact us directly."` + WhatsApp & email fallbacks (`err500Leaks5000: false`, `preservedNameAfterError: true`)
- HTTP `429` banner: `"Please wait a moment before submitting another enquiry."`
- Network error banner: `"We couldn't send your enquiry. Please check your internet connection and try again."`
- HTTP `200` success: `"Thank you! Your enquiry has been received."` (`contactCallCount: 4`)
- `/unsubscribe?token=TEST_TOKEN_DO_NOT_SEND`: mocked ticket submitted cleanly (`"Opt-Out Request Recorded"`), `leakedTokenCount: 0`.
- Screenshots: `desktop/modal-starter.png`, `desktop/modal-error-500.png`, `desktop/modal-success.png`.

### Test 5 — Console & Network: **PASS**
- **`analyticsRequestsOnLocalhost`: `0`** (zero GA4, Clarity, Cloudflare, Vercel Analytics, first-party beacon, or chat-widget requests on `127.0.0.1`).
- **`leakedTokenCount`: `0`**.
- **`realConsoleErrorCount`: `2`** — strictly the **2 intentionally mocked** HTTP `500` and HTTP `429` contact submissions during Test 4 (zero JS runtime exceptions, zero React warnings, zero hydration mismatches, zero CSP violations).
- Remaining `175` captured events in `qa/console-errors.json` are expected offline aborts (`ERR_BLOCKED_BY_CLIENT.Inspector` for blocked external Google Fonts/flags and intentional mocked `404` on `/api/public/landing-page` and missing blog slug).

---

## Re-Verification After Fixes

- `npm.cmd run lint`: **Exit 0 — 0 errors, 0 warnings**
- `npm.cmd run build`: **Exit 0 — 60 prerendered HTML pages**
- All 7 automated Node test suites: **58/58 passed** (`audit-regressions`: 22/22, `cms-feeds`: 8/8, `routing-regressions`: 4/4, `consent-lifecycle`: 22/22 internal checks, `conversion-tracking`: 11/11, `page-tracking`: 6/6, `contact-ux`: 6/6)
- Isolated Playwright QA suite re-run: **44/44 page×viewport checks passed** (`overflows: 0`, `brokenImages: 0`, `analyticsRequestsOnLocalhost: 0`, `leakedTokenCount: 0`, all a11y checks `true`)

---

## Remaining Non-Local Checks
1. Third-party `chat-widget.js` positioning & overlap check on `www.gyanvaniai.com` (blocked by hostname gating on `127.0.0.1`).
2. Genuine Vercel edge HTTP status codes (`404` on `/admin` and missing `/blog/:slug`, `503` on CMS outage, live `/rss.xml -> /api/rss`, and `/unsubscribe` response headers) on a Vercel Preview deployment.
3. Optional layout consideration: adjust mobile/tablet left-rail floating launchers if you want zero overlap with left-edge card content during scroll.
