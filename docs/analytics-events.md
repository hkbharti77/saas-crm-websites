# GyanVaniAI Analytics & Conversion Tracking Specification

**Production Hostname:** `https://www.gyanvaniai.com`  
**GA4 Measurement ID:** `G-RN6FQWDQ6M`  
**Primary Telemetry Modules:** [`src/utils/analytics.js`](../src/utils/analytics.js), [`src/utils/analyticsMap.js`](../src/utils/analyticsMap.js), [`src/utils/blogAnalytics.js`](../src/utils/blogAnalytics.js), [`src/utils/privacyConsent.js`](../src/utils/privacyConsent.js), [`src/hooks/useGAPageViews.js`](../src/hooks/useGAPageViews.js)

---

## 1. Architecture & Privacy Guardrails

1. **Single GA4 Tag, Dual Provider Dispatch:**
   - Reuses the single `gtag.js` (`G-RN6FQWDQ6M`) installation in `index.html` (no Google Tag Manager, no secondary GA4 property).
   - `trackEvent()` dispatches sanitized events concurrently to `@vercel/analytics` (`track()`) and GA4 (`window.gtag('event', ...)`), isolating errors so missing or failing SDKs never block UI clicks, modals, forms, or navigation.
2. **Environment Protection (`privacyConsent.js`):**
   - Analytics only executes when `window.location.protocol === 'https:'`, `window.location.hostname === 'www.gyanvaniai.com'`, and `navigator.webdriver !== true`.
   - Suppressed on `localhost`, `127.0.0.1`, `::1`, `*.vercel.app`, staging/preview origins, non-`www` hosts, and headless/automated browsers.
3. **Consent Mode v2 & Global Privacy Control (GPC):**
   - `navigator.globalPrivacyControl === true` overrides any stored preferences and blocks optional analytics.
   - Events require explicit affirmative analytics consent (`canTrackAnalytics === true`).
4. **Strict PII Sanitization & Parameter Allowlist:**
   - Blocklisted keys (`name`, `full_name`, `email`, `work_email`, `phone`, `phone_number`, `mobile`, `message`, `raw_form`, `form_data`, `payload`, `token`, `access_token`, `password`, `secret`, `url`, `href`, `full_url`, `ip_address`, `company`, etc.) are dropped before dispatch.
   - Only keys defined in `SAFE_GA4_PARAM_KEYS` pass through; string values are scrubbed for emails, phone numbers, UUIDs, hex/base64 tokens, payment card sequences, and sensitive keywords. `page_path` strips query strings and hashes. `destination` strips paths/queries down to lowercase hostname.
5. **Deduplication & Lead Integrity:**
   - `trackEvent()` suppresses identical overlapping dispatches within cooldown windows (default `800ms`; `3000ms` for `generate_lead`, `2000ms` for `pricing_view`, `1500ms` for `live_demo_modal_open` / `demo_launch_click`).
   - `generate_lead` (`contact_form_submit`) fires **only** in `ContactModal.jsx` and `ContactSection.jsx` after `fetch('${API_BASE_URL}/api/public/contact')` returns `response.ok && data && data.success !== false && !data.error`, protected by `isSubmittingRef` and `hasSucceededRef`.

---

## 2. Core Conversion & CTA Event Catalog

