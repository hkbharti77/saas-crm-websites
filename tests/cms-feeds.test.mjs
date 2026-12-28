import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PRODUCTION_CMS_BACKEND,
  SITE_ORIGIN,
  resolveServerCmsApiBase,
  fetchPublishedCmsPosts,
  clearLastGoodFeedCache,
  escapeXml,
  CmsFetchError,
} from '../api/_cms.js';
import blogSitemapHandler from '../api/blog-sitemap.js';
import rssHandler from '../api/rss.js';
import { resolveBackendUrl } from '../src/config/apiConfig.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function createMockReq(method = 'GET') {
  return { method };
}

function createMockRes() {
  const headers = new Map();
  let statusCode = 200;
  let body = null;
  let ended = false;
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
      ended = true;
      return this;
    },
    end() {
      ended = true;
      return this;
    },
    get result() {
      return { statusCode, body, ended, headers };
    },
  };
}

async function withMockedEnvAndFetch({ envOverrides = {}, fetchImpl }, fn) {
  const envKeys = [
    'CMS_API_URL',
    'BACKEND_URL',
    'VITE_CMS_API_URL',
    'VITE_BACKEND_URL',
    'VITE_API_URL',
    'VERCEL',
    'VERCEL_ENV',
    'NODE_ENV',
  ];
  const prevEnv = new Map();
  for (const k of envKeys) {
    prevEnv.set(k, process.env[k]);
    delete process.env[k];
  }
  for (const [k, v] of Object.entries(envOverrides)) {
    if (v !== undefined) process.env[k] = v;
  }

  const prevFetch = globalThis.fetch;
  if (fetchImpl) globalThis.fetch = fetchImpl;
  clearLastGoodFeedCache();

  try {
    return await fn();
  } finally {
    clearLastGoodFeedCache();
    globalThis.fetch = prevFetch;
    for (const k of envKeys) {
      const old = prevEnv.get(k);
      if (old === undefined) delete process.env[k];
      else process.env[k] = old;
    }
  }
}

const SAMPLE_POSTS = [
  {
    id: 'post-1',
    slugId: 'ai-crm-guide',
    title: 'AI CRM & "Voice" <Bots> \'2026\'',
    seoTitle: 'AI CRM & "Voice" <Bots> \'2026\'',
    excerpt: 'Fast RAG < 300ms & safe "multi-tenant" isolation\x00\x07.',
    status: 'published',
    isFeatured: true,
    updatedAt: '2026-12-10T12:00:00Z',
    publishedAt: '2026-12-01T09:30:00Z',
    imageUrl: '/portfolio_crm.webp',
  },
  // Duplicate canonical URL (same slug)
  {
    id: 'post-1-dup',
    slug: 'ai-crm-guide',
    title: 'Duplicate Entry Should Be Dropped',
    status: 'published',
    publishedAt: '2026-12-02T09:30:00Z',
  },
  // Draft / private / archived / future / unpublished — ALL must be excluded
  { id: 'd1', slugId: 'draft-post', title: 'Draft', status: 'draft' },
  { id: 'p1', slugId: 'private-post', title: 'Private', status: 'published', isPrivate: true },
  { id: 'a1', slugId: 'archived-post', title: 'Archived', status: 'archived' },
  { id: 'u1', slugId: 'unpublished-post', title: 'Unpub', published: false },
  { id: 'f1', slugId: 'scheduled-future', title: 'Future', status: 'scheduled', publishedAt: '2099-01-01T00:00:00Z' },
  // Second valid published post with invalid image scheme & missing date
  {
    id: 'post-2',
    slug: 'whatsapp-coexistence-deep-dive',
    title: 'WhatsApp Coexistence Deep Dive',
    excerpt: 'Run mobile app and AI CRM on one number.',
    status: 'published',
    imageUrl: 'javascript:alert(1)',
    updatedAt: 'not-a-date',
  },
];

