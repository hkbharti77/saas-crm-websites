/**
 * Comprehensive Telemetry, Environment Protection, GPC & Consent Lifecycle Test Suite
 *
 * Covers all 11 required scenarios across:
 * - src/utils/privacyConsent.js
 * - src/hooks/useGAPageViews.js
 * - src/utils/analytics.js
 * - src/utils/blogAnalytics.js
 * - src/config/legalDocumentsConfig.js
 * - index.html inline bootstrap & consent manager scripts (executed in node:vm)
 * - src/App.jsx & SSR/SSG safety
 */

import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {
  GA_MEASUREMENT_ID,
  COOKIE_CONSENT_KEY,
  ESSENTIAL_PREFS,
  ALL_PREFS,
  BALANCED_PREFS,
  isApprovedProductionHostname,
  isAutomatedTestEnvironment,
  isProductionAnalyticsEligible,
  isGpcActive,
  resolveEffectiveConsent,
  getConsentCapabilities,
  buildGoogleConsentUpdatePayload,
  buildClarityConsentV2Payload,
} from '../src/utils/privacyConsent.js';
import { sanitizeUrlPath } from '../src/hooks/useGAPageViews.js';
import {
  trackEvent,
  trackBookDemo,
  trackWhatsAppClick,
  trackContactFormSubmit,
  trackFunnelStage,
} from '../src/utils/analytics.js';
import {
  trackBlogView,
  trackBlogScroll,
  trackBlogCta,
  trackBlogShare,
  trackBlogSearch,
} from '../src/utils/blogAnalytics.js';
import {
  TELEMETRY_PROVIDERS,
  INTEGRATION_FLOW_TABS,
} from '../src/config/legalDocumentsConfig.js';

const ROOT = process.cwd();
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const appJsx = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');
const bannerJsx = fs.readFileSync(path.join(ROOT, 'src/components/CookieConsentBanner.jsx'), 'utf8');

let passed = 0;
let failed = 0;

function it(name, fn) {
  try {
    fn();
    console.log(`  ✅ [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ❌ [FAIL] ${name}`);
    console.error(`     ${err.stack || err.message}`);
    failed++;
  }
}

/**
 * Extracts inline non-module scripts from index.html (excluding JSON-LD and Vite module entry)
 */