| Event Name (GA4) | Vercel Event Name | Helper Function | Trigger | Allowed Parameters | Source Component(s) | Business Purpose | Recommended GA4 Key Event |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `generate_lead` | `contact_form_submit` | `trackContactFormSubmit(meta)` | Verified HTTP 2xx + `{ success !== false, !error }` JSON response from `POST /api/public/contact` | `form_name`, `source`, `inquiry_type`, `service_type`, `contact_method` (`"form"`), `page_path` | `ContactModal.jsx`, `ContactSection.jsx` | Measures qualified inbound demo/sales leads without double-counting failed/invalid/duplicate submits | **Yes** (`generate_lead`) |
| `book_demo_click` | `book_demo_click` | `trackBookDemo(source, extra)` | Visitor clicks a primary demo/consultation CTA button opening `#demo-modal` | `source`, `page_path` | `Hero.jsx`, `Header.jsx`, `Pricing.jsx`, `Features.jsx`, `MidCTA.jsx`, `MobileStickyCTA.jsx`, `OmnichannelSection.jsx`, `WhatsAppAdFormatsCarousel.jsx`, `Security.jsx`, `ComparisonDetailPage.jsx`, `ServicePage.jsx`, `SEOLandingPage.jsx`, `IvrSolutionsPage.jsx`, `LegalPage.jsx`, `FinancePage.jsx`, `HealthcarePage.jsx`, `RealEstatePage.jsx`, `RetailPage.jsx`, `AEOAnswerBlock.jsx`, `NewYearPopup.jsx`, `NewYearAnnouncement.jsx` | Measures top-of-funnel demo modal open intent by CTA position | **No** (Micro-conversion; pair with `generate_lead` for funnel rate) |
| `whatsapp_click` | `whatsapp_click` | `trackWhatsAppClick(source, extra)` | Visitor clicks a WhatsApp CTA or floating WhatsApp widget | `source`, `contact_method` (`"whatsapp"`), `page_path` | `Hero.jsx` (`#btn-hero-whatsapp`), `Footer.jsx`, `ContactModal.jsx`, `ContactSection.jsx`, `WhatsappBotWidget.jsx`, `WhereToFindUsPage.jsx`, `SEOLandingPage.jsx` | Measures high-intent conversational messaging leads via WhatsApp | **Yes** |
| `telegram_click` | `telegram_click` | `trackTelegramClick(source, extra)` | Visitor clicks `@Gyanvaniaibot` link/widget or visits `/telegram` / `/bot` redirect route | `source`, `contact_method` (`"telegram"`), `page_path` | `Footer.jsx`, `ContactModal.jsx`, `ContactSection.jsx`, `TelegramBotWidget.jsx`, `TelegramBotRedirect.jsx`, `About.jsx`, `WhereToFindUsPage.jsx`, `SEOLandingPage.jsx` | Measures high-intent automated bot & sales inquiries via Telegram | **Yes** |
| `email_click` | `email_click` | `trackEmailClick(source, extra)` | Visitor clicks `mailto:contact@gyanvaniai.com` direct email link | `source`, `contact_method` (`"email"`), `page_path` | `Footer.jsx`, `ContactSection.jsx`, `Security.jsx`, `About.jsx`, `Documentation.jsx`, `WhereToFindUsPage.jsx` | Captures direct enterprise email outreach intent | **Yes** |
| `pricing_view` | `pricing_view` | `trackPricingView(extra)` | `PricingPage` mounts or embedded `Pricing` section enters viewport (`IntersectionObserver`, 20% threshold) | `source`, `view_mode`, `page_path` | `PricingPage.jsx`, `Pricing.jsx` | Measures pricing consideration volume and SAAS vs. Partnerships view share | **No** |
| `pricing_plan_click` | `pricing_plan_click` | `trackPricingPlanClick(plan, extra)` | Visitor clicks CTA on a plan card, partnership tier, or add-on module | `plan_name`, `billing_cycle`, `service_type`, `source`, `page_path` | `Pricing.jsx`, `PlanDetailPage.jsx`, `EngineeringPartnerships.jsx` | Measures tier/add-on commercial interest (`Starter`, `Growth`, `Enterprise`, partnerships) | **No** |
| `live_demo_modal_open` | `live_demo_modal_open` | `trackLiveDemoModalOpen(source, extra)` | `DemoModal` transitions open (guarded by `wasOpenRef` in `DemoModal.jsx` and `isLiveDemoOpenRef` in `App.jsx`) | `source`, `page_path` | `DemoModal.jsx` (triggered from `Header.jsx`, `Hero.jsx`, `Pricing.jsx`, `Footer.jsx`) | Tracks sandbox consent dialog opens cleanly once per open | **No** |
| `demo_launch_click` | `demo_launch_click` | `trackDemoLaunch(source, extra)` | Visitor accepts sandbox policy and clicks `#btn-launch-live-demo` linking to `https://connect.gyanvaniai.com/` | `source`, `contact_method` (`"external_demo_portal"`), `destination` (`"connect.gyanvaniai.com"`), `page_path` | `DemoModal.jsx` | Tracks qualified self-serve sandbox launches without falsely counting them as signups | **Yes** |

---

## 3. Engagement & Blog Events

