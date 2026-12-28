/**
 * Analytics Event Map & GA4 Conversion Configuration
 * Single source of truth for GyanVaniAI event taxonomy, GA4 mapping,
 * strict PII sanitization, and safe parameter allowlisting.
 */

import {
  APPROVED_CANONICAL_ORIGIN,
  sanitizeGaPageLocation,
  sanitizeGaPagePath,
  sanitizePathOnly,
  sanitizeReferrer,
  redactPII,
} from './urlPrivacy.js';

export const GA4_MEASUREMENT_ID = 'G-RN6FQWDQ6M';

// ─── Legacy Event Constants (preserved for backwards compatibility) ─────────
export const EVENT_CATEGORIES = {
  // Navigation & Page Views
  PAGE_LOAD: 'page_load',
  PAGE_VIEW: 'page_view',
  NAVIGATE: 'navigate',

  // Hero Section
  HERO_CTA_CLICK: 'hero_cta_click',
  HERO_SLIDE_CHANGE: 'hero_slide_change',
  HERO_VIDEO_PLAY: 'hero_video_play',
  HERO_SCROLL: 'hero_scroll',

  // Features & Services
  FEATURE_SECTION_VIEW: 'feature_section_view',
  FEATURE_CLICK: 'feature_click',
  FEATURE_EXPAND: 'feature_expand',
  SERVICE_PAGE_VIEW: 'service_page_view',
  SERVICE_CLICK: 'service_click',
  SERVICE_LEARN_MORE: 'service_learn_more',

  // Pricing
  PRICING_SECTION_VIEW: 'pricing_section_view',
  PRICING_PLAN_VIEW: 'pricing_plan_view',
  PRICING_PLAN_HOVER: 'pricing_plan_hover',
  PRICING_PLAN_CTA_CLICK: 'pricing_plan_cta_click',
  PRICING_COMPARISON_CLICK: 'pricing_comparison_click',

  // Industries
  INDUSTRY_SECTION_VIEW: 'industry_section_view',
  INDUSTRY_SELECT: 'industry_select',
  INDUSTRY_PAGE_VIEW: 'industry_page_view',
  INDUSTRY_CTA_CLICK: 'industry_cta_click',

  // Portfolio/Case Studies
  PORTFOLIO_VIEW: 'portfolio_view',
  CASE_STUDY_CLICK: 'case_study_click',
  CASE_STUDY_VIEW: 'case_study_view',
  TESTIMONIAL_VIEW: 'testimonial_view',
  TESTIMONIAL_EXPAND: 'testimonial_expand',

  // Blog
  BLOG_PAGE_VIEW: 'blog_page_view',
  BLOG_POST_VIEW: 'blog_post_view',
  BLOG_POST_CLICK: 'blog_post_click',
  BLOG_CATEGORY_FILTER: 'blog_category_filter',
  BLOG_SEARCH: 'blog_search',
  BLOG_RELATED_ARTICLES_CLICK: 'blog_related_articles_click',
  BLOG_SHARE_CLICK: 'blog_share_click',

  // Contact & CTA
  CONTACT_FORM_START: 'contact_form_start',
  CONTACT_FORM_FIELD_FILL: 'contact_form_field_fill',
  CONTACT_FORM_SUBMIT: 'contact_form_submit',
  CONTACT_FORM_ERROR: 'contact_form_error',
  CONTACT_FORM_SUCCESS: 'contact_form_success',
  GENERATE_LEAD: 'generate_lead',

  DEMO_MODAL_OPEN: 'demo_modal_open',
  DEMO_MODAL_CLOSE: 'demo_modal_close',
  DEMO_MODAL_SUBMIT: 'demo_modal_submit',
  DEMO_REQUEST_CLICK: 'demo_request_click',
  LIVE_DEMO_MODAL_OPEN: 'live_demo_modal_open',
  DEMO_LAUNCH_CLICK: 'demo_launch_click',

  // Social & Links
  WHATSAPP_CLICK: 'whatsapp_click',
  WHATSAPP_SHARE: 'whatsapp_share',
  TELEGRAM_CLICK: 'telegram_click',
  EMAIL_CLICK: 'email_click',
  PHONE_CLICK: 'phone_click',
  SOCIAL_LINK_CLICK: 'social_link_click',
  DOWNLOAD_CLICK: 'download_click',
  EXTERNAL_LINK_CLICK: 'external_link_click',
  LINKEDIN_PROFILE_CLICK: 'linkedin_profile_click',

  // Engagement Depth
  SCROLL_25_PERCENT: 'scroll_25_percent',
  SCROLL_50_PERCENT: 'scroll_50_percent',
  SCROLL_75_PERCENT: 'scroll_75_percent',
  SCROLL_90_PERCENT: 'scroll_90_percent',
  SCROLL_100_PERCENT: 'scroll_100_percent',
  TIME_ON_PAGE_30S: 'time_on_page_30s',
  TIME_ON_PAGE_60S: 'time_on_page_60s',
  TIME_ON_PAGE_120S: 'time_on_page_120s',

  // AI Features
  AI_CHAT_OPEN: 'ai_chat_open',
  AI_CHAT_START: 'ai_chat_start',
  AI_CHAT_MESSAGE: 'ai_chat_message',
  AI_CHAT_ERROR: 'ai_chat_error',
  AI_CHAT_COMPLETE: 'ai_chat_complete',
  AI_CHAT_CLOSE: 'ai_chat_close',
  AI_CHAT_FEEDBACK: 'ai_chat_feedback',

  // Navigation
  NAVIGATION_MENU_OPEN: 'navigation_menu_open',
  NAVIGATION_MENU_CLOSE: 'navigation_menu_close',
  MOBILE_MENU_OPEN: 'mobile_menu_open',
  MOBILE_MENU_CLOSE: 'mobile_menu_close',
  BREADCRUMB_CLICK: 'breadcrumb_click',

  // Search
  SEARCH_QUERY: 'search_query',
  SEARCH_RESULT_CLICK: 'search_result_click',

  // Cookie & Consent
  COOKIE_BANNER_VIEW: 'cookie_banner_view',
  COOKIE_CONSENT_ACCEPT: 'cookie_consent_accept',
  COOKIE_CONSENT_REJECT: 'cookie_consent_reject',

  // Theme
  THEME_TOGGLE: 'theme_toggle',

  // Error & Performance
  ERROR_ENCOUNTERED: 'error_encountered',
  PAGE_LOAD_TIME: 'page_load_time',
  API_CALL: 'api_call',
  API_ERROR: 'api_error',

  // Funnel Stages
  FUNNEL_LANDING: 'funnel_landing',
  FUNNEL_FEATURE_EXPLORE: 'funnel_feature_explore',
  FUNNEL_SERVICE_REVIEW: 'funnel_service_review',
  FUNNEL_PRICING_VIEW: 'funnel_pricing_view',
  FUNNEL_DEMO_REQUEST: 'funnel_demo_request',
  FUNNEL_CONTACT_INQUIRY: 'funnel_contact_inquiry',
  FUNNEL_QUALIFIED_LEAD: 'funnel_qualified_lead',
  FUNNEL_CUSTOMER: 'funnel_customer',
};