function extractHeadAndConsentScripts(html) {
  const scripts = [];
  const regex = /<script([^>]*)>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    const attrs = match[1] || '';
    const body = (match[2] || '').trim();
    if (!body) continue;
    if (/application\/ld\+json/i.test(attrs)) continue;
    if (/type=["']module["']/i.test(attrs)) continue;
    if (/app-theme-mode/i.test(body)) continue;
    scripts.push(body);
  }
  return scripts;
}

/**
 * Executes the real index.html inline telemetry/consent scripts inside an isolated browser VM
 */
function createRealIndexHtmlEnvironment({
  hostname = 'www.gyanvaniai.com',
  protocol = 'https:',
  globalPrivacyControl = false,
  doNotTrack = null,
  webdriver = false,
  userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  initialStoredConsent = null,
} = {}) {
  const appendedHead = [];
  const appendedBody = [];
  const removedElements = [];
  const clarityCalls = [];
  const listeners = {};
  const timers = [];
  const storageMap = new Map();

  if (initialStoredConsent !== null) {
    storageMap.set(COOKIE_CONSENT_KEY, JSON.stringify(initialStoredConsent));
  }

  const domElements = new Map();

  const createEl = (tag) => {
    const attrs = {};
    const el = {
      tagName: tag.toUpperCase(),
      id: '',
      async: false,
      defer: false,
      src: '',
      attrs,
      parentNode: null,
      setAttribute(k, v) {
        attrs[k] = String(v);
        if (k === 'id') this.id = String(v);
      },
      getAttribute(k) {
        return attrs[k];
      },
    };
    return el;
  };

  const localStorage = {
    getItem(k) {
      return storageMap.has(k) ? storageMap.get(k) : null;
    },
    setItem(k, v) {
      storageMap.set(k, String(v));
    },
    removeItem(k) {
      storageMap.delete(k);
    },
  };

  const navigatorMock = {
    globalPrivacyControl,
    doNotTrack,
    webdriver,
    userAgent,
  };

  const documentMock = {
    readyState: 'complete',
    createElement: createEl,
    head: {
      appendChild(el) {
        el.parentNode = this;
        appendedHead.push(el);
        if (el.id) domElements.set(el.id, el);
      },
    },
    body: {
      appendChild(el) {
        el.parentNode = this;
        appendedBody.push(el);
        if (el.id) domElements.set(el.id, el);
      },
      removeChild(el) {
        removedElements.push(el.id || el.tagName);
        if (el.id) domElements.delete(el.id);
      },
    },
    getElementById(id) {
      return domElements.get(id) || null;
    },
    getElementsByTagName() {
      return [
        {
          parentNode: {
            insertBefore(el) {
              appendedHead.push(el);
            },
          },
        },
      ];
    },
    addEventListener(evt, fn) {
      listeners[`doc:${evt}`] = listeners[`doc:${evt}`] || [];
      listeners[`doc:${evt}`].push(fn);
    },
  };

  const windowMock = {
    location: { hostname, protocol, origin: `${protocol}//${hostname}` },
    navigator: navigatorMock,
    document: documentMock,
    localStorage,
    addEventListener(evt, fn) {
      listeners[evt] = listeners[evt] || [];
      listeners[evt].push(fn);
    },
    dispatchEvent(event) {
      const list = listeners[event.type] || [];
      list.forEach((h) => h(event));
    },
    clarity() {
      clarityCalls.push(Array.from(arguments));
    },
  };

  // Seed existing #crm-chat-widget helper for revocation testing
  function mountSimulatedChatWidgetNode() {
    const widget = createEl('div');
    widget.id = 'crm-chat-widget';
    widget.parentNode = documentMock.body;
    domElements.set('crm-chat-widget', widget);
  }

  const sandbox = {
    window: windowMock,
    document: documentMock,
    navigator: navigatorMock,
    localStorage,
    JSON,
    Date,
    Boolean,
    String,
    Object,
    setTimeout(fn) {
      timers.push(fn);
      return timers.length;
    },
    clearTimeout() {},
  };
  sandbox.globalThis = sandbox;
  windowMock.window = windowMock;

  const scripts = extractHeadAndConsentScripts(indexHtml);
  assert.ok(scripts.length >= 2, 'Expected inline bootstrap and consent lifecycle scripts in index.html');

  const context = vm.createContext(sandbox);
  for (const script of scripts) {
    vm.runInContext(script, context);
  }

  function flushTimers() {
    while (timers.length > 0) {
      const fn = timers.shift();
      fn();
    }
  }

  return {
    window: windowMock,
    document: documentMock,
    localStorage,
    appendedHead,
    appendedBody,
    removedElements,
    clarityCalls,
    flushTimers,
    mountSimulatedChatWidgetNode,
  };
}

/**
 * Installs temporary global window/navigator/localStorage mocks to exercise
 * runtime imports (analytics.js, blogAnalytics.js, privacyConsent.js).
 */
function withBrowserGlobals(
  {
    hostname = 'www.gyanvaniai.com',
    protocol = 'https:',
    globalPrivacyControl = false,
    doNotTrack = null,
    webdriver = false,
    storedConsent = null,
  },
  fn
) {
  const prevWindow = globalThis.window;
  const prevNavigator = globalThis.navigator;
  const prevDocument = globalThis.document;
  const prevNodeEnv = process.env.NODE_ENV;

  const storageMap = new Map();
  if (storedConsent !== null) {
    storageMap.set(COOKIE_CONSENT_KEY, JSON.stringify(storedConsent));
  }
  const gtagCalls = [];
  const localStorageMock = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: (k) => storageMap.delete(k),
  };
  const sessionStorageMock = {
    _m: new Map(),
    getItem: (k) => (sessionStorageMock._m.has(k) ? sessionStorageMock._m.get(k) : null),
    setItem: (k, v) => sessionStorageMock._m.set(k, String(v)),
  };

  const navMock = {
    globalPrivacyControl,
    doNotTrack,
    webdriver,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  };
  const winMock = {
    location: { hostname, protocol, origin: `${protocol}//${hostname}` },
    navigator: navMock,
    localStorage: localStorageMock,
    sessionStorage: sessionStorageMock,
    gtag: (...args) => gtagCalls.push(args),
  };

  globalThis.window = winMock;
  Object.defineProperty(globalThis, 'navigator', {
    value: navMock,
    configurable: true,
    writable: true,
  });
  globalThis.document = { title: 'Gyan VaniAi', referrer: '' };
  process.env.NODE_ENV = 'production';

  try {
    return fn({ gtagCalls, winMock, localStorageMock, sessionStorageMock });
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;

    if (prevNavigator === undefined) delete globalThis.navigator;
    else {
      Object.defineProperty(globalThis, 'navigator', {
        value: prevNavigator,
        configurable: true,
        writable: true,
      });
    }

    if (prevDocument === undefined) delete globalThis.document;
    else globalThis.document = prevDocument;

    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
  }
}

console.log('\n============================================================');
console.log('🧪 PRIVACY, GPC, ENVIRONMENT & CONSENT LIFECYCLE TEST SUITE');
console.log('============================================================\n');

