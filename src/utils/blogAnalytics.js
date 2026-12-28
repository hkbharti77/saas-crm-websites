/**
 * blogAnalytics.js
 * Blog-specific analytics tracker that writes aggregated metrics to GA4 & Vercel Analytics.
 *
 * PRIVACY:
 *   - No PII collected (no names, emails, IPs, passwords, or form content)
 *   - Only public, published article metadata (blog_id, category, scroll_depth)
 *   - Draft, scheduled, and archived posts are NEVER tracked
 *
 * VIEW SEMANTICS:
 *   - `views` represents "Unique Blog Visits" (session-deduplicated once per blog post per session).
 *   - Consecutive reloads or re-navigations within the same session are deduplicated.
 */

// ─── GA4 Safe Adapter ─────────────────────────────────────────────────────────
import { getConsentCapabilities } from './privacyConsent.js';
import { sanitizeEventName, sanitizeEventParams } from './analyticsMap.js';
import { trackEvent } from './analytics.js';

/**
 * Safe helper to send GA4 custom events without throwing or breaking the app.
 * Reuses existing gtag instance configured in index.html (Measurement ID: G-RN6FQWDQ6M).
 * Strictly gated by approved production hostname, active analytics consent, and GPC.
 *
 * @param {string} eventName - Custom event name (e.g. blog_post_view, blog_scroll)
 * @param {Object} parameters - Minimal, non-PII params (blog_id, category, scroll_depth, etc.)
 * @returns {boolean} True when dispatched, false when gated off.
 */
function trackGA4Event(eventName, parameters = {}) {
  try {
    if (typeof window === 'undefined') return false;
    if (!getConsentCapabilities().canTrackAnalytics) return false;
    if (typeof window.gtag !== 'function') return false;

    const cleanName = sanitizeEventName(eventName);
    if (!cleanName) return false;

    const cleanParams = sanitizeEventParams(parameters);
    window.gtag('event', cleanName, cleanParams);
    return true;
  } catch {
    return false;
  }
}

// ─── Seen-session guard ────────────────────────────────────────────────────────
const _fired = new Set();

function hasFired(blogId, event) {
  const key = `${blogId}:${event}`;
  if (_fired.has(key)) return true;
  _fired.add(key);
  return false;
}

export function resetBlogAnalyticsDedup() {
  _fired.clear();
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Track a blog page view.
 * Should be called once per published post load in BlogPost.jsx.
 * Deduplicated once per browser session per blog ID.
 */
export function trackBlogView(post) {
  if (!post?.id || post?.status !== 'published') return;
  if (!getConsentCapabilities().canTrackAnalytics) return;
  if (hasFired(post.id, 'view')) return;

  trackGA4Event('blog_post_view', {
    blog_id: post.id,
    category: post.category || '',
  });
}

/**
 * Track scroll depth milestone (25%, 50%, 75%, 100%).
 * @param {Object} post - The blog post object
 * @param {25|50|75|100} depth - Scroll percentage milestone
 */
export function trackBlogScroll(post, depth) {
  if (!post?.id || post?.status !== 'published') return;
  if (!getConsentCapabilities().canTrackAnalytics) return;
  const eventKey = `scroll_${depth}`;
  if (hasFired(post.id, eventKey)) return;

  trackGA4Event('blog_scroll', {
    blog_id: post.id,
    scroll_depth: depth,
  });

  if (depth === 100) {
    trackGA4Event('blog_read_complete', {
      blog_id: post.id,
      category: post.category || '',
    });
  }
}

/**
 * Track CTA button click on a blog post.
 */
export function trackBlogCta(post, ctaName = 'book_demo', position = 'end') {
  if (!post?.id || post?.status !== 'published') return;
  if (!getConsentCapabilities().canTrackAnalytics) return;

  trackGA4Event('blog_cta_click', {
    blog_id: post.id,
    cta_name: ctaName,
    cta_position: position,
  });
}

/**
 * Track a share action on a blog post.
 * Dispatches GA4 via trackGA4Event and Vercel Analytics via trackEvent({ skipGA4: true })
 * so share events never double-fire in GA4.
 */
export function trackBlogShare(post, method = 'unknown') {
  if (!post?.id || post?.status !== 'published') return;
  if (!getConsentCapabilities().canTrackAnalytics) return;

  trackGA4Event('blog_share', {
    blog_id: post.id,
    share_method: method,
  });

  trackEvent(
    'blog_share',
    { blog_id: post.id, share_method: method },
    { skipGA4: true }
  );
}

/**
 * Track a related article click.
 */
export function trackBlogRelated(post, relatedBlogId = null) {
  if (!post?.id || post?.status !== 'published') return;
  if (!getConsentCapabilities().canTrackAnalytics) return;

  trackGA4Event('blog_related_click', {
    blog_id: post.id,
    ...(relatedBlogId ? { related_blog_id: relatedBlogId } : {}),
  });
}

/**
 * Track a tag click from a blog post.
 */
export function trackBlogTagClick(post, tag) {
  if (!post?.id || post?.status !== 'published') return;
  if (!getConsentCapabilities().canTrackAnalytics) return;

  trackEvent('blog_tag_click', { blog_id: post.id, tag });
}

/**
 * Track a category click from a blog post.
 */
export function trackBlogCategoryClick(post) {
  if (!post?.id || post?.status !== 'published') return;
  if (!getConsentCapabilities().canTrackAnalytics) return;

  trackEvent('blog_category_click', { blog_id: post.id, category: post.category });
}

/**
 * Track blog category, tag, or reset filter changes (deduplicated via trackEvent).
 */
export function trackBlogFilter(filterType, filterValue, resultsCount = undefined) {
  if (!filterType || typeof filterType !== 'string') return false;
  if (!getConsentCapabilities().canTrackAnalytics) return false;

  const payload = {
    filter_type: filterType,
    filter_value: filterValue || 'all',
    source: 'blog_index',
  };
  if (typeof resultsCount === 'number' && Number.isFinite(resultsCount) && resultsCount >= 0) {
    payload.results_count = Math.floor(resultsCount);
  }

  return trackEvent('blog_filter', payload, { dedupeWindowMs: 500 });
}

/**
 * Track public blog search telemetry WITHOUT transmitting raw user-entered search queries.
 * Emits only non-sensitive metadata: search_performed, search_length, and results_count.
 */
export function trackBlogSearch(searchTerm, resultCount = 0) {
  if (!searchTerm || typeof searchTerm !== 'string') return false;
  if (!getConsentCapabilities().canTrackAnalytics) return false;
  const trimmed = searchTerm.trim();
  if (!trimmed) return false;
  return trackGA4Event('blog_search', {
    search_performed: true,
    search_length: Math.min(trimmed.length, 500),
    results_count: Math.max(0, Math.floor(Number(resultCount) || 0)),
  });
}
