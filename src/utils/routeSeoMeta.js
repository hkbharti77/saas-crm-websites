/**
 * Pure Route SEO Metadata Resolver for Reliable GA4 Page Titles.
 * Prevents stale document.title values during React lazy loading, Helmet async updates,
 * and AnimatePresence exit/enter transitions.
 *
 * Strictly SSR-safe: contains zero window/document/DOM access.
 */

import { STATIC_BLOG_FALLBACKS } from '../data/staticBlogData.js';
import { normalizeRoutePath } from '../config/seoRouteRegistry.js';

export const ROUTE_META_READY_EVENT = 'gyanvani:route-meta-ready';

export const DEFAULT_SITE_TITLE = 'Autonomous AI CRM & Revenue Operations | Gyan VaniAi';
export const NOT_FOUND_TITLE = 'Page Not Found | Gyan VaniAi';

const STATIC_ROUTE_TITLES = Object.freeze({
  '/': 'Autonomous AI CRM & Revenue Operations | Gyan VaniAi',
  '/about': 'About Gyan VaniAi | Enterprise AI & Software Development',
  '/blog': 'Blog - Gyan VaniAi | Insights on AI & CRM',
  '/blog/search': 'Search Articles - Gyan VaniAi Blog',
  '/pricing': 'AI CRM Pricing & Engineering Partnerships | Gyan VaniAi',
  '/pricing/starter': 'Starter Plan: ₹1,999/mo AI CRM & WhatsApp | Gyan VaniAi',
  '/pricing/growth': 'Growth Plan ₹4,999/mo: AI CRM + Calling Agent | Gyan VaniAi',
  '/pricing/scale': 'Scale Plan ₹9,999/mo for High-Volume Teams | Gyan VaniAi',
  '/pricing/enterprise': 'Enterprise Plan: Custom AI CRM Pricing | Gyan VaniAi',
  '/security': 'Enterprise AI Security & Data Protection | Gyan VaniAi',
  '/documentation': 'Documentation & Platform Technical Guides | Gyan VaniAi',
  '/privacy': 'Privacy Policy | Gyan VaniAi',
  '/terms': 'Terms & Conditions | Gyan VaniAi',
  '/unsubscribe': 'Email Preferences & Unsubscribe | Gyan VaniAi',
  '/resources': 'Engineering Resources, Guides & Tools | Gyan VaniAi',
  '/tools/whatsapp-pricing-calculator': 'WhatsApp Meta Pricing Calculator 2026 | Cloud API Cost Estimator | Gyan VaniAi',
  '/guides/crm-migration': 'Enterprise CRM Migration Guide 2026 | Zero-Downtime Blueprint | Gyan VaniAi',
  '/resources/voice-ai-latency-benchmark': 'Voice AI Latency Architecture 2026 | Gyan VaniAi',
  '/resources/sip-architecture': 'SIP Architecture Guide 2026 | Enterprise Telephony & Voice AI | Gyan VaniAi',
  '/resources/voice-ai-infrastructure': 'Voice AI Infrastructure Guide 2026 | Full-Duplex Architecture | Gyan VaniAi',
  '/resources/mcp-ai-agent-tool-calling': 'MCP & AI Agent Tool Calling Guide 2026 | Enterprise Protocol | Gyan VaniAi',
  '/resources/where-to-find-us': 'Official Brand Presence & Verified Listings | Where to Find Us | Gyan VaniAi',
  '/compare': 'Compare Gyan VaniAi vs Wati, Respond.io & SaaS CRMs (2026)',
  '/compare/wati-vs-respond-io-vs-gyanvaniai': 'Gyan VaniAi vs Wati, Respond.io & AiSensy (2026) | Compare',
  '/compare/custom-ai-crm-vs-off-the-shelf': 'Custom AI CRM vs HubSpot, Salesforce & Zoho (2026) | Compare',
  '/seo/ai-visibility': 'AI Visibility & GEO Intelligence Command Center | Gyan VaniAi',
  '/services/whatsapp-coexistence': 'WhatsApp Coexistence Mode & Mobile CRM Sync | Gyan VaniAi',
  '/services/whatsapp-catalog-crm': 'WhatsApp Catalog CRM | In-Chat Product Orders & Sync | Gyan VaniAi',
  '/services/sales-automation': 'Sales Automation Software | Workflow & Pipeline | Gyan VaniAi',
  '/services/lead-management': 'Lead Management Software | Capture & Convert | Gyan VaniAi',
  '/services/crm-development': 'Custom AI CRM Development & Zero Seat Fees | Gyan VaniAi',
  '/services/ai-chatbots': 'AI Chatbot Development Company | Custom RAG Chatbots | Gyan VaniAi',
  '/services/whatsapp-automation': 'WhatsApp Automation & CRM | Meta Business API | Gyan VaniAi',
  '/services/website-whatsapp-booking-bihar': 'Website & WhatsApp Booking Development in Bihar | Gyan VaniAi',
  '/services/voice-bot-assistant': 'AI Voice Bot Assistant | Conversational Voice AI | Gyan VaniAi',
  '/services/whatsapp-calling-agent': 'WhatsApp Calling Agent Bots | Voice AI Automation | Gyan VaniAi',
  '/services/whatsapp-calling-agent-bots': 'WhatsApp Calling Agent Bots | Voice AI Automation | Gyan VaniAi',
  '/services/phone-call-agent': 'AI Phone Call Agent Assistant | SIP & PBX Telephony | Gyan VaniAi',
  '/services/ivr-solutions': 'Smart IVR Solutions & Conversational Voice Routing | Gyan VaniAi',
  '/services/human-handoff-systems': 'AI to Human Handoff Systems | Agent Escalation | Gyan VaniAi',
  '/services/ai-development': 'AI Software Development Company | Custom AI Solutions | Gyan VaniAi',
  '/services/ai-agent-development': 'Custom AI Agent Development Company | Gyan VaniAi',
  '/services/hrms-development': 'Custom HRMS Software Development Company | Payroll & Attendance | Gyan VaniAi',
  '/services/erp-development': 'Custom ERP Software Development | Scalable Enterprise Operations | Gyan VaniAi',
  '/services/web-development': 'Custom Web Application Development | Enterprise SaaS Portals | Gyan VaniAi',
  '/services/mobile-app-development': 'Business Mobile App Development | React Native & Flutter | Gyan VaniAi',
  '/industries/healthcare': 'Healthcare CRM & Patient Automation Platform 2026 | Gyan VaniAi',
  '/industries/education': 'Education Software Development | SIS & Learning Portals | Gyan VaniAi',
  '/industries/finance': 'FinTech CRM & Conversational Banking Platform 2026 | Gyan VaniAi',
  '/industries/fintech': 'FinTech CRM & Conversational Banking Platform 2026 | Gyan VaniAi',
  '/industries/manufacturing': 'Manufacturing Software & ERP Solutions | MES & Shop-Floor Telemetry | Gyan VaniAi',
  '/industries/enterprise': 'Enterprise CRM Software | Scalable Organization Platform | Gyan VaniAi',
  '/industries/real-estate': 'Real Estate CRM & WhatsApp Lead Automation 2026 | Gyan VaniAi',
  '/industries/retail': 'Retail CRM & WhatsApp Commerce Automation 2026 | Gyan VaniAi',
  '/industries/logistics': 'Logistics Software & Tracking Systems | Fleet Telematics & TMS | Gyan VaniAi',
  '/industries/hospitality': 'Hospitality CRM & Booking Automation | Guest Experience Platform | Gyan VaniAi',
  '/industries/legal': 'Legal Practice CRM & Case Management Software | Gyan VaniAi',
  '/industries/travel': 'Travel Agency CRM & Booking Automation | Tour Operator System | Gyan VaniAi',
  '/industries/government': 'Government & Public Sector Software Solutions | e-Governance & Citizen Portals | Gyan VaniAi',
  '/telegram': 'Redirecting to Telegram Bot (@Gyanvaniaibot) | Gyan VaniAi',
  '/telegram-bot': 'Redirecting to Telegram Bot (@Gyanvaniaibot) | Gyan VaniAi',
  '/bot': 'Redirecting to Telegram Bot (@Gyanvaniaibot) | Gyan VaniAi',
  '/404': NOT_FOUND_TITLE,
});