// ── 1. VERCEL ANALYTICS DATA MINIMIZATION ─────────────────────────────────
console.log('── 1. Vercel Analytics beforeSend Middleware & Sanitization ──');

const handleVercelBeforeSend = (event) => {
  if (!event || !event.url) return event;
  try {
    const urlObj = new URL(event.url, 'https://www.gyanvaniai.com');
    const safePath = sanitizeUrlPath(urlObj.pathname, urlObj.search);
    return {
      ...event,
      url: `${urlObj.origin}${safePath}`,
    };
  } catch {
    return event;
  }
};

it('Vercel beforeSend strips unauthorized query parameters completely', () => {
  const event = { type: 'pageview', url: 'https://www.gyanvaniai.com/?fbclid=IwAR123&utm_source=meta&token=secret' };
  const result = handleVercelBeforeSend(event);
  assert.equal(result.url, 'https://www.gyanvaniai.com/');
});

it('Vercel beforeSend retains only safe allowlisted parameters with valid types', () => {
  const event = { type: 'pageview', url: 'https://www.gyanvaniai.com/services/crm?page=2&tab=overview&evil=payload' };
  const result = handleVercelBeforeSend(event);
  assert.equal(result.url, 'https://www.gyanvaniai.com/services/crm?page=2&tab=overview');
});

it('Vercel beforeSend rejects invalid page parameter values (e.g. non-numeric injection)', () => {
  const event = { type: 'pageview', url: 'https://www.gyanvaniai.com/blog?page=hacker@domain.com' };
  const result = handleVercelBeforeSend(event);
  assert.equal(result.url, 'https://www.gyanvaniai.com/blog');
});

it('Vercel beforeSend redacts email, phone, and tokens in dynamic path segments', () => {
  const event = { type: 'pageview', url: 'https://www.gyanvaniai.com/users/alice.smith@example.com/profile' };
  const result = handleVercelBeforeSend(event);
  assert.equal(result.url, 'https://www.gyanvaniai.com/users/[redacted_email]/profile');
});

it('Vercel beforeSend redacts sensitive keywords in URL path (auth, session, token)', () => {
  const event = { type: 'pageview', url: 'https://www.gyanvaniai.com/auth/session/token123/view' };
  const result = handleVercelBeforeSend(event);
  assert.equal(result.url, 'https://www.gyanvaniai.com/[redacted_sensitive]/[redacted_sensitive]/[redacted_sensitive]/view');
});

// ── 2. SCENARIOS 1-5: REAL index.html BOOTSTRAP & CONSENT LIFECYCLE ────────
console.log('\n── 2. Scenarios 1–5: Consent Lifecycle on Production (www.gyanvaniai.com) ──');

it('Scenario 1: Fresh visitor without consent keeps GA4 denied, kill-switch on, and loads zero optional scripts', () => {
  const env = createRealIndexHtmlEnvironment();
  env.flushTimers();

  assert.equal(env.window[`ga-disable-${GA_MEASUREMENT_ID}`], true);
  const consentDefault = env.window.dataLayer.find((c) => c[0] === 'consent' && c[1] === 'default');
  assert.ok(consentDefault, 'Consent Mode v2 default must be set');
  assert.equal(consentDefault[2].analytics_storage, 'denied');
  assert.equal(consentDefault[2].ad_storage, 'denied');
  assert.equal(consentDefault[2].ad_user_data, 'denied');
  assert.equal(consentDefault[2].ad_personalization, 'denied');

  assert.equal(env.window.__clarityInitialized, undefined, 'Clarity must NOT initialize on fresh visit');
  assert.equal(env.appendedHead.length, 0, 'Zero optional head scripts (gtag/Clarity/Cloudflare) on fresh visit');
  assert.equal(env.appendedBody.length, 1, 'Core support chat widget loads once on approved production pages');
  assert.ok(env.appendedBody[0].src.includes('api.gyanvaniai.online/chat-widget.js'));

  withBrowserGlobals({ storedConsent: null }, ({ gtagCalls }) => {
    assert.equal(trackBookDemo('hero'), false);
    assert.equal(trackWhatsAppClick('footer'), false);
    assert.equal(trackContactFormSubmit(), false);
    trackBlogView({ id: 'p1', status: 'published', category: 'AI' });
    assert.equal(gtagCalls.length, 0, 'Blog GA4 event must not fire without consent');
  });
});

