import fs from 'node:fs';
import path from 'node:path';
import {
  SITE_ORIGIN,
  escapeXml,
  fetchPublishedCmsPostBySlug,
  CmsFetchError,
} from './_cms.js';
import { STATIC_BLOG_FALLBACKS } from '../src/data/staticBlogData.js';

function readDistHtml(filename) {
  const candidates = [
    path.resolve(process.cwd(), 'dist', filename),
    path.resolve(process.cwd(), filename),
  ];
  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      try {
        return fs.readFileSync(filePath, 'utf8');
      } catch {
        // continue to fallback
      }
    }
  }
  return null;
}

function buildMinimalNotFoundHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Article Not Found | Gyan VaniAi Blog</title>
</head>
<body>
  <main style="font-family:system-ui,sans-serif;max-width:600px;margin:15vh auto;padding:2rem;text-align:center;">
    <h1>Article Not Found</h1>
    <p>This article could not be found on Gyan VaniAi.</p>
    <p><a href="${SITE_ORIGIN}/blog">Explore Gyan VaniAi Articles</a></p>
  </main>
</body>
</html>`;
}

function buildNotFoundDocument(rawHtml) {
  if (!rawHtml) return buildMinimalNotFoundHtml();
  return rawHtml
    .replace(/<title[^>]*>[\s\S]*?<\/title>/i, '<title>Article Not Found | Gyan VaniAi Blog</title>')
    .replace(/<link\s+rel=["']canonical["'][^>]*\/?>/gi, '')
    .replace(/<meta\s+property=["']og:url["'][^>]*\/?>/gi, '')
    .replace(/<meta\s+name=["']twitter:url["'][^>]*\/?>/gi, '')
    .replace(/<meta\s+name=["']robots["'][^>]*\/?>/gi, '<meta name="robots" content="noindex, nofollow" />')
    .replace(/<script\s+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, '');
}

function injectDynamicPostMeta(rawHtml, post, slug) {
  const title = escapeXml((post.seo?.metaTitle || post.seoTitle || post.title || 'Article') + ' | Gyan VaniAi Blog');
  const desc = escapeXml(
    (post.seo?.metaDescription || post.seoDescription || post.excerpt || 'Read this article on Gyan VaniAi Blog.').slice(0, 160)
  );
  const canonical = escapeXml(`${SITE_ORIGIN}/blog/${encodeURIComponent(slug)}`);

  if (!rawHtml) {
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="${desc}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${desc}" />
  <meta property="og:url" content="${canonical}" />
  <title>${title}</title>
</head>
<body>
  <main style="font-family:system-ui,sans-serif;max-width:720px;margin:10vh auto;padding:2rem;">
    <h1>${escapeXml(post.title || 'Article')}</h1>
    <p>${desc}</p>
    <p><a href="${SITE_ORIGIN}/blog">Back to Gyan VaniAi Blog</a></p>
  </main>
</body>
</html>`;
  }

  let out = rawHtml.replace(/<title[^>]*>[\s\S]*?<\/title>/i, `<title data-rh="true">${title}</title>`);
  out = out.replace(/<meta\s+name=["']description["'][^>]*\/?>/i, `<meta name="description" content="${desc}" data-rh="true" />`);
  out = out.replace(/<link\s+rel=["']canonical["'][^>]*\/?>/i, `<link rel="canonical" href="${canonical}" data-rh="true" />`);
  out = out.replace(/<meta\s+property=["']og:url["'][^>]*\/?>/i, `<meta property="og:url" content="${canonical}" data-rh="true" />`);
  out = out.replace(/<meta\s+property=["']og:title["'][^>]*\/?>/i, `<meta property="og:title" content="${title}" data-rh="true" />`);
  out = out.replace(/<meta\s+property=["']og:description["'][^>]*\/?>/i, `<meta property="og:description" content="${desc}" data-rh="true" />`);
  out = out.replace(/<meta\s+name=["']twitter:url["'][^>]*\/?>/i, `<meta name="twitter:url" content="${canonical}" data-rh="true" />`);
  return out;
}

/**
 * Dynamic /blog/:slug HTTP status handler for Vercel:
 * - Serves HTTP 200 for known static fallbacks and CMS-verified published articles.
 * - Serves genuine HTTP 404 (noindex, no canonical, no article schema) for confirmed missing slugs.
 * - Serves HTTP 503 with Retry-After on CMS timeout/outage so crawlers never de-index real articles.
 */
export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).send('Method not allowed');
  }

  const rawSlug = Array.isArray(req.query?.slug) ? req.query.slug.join('/') : String(req.query?.slug || '');
  const slug = rawSlug.trim().replace(/^\/+|\/+$/g, '');

  const sendNotFound = () => {
    const html404 = buildNotFoundDocument(readDistHtml('404.html'));
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    return res.status(404).send(req.method === 'HEAD' ? undefined : html404);
  };

  if (!slug || slug.includes('/') || slug.includes('..') || /\s/.test(slug)) {
    return sendNotFound();
  }

  const staticPost = STATIC_BLOG_FALLBACKS[slug];
  if (staticPost) {
    const indexHtml = readDistHtml('index.html');
    const html = injectDynamicPostMeta(indexHtml, staticPost, slug);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).send(req.method === 'HEAD' ? undefined : html);
  }

  try {
    const result = await fetchPublishedCmsPostBySlug(slug);
    if (result.status === 'not_found' || !result.post) {
      return sendNotFound();
    }

    const indexHtml = readDistHtml('index.html');
    const html = injectDynamicPostMeta(indexHtml, result.post, slug);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    return res.status(200).send(req.method === 'HEAD' ? undefined : html);
  } catch (err) {
    const code = err instanceof CmsFetchError ? err.code : 'CMS_ERROR';
    console.error('blog-post upstream failure:', code);
    const indexHtml = readDistHtml('index.html');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.setHeader('Retry-After', '30');
    res.setHeader('X-Robots-Tag', 'noindex');
    if (indexHtml) {
      const safeShell = indexHtml
        .replace(/<link\s+rel=["']canonical["'][^>]*\/?>/gi, '')
        .replace(/<script\s+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<title[^>]*>[\s\S]*?<\/title>/i, '<title>Temporarily Unavailable | Gyan VaniAi Blog</title>');
      return res.status(503).send(req.method === 'HEAD' ? undefined : safeShell);
    }
    return res.status(503).send(
      req.method === 'HEAD'
        ? undefined
        : `<!doctype html><html lang="en"><head><meta charset="UTF-8" /><meta name="robots" content="noindex" /><title>Temporarily Unavailable | Gyan VaniAi Blog</title></head><body><h1>Article temporarily unavailable</h1><p>Please retry shortly.</p></body></html>`
    );
  }
}