/**
 * Formats a blog post title consistently with BlogPost.jsx <SeoHead />.
 */
export function formatBlogPostTitle(post) {
  if (!post || typeof post !== 'object') return null;
  const metaTitle = post.seo?.metaTitle || post.seoTitle;
  const baseTitle = metaTitle || post.title;
  if (!baseTitle) return null;
  return `${baseTitle} | Gyan VaniAi Blog`;
}

/**
 * Resolves route SEO metadata synchronously when known, or flags dynamic routes
 * so useGAPageViews can wait for async data instead of emitting stale/loading titles.
 */
export function resolveRouteSeoMeta(pathname = '/') {
  const normalized = normalizeRoutePath(pathname);

  if (Object.prototype.hasOwnProperty.call(STATIC_ROUTE_TITLES, normalized)) {
    return {
      title: STATIC_ROUTE_TITLES[normalized],
      isDynamicPending: false,
      isNotFound: normalized === '/404',
      source: 'route_registry',
    };
  }

  // /blog/:id
  if (normalized.startsWith('/blog/') && normalized !== '/blog/search') {
    const slug = normalized.slice('/blog/'.length);
    if (slug && !slug.includes('/')) {
      const staticPost = STATIC_BLOG_FALLBACKS[slug];
      if (staticPost) {
        return {
          title: formatBlogPostTitle(staticPost),
          isDynamicPending: false,
          isNotFound: false,
          source: 'static_blog_fallback',
        };
      }
      return {
        title: null,
        isDynamicPending: true,
        isNotFound: false,
        source: 'dynamic_blog',
      };
    }
  }

  // /category/:slug
  if (normalized.startsWith('/category/')) {
    const slug = normalized.slice('/category/'.length);
    if (slug && !slug.includes('/')) {
      return {
        title: null,
        isDynamicPending: true,
        isNotFound: false,
        source: 'dynamic_category',
      };
    }
  }

  // Unknown route or invalid dynamic slug
  return {
    title: NOT_FOUND_TITLE,
    isDynamicPending: false,
    isNotFound: true,
    source: 'not_found_fallback',
  };
}

/**
 * Dispatches resolved title/status for async dynamic routes (BlogPost, CategoryPage).
 * Safe no-op during SSR/SSG.
 */
export function notifyRouteMetaReady({ pathname, title, status = 'ok' }) {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  try {
    const normalized = normalizeRoutePath(pathname);
    window.dispatchEvent(
      new CustomEvent(ROUTE_META_READY_EVENT, {
        detail: { pathname: normalized, title, status },
      })
    );
  } catch {
    // Non-blocking
  }
}