| Event Name (GA4) | Provider Dispatch | Helper Function | Trigger | Allowed Parameters | Source Component / Module | Recommended GA4 Key Event |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `page_view` | GA4 (`window.gtag`) + Vercel SPA hook | `useGAPageViews` | Initial consented mount and React Router navigation changes | `page_path`, `page_title` | `useGAPageViews.js` | **No** |
| `scroll_50` / `scroll_90` | GA4 + Vercel (`trackEvent`) | `trackScroll50()`, `trackScroll90()` | Viewport scroll passes 50% / 90% document depth (once per route change) | `page_path` | `App.jsx`, `analytics.js` | **No** |
| `blog_post_view` | GA4 (`trackGA4Event`) | `trackBlogView(post)` | Published blog post opened (once per session per `blog_id`; draft/scheduled ignored) | `blog_id`, `category` | `blogAnalytics.js` | **No** |
| `blog_scroll` | GA4 (`trackGA4Event`) | `trackBlogScroll(post, depth)` | Published post scrolled to `25`, `50`, `75`, or `100` percent | `blog_id`, `scroll_depth` | `blogAnalytics.js` | **No** |
| `blog_read_complete` | GA4 (`trackGA4Event`) | `trackBlogScroll(post, 100)` | Published post reaches 100% scroll depth | `blog_id`, `category` | `blogAnalytics.js` | **No** |
| `blog_cta_click` | GA4 (`trackGA4Event`) | `trackBlogCta(post, ctaName, position)` | Visitor clicks inline/end CTA card inside a blog article | `blog_id`, `cta_name`, `cta_position` | `BlogCTA.jsx`, `blogAnalytics.js` | **No** |
| `blog_share` | GA4 (`trackGA4Event`) + Vercel (`skipGA4: true`) | `trackBlogShare(post, method)` | Visitor clicks a social share / copy-link button on a blog post (single GA4 + single Vercel dispatch) | `blog_id`, `share_method` | `blogAnalytics.js` | **No** |
| `blog_related_click` | GA4 (`trackGA4Event`) | `trackBlogRelated(post, relatedId)` | Visitor clicks a recommended related post | `blog_id`, `related_blog_id` | `blogAnalytics.js` | **No** |
| `blog_tag_click` / `blog_category_click` | GA4 + Vercel (`trackEvent`) | `trackBlogTagClick`, `trackBlogCategoryClick` | Visitor filters/clicks tag or category inside published post | `blog_id`, `tag`, `category` | `blogAnalytics.js` | **No** |
| `blog_search` | GA4 (`trackGA4Event`) | `trackBlogSearch(term, count)` | Public blog directory search performed (PII-scrubbed query term) | `search_term`, `result_count` | `blogAnalytics.js` | **No** |

---

## 4. Confirmed Outcome Events & External Application Dependencies

The following outcome event names are registered in `GA4_EVENT_MAPPING` (`src/utils/analyticsMap.js`) with **`externalOnly: true`** and are **intentionally suppressed** on marketing-site CTAs (`verifiedOutcome: true` is required to fire them):

| Event Name | Why Suppressed in `saas-crm-websites` | Where True Outcome Happens / Dependency |
| :--- | :--- | :--- |
| `book_demo` | Marketing forms submit general consultation/lead requests to `/api/public/contact` (`generate_lead`); no confirmed calendar-slot scheduling endpoint exists in this repository | Calendar confirmation webhook or booking confirmation page |
| `start_trial` | Launching `https://connect.gyanvaniai.com/` is only an outbound click (`demo_launch_click`); account/workspace trial provisioning happens inside the external portal | `connect.gyanvaniai.com` portal backend/frontend |
| `sign_up` | Workspace registration does not happen in this storefront | `connect.gyanvaniai.com` registration completion flow |
| `purchase` | Subscription billing and WhatsApp/Razorpay/Stripe checkout confirmation happen outside this codebase | Payment gateway / billing confirmation in product app |

**Cross-Subdomain Attribution Requirement (`www.gyanvaniai.com` -> `connect.gyanvaniai.com`):**
- GA4 shares first-party `_ga` cookies across subdomains of `gyanvaniai.com` automatically **only if** `connect.gyanvaniai.com` loads the **same GA4 Measurement ID (`G-RN6FQWDQ6M`)**, respects the visitor's Consent Mode v2 state, and fires `sign_up` / `start_trial` / `purchase` upon verified completion on that domain.
- Until verified in the `connect.gyanvaniai.com` repository, `demo_launch_click` should be treated as the downstream handoff boundary on `www.gyanvaniai.com`.