it('Scenario 2: Accept all optional categories grants GA4 Consent Mode v2, loads Clarity, Cloudflare, and chat widget', () => {
  const env = createRealIndexHtmlEnvironment();

  env.localStorage.setItem(
    COOKIE_CONSENT_KEY,
    JSON.stringify({ status: 'all', preferences: ALL_PREFS, gpcOverride: false })
  );
  env.window.dispatchEvent({
    type: 'cookie-consent-updated',
    detail: { preferences: ALL_PREFS, status: 'all', gpcOverride: false },
  });
  env.flushTimers();

  assert.equal(env.window[`ga-disable-${GA_MEASUREMENT_ID}`], false);
  const consentUpdate = env.window.dataLayer.find((c) => c[0] === 'consent' && c[1] === 'update');
  assert.ok(consentUpdate);
  assert.equal(consentUpdate[2].analytics_storage, 'granted');
  assert.equal(consentUpdate[2].ad_storage, 'granted');
  assert.equal(consentUpdate[2].ad_user_data, 'granted');
  assert.equal(consentUpdate[2].ad_personalization, 'granted');

  assert.equal(env.window.__clarityInitialized, true, 'Clarity must initialize');
  const consentv2Call = env.clarityCalls.find((c) => c[0] === 'consentv2');
  assert.equal(consentv2Call[1].analytics_Storage, 'granted');
  assert.equal(consentv2Call[1].ad_Storage, 'granted');
  assert.ok(env.clarityCalls.some((c) => c[0] === 'consent' && c[1] === true));

  const loadedSrcs = [...env.appendedHead, ...env.appendedBody].map((el) => el.src);
  assert.ok(loadedSrcs.some((s) => s.includes('googletagmanager.com/gtag/js')), 'gtag.js should load after consent');
  assert.ok(loadedSrcs.some((s) => s.includes('cloudflareinsights.com/beacon.min.js')), 'Cloudflare should load after analytics consent');
  assert.ok(loadedSrcs.some((s) => s.includes('clarity.ms/tag/')), 'Clarity should load after sessionReplay consent');
  assert.ok(loadedSrcs.some((s) => s.includes('api.gyanvaniai.online/chat-widget.js')), 'Core chat widget should be loaded on production');
  assert.equal(
    env.appendedBody.filter((el) => el.src.includes('api.gyanvaniai.online/chat-widget.js')).length,
    1,
    'Core chat widget must be injected only once'
  );

  withBrowserGlobals({ storedConsent: { status: 'all', preferences: ALL_PREFS } }, ({ gtagCalls }) => {
    trackBlogView({ id: 'p-accept', status: 'published', category: 'AI' });
    trackBlogScroll({ id: 'p-accept', status: 'published' }, 50);
    trackBlogCta({ id: 'p-accept', status: 'published' }, 'book_demo');
    trackBlogShare({ id: 'p-accept', status: 'published' }, 'copy');
    trackBlogSearch('whatsapp', 2);
    assert.equal(gtagCalls.length, 5, 'Consented blog GA4 events should fire on production');
  });
});

it('Scenario 3: Reject all optional categories keeps all tracking blocked while preserving normal site contact flows', () => {
  const env = createRealIndexHtmlEnvironment();
  env.localStorage.setItem(
    COOKIE_CONSENT_KEY,
    JSON.stringify({ status: 'rejected', preferences: ESSENTIAL_PREFS, gpcOverride: false })
  );
  env.window.dispatchEvent({
    type: 'cookie-consent-updated',
    detail: { preferences: ESSENTIAL_PREFS, status: 'rejected', gpcOverride: false },
  });
  env.flushTimers();

  assert.equal(env.window[`ga-disable-${GA_MEASUREMENT_ID}`], true);
  assert.equal(env.window.__clarityInitialized, undefined);
  assert.equal(env.appendedHead.length, 0);
  assert.equal(env.appendedBody.length, 1, 'Core support chat widget stays loaded when optional cookies are rejected');
  assert.ok(env.appendedBody[0].src.includes('api.gyanvaniai.online/chat-widget.js'));

  // Repeated open-chat-widget interaction remains idempotent (no duplicate script injection)
  env.window.dispatchEvent({ type: 'open-chat-widget' });
  assert.equal(
    env.appendedBody.filter((el) => el.src.includes('api.gyanvaniai.online/chat-widget.js')).length,
    1,
    'Chat widget script must remain single-instance on repeated open-chat-widget events'
  );

  // Verify WhatsApp/Telegram/Contact components do NOT suppress contact links when analytics are declined
  const whatsappWidgetSrc = fs.readFileSync(path.join(ROOT, 'src/components/WhatsappBotWidget.jsx'), 'utf8');
  const telegramWidgetSrc = fs.readFileSync(path.join(ROOT, 'src/components/TelegramBotWidget.jsx'), 'utf8');
  assert.equal(/hasAnalyticsConsent|canTrackAnalytics/.test(whatsappWidgetSrc), false);
  assert.equal(/hasAnalyticsConsent|canTrackAnalytics/.test(telegramWidgetSrc), false);
});

