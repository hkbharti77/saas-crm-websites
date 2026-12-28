/**
 * Shared Server-Compatible CMS Configuration, Fetch, Validation & XML Helpers.
 *
 * Leading underscore prevents Vercel from exposing this helper as an HTTP route
 * (matching api/_cloudinary.js convention).
 */

export const PRODUCTION_CMS_BACKEND = 'https://api-cms.gyanvaniai.info';
export const SITE_ORIGIN = 'https://www.gyanvaniai.com';
export const DEFAULT_CMS_TIMEOUT_MS = 8000;
export const DEFAULT_STALE_TTL_MS = 24 * 60 * 60 * 1000; // 24h warm-instance last-good fallback

const lastGoodFeedCache = new Map();

/**
 * Removes illegal XML 1.0 control characters without using ESLint no-control-regex patterns.
 */
function stripXmlControlChars(str) {
  let out = '';
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (
      code === 0x09 ||
      code === 0x0a ||
      code === 0x0d ||
      (code >= 0x20 && code !== 0x7f)
    ) {
      out += str[i];
    }
  }
  return out;
}

export function escapeXml(str = '') {
  return stripXmlControlChars(String(str ?? ''))
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function stripHtml(html = '') {
  return stripXmlControlChars(String(html ?? ''))
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function toIsoDateOnly(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

export function toRfc822(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toUTCString();
}

export function isLocalhostUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '[::1]' ||
      host.endsWith('.localhost')
    );
  } catch {
    return false;
  }
}

export function isCloudOrProductionEnv(env = process.env) {
  if (!env || typeof env !== 'object') return false;
  return (
    env.VERCEL_ENV === 'production' ||
    env.VERCEL_ENV === 'preview' ||
    env.VERCEL === '1' ||
    env.NODE_ENV === 'production'
  );
}

/**
 * Resolves the CMS API base URL for serverless / Node runtimes.
 *
 * Precedence:
 *   1. CMS_API_URL (server-only override)
 *   2. BACKEND_URL (server-only override)
 *   3. VITE_CMS_API_URL
 *   4. VITE_BACKEND_URL
 *   5. VITE_API_URL
 *   6. PRODUCTION_CMS_BACKEND (https://api-cms.gyanvaniai.info)
 *
 * Production / Vercel environments NEVER fall back to localhost and ignore
 * invalid, credentialed, or localhost overrides (with a sanitized warning).
 * Explicit local development endpoints are preserved when not in production/cloud.
 */
export function resolveServerCmsApiBase(env = process.env) {
  const safeEnv = env && typeof env === 'object' ? env : {};
  const isProdOrCloud = isCloudOrProductionEnv(safeEnv);

  const rawCandidate = (
    safeEnv.CMS_API_URL ||
    safeEnv.BACKEND_URL ||
    safeEnv.VITE_CMS_API_URL ||
    safeEnv.VITE_BACKEND_URL ||
    safeEnv.VITE_API_URL ||
    ''
  ).trim().replace(/\/+$/, '');

  if (!rawCandidate) {
    return PRODUCTION_CMS_BACKEND;
  }

  let parsed;
  try {
    parsed = new URL(rawCandidate);
  } catch {
    console.warn('CMS configuration notice: invalid endpoint ignored; using production CMS fallback.');
    return PRODUCTION_CMS_BACKEND;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    console.warn('CMS configuration notice: unsupported protocol ignored; using production CMS fallback.');
    return PRODUCTION_CMS_BACKEND;
  }

  if (parsed.username || parsed.password) {
    console.warn('CMS configuration notice: credentialed endpoint ignored; using production CMS fallback.');
    return PRODUCTION_CMS_BACKEND;
  }

  if (isProdOrCloud) {
    if (isLocalhostUrl(rawCandidate) || parsed.protocol !== 'https:') {
      console.warn('CMS configuration notice: non-HTTPS or localhost endpoint blocked in production; using production CMS fallback.');
      return PRODUCTION_CMS_BACKEND;
    }
  }

  return parsed.origin + parsed.pathname.replace(/\/+$/, '');
}

/**
 * Validates and sanitizes an article slug for canonical URL generation.
 */
