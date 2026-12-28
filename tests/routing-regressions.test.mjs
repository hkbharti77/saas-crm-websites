import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import blogPostHandler from '../api/blog-post.js';
import {
  getConsentCapabilities,
  ALL_PREFS,
} from '../src/utils/privacyConsent.js';
import { SEO_ROUTE_POLICIES, getPrerenderRoutes } from '../src/config/seoRouteRegistry.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function readFile(rel) {
  return fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
}

function createMockRes() {
  const headers = new Map();
  let statusCode = 200;
  let body = null;
  return {
    setHeader(k, v) {
      headers.set(String(k).toLowerCase(), String(v));
    },
    getHeader(k) {
      return headers.get(String(k).toLowerCase());
    },
    status(code) {
      statusCode = code;
      return this;
    },
    send(payload) {
      body = payload;
      return this;
    },
    get result() {
      return { statusCode, body, headers };
    },
  };
}

test('ROUTE-001: /unsubscribe is restored, excluded from sitemap, prerendered noindex, and suppresses all optional tracking', () => {
  assert.equal(SEO_ROUTE_POLICIES['/unsubscribe'].indexable, false);
  assert.equal(SEO_ROUTE_POLICIES['/unsubscribe'].includeInSitemap, false);
  assert.equal(SEO_ROUTE_POLICIES['/unsubscribe'].prerender, true);
  assert.ok(getPrerenderRoutes().includes('/unsubscribe'));

  const sitemapXml = readFile('public/sitemap.xml');
  assert.equal(sitemapXml.includes('/unsubscribe'), false);

  const vercelCfg = JSON.parse(readFile('vercel.json'));
  const headersList = vercelCfg.headers || [];
  const globalIdx = headersList.findIndex((h) => h.source === '/(.*)');
  const unsubIdx = headersList.findIndex((h) => h.source === '/unsubscribe');
  const unsubSubIdx = headersList.findIndex((h) => h.source === '/unsubscribe/(.*)');
  assert.ok(globalIdx >= 0 && unsubIdx > globalIdx && unsubSubIdx > globalIdx, '/unsubscribe headers must follow /(.*) so Referrer-Policy: no-referrer is not overridden');
  const unsubHeaders = headersList[unsubIdx];
  assert.ok(unsubHeaders);
  const headerMap = Object.fromEntries(unsubHeaders.headers.map((h) => [h.key.toLowerCase(), h.value]));
  assert.equal(headerMap['x-robots-tag'], 'noindex, nofollow');
  assert.equal(headerMap['referrer-policy'], 'no-referrer');
  assert.match(headerMap['cache-control'], /no-store/i);

  // Even with ALL_PREFS stored on production hostname, /unsubscribe disables all optional tracking
  const caps = getConsentCapabilities({
    windowObj: { location: { protocol: 'https:', hostname: 'www.gyanvaniai.com', pathname: '/unsubscribe' } },
    navigatorObj: { globalPrivacyControl: false, webdriver: false, userAgent: 'Mozilla/5.0' },
    savedConsent: { status: 'all', preferences: ALL_PREFS },
    processObj: { env: {} },
    metaEnv: { PROD: true, MODE: 'production' },
  });
  assert.equal(caps.sensitiveRoute, true);
  assert.equal(caps.canTrackAnalytics, false);
  assert.equal(caps.canTrackSessionReplay, false);
  assert.equal(caps.canTrackMarketing, false);
  assert.equal(caps.canLoadCloudflare, false);
  assert.equal(caps.canLoadChatWidget, false);
  assert.equal(caps.canLoadChatWidgetOnInteraction, false);

  // Verify index.html inline bootstrap also blocks scripts on /unsubscribe?token=INVALID_TEST_TOKEN
  const indexHtml = readFile('index.html');
  const scriptMatch = indexHtml.match(/<script>([\s\S]*?window\.__gyanvaniPrivacy[\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);
  const appended = [];
  const storage = { getItem: () => JSON.stringify({ status: 'all', preferences: ALL_PREFS }), setItem() {} };
  const win = {
    location: {
      protocol: 'https:',
      hostname: 'www.gyanvaniai.com',
      pathname: '/unsubscribe',
      search: '?token=INVALID_TEST_TOKEN',
      hash: '',
    },
    navigator: { globalPrivacyControl: false, webdriver: false, userAgent: 'Mozilla/5.0' },
    localStorage: storage,
    addEventListener() {},
  };
  win.window = win;
  const ctx = vm.createContext({
    window: win,
    document: {
      readyState: 'complete',
      referrer: '',
      createElement: () => ({ setAttribute() {} }),
      head: { appendChild: (el) => appended.push(el) },
      body: { appendChild: (el) => appended.push(el), removeChild() {} },
      getElementById: () => null,
      getElementsByTagName: () => [{ parentNode: { insertBefore() {} } }],
      addEventListener() {},
    },
    navigator: win.navigator,
    localStorage: storage,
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
  vm.runInContext(scriptMatch[1], ctx);
  assert.equal(win.__gyanvaniPrivacy.isEligibleProd(), false);
  assert.equal(win['ga-disable-G-RN6FQWDQ6M'], true);
  assert.equal(appended.length, 0);
  assert.equal(JSON.stringify(win.dataLayer || []).includes('INVALID_TEST_TOKEN'), false);

  // Verify Unsubscribe.jsx performs strictly read-only GET verification on mount,
  // mutates ONLY via explicit POST button click, never displays raw backend error strings,
  // and keeps privacy-requests fallback intact without removed newsletter APIs.
  const unsubSrc = readFile('src/pages/Unsubscribe.jsx');
  assert.equal(/fetch\([^)]*newsletter/i.test(unsubSrc), false, 'Unsubscribe page must never call removed newsletter API');
  assert.ok(unsubSrc.includes('/api/public/unsubscribe/verify'));
  assert.ok(unsubSrc.includes('/api/public/unsubscribe'));
  assert.ok(unsubSrc.includes('/api/public/privacy-requests'));
  assert.ok(unsubSrc.includes('noindex={true}'));
  assert.ok(unsubSrc.includes('content="no-referrer"'));
  assert.ok(unsubSrc.includes('cache: \'no-store\''));
  assert.ok(unsubSrc.includes('contact@gyanvaniai.com'));
  assert.equal(/data\?\.error|data\.error/.test(unsubSrc), false, 'Unsubscribe page must never display raw backend error strings');
  assert.equal(/analytics|gtag|clarity/i.test(unsubSrc.replace(/analytics\s+(?:and|or)|disabled\s+on|never\s+transmits|shared\s+with\s+analytics|Optional\s+analytics/gi, '')), false);
  const effectMatch = unsubSrc.match(/useEffect\s*\([\s\S]*?\n  \}, \[/);
  assert.ok(effectMatch, 'Read-only verify effect must exist');
  assert.match(effectMatch[0], /method:\s*'GET'/);
  assert.equal(/method:\s*'POST'/i.test(effectMatch[0]), false, 'Unsubscribe effect must never POST/mutate on GET/mount');
  assert.match(unsubSrc, /id="btn-confirm-unsubscribe"/);
});

test('ROUTE-002: api/blog-post.js returns 200 for valid articles, genuine 404 for missing slugs, and 503 on CMS outage', async () => {
  const prevFetch = globalThis.fetch;
  try {
    // 1. Valid existing static fallback article -> HTTP 200 with canonical
    const validRes = createMockRes();
    await blogPostHandler(
      { method: 'GET', query: { slug: 'whatsapp-business-api-automation' } },
      validRes
    );
    assert.equal(validRes.result.statusCode, 200);
    assert.ok(validRes.result.body.includes('/blog/whatsapp-business-api-automation'));

    // 2. Confirmed missing dynamic article -> genuine HTTP 404, noindex, no canonical, no JSON-LD
    globalThis.fetch = async () => ({
      ok: false,
      status: 404,
      json: async () => ({ error: 'Not found' }),
    });
    const missingRes = createMockRes();
    await blogPostHandler(
      { method: 'GET', query: { slug: 'non-existent-test-article' } },
      missingRes
    );
    assert.equal(missingRes.result.statusCode, 404);
    assert.equal(missingRes.result.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(missingRes.result.headers.get('cache-control'), 'no-store, max-age=0');
    assert.ok(missingRes.result.body.includes('Article Not Found'));
    assert.equal(/rel=["']canonical["']/i.test(missingRes.result.body), false);
    assert.equal(/property=["']og:url["']/i.test(missingRes.result.body), false);
    assert.equal(/name=["']twitter:url["']/i.test(missingRes.result.body), false);
    assert.equal(/application\/ld\+json/i.test(missingRes.result.body), false);

    // 3. Valid dynamic article returned by CMS -> HTTP 200 with dynamic meta
    globalThis.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        post: {
          id: 'dyn-1',
          slug: 'valid-dynamic-post',
          title: 'Valid Dynamic Post',
          status: 'published',
          excerpt: 'Dynamic article excerpt.',
        },
      }),
    });
    const dynRes = createMockRes();
    await blogPostHandler({ method: 'GET', query: { slug: 'valid-dynamic-post' } }, dynRes);
    assert.equal(dynRes.result.statusCode, 200);
    assert.ok(dynRes.result.body.includes('Valid Dynamic Post | Gyan VaniAi Blog'));

    // 4. CMS timeout/outage -> HTTP 503 with Retry-After (never false 404)
    globalThis.fetch = async () => ({ ok: false, status: 500 });
    const outageRes = createMockRes();
    await blogPostHandler({ method: 'GET', query: { slug: 'maybe-real-post' } }, outageRes);
    assert.equal(outageRes.result.statusCode, 503);
    assert.equal(outageRes.result.headers.get('retry-after'), '30');

    // 5. Nested invalid blog slug -> immediate 404
    const nestedRes = createMockRes();
    await blogPostHandler({ method: 'GET', query: { slug: 'a/b/c' } }, nestedRes);
    assert.equal(nestedRes.result.statusCode, 404);
  } finally {
    globalThis.fetch = prevFetch;
  }
});

test('ROUTE-003: vercel.json removes obsolete /admin rewrites while preserving API, feed, redirect, and blog routes', () => {
  const vercelCfg = JSON.parse(readFile('vercel.json'));
  const rewrites = vercelCfg.rewrites || [];

  assert.equal(rewrites.some((r) => r.source === '/admin' || r.source === '/admin/:path*'), false);
  assert.equal(rewrites.some((r) => r.source === '/(.*)' && r.destination === '/index.html'), false);

  const requiredRewrites = [
    ['/api/public/:path*', 'https://api-cms.gyanvaniai.info/api/public/:path*'],
    ['/uploads/:path*', 'https://api-cms.gyanvaniai.info/uploads/:path*'],
    ['/media/:path*', '/api/media?path=:path*'],
    ['/rss.xml', '/api/rss'],
    ['/blog-sitemap.xml', '/api/blog-sitemap'],
    ['/api/(.*)', '/api/$1'],
    ['/blog/search', '/index.html'],
    ['/blog/:path*', '/api/blog-post?slug=:path*'],
    ['/category/:path*', '/index.html'],
  ];
  for (const [src, dest] of requiredRewrites) {
    assert.ok(
      rewrites.some((r) => r.source === src && r.destination === dest),
      `Missing expected rewrite ${src} -> ${dest}`
    );
  }

  // Preserved redirects
  const redirects = vercelCfg.redirects || [];
  for (const botRoute of ['/telegram', '/telegram-bot', '/bot']) {
    assert.ok(redirects.some((r) => r.source === botRoute && r.destination === 'https://t.me/Gyanvaniaibot'));
  }
  assert.ok(redirects.some((r) => r.has?.some((h) => h.value === 'gyanvaniai.com')));
});

test('SeoHead removes stale canonical and JSON-LD schema when noindex is active', () => {
  const seoHeadSrc = readFile('src/components/SeoHead.jsx');
  assert.ok(seoHeadSrc.includes("querySelectorAll('link[rel=\"canonical\"]').forEach"));
  assert.ok(seoHeadSrc.includes("querySelectorAll('script[type=\"application/ld+json\"]').forEach"));
  assert.ok(seoHeadSrc.includes('{!noindex && ('));
});