test('CMS URL resolver enforces approved production fallback, precedence, and localhost blocking', () => {
  assert.equal(resolveServerCmsApiBase({}), PRODUCTION_CMS_BACKEND);
  assert.equal(resolveServerCmsApiBase({ VERCEL_ENV: 'production' }), PRODUCTION_CMS_BACKEND);
  assert.equal(resolveServerCmsApiBase({ VERCEL_ENV: 'preview' }), PRODUCTION_CMS_BACKEND);

  // Precedence check
  assert.equal(
    resolveServerCmsApiBase({
      CMS_API_URL: 'https://cms-1.example.com/',
      BACKEND_URL: 'https://cms-2.example.com',
      VITE_CMS_API_URL: 'https://cms-3.example.com',
      VITE_BACKEND_URL: 'https://cms-4.example.com',
      VITE_API_URL: 'https://cms-5.example.com',
    }),
    'https://cms-1.example.com'
  );

  // Explicit local development endpoint preserved ONLY outside production/cloud
  assert.equal(
    resolveServerCmsApiBase({ NODE_ENV: 'development', CMS_API_URL: 'http://localhost:5000/' }),
    'http://localhost:5000'
  );

  // Localhost, non-HTTPS, malformed, and credentialed URLs blocked in production/Vercel
  for (const badEnv of [
    { VERCEL_ENV: 'production', CMS_API_URL: 'http://localhost:5000' },
    { VERCEL_ENV: 'preview', VITE_BACKEND_URL: 'http://127.0.0.1:5000' },
    { VERCEL: '1', BACKEND_URL: 'http://[::1]:5000' },
    { NODE_ENV: 'production', CMS_API_URL: 'http://insecure.example.com' },
    { VERCEL_ENV: 'production', CMS_API_URL: 'https://user:secret@example.com' },
    { VERCEL_ENV: 'production', CMS_API_URL: 'not-a-url' },
  ]) {
    assert.equal(resolveServerCmsApiBase(badEnv), PRODUCTION_CMS_BACKEND);
  }

  // Frontend apiConfig.js parity
  assert.equal(
    resolveBackendUrl({ rawUrl: '', isBrowser: false, isCloudOrProd: true }),
    PRODUCTION_CMS_BACKEND
  );
  assert.equal(
    resolveBackendUrl({ rawUrl: 'http://localhost:5000', isBrowser: true, hostname: 'www.gyanvaniai.com', isCloudOrProd: true }),
    PRODUCTION_CMS_BACKEND
  );
  assert.equal(
    resolveBackendUrl({ rawUrl: 'http://localhost:5000', isBrowser: true, hostname: 'localhost', isCloudOrProd: false }),
    'http://localhost:5000'
  );
});

test('valid CMS response builds valid, escaped, published-only, deduplicated sitemap and RSS XML', async () => {
  const calledUrls = [];
  await withMockedEnvAndFetch(
    {
      envOverrides: { VERCEL_ENV: 'production' },
      fetchImpl: async (url) => {
        calledUrls.push(url);
        return {
          ok: true,
          status: 200,
          json: async () => ({ posts: SAMPLE_POSTS }),
        };
      },
    },
    async () => {
      const sitemapRes = createMockRes();
      await blogSitemapHandler(createMockReq('GET'), sitemapRes);
      const sm = sitemapRes.result;

      assert.equal(sm.statusCode, 200);
      assert.equal(sm.headers.get('content-type'), 'application/xml; charset=utf-8');
      assert.equal(sm.headers.get('cache-control'), 'public, s-maxage=3600, stale-while-revalidate=86400');
      assert.equal(sm.headers.get('x-feed-cache'), 'FRESH');
      assert.equal(calledUrls[0], `${PRODUCTION_CMS_BACKEND}/api/public/posts?limit=100`);

      // Exactly 2 published unique articles
      assert.equal((sm.body.match(/<url>/g) || []).length, 2);
      assert.ok(sm.body.includes(`<loc>${SITE_ORIGIN}/blog/ai-crm-guide</loc>`));
      assert.ok(sm.body.includes(`<loc>${SITE_ORIGIN}/blog/whatsapp-coexistence-deep-dive</loc>`));
      assert.ok(sm.body.includes('<lastmod>2026-12-10</lastmod>'));
      assert.ok(sm.body.includes(`<image:loc>${SITE_ORIGIN}/portfolio_crm.webp</image:loc>`));
      // XML special chars escaped, invalid image dropped, draft/private excluded
      assert.ok(sm.body.includes('AI CRM &amp; &quot;Voice&quot; &lt;Bots&gt; &apos;2026&apos;'));
      assert.equal(sm.body.includes('javascript:alert(1)'), false);
      assert.equal(sm.body.includes('draft-post'), false);
      assert.equal(sm.body.includes('private-post'), false);
      assert.equal(sm.body.includes('archived-post'), false);
      assert.equal(sm.body.includes('unpublished-post'), false);
      assert.equal(sm.body.includes('scheduled-future'), false);
      assert.equal(sm.body.includes('\x00'), false);

      // RSS feed checks
      const rssRes = createMockRes();
      await rssHandler(createMockReq('GET'), rssRes);
      const rss = rssRes.result;

      assert.equal(rss.statusCode, 200);
      assert.equal(rss.headers.get('content-type'), 'application/rss+xml; charset=utf-8');
      assert.equal(rss.headers.get('cache-control'), 'public, s-maxage=1800, stale-while-revalidate=86400');
      assert.equal(rss.headers.get('x-feed-cache'), 'FRESH');
      assert.equal((rss.body.match(/<item>/g) || []).length, 2);
      const guids = [...rss.body.matchAll(/<guid isPermaLink="true">(.*?)<\/guid>/g)].map((m) => m[1]);
      assert.equal(new Set(guids).size, 2);
      assert.ok(rss.body.includes('<title>AI CRM &amp; &quot;Voice&quot; &lt;Bots&gt; &apos;2026&apos;</title>'));
      assert.ok(rss.body.includes('Fast RAG &lt; 300ms &amp; safe &quot;multi-tenant&quot; isolation.'));
      assert.ok(rss.body.includes('<pubDate>Tue, 01 Dec 2026 09:30:00 GMT</pubDate>'));
      assert.equal(rss.body.includes('draft-post'), false);
      assert.equal(rss.body.includes('private-post'), false);
    }
  );
});