---

## 5. Verification Procedure

### Automated Tests & Build Checks
Run inside `saas-crm-websites/`:
```powershell
node tests/consent-lifecycle.test.mjs
node tests/conversion-tracking.test.mjs
npm.cmd run lint
npm.cmd run build
```

### Live Production Verification (Browser / GA4 DebugView)
1. **Negative Checks (Before testing prod):**
   - Open `http://localhost:5173` or any `*.vercel.app` preview deploy -> verify zero network requests go to `google-analytics.com/g/collect` or `/_vercel/insights/event`.
   - On `https://www.gyanvaniai.com`, enable Global Privacy Control (`navigator.globalPrivacyControl === true`) or decline optional analytics in the cookie banner -> click CTAs and confirm no GA4/Vercel events dispatch while WhatsApp, Telegram, Email, and forms still work normally.
2. **Positive Checks (Prod with Analytics Consent Accepted):**
   - Open `https://www.gyanvaniai.com` with GA4 DebugView / Chrome DevTools Network filter (`collect?v=2` or `dataLayer`).
   - Verify `page_view` fires once on initial load and once per SPA route change (no duplicate initial hit).
   - Click `#btn-hero-whatsapp` -> confirm 1x `whatsapp_click` (`source: "hero"`, `contact_method: "whatsapp"`).
   - Open Pricing / Plan card CTA -> confirm 1x `pricing_view` and 1x `pricing_plan_click` (`plan_name`, `billing_cycle`).
   - Open Live Demo modal -> confirm 1x `live_demo_modal_open`; accept policy and click Launch -> confirm 1x `demo_launch_click` (`destination: "connect.gyanvaniai.com"`) and **no** `sign_up` or `start_trial`.
   - Submit Contact form with invalid input or simulated offline failure -> confirm **0** `generate_lead` events.
   - Submit Contact form validly (`200 OK`, `success !== false`) -> confirm **1x** `generate_lead` payload with `form_name`, `source`, `inquiry_type` and **zero PII** (`name`, `email`, `phone`, `message`).

---

## 6. Required Manual GA4 Admin Configuration Steps

Code instrumentation sends events to `G-RN6FQWDQ6M`, but the following must be configured manually in **Google Analytics Admin** (`analytics.google.com`):

1. **Mark Key Events (Admin -> Data display -> Key events):**
   - Enable **Mark as key event** for:
     - `generate_lead` (primary verified form conversion)
     - `whatsapp_click`
     - `telegram_click`
     - `email_click`
     - `demo_launch_click`
   - Do **not** mark `book_demo_click`, `live_demo_modal_open`, or `pricing_view` as primary conversions (use them as funnel exploration steps).
2. **Register Custom Dimensions (Admin -> Data display -> Custom definitions):**
   - Event-scoped custom dimensions matching allowlisted parameters:
     - `source` (CTA / referral surface)
     - `form_name` (`contact_modal` / `contact_section`)
     - `plan_name` (`Starter`, `Growth`, `Enterprise`, add-ons, partnership tiers)
     - `billing_cycle` (`monthly` / `yearly`)
     - `service_type`
     - `inquiry_type`
     - `contact_method` (`form`, `whatsapp`, `telegram`, `email`, `external_demo_portal`)
     - `destination` (`connect.gyanvaniai.com`)
     - `view_mode` (`partnerships` / `saas`)
     - `cta_position` / `cta_name` / `blog_id` / `share_method`
3. **Internal & Developer Traffic Filter (Admin -> Data streams -> Web stream `G-RN6FQWDQ6M` -> Configure tag settings -> Define internal traffic):**
   - Add office/team IP ranges so production QA sessions on `www.gyanvaniai.com` are excluded when the `Internal Traffic` data filter is active (`Testing` -> validate -> `Active`).
4. **Cross-Domain / Referral Exclusion Check (Web stream -> Configure your domains & List unwanted referrals):**
   - Confirm `gyanvaniai.com` and `connect.gyanvaniai.com` share stream `G-RN6FQWDQ6M` (or keep referral exclusion aligned) so sandbox visits do not self-refer and break session attribution.
5. **Data Retention & Consent Verification (Admin -> Data settings -> Data retention):**
   - Set Event data retention to 14 months (if desired for cohort analysis) and verify Consent settings show Consent Mode v2 active (`analytics_storage` + `ad_*` signals received).