export const FUNNEL_STAGES = {
  LANDING: 'landing',
  FEATURE_EXPLORE: 'feature_explore',
  SERVICE_REVIEW: 'service_review',
  PRICING_VIEW: 'pricing_view',
  DEMO_REQUEST: 'demo_request',
  CONTACT_INQUIRY: 'contact_inquiry',
  QUALIFIED_LEAD: 'qualified_lead',
  CUSTOMER: 'customer',
};

// ─── Centralized GA4 + Vercel Event Mapping ─────────────────────────────────
export const GA4_EVENT_MAPPING = Object.freeze({
  book_demo_click: {
    vercelEvent: 'book_demo_click',
    ga4Event: 'book_demo_click',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Primary Book a Demo / Start Consultation CTA intent click',
  },
  whatsapp_click: {
    vercelEvent: 'whatsapp_click',
    ga4Event: 'whatsapp_click',
    keyEvent: true,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Outbound WhatsApp chat CTA click',
  },
  telegram_click: {
    vercelEvent: 'telegram_click',
    ga4Event: 'telegram_click',
    keyEvent: true,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Outbound Telegram bot (@Gyanvaniaibot) click',
  },
  contact_form_submit: {
    vercelEvent: 'contact_form_submit',
    ga4Event: 'generate_lead',
    keyEvent: true,
    confirmedOutcome: true,
    externalOnly: false,
    description: 'Confirmed lead creation after valid 2xx response from /api/public/contact',
  },
  generate_lead: {
    vercelEvent: 'contact_form_submit',
    ga4Event: 'generate_lead',
    keyEvent: true,
    confirmedOutcome: true,
    externalOnly: false,
    description: 'Confirmed lead creation after valid 2xx response from /api/public/contact',
  },
  pricing_plan_click: {
    vercelEvent: 'pricing_plan_click',
    ga4Event: 'pricing_plan_click',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Pricing tier, partnership tier, or add-on CTA click',
  },
  pricing_view: {
    vercelEvent: 'pricing_view',
    ga4Event: 'pricing_view',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Pricing page or pricing section viewed',
  },
  pricing_view_mode_change: {
    vercelEvent: 'pricing_view_mode_change',
    ga4Event: 'pricing_view_mode_change',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Pricing model tab switched between Engineering Partnerships and SaaS Plans',
  },
  blog_filter: {
    vercelEvent: 'blog_filter',
    ga4Event: 'blog_filter',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Blog directory category, tag, or reset filter applied',
  },
  page_not_found: {
    vercelEvent: 'page_not_found',
    ga4Event: 'page_not_found',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: '404 missing route, missing blog article, or invalid dynamic page encountered',
  },
  email_click: {
    vercelEvent: 'email_click',
    ga4Event: 'email_click',
    keyEvent: true,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Direct mailto: email link click',
  },
  live_demo_modal_open: {
    vercelEvent: 'live_demo_modal_open',
    ga4Event: 'live_demo_modal_open',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: '7-Day Live Demo modal opened (deduplicated per open)',
  },
  demo_launch_click: {
    vercelEvent: 'demo_launch_click',
    ga4Event: 'demo_launch_click',
    keyEvent: true,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Visitor accepted retention terms and launched connect.gyanvaniai.com',
  },
  scroll_50: {
    vercelEvent: 'scroll_50',
    ga4Event: 'scroll_50',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: '50% scroll depth milestone',
  },
  scroll_90: {
    vercelEvent: 'scroll_90',
    ga4Event: 'scroll_90',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: '90% scroll depth milestone',
  },
  blog_post_view: {
    vercelEvent: 'blog_post_view',
    ga4Event: 'blog_post_view',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Published blog article viewed',
  },
  blog_scroll: {
    vercelEvent: 'blog_scroll',
    ga4Event: 'blog_scroll',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Blog scroll depth milestone (25/50/75/100)',
  },
  blog_read_complete: {
    vercelEvent: 'blog_read_complete',
    ga4Event: 'blog_read_complete',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Blog article scrolled to 100%',
  },
  blog_cta_click: {
    vercelEvent: 'blog_cta_click',
    ga4Event: 'blog_cta_click',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Blog article CTA clicked',
  },
  blog_share: {
    vercelEvent: 'blog_share',
    ga4Event: 'blog_share',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Blog article shared',
  },
  blog_related_click: {
    vercelEvent: 'blog_related_click',
    ga4Event: 'blog_related_click',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Related blog card clicked',
  },
  blog_tag_click: {
    vercelEvent: 'blog_tag_click',
    ga4Event: 'blog_tag_click',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Blog tag clicked',
  },
  blog_category_click: {
    vercelEvent: 'blog_category_click',
    ga4Event: 'blog_category_click',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Blog category clicked',
  },
  blog_search: {
    vercelEvent: 'blog_search',
    ga4Event: 'blog_search',
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Public blog search executed',
  },
  // Confirmed outcomes managed outside or without a verified endpoint in this storefront:
  book_demo: {
    vercelEvent: 'book_demo',
    ga4Event: 'book_demo',
    keyEvent: true,
    confirmedOutcome: true,
    externalOnly: true,
    description: 'Confirmed scheduled demo booking (no separate calendar confirmation endpoint in this repo)',
  },
  start_trial: {
    vercelEvent: 'start_trial',
    ga4Event: 'start_trial',
    keyEvent: true,
    confirmedOutcome: true,
    externalOnly: true,
    description: 'Confirmed trial activation (managed externally in connect.gyanvaniai.com)',
  },
  sign_up: {
    vercelEvent: 'sign_up',
    ga4Event: 'sign_up',
    keyEvent: true,
    confirmedOutcome: true,
    externalOnly: true,
    description: 'Confirmed workspace/user registration (managed externally in connect.gyanvaniai.com)',
  },
  purchase: {
    vercelEvent: 'purchase',
    ga4Event: 'purchase',
    keyEvent: true,
    confirmedOutcome: true,
    externalOnly: true,
    description: 'Confirmed payment (managed externally via Razorpay/Stripe/WhatsApp Native checkout)',
  },
});