test('missing CMS env vars fall back to production CMS endpoint and never localhost', async () => {
  const seen = [];
  await withMockedEnvAndFetch(
    {
      envOverrides: {}, // all CMS vars missing
      fetchImpl: async (url) => {
        seen.push(url);
        return { ok: true, status: 200, json: async () => ({ posts: [] }) };
      },
    },
    async () => {
      await blogSitemapHandler(createMockReq('GET'), createMockRes());
      await rssHandler(createMockReq('GET'), createMockRes());
      assert.equal(seen.length, 2);
      for (const u of seen) {
        assert.ok(u.startsWith(PRODUCTION_CMS_BACKEND));
        assert.equal(u.includes('localhost'), false);
      }
    }
  );
});

test('empty valid published collection returns 200 empty feed (distinguished from failure)', async () => {
  await withMockedEnvAndFetch(
    {
      envOverrides: { VERCEL_ENV: 'production' },
      fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ posts: [] }) }),
    },
    async () => {
      const smRes = createMockRes();
      await blogSitemapHandler(createMockReq('GET'), smRes);
      assert.equal(smRes.result.statusCode, 200);
      assert.equal((smRes.result.body.match(/<url>/g) || []).length, 0);

      const rssRes = createMockRes();
      await rssHandler(createMockReq('GET'), rssRes);
      assert.equal(rssRes.result.statusCode, 200);
      assert.equal((rssRes.result.body.match(/<item>/g) || []).length, 0);
    }
  );
});

test('CMS timeout, 500, invalid JSON, and malformed schema return 504/502 without leaking internals', async () => {
  // 1. Timeout via helper with short timeoutMs
  await assert.rejects(
    () =>
      fetchPublishedCmsPosts({
        env: { VERCEL_ENV: 'production' },
        timeoutMs: 50,
        fetchImpl: (_url, { signal }) =>
          new Promise((_resolve, reject) => {
            signal.addEventListener('abort', () => {
              const err = new Error('aborted');
              err.name = 'AbortError';
              reject(err);
            });
          }),
      }),
    (err) => err instanceof CmsFetchError && err.code === 'CMS_TIMEOUT' && err.httpStatus === 504
  );

  // 2. HTTP 500 with sensitive upstream text — must NOT return 200 or leak secret
  await withMockedEnvAndFetch(
    {
      envOverrides: { VERCEL_ENV: 'production', CMS_API_URL: 'https://secret-cms.internal' },
      fetchImpl: async () => ({
        ok: false,
        status: 500,
        text: async () => 'DB_PASSWORD=SUPER_SECRET_LEAK',
      }),
    },
    async () => {
      const smRes = createMockRes();
      await blogSitemapHandler(createMockReq('GET'), smRes);
      assert.equal(smRes.result.statusCode, 502);
      assert.equal(smRes.result.headers.get('cache-control'), 'no-store, max-age=0');
      assert.equal(smRes.result.body.includes('SUPER_SECRET_LEAK'), false);
      assert.equal(smRes.result.body.includes('CMS_API_URL'), false);
      assert.equal(smRes.result.body.includes('secret-cms.internal'), false);

      const rssRes = createMockRes();
      await rssHandler(createMockReq('GET'), rssRes);
      assert.equal(rssRes.result.statusCode, 502);
      assert.equal(rssRes.result.headers.get('cache-control'), 'no-store, max-age=0');
      assert.equal(rssRes.result.body.includes('SUPER_SECRET_LEAK'), false);
    }
  );

  // 3. Invalid JSON
  await withMockedEnvAndFetch(
    {
      envOverrides: { VERCEL_ENV: 'production' },
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => {
          throw new SyntaxError('Unexpected token <');
        },
      }),
    },
    async () => {
      const smRes = createMockRes();
      await blogSitemapHandler(createMockReq('GET'), smRes);
      assert.equal(smRes.result.statusCode, 502);
      assert.ok(smRes.result.body.includes('CMS_INVALID_JSON'));
    }
  );

  // 4. Malformed schema (missing posts array)
  await withMockedEnvAndFetch(
    {
      envOverrides: { VERCEL_ENV: 'production' },
      fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) }),
    },
    async () => {
      const rssRes = createMockRes();
      await rssHandler(createMockReq('GET'), rssRes);
      assert.equal(rssRes.result.statusCode, 502);
      assert.ok(rssRes.result.body.includes('CMS_INVALID_SCHEMA'));
    }
  );
});