it('Scenario 4: Analytics accepted with Session Replay rejected enables GA4/Cloudflare while blocking Clarity', () => {
  const analyticsOnlyPrefs = {
    necessary: true,
    functional: false,
    analytics: true,
    sessionReplay: false,
    marketing: false,
  };
  const env = createRealIndexHtmlEnvironment({
    initialStoredConsent: { status: 'custom', preferences: analyticsOnlyPrefs },
  });
  env.flushTimers();

  assert.equal(env.window[`ga-disable-${GA_MEASUREMENT_ID}`], false);
  const consentUpdate = env.window.dataLayer.filter((c) => c[0] === 'consent' && c[1] === 'update').pop();
  assert.equal(consentUpdate[2].analytics_storage, 'granted');
  assert.equal(consentUpdate[2].ad_storage, 'denied');
  assert.equal(consentUpdate[2].ad_user_data, 'denied');
  assert.equal(consentUpdate[2].ad_personalization, 'denied');

  const loadedSrcs = [...env.appendedHead, ...env.appendedBody].map((el) => el.src);
  assert.ok(loadedSrcs.some((s) => s.includes('googletagmanager.com/gtag/js')));
  assert.ok(loadedSrcs.some((s) => s.includes('cloudflareinsights.com/beacon.min.js')));
  assert.equal(env.window.__clarityInitialized, undefined, 'Clarity must remain uninitialized');
  assert.equal(loadedSrcs.some((s) => s.includes('clarity.ms/tag/')), false);
  assert.ok(loadedSrcs.some((s) => s.includes('api.gyanvaniai.online/chat-widget.js')), 'Core support chat widget remains loaded regardless of functional consent');
});

it('Scenario 5: Mid-session revocation denies GA4, enables GA kill-switch, revokes Clarity, keeps core support chat widget, and stops subsequent dispatches', () => {
  const env = createRealIndexHtmlEnvironment();
  env.localStorage.setItem(
    COOKIE_CONSENT_KEY,
    JSON.stringify({ status: 'all', preferences: ALL_PREFS })
  );
  env.window.dispatchEvent({
    type: 'cookie-consent-updated',
    detail: { preferences: ALL_PREFS, status: 'all' },
  });
  env.mountSimulatedChatWidgetNode();
  assert.equal(env.window.__clarityInitialized, true);
  assert.equal(env.window[`ga-disable-${GA_MEASUREMENT_ID}`], false);

  // Revoke consent
  env.localStorage.setItem(
    COOKIE_CONSENT_KEY,
    JSON.stringify({ status: 'rejected', preferences: ESSENTIAL_PREFS, gpcOverride: false })
  );
  env.window.dispatchEvent({
    type: 'cookie-consent-updated',
    detail: { preferences: ESSENTIAL_PREFS, status: 'rejected', gpcOverride: false },
  });

  assert.equal(env.window[`ga-disable-${GA_MEASUREMENT_ID}`], true, 'GA4 kill-switch must activate immediately');
  const latestUpdate = env.window.dataLayer.filter((c) => c[0] === 'consent' && c[1] === 'update').pop();
  assert.equal(latestUpdate[2].analytics_storage, 'denied');
  assert.equal(latestUpdate[2].ad_storage, 'denied');
  assert.equal(latestUpdate[2].ad_user_data, 'denied');
  assert.equal(latestUpdate[2].ad_personalization, 'denied');

  const latestClarity = env.clarityCalls.filter((c) => c[0] === 'consentv2').pop();
  assert.equal(latestClarity[1].analytics_Storage, 'denied');
  assert.equal(latestClarity[1].ad_Storage, 'denied');
  assert.ok(env.clarityCalls.some((c) => c[0] === 'consent' && c[1] === false));
  assert.equal(env.removedElements.includes('crm-chat-widget'), false, 'Revoking optional consent must keep core support chat widget mounted');

  // Subsequent optional event dispatches must stop immediately
  withBrowserGlobals({ storedConsent: { status: 'rejected', preferences: ESSENTIAL_PREFS } }, ({ gtagCalls }) => {
    assert.equal(trackEvent('pricing_view'), false);
    trackFunnelStage('pricing_view');
    trackBlogView({ id: 'p-revoked', status: 'published', category: 'AI' });
    assert.equal(gtagCalls.length, 0);
  });
});

// ── 3. SCENARIOS 6-7: GLOBAL PRIVACY CONTROL (GPC) ─────────────────────────
console.log('\n── 3. Scenarios 6–7: Global Privacy Control (GPC) Enforcement ──');