// ─── Strict PII Allowlist, Blocklist & Sanitization ─────────────────────────
export const SAFE_GA4_PARAM_KEYS = new Set([
  'source',
  'form_name',
  'page_path',
  'page_location',
  'page_referrer',
  'page_title',
  'plan_name',
  'billing_cycle',
  'service_type',
  'inquiry_type',
  'cta_position',
  'contact_method',
  'destination',
  'view_mode',
  'from_view_mode',
  'filter_type',
  'filter_value',
  'stage',
  'blog_id',
  'category',
  'scroll_depth',
  'cta_name',
  'share_method',
  'related_blog_id',
  'search_performed',
  'search_length',
  'results_count',
  'result_count',
  'requested_path',
  'referrer_path',
  'navigation_type',
  'tag',
]);

export const PARAM_KEY_ALIASES = Object.freeze({
  plan: 'plan_name',
  planName: 'plan_name',
  billingCycle: 'billing_cycle',
  formName: 'form_name',
  pagePath: 'page_path',
  pageLocation: 'page_location',
  pageReferrer: 'page_referrer',
  pageTitle: 'page_title',
  serviceType: 'service_type',
  inquiryType: 'inquiry_type',
  ctaPosition: 'cta_position',
  contactMethod: 'contact_method',
  viewMode: 'view_mode',
  fromViewMode: 'from_view_mode',
  filterType: 'filter_type',
  filterValue: 'filter_value',
  blogId: 'blog_id',
  method: 'share_method',
  ctaName: 'cta_name',
  scrollDepth: 'scroll_depth',
  relatedBlogId: 'related_blog_id',
  resultsCount: 'results_count',
  resultCount: 'result_count',
  searchPerformed: 'search_performed',
  searchLength: 'search_length',
  requestedPath: 'requested_path',
  referrerPath: 'referrer_path',
  navigationType: 'navigation_type',
});