test('warm-instance last-good cache serves verified feed when subsequent CMS request fails', async () => {
  let shouldFail = false;
  await withMockedEnvAndFetch(
    {
      envOverrides: { VERCEL_ENV: 'production' },
      fetchImpl: async () => {
        if (shouldFail) {
          return { ok: false, status: 503 };
        }
        return { ok: true, status: 200, json: async () => ({ posts: [SAMPLE_POSTS[0]] }) };
      },
    },
    async () => {
      const freshSm = createMockRes();
      await blogSitemapHandler(createMockReq('GET'), freshSm);
      assert.equal(freshSm.result.statusCode, 200);
      assert.equal(freshSm.result.headers.get('x-feed-cache'), 'FRESH');

      const freshRss = createMockRes();
      await rssHandler(createMockReq('GET'), freshRss);
      assert.equal(freshRss.result.statusCode, 200);

      shouldFail = true;
      const staleSm = createMockRes();
      await blogSitemapHandler(createMockReq('GET'), staleSm);
      assert.equal(staleSm.result.statusCode, 200);
      assert.equal(staleSm.result.headers.get('x-feed-cache'), 'STALE');
      assert.ok(staleSm.result.body.includes('ai-crm-guide'));

      const staleRss = createMockRes();
      await rssHandler(createMockReq('GET'), staleRss);
      assert.equal(staleRss.result.statusCode, 200);
      assert.equal(staleRss.result.headers.get('x-feed-cache'), 'STALE');
      assert.ok(staleRss.result.body.includes('ai-crm-guide'));
    }
  );
});

test('HTTP method handling, XML escaping helper, robots.txt sitemap lines, and static sitemap integrity', async () => {
  assert.equal(escapeXml('a & b < c > d "e" \'f\'\x00'), 'a &amp; b &lt; c &gt; d &quot;e&quot; &apos;f&apos;');

  const optRes = createMockRes();
  await blogSitemapHandler(createMockReq('OPTIONS'), optRes);
  assert.equal(optRes.result.statusCode, 200);

  const postRes = createMockRes();
  await rssHandler(createMockReq('POST'), postRes);
  assert.equal(postRes.result.statusCode, 405);
  assert.equal(postRes.result.headers.get('allow'), 'GET, OPTIONS');

  const robotsTxt = fs.readFileSync(path.join(ROOT_DIR, 'public/robots.txt'), 'utf8');
  assert.equal(
    (robotsTxt.match(/^Sitemap:\s*https:\/\/www\.gyanvaniai\.com\/sitemap\.xml\s*$/gm) || []).length,
    1
  );
  assert.equal(
    (robotsTxt.match(/^Sitemap:\s*https:\/\/www\.gyanvaniai\.com\/blog-sitemap\.xml\s*$/gm) || []).length,
    1
  );
  assert.ok(robotsTxt.includes('User-agent: GPTBot'));
  assert.ok(robotsTxt.includes('Disallow: /admin/'));

  const staticSitemap = fs.readFileSync(path.join(ROOT_DIR, 'public/sitemap.xml'), 'utf8');
  assert.equal((staticSitemap.match(/<url>/g) || []).length, 57);
});

test('dynamic RSS rewrite has no static shadowing or edge Cache-Control error overrides', () => {
  assert.equal(fs.existsSync(path.join(ROOT_DIR, 'public/rss.xml')), false);
  assert.equal(fs.existsSync(path.join(ROOT_DIR, 'dist/rss.xml')), false);
  assert.equal(fs.existsSync(path.join(ROOT_DIR, 'tests/fixtures/rss-sample.xml')), true);

  const vercelJson = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'vercel.json'), 'utf8'));
  assert.ok(
    vercelJson.rewrites.some((r) => r.source === '/rss.xml' && r.destination === '/api/rss'),
    'vercel.json must rewrite /rss.xml to /api/rss'
  );
  assert.ok(
    vercelJson.rewrites.some((r) => r.source === '/blog-sitemap.xml' && r.destination === '/api/blog-sitemap'),
    'vercel.json must rewrite /blog-sitemap.xml to /api/blog-sitemap'
  );

  for (const src of ['/rss.xml', '/api/rss', '/blog-sitemap.xml', '/api/blog-sitemap']) {
    const headerRules = vercelJson.headers.filter((h) => h.source === src).flatMap((h) => h.headers);
    assert.equal(
      headerRules.some((h) => h.key.toLowerCase() === 'cache-control'),
      false,
      `${src} must not have a static Cache-Control override in vercel.json that masks 502/504 no-store`
    );
  }
});