it('Scenario 6: GPC active with no prior consent defaults all optional categories to denied and loads zero optional scripts', () => {
  const env = createRealIndexHtmlEnvironment({
    globalPrivacyControl: true,
    initialStoredConsent: null,
  });
  env.flushTimers();

  assert.equal(env.window.__gyanvaniPrivacy.isGpcActive(), true);
  assert.equal(env.window[`ga-disable-${GA_MEASUREMENT_ID}`], true);
  assert.equal(env.appendedHead.length, 0);
  assert.equal(env.appendedBody.length, 1, 'Core support chat widget remains available under GPC on non-sensitive production pages');
  assert.ok(env.appendedBody[0].src.includes('api.gyanvaniai.online/chat-widget.js'));
  assert.equal(env.window.__clarityInitialized, undefined);

  const resolved = resolveEffectiveConsent({
    savedConsent: null,
    gpcActive: true,
  });
  assert.equal(resolved.status, 'gpc_enforced');
  assert.deepEqual(resolved.preferences, ESSENTIAL_PREFS);
});

it('Scenario 7: GPC active prevents previously stored optional consent from silently overriding GPC', () => {
  const oldStoredConsent = {
    status: 'all',
    preferences: ALL_PREFS,
    timestamp: '2026-11-15T10:00:00.000Z',
    version: '2.0',
  };

  const env = createRealIndexHtmlEnvironment({
    globalPrivacyControl: true,
    initialStoredConsent: oldStoredConsent,
  });
  env.flushTimers();

  assert.equal(env.window[`ga-disable-${GA_MEASUREMENT_ID}`], true, 'Kill-switch must stay true under GPC even with old stored consent');
  assert.equal(env.appendedHead.length, 0, 'No gtag/Clarity/Cloudflare scripts may load when GPC overrides stored consent');
  assert.equal(env.appendedBody.length, 1, 'Core support chat widget remains available on approved non-sensitive production pages under GPC');
  assert.ok(env.appendedBody[0].src.includes('api.gyanvaniai.online/chat-widget.js'));
  assert.equal(env.window.__clarityInitialized, undefined);

  const resolved = resolveEffectiveConsent({
    savedConsent: oldStoredConsent,
    gpcActive: true,
  });
  assert.equal(resolved.status, 'gpc_enforced');
  assert.equal(resolved.gpcSupersededStoredConsent, true);
  assert.deepEqual(resolved.preferences, ESSENTIAL_PREFS);

  withBrowserGlobals({ globalPrivacyControl: true, storedConsent: oldStoredConsent }, ({ gtagCalls }) => {
    assert.equal(trackBookDemo('pricing'), false);
    trackBlogView({ id: 'p-gpc', status: 'published' });
    assert.equal(gtagCalls.length, 0);
  });
});

it('GPC detection strictly checks navigator.globalPrivacyControl === true and ignores legacy Do Not Track', () => {
  assert.equal(isGpcActive({ navigatorObj: { globalPrivacyControl: true } }), true);
  assert.equal(isGpcActive({ navigatorObj: { globalPrivacyControl: false, doNotTrack: '1' } }), false);
  assert.equal(isGpcActive({ navigatorObj: { doNotTrack: '1' } }), false);
  assert.equal(isGpcActive({ navigatorObj: { globalPrivacyControl: '1' } }), false);

  const resolvedWithDntOnly = resolveEffectiveConsent({
    savedConsent: { status: 'balanced', preferences: BALANCED_PREFS },
    navigatorObj: { globalPrivacyControl: false, doNotTrack: '1' },
  });
  assert.equal(resolvedWithDntOnly.gpcActive, false);
  assert.equal(resolvedWithDntOnly.preferences.analytics, true);
});

it('Explicit post-GPC override in Cookie Studio respects granular choices while preserving GPC default behavior', () => {
  const explicitOverride = {
    status: 'custom',
    preferences: { ...ESSENTIAL_PREFS, analytics: true, functional: true },
    gpcActiveAtSave: true,
    gpcOverride: true,
  };
  const resolved = resolveEffectiveConsent({
    savedConsent: explicitOverride,
    gpcActive: true,
  });
  assert.equal(resolved.preferences.analytics, true);
  assert.equal(resolved.preferences.functional, true);
  assert.equal(resolved.preferences.sessionReplay, false);
  assert.equal(resolved.preferences.marketing, false);
});

// ── 4. SCENARIOS 8-10: ENVIRONMENT PROTECTION (EXACT HOSTNAME MATCHING) ────
console.log('\n── 4. Scenarios 8–10: Environment & Hostname Protection ──');

