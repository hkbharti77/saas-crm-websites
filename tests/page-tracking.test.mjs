import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import {
  APPROVED_CANONICAL_ORIGIN,
  sanitizeUrlPath,
  sanitizePathOnly,
  sanitizeGaPagePath,
  sanitizeGaPageLocation,
  sanitizeReferrer,
  getSafeAttributionParams,
  buildSanitizedPageContext,
  recordSpaRoute,
  resetSpaNavigationState,
  resolveNotFoundNavigation,
} from '../src/utils/urlPrivacy.js';
import {
  resolveRouteSeoMeta,
  formatBlogPostTitle,
} from '../src/utils/routeSeoMeta.js';
import {
  trackPricingViewModeChange,
  trackPageNotFound,
  resetAnalyticsDedup,
} from '../src/utils/analytics.js';
import {
  trackBlogFilter,
  trackBlogSearch,
  resetBlogAnalyticsDedup,
} from '../src/utils/blogAnalytics.js';
import {
  COOKIE_CONSENT_KEY,
  ALL_PREFS,
} from '../src/utils/privacyConsent.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function readProjectFile(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

function withProdEnv({ pathname = '/', search = '', hash = '', referrer = '', title = 'Gyan VaniAi' } = {}, fn) {
  const prevWindow = globalThis.window;
  const prevDoc = globalThis.document;
  const prevNavDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const prevLocal = globalThis.localStorage;
  const prevNodeEnv = process.env.NODE_ENV;

  const gaCalls = [];
  const vaCalls = [];
  const localStorageMock = createMemoryStorage({
    [COOKIE_CONSENT_KEY]: JSON.stringify({
      status: 'accepted_all',
      preferences: ALL_PREFS,
      gpcOverride: false,
      timestamp: Date.now(),
    }),
  });

  const navMock = {
    globalPrivacyControl: false,
    webdriver: false,
    userAgent: 'Mozilla/5.0 UnitTest',
  };

  const windowMock = {
    location: {
      protocol: 'https:',
      hostname: 'www.gyanvaniai.com',
      origin: APPROVED_CANONICAL_ORIGIN,
      pathname,
      search,
      hash,
      href: `${APPROVED_CANONICAL_ORIGIN}${pathname}${search}${hash}`,
    },
    navigator: navMock,
    localStorage: localStorageMock,
    vam: 'production',
    gtag: (cmd, nameOrObj, params) => {
      gaCalls.push({ cmd, nameOrObj, params });
    },
    va: (cmd, payload) => {
      vaCalls.push({ cmd, payload });
    },
  };

  process.env.NODE_ENV = 'production';
  globalThis.window = windowMock;
  globalThis.document = { title, referrer };
  globalThis.localStorage = localStorageMock;
  Object.defineProperty(globalThis, 'navigator', {
    value: navMock,
    configurable: true,
    writable: true,
  });

  resetAnalyticsDedup();
  resetBlogAnalyticsDedup();
  resetSpaNavigationState();

  try {
    return fn({ gaCalls, vaCalls, windowMock });
  } finally {
    resetAnalyticsDedup();
    resetBlogAnalyticsDedup();
    resetSpaNavigationState();
    process.env.NODE_ENV = prevNodeEnv;
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
    if (prevLocal === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevLocal;
    if (prevNavDesc) Object.defineProperty(globalThis, 'navigator', prevNavDesc);
    else delete globalThis.navigator;
  }
}

function runIndexHtmlBootstrap({ pathname = '/', search = '', hash = '', referrer = '' }) {
  const indexHtml = readProjectFile('index.html');
  const scriptRegex = /<script([^>]*)>([\s\S]*?)<\/script>/gi;
  const scripts = [];
  let match;
  while ((match = scriptRegex.exec(indexHtml)) !== null) {
    const attrs = match[1] || '';
    const body = (match[2] || '').trim();
    if (!body || /application\/ld\+json/i.test(attrs) || /type=["']module["']/i.test(attrs) || /app-theme-mode/i.test(body)) {
      continue;
    }
    scripts.push(body);
  }

  const localStorage = createMemoryStorage({
    [COOKIE_CONSENT_KEY]: JSON.stringify({
      status: 'accepted_all',
      preferences: ALL_PREFS,
      gpcOverride: false,
    }),
  });
  const doc = {
    readyState: 'complete',
    referrer,
    createElement: () => ({ setAttribute() {} }),
    head: { appendChild() {} },
    body: { appendChild() {}, removeChild() {} },
    getElementById: () => null,
    getElementsByTagName: () => [{ parentNode: { insertBefore() {} } }],
    addEventListener() {},
  };
  const win = {
    location: {
      protocol: 'https:',
      hostname: 'www.gyanvaniai.com',
      origin: APPROVED_CANONICAL_ORIGIN,
      pathname,
      search,
      hash,
      href: `${APPROVED_CANONICAL_ORIGIN}${pathname}${search}${hash}`,
    },
    navigator: { globalPrivacyControl: false, webdriver: false, userAgent: 'Mozilla/5.0' },
    document: doc,
    localStorage,
    addEventListener() {},
  };
  win.window = win;

  const ctx = vm.createContext({
    window: win,
    document: doc,
    navigator: win.navigator,
    localStorage,
    URL,
    JSON,
    Date,
    Boolean,
    String,
    Object,
    encodeURIComponent,
    decodeURIComponent,
    setTimeout: () => 1,
    clearTimeout: () => {},
  });
  ctx.globalThis = ctx;

  for (const s of scripts) {
    vm.runInContext(s, ctx);
  }
  return win.dataLayer || [];
}

test('GA-002: synthetic URLs sanitize page_path, page_location, and page_referrer without leaking secrets or PII', () => {
  // 1. /pricing?view=saas&utm_source=instagram
  const pricingSaas = buildSanitizedPageContext(
    '/pricing',
    '?view=saas&utm_source=instagram',
    'https://l.instagram.com/redirect?token=TEST_SECRET&u=https://www.gyanvaniai.com'
  );
  assert.equal(pricingSaas.page_path, '/pricing?view=saas');
  assert.equal(pricingSaas.page_location, 'https://www.gyanvaniai.com/pricing?view=saas&utm_source=instagram');
  assert.equal(pricingSaas.page_referrer, 'https://l.instagram.com/');
  assert.equal(sanitizeUrlPath('/pricing', '?view=saas&utm_source=instagram'), '/pricing'); // Vercel strict

  // 2. /pricing?token=TEST_SECRET&utm_source=facebook
  const pricingToken = buildSanitizedPageContext(
    '/pricing',
    '?token=TEST_SECRET&utm_source=facebook',
    'https://www.gyanvaniai.com/pricing?view=saas&token=TEST_SECRET#access_token=TEST_SECRET'
  );
  assert.equal(pricingToken.page_path, '/pricing');
  assert.equal(pricingToken.page_location, 'https://www.gyanvaniai.com/pricing?utm_source=facebook');
  assert.equal(pricingToken.page_referrer, 'https://www.gyanvaniai.com/pricing?view=saas');
  assert.equal(JSON.stringify(pricingToken).includes('TEST_SECRET'), false);

  // 3. /blog/search?q=test@example.com
  const blogSearch = buildSanitizedPageContext('/blog/search', '?q=test@example.com', '');
  assert.equal(blogSearch.page_path, '/blog/search');
  assert.equal(blogSearch.page_location, 'https://www.gyanvaniai.com/blog/search');
  assert.equal(JSON.stringify(blogSearch).includes('test@example.com'), false);

  // 4. /unsubscribe?token=TEST_SECRET
  const unsubscribe = buildSanitizedPageContext('/unsubscribe', '?token=TEST_SECRET&email=test@example.com', '');
  assert.equal(unsubscribe.page_path, '/unsubscribe');
  assert.equal(unsubscribe.page_location, 'https://www.gyanvaniai.com/unsubscribe');
  assert.equal(JSON.stringify(unsubscribe).includes('TEST_SECRET'), false);
  assert.equal(JSON.stringify(unsubscribe).includes('test@example.com'), false);

  // 5. Suspicious / excessive / personal UTM values rejected
  const badUtm = sanitizeGaPageLocation(
    '/pricing',
    '?utm_source=test@example.com&utm_medium=9876543210&utm_campaign=TEST_SECRET&utm_content=' +
      'a'.repeat(80) +
      '&utm_term=AbCdEfGhIjKlMnOpQr1234&view=evil@x.com&access_token=TEST_SECRET&otp=123456&customer_id=9999999&session_id=abc&code=xyz&password=123&mobile=9876543210&name=John'
  );
  assert.equal(badUtm, 'https://www.gyanvaniai.com/pricing');

  // 6. Double-encoded and non-http referrers rejected
  assert.equal(sanitizeGaPageLocation('/', '?utm_source=foo%2540bar'), 'https://www.gyanvaniai.com/');
  assert.equal(sanitizeReferrer('javascript:alert(1)'), '');
  assert.equal(sanitizeReferrer('https://user:TEST_SECRET@evil.example.com/path'), '');

  // 7. First-party beacon safe attribution extraction
  assert.deepEqual(
    getSafeAttributionParams('?utm_source=instagram&utm_medium=social&utm_campaign=TEST_SECRET&utm_term=test@example.com'),
    {
      utmSource: 'instagram',
      utmMedium: 'social',
      utmCampaign: null,
      utmContent: null,
      utmTerm: null,
    }
  );
});

test('GA-002: index.html initial gtag config and set sanitize page_location, page_path, and page_referrer', () => {
  const dataLayer1 = runIndexHtmlBootstrap({
    pathname: '/pricing',
    search: '?view=saas&token=TEST_SECRET&utm_source=facebook',
    hash: '#access_token=TEST_SECRET',
    referrer: 'https://mail.example.com/reset?token=TEST_SECRET&email=test@example.com',
  });
  const dumped1 = JSON.stringify(dataLayer1);
  assert.equal(dumped1.includes('TEST_SECRET'), false);
  assert.equal(dumped1.includes('test@example.com'), false);

  const configCall = dataLayer1.find((entry) => entry[0] === 'config' && entry[1] === 'G-RN6FQWDQ6M');
  assert.ok(configCall);
  assert.equal(configCall[2].send_page_view, false);
  assert.equal(configCall[2].page_location, 'https://www.gyanvaniai.com/pricing?view=saas&utm_source=facebook');
  assert.equal(configCall[2].page_path, '/pricing?view=saas');
  assert.equal(configCall[2].page_referrer, 'https://mail.example.com/');

  const setCall = dataLayer1.find((entry) => entry[0] === 'set');
  assert.ok(setCall);
  assert.equal(setCall[1].page_location, 'https://www.gyanvaniai.com/pricing?view=saas&utm_source=facebook');

  const dataLayer2 = runIndexHtmlBootstrap({
    pathname: '/blog/search',
    search: '?q=test@example.com',
    referrer: '',
  });
  assert.equal(JSON.stringify(dataLayer2).includes('test@example.com'), false);
});

test('GA-004: route-specific title resolution covers Home -> Pricing -> Starter -> Blog -> Blog Post -> Home', () => {
  const journey = [
    { path: '/', expectedTitle: 'Autonomous AI CRM & Revenue Operations | Gyan VaniAi' },
    { path: '/pricing', expectedTitle: 'AI CRM Pricing & Engineering Partnerships | Gyan VaniAi' },
    { path: '/pricing/starter', expectedTitle: 'Starter Plan: ₹1,999/mo AI CRM & WhatsApp | Gyan VaniAi' },
    { path: '/blog', expectedTitle: 'Blog - Gyan VaniAi | Insights on AI & CRM' },
    {
      path: '/blog/whatsapp-business-api-automation',
      expectedTitle: 'Meta WhatsApp Business API Automation Guide | Gyan VaniAi Blog',
    },
    { path: '/', expectedTitle: 'Autonomous AI CRM & Revenue Operations | Gyan VaniAi' },
  ];

  // Simulate rAF scheduling + cancellation + dedup matching useGAPageViews
  let lastDispatchedPath = null;
  let pendingTimer = null;
  const pageViews = [];

  const navigateTo = (pathname, search = '') => {
    if (pendingTimer) {
      pendingTimer.cancelled = true;
      pendingTimer = null;
    }
    const safePath = sanitizePathOnly(pathname);
    if (lastDispatchedPath === safePath) return;
    const meta = resolveRouteSeoMeta(pathname);
    assert.equal(meta.isDynamicPending, false, `Expected static/fallback meta for ${pathname}`);
    const task = { cancelled: false };
    pendingTimer = task;
    if (!task.cancelled) {
      lastDispatchedPath = safePath;
      pageViews.push({
        page_path: sanitizeGaPagePath(pathname, search),
        page_location: sanitizeGaPageLocation(pathname, search),
        page_title: meta.title,
      });
    }
  };

  for (const step of journey) {
    navigateTo(step.path, step.path === '/pricing' ? '?view=saas' : '');
    if (step.path === '/pricing') {
      // Tab switch on /pricing -> /pricing?view=partnerships must NOT fire duplicate page_view
      navigateTo('/pricing', '?view=partnerships');
    }
  }

  assert.equal(pageViews.length, journey.length);
  assert.deepEqual(
    pageViews.map((pv) => pv.page_title),
    journey.map((step) => step.expectedTitle)
  );
  assert.equal(pageViews[1].page_path, '/pricing?view=saas');
  assert.equal(pageViews[1].page_location, 'https://www.gyanvaniai.com/pricing?view=saas');

  // Dynamic CMS blog article waits (isDynamicPending: true) instead of using stale or loading title
  assert.deepEqual(resolveRouteSeoMeta('/blog/non-existent-test-article'), {
    title: null,
    isDynamicPending: true,
    isNotFound: false,
    source: 'dynamic_blog',
  });
  assert.equal(
    formatBlogPostTitle({ title: 'Dynamic Title', seo: { metaTitle: 'Custom SEO Title' } }),
    'Custom SEO Title | Gyan VaniAi Blog'
  );

  // Unknown route resolves directly to Page Not Found
  assert.deepEqual(resolveRouteSeoMeta('/unknown-page'), {
    title: 'Page Not Found | Gyan VaniAi',
    isDynamicPending: false,
    isNotFound: true,
    source: 'not_found_fallback',
  });

  // Comparison titles match source config
  const comparisonsSrc = readProjectFile('src/config/comparisonsConfig.js');
  assert.ok(comparisonsSrc.includes(resolveRouteSeoMeta('/compare/wati-vs-respond-io-vs-gyanvaniai').title));
  assert.ok(comparisonsSrc.includes(resolveRouteSeoMeta('/compare/custom-ai-crm-vs-off-the-shelf').title));
});

test('GA-005: pricing_view_mode_change, blog_filter, and non-sensitive blog_search telemetry', () => {
  const pricingCfgSrc = readProjectFile('src/config/engineeringPartnershipsConfig.js');
  assert.match(pricingCfgSrc, /PARTNERSHIPS:\s*'partnerships'/);
  assert.match(pricingCfgSrc, /SAAS:\s*'saas'/);
  assert.equal(sanitizeGaPagePath('/pricing', '?view=saas'), '/pricing?view=saas');
  assert.equal(sanitizeGaPagePath('/pricing', '?view=plans'), '/pricing?view=saas');
  assert.equal(sanitizeGaPagePath('/pricing', '?view=invalid'), '/pricing');

  withProdEnv({ pathname: '/pricing', search: '?view=saas&utm_source=instagram' }, ({ gaCalls, vaCalls }) => {
    assert.equal(trackPricingViewModeChange('partnerships', 'saas'), true);
    assert.equal(gaCalls.length, 1);
    assert.equal(vaCalls.length, 1);
    assert.equal(gaCalls[0].nameOrObj, 'pricing_view_mode_change');
    assert.deepEqual(gaCalls[0].params, {
      from_view_mode: 'partnerships',
      view_mode: 'saas',
      source: 'pricing_mode_switcher',
      page_path: '/pricing?view=saas',
      page_location: 'https://www.gyanvaniai.com/pricing?view=saas&utm_source=instagram',
    });
  });

  withProdEnv({ pathname: '/blog' }, ({ gaCalls, vaCalls }) => {
    assert.equal(trackBlogFilter('category', 'AI Agents', 3), true);
    assert.equal(trackBlogFilter('category', 'AI Agents', 3), false); // dedup
    assert.equal(trackBlogFilter('tag', 'RAG', 1), true);
    assert.equal(gaCalls.length, 2);
    assert.equal(vaCalls.length, 2);
    assert.equal(gaCalls[0].nameOrObj, 'blog_filter');
    assert.equal(gaCalls[0].params.filter_type, 'category');
    assert.equal(gaCalls[0].params.filter_value, 'AI Agents');
    assert.equal(gaCalls[0].params.results_count, 3);
  });

  withProdEnv({ pathname: '/blog/search', search: '?q=test@example.com' }, ({ gaCalls, vaCalls }) => {
    assert.equal(trackBlogSearch('test@example.com', 0), true);
    assert.equal(gaCalls.length, 1);
    assert.equal(gaCalls[0].nameOrObj, 'blog_search');
    assert.deepEqual(gaCalls[0].params, {
      search_performed: true,
      search_length: 16,
      results_count: 0,
    });
    const dumped = JSON.stringify({ gaCalls, vaCalls });
    assert.equal(dumped.includes('test@example.com'), false);
    assert.equal(dumped.includes('search_term'), false);
  });
});

test('GA-008: page_not_found distinguishes SPA, external, and direct visits and redacts sensitive path segments', () => {
  // 1. Direct external visit to /unknown-page
  withProdEnv(
    {
      pathname: '/unknown-page',
      referrer: 'https://www.google.com/search?q=test@example.com&token=TEST_SECRET',
    },
    ({ gaCalls, vaCalls }) => {
      assert.equal(trackPageNotFound({ requested_path: '/unknown-page', source: 'unknown_route' }), true);
      assert.equal(trackPageNotFound({ requested_path: '/unknown-page', source: 'unknown_route' }), false); // dedup
      assert.equal(gaCalls.length, 1);
      assert.equal(vaCalls.length, 1);
      assert.equal(gaCalls[0].nameOrObj, 'page_not_found');
      assert.deepEqual(gaCalls[0].params, {
        requested_path: '/unknown-page',
        referrer_path: 'https://www.google.com/',
        navigation_type: 'external',
        source: 'unknown_route',
        page_path: '/unknown-page',
        page_location: 'https://www.gyanvaniai.com/unknown-page',
      });
      const dumped = JSON.stringify({ gaCalls, vaCalls });
      assert.equal(dumped.includes('TEST_SECRET'), false);
      assert.equal(dumped.includes('test@example.com'), false);
    }
  );

  // 2. Direct visit with no referrer to missing path with sensitive query param
  withProdEnv({ pathname: '/non-existent-direct', search: '?token=TEST_SECRET', referrer: '' }, ({ gaCalls }) => {
    assert.equal(trackPageNotFound({ requested_path: '/non-existent-direct', source: 'unknown_route' }), true);
    assert.equal(gaCalls[0].params.navigation_type, 'direct');
    assert.equal(gaCalls[0].params.referrer_path, 'direct');
    assert.equal(gaCalls[0].params.requested_path, '/non-existent-direct');
    assert.equal(JSON.stringify(gaCalls).includes('TEST_SECRET'), false);
  });

  // 2b. /unsubscribe?token=TEST_SECRET suppresses all optional tracking completely
  withProdEnv({ pathname: '/unsubscribe', search: '?token=TEST_SECRET', referrer: '' }, ({ gaCalls, vaCalls }) => {
    assert.equal(trackPageNotFound({ requested_path: '/unsubscribe', source: 'unknown_route' }), false);
    assert.equal(gaCalls.length, 0);
    assert.equal(vaCalls.length, 0);
  });

  // 3. In-app SPA navigation / -> /blog/non-existent-test-article
  withProdEnv({ pathname: '/blog/non-existent-test-article', referrer: '' }, ({ gaCalls }) => {
    recordSpaRoute('/');
    recordSpaRoute('/blog/non-existent-test-article');
    const nav = resolveNotFoundNavigation('/blog/non-existent-test-article', '');
    assert.equal(nav.navigation_type, 'spa');
    assert.equal(nav.referrer_path, '/');

    assert.equal(
      trackPageNotFound({ requested_path: '/blog/non-existent-test-article', source: 'blog_missing' }),
      true
    );
    assert.equal(gaCalls[0].params.navigation_type, 'spa');
    assert.equal(gaCalls[0].params.referrer_path, '/');
    assert.equal(gaCalls[0].params.requested_path, '/blog/non-existent-test-article');
    assert.equal(gaCalls[0].params.source, 'blog_missing');
  });

  // 4. Sensitive dynamic segment redaction in 404 path
  withProdEnv({ pathname: '/blog/test@example.com/token/TEST_SECRET' }, ({ gaCalls }) => {
    assert.equal(
      trackPageNotFound({
        requested_path: '/blog/test@example.com/token/TEST_SECRET',
        source: 'missing_blog_post',
      }),
      true
    );
    assert.equal(
      gaCalls[0].params.requested_path,
      '/blog/[redacted_email]/[redacted_sensitive]/[redacted_sensitive]'
    );
    assert.equal(JSON.stringify(gaCalls).includes('TEST_SECRET'), false);
    assert.equal(JSON.stringify(gaCalls).includes('test@example.com'), false);
  });
});

test('source wiring enforces GA-002/004/005/008 contracts and protects against CMS outage false 404s', () => {
  const notFoundSrc = readProjectFile('src/pages/NotFound.jsx');
  assert.match(notFoundSrc, /trackPageNotFound/);
  assert.match(notFoundSrc, /trackedPathRef/);

  const blogPostSrc = readProjectFile('src/pages/BlogPost.jsx');
  assert.match(blogPostSrc, /fetchStatus === 'error'/);
  assert.match(blogPostSrc, /res\.status === 404 \|\| res\.status === 410/);
  assert.match(blogPostSrc, /source: 'blog_missing'/);
  assert.match(blogPostSrc, /notifyRouteMetaReady/);
  assert.match(blogPostSrc, /active = false/);

  const categorySrc = readProjectFile('src/pages/CategoryPage.jsx');
  assert.match(categorySrc, /fetchStatus === 'error'/);
  assert.match(categorySrc, /source="missing_category"/);
  assert.match(categorySrc, /notifyRouteMetaReady/);

  const pricingSrc = readProjectFile('src/pages/PricingPage.jsx');
  assert.match(pricingSrc, /trackPricingViewModeChange\(activeMode, nextMode\)/);

  const blogSrc = readProjectFile('src/pages/Blog.jsx');
  assert.match(blogSrc, /trackBlogFilter\('category'/);
  assert.match(blogSrc, /trackBlogFilter\('tag'/);

  const blogSearchSrc = readProjectFile('src/pages/BlogSearch.jsx');
  assert.match(blogSearchSrc, /if \(loading\) return;/);
  assert.match(blogSearchSrc, /lastTrackedSearchRef/);

  const hookSrc = readProjectFile('src/hooks/useGAPageViews.js');
  assert.match(hookSrc, /window\.gtag\('set'/);
  assert.match(hookSrc, /page_location:/);
  assert.match(hookSrc, /page_referrer:/);
  assert.match(hookSrc, /resolveRouteSeoMeta/);
  assert.match(hookSrc, /ROUTE_META_READY_EVENT/);
});