export const PII_BLOCKLIST_KEYS = new Set([
  'name',
  'full_name',
  'fullname',
  'first_name',
  'last_name',
  'email',
  'work_email',
  'user_email',
  'phone',
  'phone_number',
  'mobile',
  'whatsapp',
  'message',
  'comments',
  'raw_form',
  'form_data',
  'payload',
  'token',
  'access_token',
  'refresh_token',
  'auth',
  'authorization',
  'password',
  'secret',
  'api_key',
  'apikey',
  'code',
  'otp',
  'customer_id',
  'session_id',
  'unsubscribe_token',
  'search_term',
  'searchterm',
  'query',
  'q',
  'url',
  'href',
  'full_url',
  'user_agent',
  'useragent',
  'ip',
  'ip_address',
  'address',
  'company',
  'ssn',
  'pan',
  'aadhaar',
]);

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const UUID_REGEX = /[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/g;
const HEX_TOKEN_REGEX = /\b[0-9a-fA-F]{24,64}\b/g;
const PHONE_INTL_REGEX = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
const PHONE_IN_REGEX = /(?:\+?91[-.\s]?)?[6-9]\d{9}\b/g;
const CARD_NUM_REGEX = /\b(?:\d{4}[-\s]?){3}\d{1,4}\b|\b\d{13,19}\b/g;
const BASE64_TOKEN_REGEX = /\b[A-Za-z0-9+/=]{28,}\b/g;
const SENSITIVE_KEYWORDS = /(?:password|secret|token|bearer|apikey|api_key|credential|auth|session|ssn|aadhaar|pan|license)/i;

function scrubPII(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(EMAIL_REGEX, '[redacted_email]')
    .replace(UUID_REGEX, '[redacted_id]')
    .replace(HEX_TOKEN_REGEX, '[redacted_token]')
    .replace(BASE64_TOKEN_REGEX, '[redacted_token]')
    .replace(CARD_NUM_REGEX, '[redacted_num]')
    .replace(PHONE_INTL_REGEX, '[redacted_phone]')
    .replace(PHONE_IN_REGEX, '[redacted_phone]');
}

export function sanitizePagePath(pathname = '/', search = '') {
  if (!pathname || typeof pathname !== 'string') return '/';
  if (search) {
    return sanitizeGaPagePath(pathname, search).slice(0, 140);
  }
  const qIdx = pathname.indexOf('?');
  if (qIdx !== -1) {
    return sanitizeGaPagePath(pathname.slice(0, qIdx), pathname.slice(qIdx)).slice(0, 140);
  }
  return sanitizePathOnly(pathname).slice(0, 100);
}

/**
 * Normalizes event names to strict GA4 snake_case (max 40 chars, [a-z][a-z0-9_]*).
 */
export function sanitizeEventName(rawName) {
  if (typeof rawName !== 'string') return '';
  const normalized = rawName
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');

  if (!normalized || !/^[a-z]/.test(normalized)) return '';
  return normalized.slice(0, 40);
}

function sanitizeParamValue(key, rawVal) {
  if (rawVal === undefined || rawVal === null) return undefined;
  if (typeof rawVal === 'object' || typeof rawVal === 'function' || typeof rawVal === 'symbol') {
    return undefined;
  }
  if (typeof rawVal === 'number') {
    return Number.isFinite(rawVal) ? rawVal : undefined;
  }
  if (typeof rawVal === 'boolean') {
    return rawVal;
  }

  let str = String(rawVal).trim();
  if (!str) return undefined;

  if (key === 'page_path') {
    return sanitizePagePath(str);
  }

  if (key === 'requested_path') {
    return sanitizePathOnly(str).slice(0, 100);
  }

  if (key === 'page_location') {
    try {
      const parsed = new URL(str, APPROVED_CANONICAL_ORIGIN);
      return sanitizeGaPageLocation(parsed.pathname, parsed.search, APPROVED_CANONICAL_ORIGIN).slice(0, 200);
    } catch {
      return sanitizeGaPageLocation(str, '', APPROVED_CANONICAL_ORIGIN).slice(0, 200);
    }
  }

  if (key === 'page_referrer' || key === 'referrer_path') {
    if (str === 'direct') return 'direct';
    if (str.startsWith('/')) return sanitizePathOnly(str).slice(0, 100);
    const cleanedRef = sanitizeReferrer(str, APPROVED_CANONICAL_ORIGIN);
    return cleanedRef ? cleanedRef.slice(0, 160) : undefined;
  }

  if (key === 'page_title') {
    const cleanTitle = redactPII(str).trim();
    return cleanTitle ? cleanTitle.slice(0, 120) : undefined;
  }

  if (key === 'destination') {
    if (/^https?:\/\//i.test(str)) {
      try {
        return new URL(str).hostname.toLowerCase().slice(0, 100);
      } catch {
        return undefined;
      }
    }
    return str.split('?')[0].split('#')[0].slice(0, 100);
  }

  // Never propagate full URLs with query strings inside arbitrary parameters
  if (/^https?:\/\//i.test(str) && str.includes('?')) {
    str = str.split('?')[0];
  }

  if (key !== 'blog_id' && key !== 'related_blog_id') {
    str = scrubPII(str);
  } else {
    str = str.replace(EMAIL_REGEX, '[redacted_email]');
  }

  if (SENSITIVE_KEYWORDS.test(str) && key !== 'inquiry_type' && key !== 'service_type') {
    return '[redacted_sensitive]';
  }

  const trimmed = str.trim();
  return trimmed ? trimmed.slice(0, 100) : undefined;
}

/**
 * Strips blocklisted PII keys, enforces allowlisted GA4 keys, and sanitizes all values.
 */
export function sanitizeEventParams(rawParams = {}) {
  if (!rawParams || typeof rawParams !== 'object') return {};
  const clean = {};

  for (const [rawKey, rawVal] of Object.entries(rawParams)) {
    const mappedKey = PARAM_KEY_ALIASES[rawKey] || sanitizeEventName(rawKey);
    if (!mappedKey) continue;
    if (PII_BLOCKLIST_KEYS.has(mappedKey) || PII_BLOCKLIST_KEYS.has(String(rawKey).toLowerCase())) {
      continue;
    }
    if (!SAFE_GA4_PARAM_KEYS.has(mappedKey)) {
      continue;
    }
    const safeVal = sanitizeParamValue(mappedKey, rawVal);
    if (safeVal !== undefined) {
      clean[mappedKey] = safeVal;
    }
  }

  return clean;
}

/**
 * Resolves any internal helper/event name to its centralized GA4 & Vercel mapping.
 */
export function resolveEventTarget(rawEventName) {
  const sanitized = sanitizeEventName(rawEventName);
  if (!sanitized) return null;

  const entry = GA4_EVENT_MAPPING[sanitized];
  if (entry) {
    return entry;
  }

  return {
    vercelEvent: sanitized,
    ga4Event: sanitized,
    keyEvent: false,
    confirmedOutcome: false,
    externalOnly: false,
    description: 'Custom sanitized event',
  };
}

export const getDefaultEventProperties = () => ({
  page_path: typeof window !== 'undefined' && window.location ? sanitizePagePath(window.location.pathname) : '/',
});

export const EVENT_SCHEMAS = {
  [EVENT_CATEGORIES.HERO_CTA_CLICK]: {
    source: 'string',
    page_path: 'string',
  },
  [EVENT_CATEGORIES.PRICING_PLAN_CTA_CLICK]: {
    plan_name: 'string',
    billing_cycle: 'string',
    source: 'string',
  },
  [EVENT_CATEGORIES.CONTACT_FORM_SUBMIT]: {
    form_name: 'string',
    source: 'string',
    inquiry_type: 'string',
    service_type: 'string',
    page_path: 'string',
    contact_method: 'string',
  },
  [EVENT_CATEGORIES.WHATSAPP_CLICK]: {
    source: 'string',
    page_path: 'string',
    contact_method: 'string',
  },
  [EVENT_CATEGORIES.TELEGRAM_CLICK]: {
    source: 'string',
    page_path: 'string',
    contact_method: 'string',
  },
  [EVENT_CATEGORIES.LIVE_DEMO_MODAL_OPEN]: {
    source: 'string',
    page_path: 'string',
  },
  [EVENT_CATEGORIES.DEMO_LAUNCH_CLICK]: {
    source: 'string',
    page_path: 'string',
    destination: 'string',
    contact_method: 'string',
  },
};

export const SCROLL_DEPTHS = [25, 50, 75, 90, 100];
export const TIME_THRESHOLDS = [30, 60, 120];

export const getScrollEventName = (percentage) => {
  switch (percentage) {
    case 25:
      return EVENT_CATEGORIES.SCROLL_25_PERCENT;
    case 50:
      return EVENT_CATEGORIES.SCROLL_50_PERCENT;
    case 75:
      return EVENT_CATEGORIES.SCROLL_75_PERCENT;
    case 90:
      return EVENT_CATEGORIES.SCROLL_90_PERCENT;
    case 100:
      return EVENT_CATEGORIES.SCROLL_100_PERCENT;
    default:
      return null;
  }
};

export const getTimeEventName = (seconds) => {
  if (seconds >= 120) return EVENT_CATEGORIES.TIME_ON_PAGE_120S;
  if (seconds >= 60) return EVENT_CATEGORIES.TIME_ON_PAGE_60S;
  if (seconds >= 30) return EVENT_CATEGORIES.TIME_ON_PAGE_30S;
  return null;
};

export const CONVERSION_EVENTS = [
  EVENT_CATEGORIES.GENERATE_LEAD,
  EVENT_CATEGORIES.WHATSAPP_CLICK,
  EVENT_CATEGORIES.TELEGRAM_CLICK,
  EVENT_CATEGORIES.EMAIL_CLICK,
  EVENT_CATEGORIES.DEMO_LAUNCH_CLICK,
];

export const ENGAGEMENT_INDICATORS = [
  EVENT_CATEGORIES.SCROLL_75_PERCENT,
  EVENT_CATEGORIES.TIME_ON_PAGE_120S,
  EVENT_CATEGORIES.AI_CHAT_START,
  EVENT_CATEGORIES.BLOG_POST_VIEW,
  EVENT_CATEGORIES.CASE_STUDY_VIEW,
];

export default {
  GA4_MEASUREMENT_ID,
  EVENT_CATEGORIES,
  FUNNEL_STAGES,
  GA4_EVENT_MAPPING,
  CONVERSION_EVENTS,
  ENGAGEMENT_INDICATORS,
  sanitizeEventName,
  sanitizeEventParams,
  sanitizePagePath,
  resolveEventTarget,
  getDefaultEventProperties,
  getScrollEventName,
  getTimeEventName,
};