it('Scenario 8: Localhost, 127.0.0.1, and IPv6 localhost block all production analytics even with Accept All', () => {
  for (const host of ['localhost', '127.0.0.1', '::1', '[::1]']) {
    const env = createRealIndexHtmlEnvironment({
      hostname: host,
      protocol: 'http:',
      initialStoredConsent: { status: 'all', preferences: ALL_PREFS },
    });
    env.flushTimers();

    assert.equal(env.window.__gyanvaniPrivacy.isEligibleProd(), false, `${host} must not be eligible`);
    assert.equal(env.window[`ga-disable-${GA_MEASUREMENT_ID}`], true);
    assert.equal(env.appendedHead.length, 0);
    assert.equal(env.appendedBody.length, 0);

    const caps = getConsentCapabilities({
      windowObj: { location: { hostname: host, protocol: 'http:' } },
      navigatorObj: { globalPrivacyControl: false, webdriver: false, userAgent: 'Mozilla/5.0' },
      savedConsent: { status: 'all', preferences: ALL_PREFS },
      processObj: { env: {} },
      metaEnv: { PROD: true, MODE: 'production' },
    });
    assert.equal(caps.eligible, false);
    assert.equal(caps.canTrackAnalytics, false);
    assert.equal(caps.canTrackSessionReplay, false);
    assert.equal(caps.canLoadCloudflare, false);
    assert.equal(caps.canLoadChatWidget, false);
  }
});

it('Scenario 9: Vercel previews, staging, apex domain, unknown hosts, and automated test browsers block production tracking even when PROD=true', () => {
  const blockedHosts = [
    'saas-crm-websites.vercel.app',
    'saas-crm-git-feature-team.vercel.app',
    'staging.gyanvaniai.com',
    'preview.gyanvaniai.com',
    'gyanvaniai.com',
    'gyanvaniai.online',
    'www.gyanvaniai.online',
    'evil-clone.example.com',
    '',
  ];

  for (const host of blockedHosts) {
    assert.equal(isApprovedProductionHostname(host), false, `Hostname "${host}" must be rejected`);
    const env = createRealIndexHtmlEnvironment({
      hostname: host,
      protocol: 'https:',
      initialStoredConsent: { status: 'all', preferences: ALL_PREFS },
    });
    env.flushTimers();
    assert.equal(env.window.__gyanvaniPrivacy.isEligibleProd(), false);
    assert.equal(env.appendedHead.length, 0);
    assert.equal(env.appendedBody.length, 0);

    const caps = getConsentCapabilities({
      windowObj: { location: { hostname: host, protocol: 'https:' } },
      navigatorObj: { globalPrivacyControl: false, webdriver: false, userAgent: 'Mozilla/5.0' },
      savedConsent: { status: 'all', preferences: ALL_PREFS },
      processObj: { env: { NODE_ENV: 'production' } },
      metaEnv: { PROD: true, MODE: 'production' },
    });
    assert.equal(caps.canTrackAnalytics, false, `PROD build on "${host}" must still block analytics`);
  }

  // Automated testing environments on production hostname must also be blocked
  const webdriverEnv = createRealIndexHtmlEnvironment({
    hostname: 'www.gyanvaniai.com',
    protocol: 'https:',
    webdriver: true,
    initialStoredConsent: { status: 'all', preferences: ALL_PREFS },
  });
  webdriverEnv.flushTimers();
  assert.equal(webdriverEnv.window.__gyanvaniPrivacy.isEligibleProd(), false);
  assert.equal(webdriverEnv.appendedHead.length, 0);

  assert.equal(
    isAutomatedTestEnvironment({
      windowObj: { Cypress: {} },
      navigatorObj: { webdriver: false },
      processObj: { env: {} },
      metaEnv: {},
    }),
    true
  );
  assert.equal(
    isAutomatedTestEnvironment({
      windowObj: {},
      navigatorObj: { userAgent: 'Mozilla/5.0 jsdom/24.0' },
      processObj: { env: {} },
      metaEnv: {},
    }),
    true
  );
});

