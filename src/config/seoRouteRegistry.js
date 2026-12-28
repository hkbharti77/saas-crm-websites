/**
 * Centralized SEO Route, Breadcrumb, Indexability, and Prerender Registry.
 * Single source of truth consumed by React components, SEO helpers, SSG prerendering,
 * audit scripts, and regression tests.
 */

export const CANONICAL_ORIGIN = 'https://www.gyanvaniai.com';

export const SEO_ROUTE_POLICIES = {
  '/unsubscribe': {
    indexable: false,
    includeInSitemap: false,
    crawlable: true,
    prerender: true,
    label: 'Unsubscribe',
  },
  '/admin': {
    indexable: false,
    includeInSitemap: false,
    crawlable: false,
    prerender: false,
    prefixMatch: true,
    label: 'Admin',
  },
  '/seo/ai-visibility': {
    indexable: false,
    includeInSitemap: false,
    crawlable: false,
    prerender: true,
    label: 'AI Visibility',
  },
  '/404': {
    indexable: false,
    includeInSitemap: false,
    crawlable: false,
    prerender: true,
    label: 'Page Not Found',
  },
  '/telegram': {
    indexable: false,
    includeInSitemap: false,
    crawlable: false,
    prerender: false,
    label: 'Telegram Bot',
  },
  '/telegram-bot': {
    indexable: false,
    includeInSitemap: false,
    crawlable: false,
    prerender: false,
    label: 'Telegram Bot',
  },
  '/bot': {
    indexable: false,
    includeInSitemap: false,
    crawlable: false,
    prerender: false,
    label: 'Telegram Bot',
  },
};

