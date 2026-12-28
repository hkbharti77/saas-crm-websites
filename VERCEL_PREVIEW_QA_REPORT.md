# Vercel Preview Deployment & QA Report

**Project:** GyanVaniAI Technologies (`saas-crm-websites`)  
**Date:** 2026-12-28  
**Tested Revision (`HEAD` + uncommitted Phase 0/QA fixes):** `13df327` (working tree includes all Phase 0, regression, RSS, Playwright overlay/a11y, unsubscribe, and structured lead changes)  
**Preview URL:** **NOT DEPLOYED (`BLOCKED` — no authorized Vercel access in this environment)**  
**Deployment Status:** **BLOCKED** (no production promotion attempted, no env vars modified, no DNS touched)  
**Lighthouse Status:** **BLOCKED** (`lighthouse` CLI is not installed locally; no scores fabricated)

---

## 1. Exact Deployment Blocker

No authorized Vercel credentials or project linkage exist in this environment:
- `vercel` CLI: **not installed** globally or locally (`node_modules/`).
- `.vercel/project.json`: **absent**.
- Environment variables (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`): **all `UNSET`**.
- Vercel CLI auth files (`%APPDATA%\com.vercel.cli\Data\auth.json`, `%LOCALAPPDATA%\com.vercel.cli\Data\auth.json`, `~/.vercel/auth.json`): **none found**.
- Connected Vercel MCP/plugin accounts (`list_plugin_accounts`): **none connected**.
- Git remote: `https://github.com/hkbharti77/saas-crm-websites.git`.

Because pushing or deploying requires authorized Vercel access, no deployment was created or promoted.

---

## 2. Critical Preview Safety Fix Implemented

During pre-deployment inspection, `package.json` `postbuild` ran `node scripts/ping-indexnow.js` unconditionally — meaning a Vercel Preview build would have submitted all 57 production URLs to IndexNow/Bing/Yandex.

- **Fixed in `scripts/ping-indexnow.js`:**
  - Skips automatically when `SKIP_INDEXNOW === 'true'`, when `VERCEL_ENV` is set to anything other than `'production'` (e.g., `preview`, `development`), when `VERCEL === '1'` without `VERCEL_ENV === 'production'`, or during `postbuild` outside `VERCEL_ENV=production`.
  - Refuses single-URL submissions for any host other than `www.gyanvaniai.com`.
- **Verified locally (all 5 guard checks + real preview build):**
  - `VERCEL_ENV=preview` → skipped (`VERCEL_ENV="preview" is not production.`)
  - `VERCEL_ENV=development` → skipped
  - `VERCEL=1` (no `VERCEL_ENV`) → skipped
  - `npm_lifecycle_event=postbuild` (local) → skipped
  - `https://saas-crm-websites-abc123.vercel.app/` → refused
  - `VERCEL_ENV=preview npm.cmd run build` → built `60` prerendered HTML pages and logged `Skipping IndexNow submission: VERCEL_ENV="preview" is not production.`

---

## 3. Independent Verification Completed Locally & Against Live CMS

### 3.1 Live Serverless Handler Execution (against real `https://api-cms.gyanvaniai.info`)

| Handler / Case | HTTP Status | Headers Verified | Payload / Result |
| --- | --- | --- | --- |
| `api/rss.js` *(encountered real CMS timeout >8s)* | **`504`** | `Cache-Control: no-store, max-age=0`, `Content-Type: application/rss+xml; charset=utf-8` | `182` B error XML — **NO fake empty `200` XML** |
| `api/blog-sitemap.js` | **`200`** | `X-Feed-Cache: FRESH`, `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`, `Content-Type: application/xml; charset=utf-8` | `5,363` B, **`11` live published `<url>` entries** (vs. `109`-B empty XML on current pre-fix prod) |
| `api/blog-post.js` (`whatsapp-business-api-automation`) | **`200`** | `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`, `Content-Type: text/html; charset=utf-8` | `106,188` B, `hasCanonical: true`, `hasNoIndex: false` |
| `api/blog-post.js` (`non-existent-preview-qa-slug-xyz`) | **`404`** *(genuine)* | `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store, max-age=0`, `Content-Type: text/html; charset=utf-8` | `67,594` B, `hasNoIndex: true`, `hasCanonical: false` |

> **Real CMS latency finding confirmed again:** `api/rss.js` genuinely timed out at 8s against `api-cms.gyanvaniai.info/api/public/posts?limit=100` (consistent with the `610 KB` inline base64 image payload diagnosed earlier — moving stored `data:` URLs to Cloudinary/object storage and deploying the backend `{ projection: { content: 0 } }` fix is strongly recommended).

### 3.2 Bundle, Routing & Test Verification

| Check | Status | Evidence |
| --- | --- | --- |
| `dist/index.html` & `dist/404.html` exist for `api/blog-post.js` `includeFiles` | **PASS** | Both `True`; `vercel.json` declares `"includeFiles": "dist/{index.html,404.html}"` |
| Static RSS shadowing eliminated | **PASS** | `public/rss.xml` = `False`, `dist/rss.xml` = `False`; `vercel.json` rewrites `/rss.xml -> /api/rss` with zero static `Cache-Control` override |
| `/unsubscribe` headers & routing contract | **PASS** *(Local)* | Headers placed after `/(.*)`; `X-Robots-Tag: noindex, nofollow`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store, no-cache, must-revalidate, private` (`routing-regressions.test.mjs`) |
| `/admin` & `/admin/test` rewrites removed | **PASS** *(Local)* | Verified in `vercel.json` via `routing-regressions.test.mjs` |
| Environment protection (`*.vercel.app`, `127.0.0.1`, `localhost`) | **PASS** *(Local)* | `consent-lifecycle.test.mjs` (`22/22`) + Playwright QA (`analyticsRequestsOnLocalhost: 0`) |
| All 7 Node test suites | **PASS** | **`59/59` passed** (`audit-regressions`: 22/22, `cms-feeds`: 8/8, `routing-regressions`: 4/4, `consent-lifecycle`: 22/22 internal checks, `conversion-tracking`: 11/11, `page-tracking`: 6/6, `contact-ux`: 7/7) |
| ESLint (`npm.cmd run lint`) | **PASS** | `0` errors, `0` warnings *(after fixing `targetHost` initialization in `scripts/ping-indexnow.js`)* |
| Preview Build (`VERCEL_ENV=preview npm.cmd run build`) | **PASS** | Exit `0`, `60` prerendered HTML pages, IndexNow skipped cleanly |

### 3.3 Browser QA & Screenshots Evidence (Local Production Build — NOT Live Preview URL)
Full report and 39 screenshots already captured via isolated Playwright Chromium in `qa/browser-report.md`:
- `qa/screenshots/desktop/` (`18` PNGs incl. Home dark/light, Pricing dark/light, Starter, ContactModal prefill/500/success, Unsubscribe, Cookie Banner, Missing Blog, 404)
- `qa/screenshots/tablet/` (`6` PNGs)
- `qa/screenshots/mobile/` (`15` PNGs incl. `390×844` sticky scroll, Cookie Banner overlay isolation, Starter, Unsubscribe)
- `qa/console-errors.json` (`realConsoleErrorCount: 2` — strictly the 2 intentionally mocked `500` & `429` contact submissions; zero runtime JS errors, React warnings, hydration mismatches, or CSP violations)
- `qa/network-summary.json` (`analyticsRequestsOnLocalhost: 0`, `leakedTokenCount: 0`)

---

## 4. Checks Still Pending Live Vercel Preview URL

Once Vercel access is connected and a Preview deployment (NO `--prod` flag) is created:
1. Verify live HTTP responses & headers on the `*.vercel.app` URL: `/unsubscribe`, `/unsubscribe?token=INVALID_TEST_TOKEN`, `/admin`, `/admin/test`, `/blog/whatsapp-business-api-automation`, `/blog/non-existent-preview-test`, `/sitemap.xml`, `/blog-sitemap.xml`, `/rss.xml`, `/api/rss`, `/robots.txt`.
2. Confirm zero analytics/beacon/Clarity/Cloudflare/chat-widget network requests on `*.vercel.app` before and after clicking **Accept All**.
3. Run Lighthouse (Desktop + Mobile) against the live Preview URL and record Performance, Accessibility, SEO, and Best Practices scores.
4. Confirm `api/blog-post.js` reads bundled `dist/index.html` and `dist/404.html` cleanly in Vercel's serverless runtime.

---

## 5. Production Readiness Recommendation

**NO-GO for production promotion until:**
1. Authorized Vercel Preview deployment completes and passes items 1–4 above.
2. Live backend CMS (`api-cms.gyanvaniai.info`) payload bloat (`~610 KB` triplicated base64 images) is resolved and the `{ projection: { content: 0 } }` backend fix is deployed so `api/rss.js` and `api/blog-sitemap.js` stop hitting intermittent `8s` `504` timeouts.
3. Backend unsubscribe migration (`20261228_create_marketing_subscriptions.js`) and structured lead index migration (`20261228_add_structured_lead_fields.js`) are applied in staging first, then production.