it('Scenario 10: Exact approved HTTPS production hostname www.gyanvaniai.com is eligible', () => {
  assert.equal(isApprovedProductionHostname('www.gyanvaniai.com'), true);
  assert.equal(isApprovedProductionHostname('WWW.GYANVANIAI.COM'), true);

  const caps = getConsentCapabilities({
    windowObj: { location: { hostname: 'www.gyanvaniai.com', protocol: 'https:' } },
    navigatorObj: { globalPrivacyControl: false, webdriver: false, userAgent: 'Mozilla/5.0' },
    savedConsent: { status: 'all', preferences: ALL_PREFS },
    processObj: { env: {} },
    metaEnv: { PROD: true, MODE: 'production' },
  });
  assert.equal(caps.eligible, true);
  assert.equal(caps.canTrackAnalytics, true);
  assert.equal(caps.canTrackSessionReplay, true);
  assert.equal(caps.canTrackMarketing, true);
  assert.equal(caps.canLoadCloudflare, true);
  assert.equal(caps.canLoadChatWidget, true);

  // HTTP (non-HTTPS) on production host must still be rejected
  assert.equal(
    isProductionAnalyticsEligible({
      windowObj: { location: { hostname: 'www.gyanvaniai.com', protocol: 'http:' } },
      navigatorObj: { webdriver: false, userAgent: 'Mozilla/5.0' },
      processObj: { env: {} },
      metaEnv: {},
    }),
    false
  );
});

// ── 5. SCENARIO 11: SSR, SOURCE WIRING & POLICY PARITY ──────────────────────
console.log('\n── 5. Scenario 11: SSR Safety, Wiring & Privacy Policy Alignment ──');

it('Scenario 11: SSR context (undefined window/navigator) safely returns non-eligible denied state without throwing', () => {
  const caps = getConsentCapabilities({
    windowObj: undefined,
    navigatorObj: undefined,
    storage: undefined,
    processObj: undefined,
    metaEnv: undefined,
  });
  assert.equal(caps.eligible, false);
  assert.equal(caps.gpcActive, false);
  assert.equal(caps.canTrackAnalytics, false);
  assert.equal(caps.canTrackSessionReplay, false);
  assert.equal(caps.canLoadCloudflare, false);
  assert.equal(caps.canLoadChatWidget, false);
  assert.deepEqual(caps.preferences, ESSENTIAL_PREFS);
});

it('Consent payload builders emit exact Consent Mode v2 and Clarity v2 contracts', () => {
  assert.deepEqual(buildGoogleConsentUpdatePayload(BALANCED_PREFS), {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  assert.deepEqual(buildClarityConsentV2Payload(ALL_PREFS), {
    analytics_Storage: 'granted',
    ad_Storage: 'granted',
    analytics_storage: 'granted',
    ad_storage: 'granted',
  });
});

it('App.jsx gates BOTH Vercel <Analytics /> and <SpeedInsights /> behind consent & production eligibility', () => {
  assert.equal(
    /^\s*<Analytics\b/m.test(appJsx),
    false,
    'App.jsx must not mount <Analytics /> unconditionally'
  );
  assert.ok(appJsx.includes('{hasAnalyticsConsent && <Analytics beforeSend={handleVercelBeforeSend} />}'));
  assert.ok(appJsx.includes('{hasAnalyticsConsent && <SpeedInsights />}'));
  assert.ok(appJsx.includes('getConsentCapabilities().canTrackAnalytics'));
});

it('CookieConsentBanner.jsx integrates GPC detection and uses a single consent storage system', () => {
  assert.ok(bannerJsx.includes('isGpcActive'));
  assert.ok(bannerJsx.includes('resolveEffectiveConsent'));
  assert.ok(bannerJsx.includes('gpcOverride'));
  assert.ok(bannerJsx.includes('GPC ACTIVE'));
});

it('Privacy policy config accurately documents consent, GPC, chat widget & environment gating', () => {
  const widgetTab = INTEGRATION_FLOW_TABS.find((t) => t.id === 'widget');
  assert.ok(widgetTab);
  const gpcEntry = widgetTab.flows.find((f) => /Global Privacy Control/i.test(f.name));
  assert.ok(gpcEntry, 'Widget tab must include GPC disclosure');
  assert.ok(gpcEntry.detail.includes('www.gyanvaniai.com'));
  assert.ok(gpcEntry.detail.includes('navigator.globalPrivacyControl === true'));
  assert.ok(gpcEntry.detail.includes('WhatsApp, Telegram'));
  assert.ok(gpcEntry.detail.includes('core website support feature'));

  const ga4Row = TELEMETRY_PROVIDERS.find((p) => p.provider.includes('Google Analytics 4'));
  const cfRow = TELEMETRY_PROVIDERS.find((p) => p.provider.includes('Cloudflare'));
  const vercelRow = TELEMETRY_PROVIDERS.find((p) => p.provider.includes('Vercel'));
  assert.ok(ga4Row.dataFlow.includes('unloaded'));
  assert.ok(cfRow.basis.includes('Analytics Consent'));
  assert.ok(vercelRow.basis.includes('Analytics Consent'));
});

console.log('\n============================================================');
console.log(`TOTAL: ${passed}/${passed + failed} Tests Passed (${failed} Failed)`);
console.log('============================================================\n');

if (failed > 0) {
  process.exit(1);
}