export const SEO_ROUTES = [
  { path: '/', parent: null, label: 'Home', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Organization', 'WebSite', 'WebPage'] },
  { path: '/about', parent: '/', label: 'About Us', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['AboutPage', 'Organization'] },
  { path: '/blog', parent: '/', label: 'Blog', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['CollectionPage', 'Blog'] },
  { path: '/blog/multi-agent-orchestration-future', parent: '/blog', label: 'Multi-Agent AI Orchestration', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Article', 'BlogPosting'] },
  { path: '/blog/secure-rag-pipelines-enterprise', parent: '/blog', label: 'Secure RAG Pipelines', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Article', 'BlogPosting'] },
  { path: '/blog/whatsapp-business-api-automation', parent: '/blog', label: 'WhatsApp Business API Automation', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Article', 'BlogPosting'] },

  { path: '/pricing', parent: '/', label: 'Pricing', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service', 'Product', 'FAQPage'] },
  { path: '/pricing/starter', parent: '/pricing', label: 'Starter Plan', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Product', 'Offer', 'FAQPage'] },
  { path: '/pricing/growth', parent: '/pricing', label: 'Growth Plan', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Product', 'Offer', 'FAQPage'] },
  { path: '/pricing/scale', parent: '/pricing', label: 'Scale Plan', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Product', 'Offer', 'FAQPage'] },
  { path: '/pricing/enterprise', parent: '/pricing', label: 'Enterprise Plan', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Product', 'Offer', 'FAQPage'] },

  { path: '/security', parent: '/', label: 'Security', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['WebPage'] },
  { path: '/documentation', parent: '/resources', label: 'Documentation', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['TechArticle'] },
  { path: '/privacy', parent: '/', label: 'Privacy Policy', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['WebPage'] },
  { path: '/terms', parent: '/', label: 'Terms & Conditions', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['WebPage'] },

  // Service pages (no standalone /services hub page; parent resolves to /)
  { path: '/services/whatsapp-coexistence', parent: '/', label: 'WhatsApp Coexistence', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/whatsapp-catalog-crm', parent: '/', label: 'WhatsApp Catalog CRM', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/sales-automation', parent: '/', label: 'Sales Automation', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/lead-management', parent: '/', label: 'Lead Management', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/crm-development', parent: '/', label: 'CRM Development', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/ai-chatbots', parent: '/', label: 'AI Chatbots', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/whatsapp-automation', parent: '/', label: 'WhatsApp Automation', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/website-whatsapp-booking-bihar', parent: '/', label: 'Websites & WhatsApp Booking (Bihar)', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service', 'LocalBusiness'] },
  { path: '/services/voice-bot-assistant', parent: '/', label: 'Voice Bot Assistant', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/whatsapp-calling-agent', parent: '/', label: 'WhatsApp Calling Agent', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/phone-call-agent', parent: '/', label: 'Phone Call Agent', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/ivr-solutions', parent: '/', label: 'Smart IVR Solutions', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/human-handoff-systems', parent: '/', label: 'Human Handoff Systems', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/ai-development', parent: '/', label: 'AI Software Development', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/ai-agent-development', parent: '/', label: 'AI Agent Development', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/hrms-development', parent: '/', label: 'HRMS Development', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/erp-development', parent: '/', label: 'ERP Development', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/web-development', parent: '/', label: 'Web Development', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/services/mobile-app-development', parent: '/', label: 'Mobile App Development', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },

  // Industry pages (no standalone /industries hub page; parent resolves to /)
  { path: '/industries/healthcare', parent: '/', label: 'Healthcare Solutions', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/industries/education', parent: '/', label: 'Education Solutions', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/industries/finance', parent: '/', label: 'Finance Solutions', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/industries/manufacturing', parent: '/', label: 'Manufacturing Solutions', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/industries/enterprise', parent: '/', label: 'Enterprise Solutions', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/industries/real-estate', parent: '/', label: 'Real Estate Solutions', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/industries/retail', parent: '/', label: 'Retail & E-Commerce', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/industries/logistics', parent: '/', label: 'Logistics & Supply Chain', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/industries/hospitality', parent: '/', label: 'Hospitality Solutions', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/industries/legal', parent: '/', label: 'Legal Practice CRM', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/industries/travel', parent: '/', label: 'Travel & Tourism CRM', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },
  { path: '/industries/government', parent: '/', label: 'Government & Civic Portals', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['Service'] },

  // Resources, Guides & Tools (all parented under /resources hub)
  { path: '/resources', parent: '/', label: 'Resources', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['CollectionPage'] },
  { path: '/tools/whatsapp-pricing-calculator', parent: '/resources', label: 'WhatsApp Cost Calculator', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['SoftwareApplication'] },
  { path: '/guides/crm-migration', parent: '/resources', label: 'CRM Migration Guide', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['TechArticle'] },
  { path: '/resources/voice-ai-latency-benchmark', parent: '/resources', label: 'Voice AI Latency Benchmark', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['TechArticle'] },
  { path: '/resources/sip-architecture', parent: '/resources', label: 'SIP Architecture', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['TechArticle'] },
  { path: '/resources/voice-ai-infrastructure', parent: '/resources', label: 'Voice AI Infrastructure', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['TechArticle'] },
  { path: '/resources/mcp-ai-agent-tool-calling', parent: '/resources', label: 'MCP Tool Calling Guide', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['TechArticle'] },
  { path: '/resources/where-to-find-us', parent: '/resources', label: 'Where to Find Us', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['ContactPage', 'LocalBusiness'] },

  // Comparisons Hub
  { path: '/compare', parent: '/', label: 'Compare Platforms', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['CollectionPage'] },
  { path: '/compare/wati-vs-respond-io-vs-gyanvaniai', parent: '/compare', label: 'Gyan VaniAi vs Wati & Respond.io', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['WebPage'] },
  { path: '/compare/custom-ai-crm-vs-off-the-shelf', parent: '/compare', label: 'Custom AI CRM vs Off-the-Shelf', indexable: true, includeInSitemap: true, prerender: true, schemaTypes: ['WebPage'] },

  // Policy-excluded routes
  { path: '/unsubscribe', parent: '/', label: 'Unsubscribe', indexable: false, includeInSitemap: false, prerender: true, schemaTypes: ['WebPage'] },
  { path: '/seo/ai-visibility', parent: '/', label: 'AI Visibility', indexable: false, includeInSitemap: false, prerender: true, schemaTypes: ['WebPage'] },
  { path: '/404', parent: '/', label: 'Page Not Found', indexable: false, includeInSitemap: false, prerender: true, schemaTypes: ['WebPage'] },
];

const ROUTE_MAP = new Map(SEO_ROUTES.map((r) => [r.path, r]));

export function normalizeRoutePath(rawPath = '/') {
  if (!rawPath || typeof rawPath !== 'string') return '/';
  const cleaned = rawPath.split('?')[0].split('#')[0].trim();
  if (!cleaned || cleaned === '/') return '/';
  const withLeading = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  return withLeading.length > 1 ? withLeading.replace(/\/+$/, '') : withLeading;
}

function titleFromSlug(slug = '') {
  return String(slug)
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Resolves route indexability and sitemap/crawl policies from SEO_ROUTE_POLICIES / SEO_ROUTES.
 */
export function getRoutePolicy(rawPath = '/') {
  const path = normalizeRoutePath(rawPath);

  if (SEO_ROUTE_POLICIES[path]) {
    return { path, ...SEO_ROUTE_POLICIES[path], isPolicyExcluded: true };
  }

  for (const [prefix, policy] of Object.entries(SEO_ROUTE_POLICIES)) {
    if (policy.prefixMatch && (path === prefix || path.startsWith(`${prefix}/`))) {
      return { path, ...policy, isPolicyExcluded: true };
    }
  }

  const known = ROUTE_MAP.get(path);
  if (known) {
    return {
      path,
      indexable: known.indexable,
      includeInSitemap: known.includeInSitemap,
      crawlable: known.indexable,
      prerender: known.prerender,
      label: known.label,
      isPolicyExcluded: !known.indexable,
    };
  }

  return {
    path,
    indexable: true,
    includeInSitemap: false,
    crawlable: true,
    prerender: false,
    label: titleFromSlug(path.split('/').pop() || ''),
    isPolicyExcluded: false,
  };
}

/**
 * Returns the canonical, 404-free breadcrumb trail [{ label, path, url }] for any route.
 */
export function getBreadcrumbTrail(rawPath = '/', leafLabel = null) {
  const path = normalizeRoutePath(rawPath);
  if (path === '/') {
    return [{ label: 'Home', path: '/', url: `${CANONICAL_ORIGIN}/` }];
  }

  const entry = ROUTE_MAP.get(path);
  if (entry) {
    const chain = [];
    let current = entry;
    const visited = new Set();
    while (current && !visited.has(current.path)) {
      visited.add(current.path);
      chain.unshift({
        label: current.path === path && leafLabel ? leafLabel : current.label,
        path: current.path,
        url: current.path === '/' ? `${CANONICAL_ORIGIN}/` : `${CANONICAL_ORIGIN}${current.path}`,
      });
      current = current.parent ? ROUTE_MAP.get(current.parent) : null;
    }
    if (chain[0]?.path !== '/') {
      chain.unshift({ label: 'Home', path: '/', url: `${CANONICAL_ORIGIN}/` });
    }
    return chain;
  }

  // Dynamic fallback routes (/blog/:slug, /category/:slug, /pricing/:planId, /services/:id, /industries/:id)
  const segments = path.split('/').filter(Boolean);
  const leaf = leafLabel || titleFromSlug(segments[segments.length - 1] || '');
  const trail = [{ label: 'Home', path: '/', url: `${CANONICAL_ORIGIN}/` }];

  if (segments[0] === 'blog' && segments.length > 1) {
    trail.push({ label: 'Blog', path: '/blog', url: `${CANONICAL_ORIGIN}/blog` });
  } else if (segments[0] === 'pricing' && segments.length > 1) {
    trail.push({ label: 'Pricing', path: '/pricing', url: `${CANONICAL_ORIGIN}/pricing` });
  } else if (segments[0] === 'compare' && segments.length > 1) {
    trail.push({ label: 'Compare Platforms', path: '/compare', url: `${CANONICAL_ORIGIN}/compare` });
  } else if ((segments[0] === 'resources' || segments[0] === 'guides' || segments[0] === 'tools') && segments.length > 1) {
    trail.push({ label: 'Resources', path: '/resources', url: `${CANONICAL_ORIGIN}/resources` });
  }

  trail.push({
    label: leaf,
    path,
    url: `${CANONICAL_ORIGIN}${path}`,
  });

  return trail;
}

export function getPrerenderRoutes() {
  return SEO_ROUTES.filter((r) => r.prerender).map((r) => r.path);
}

export function getRouteEntry(rawPath = '/') {
  return ROUTE_MAP.get(normalizeRoutePath(rawPath)) || null;
}