export function normalizePostSlug(post) {
  if (!post || typeof post !== 'object') return null;
  const raw = post.slugId || post.slug || post.id;
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const trimmed = String(raw).trim();
  if (!trimmed || trimmed.length > 200) return null;
  if (/[/?#\\\s]/.test(trimmed) || trimmed.includes('..')) return null;
  return trimmed;
}

/**
 * Keeps only publicly published, non-draft, non-private, non-deleted posts.
 */
export function isPubliclyPublishedPost(post, nowMs = Date.now()) {
  if (!post || typeof post !== 'object') return false;
  if (
    post.isDraft === true ||
    post.draft === true ||
    post.isPrivate === true ||
    post.private === true ||
    post.deleted === true ||
    post.archived === true ||
    post.published === false
  ) {
    return false;
  }

  if (typeof post.status === 'string') {
    const status = post.status.trim().toLowerCase();
    if (status !== 'published') return false;
  }

  if (post.publishedAt) {
    const pubDate = new Date(post.publishedAt);
    if (!Number.isNaN(pubDate.getTime()) && pubDate.getTime() > nowMs + 60_000) {
      return false;
    }
  }

  return true;
}

export function sanitizeFeedImageUrl(rawImage) {
  const candidate =
    typeof rawImage === 'string'
      ? rawImage
      : rawImage?.url || rawImage?.secure_url || '';
  if (!candidate || typeof candidate !== 'string') return null;
  const trimmed = candidate.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) return null;
    return `${SITE_ORIGIN}${trimmed}`;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Filters to published posts only and deduplicates by canonical article URL.
 */
export function filterAndDeduplicatePosts(rawPosts, nowMs = Date.now()) {
  if (!Array.isArray(rawPosts)) return [];
  const seenUrls = new Set();
  const result = [];

  for (const post of rawPosts) {
    if (!isPubliclyPublishedPost(post, nowMs)) continue;
    const slug = normalizePostSlug(post);
    if (!slug) continue;

    const canonicalUrl = `${SITE_ORIGIN}/blog/${encodeURIComponent(slug)}`;
    if (seenUrls.has(canonicalUrl)) continue;
    seenUrls.add(canonicalUrl);

    result.push({
      ...post,
      _slug: slug,
      _canonicalUrl: canonicalUrl,
    });
  }

  return result;
}

export class CmsFetchError extends Error {
  constructor(code, httpStatus, message) {
    super(message);
    this.name = 'CmsFetchError';
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

/**
 * Fetches and strictly validates public published posts from the CMS API with timeout.
 * Distinguishes valid empty `{ posts: [] }` responses from upstream outages, timeouts,
 * HTTP errors, invalid JSON, and malformed response schemas.
 */
export async function fetchPublishedCmsPosts({
  env = process.env,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_CMS_TIMEOUT_MS,
  limit = 100,
} = {}) {
  if (typeof fetchImpl !== 'function') {
    throw new CmsFetchError('CMS_FETCH_UNAVAILABLE', 502, 'Upstream fetch unavailable');
  }

  const cmsApiBase = resolveServerCmsApiBase(env);
  const safeLimit = Math.min(Math.max(1, Math.floor(Number(limit) || 100)), 200);
  const endpoint = `${cmsApiBase}/api/public/posts?limit=${safeLimit}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(50, Number(timeoutMs) || DEFAULT_CMS_TIMEOUT_MS));

  let apiRes;
  try {
    apiRes = await fetchImpl(endpoint, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
  } catch (err) {
    const isAbort =
      err?.name === 'AbortError' ||
      controller.signal.aborted ||
      /abort|timeout/i.test(String(err?.message || ''));
    if (isAbort) {
      throw new CmsFetchError('CMS_TIMEOUT', 504, 'Upstream CMS request timed out');
    }
    throw new CmsFetchError('CMS_NETWORK_ERROR', 502, 'Upstream CMS request failed');
  } finally {
    clearTimeout(timer);
  }

  if (!apiRes || typeof apiRes.ok !== 'boolean') {
    throw new CmsFetchError('CMS_INVALID_RESPONSE', 502, 'Invalid upstream CMS response');
  }

  if (!apiRes.ok) {
    throw new CmsFetchError('CMS_UPSTREAM_STATUS', 502, `Upstream CMS returned non-OK status`);
  }

  let data;
  try {
    data = await apiRes.json();
  } catch {
    throw new CmsFetchError('CMS_INVALID_JSON', 502, 'Upstream CMS returned invalid JSON');
  }

  if (!data || typeof data !== 'object' || Array.isArray(data) || !Array.isArray(data.posts)) {
    throw new CmsFetchError('CMS_INVALID_SCHEMA', 502, 'Upstream CMS response schema mismatch');
  }

  const posts = filterAndDeduplicatePosts(data.posts);
  return {
    posts,
    totalRawCount: data.posts.length,
    cmsApiBase,
  };
}

/**
 * Fetches a single public article by slug/id with timeout & strict status distinction:
 * - Returns `{ status: 'found', post }` on verified 200 post payload
 * - Returns `{ status: 'not_found', post: null }` ONLY on authoritative 404/410 or valid JSON `{ post: null }`
 * - Throws `CmsFetchError` (`CMS_TIMEOUT` -> 504, `CMS_UPSTREAM_STATUS`/`CMS_INVALID_JSON`/`CMS_NETWORK_ERROR` -> 502)
 */
export async function fetchPublishedCmsPostBySlug(
  slug,
  {
    env = process.env,
    fetchImpl = globalThis.fetch,
    timeoutMs = DEFAULT_CMS_TIMEOUT_MS,
  } = {}
) {
  if (!slug || typeof slug !== 'string' || /[/?#\\\s]/.test(slug) || slug.includes('..')) {
    return { status: 'not_found', post: null };
  }
  if (typeof fetchImpl !== 'function') {
    throw new CmsFetchError('CMS_FETCH_UNAVAILABLE', 502, 'Upstream fetch unavailable');
  }

  const cmsApiBase = resolveServerCmsApiBase(env);
  const endpoint = `${cmsApiBase}/api/public/posts/${encodeURIComponent(slug)}?channel=all`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(50, Number(timeoutMs) || DEFAULT_CMS_TIMEOUT_MS));

  let apiRes;
  try {
    apiRes = await fetchImpl(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
  } catch (err) {
    const isAbort =
      err?.name === 'AbortError' ||
      controller.signal.aborted ||
      /abort|timeout/i.test(String(err?.message || ''));
    if (isAbort) {
      throw new CmsFetchError('CMS_TIMEOUT', 504, 'Upstream CMS request timed out');
    }
    throw new CmsFetchError('CMS_NETWORK_ERROR', 502, 'Upstream CMS request failed');
  } finally {
    clearTimeout(timer);
  }

  if (!apiRes || typeof apiRes.ok !== 'boolean') {
    throw new CmsFetchError('CMS_INVALID_RESPONSE', 502, 'Invalid upstream CMS response');
  }

  if (apiRes.status === 404 || apiRes.status === 410) {
    return { status: 'not_found', post: null };
  }

  if (!apiRes.ok) {
    throw new CmsFetchError('CMS_UPSTREAM_STATUS', 502, 'Upstream CMS returned non-OK status');
  }

  let data;
  try {
    data = await apiRes.json();
  } catch {
    throw new CmsFetchError('CMS_INVALID_JSON', 502, 'Upstream CMS returned invalid JSON');
  }

  if (data && typeof data === 'object' && !Array.isArray(data) && data.post && typeof data.post === 'object') {
    if (!isPubliclyPublishedPost(data.post)) {
      return { status: 'not_found', post: null };
    }
    return { status: 'found', post: data.post };
  }

  if (data && typeof data === 'object' && !Array.isArray(data) && Object.prototype.hasOwnProperty.call(data, 'post') && !data.post) {
    return { status: 'not_found', post: null };
  }

  throw new CmsFetchError('CMS_INVALID_SCHEMA', 502, 'Upstream CMS response schema mismatch');
}

export function setLastGoodFeed(cacheKey, xml, contentType) {
  if (!cacheKey || typeof xml !== 'string' || !xml.trim()) return;
  lastGoodFeedCache.set(cacheKey, {
    xml,
    contentType,
    cachedAt: Date.now(),
  });
}

export function getLastGoodFeed(cacheKey, maxAgeMs = DEFAULT_STALE_TTL_MS) {
  const entry = lastGoodFeedCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > maxAgeMs) {
    lastGoodFeedCache.delete(cacheKey);
    return null;
  }
  return entry;
}

export function clearLastGoodFeedCache() {
  lastGoodFeedCache.clear();
}
