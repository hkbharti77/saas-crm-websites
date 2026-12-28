/**
 * SEO Helper Functions
 * International targeting, breadcrumb helpers, and meta optimization
 */

import { getBreadcrumbTrail, normalizeRoutePath } from '../config/seoRouteRegistry.js';

/**
 * Map of paths that have genuinely localized regional URLs (e.g. /en-in/...).
 * Single-language global English pages should not emit redundant multi-region
 * hreflang tags pointing to the identical URL.
 */
export const REGIONAL_LOCALIZED_ROUTES = {};

export const generateHreflangTags = (currentPath = '/') => {
  const cleanPath = normalizeRoutePath(currentPath);
  const localizedMap = REGIONAL_LOCALIZED_ROUTES[cleanPath];
  if (!localizedMap || typeof localizedMap !== 'object') {
    return [];
  }
  return Object.entries(localizedMap).map(([locale, href]) => ({
    rel: 'alternate',
    hreflang: locale,
    href,
  }));
};

/**
 * Geographic meta tags (geo.region, geo.placename, geo.position, ICBM)
 * Configured with enterprise headquarters and customizable for localized service pages.
 */
export const getGeoTargeting = (customGeo = null) => {
  if (customGeo && (customGeo.region || customGeo.city || customGeo.targetCountry || customGeo.latitude)) {
    return {
      'geo.region': customGeo.region || customGeo.targetCountry || 'IN-UP',
      'geo.placename': customGeo.city ? `${customGeo.city}, ${customGeo.targetCountry || 'India'}` : (customGeo.placename || 'Noida, Delhi NCR, India')
    };
  }
  return {
    'geo.region': 'IN-UP',
    'geo.placename': 'Noida, Delhi NCR, India'
  };
};

export const getLanguageAlternates = () => {
  return [
    'en_US',
    'en_GB',
    'en_IN',
    'en_AE',
    'en_SG',
    'en_AU',
    'en_CA',
    'zh_CN',
    'ar_SA',
    'de_DE',
    'fr_FR',
    'es_ES',
    'pt_BR',
    'ru_RU',
    'ja_JP',
    'ko_KR'
  ];
};

export const getTargetMarkets = () => {
  return 'USA, Canada, United Kingdom, Germany, France, Italy, Spain, Netherlands, Switzerland, Sweden, Poland, UAE, Saudi Arabia, Qatar, Oman, Kuwait, Bahrain, Egypt, South Africa, Nigeria, Kenya, Morocco, Ghana, India, China, Japan, South Korea, Singapore, Malaysia, Indonesia, Vietnam, Philippines, Australia, Brazil, Mexico, Russia, Worldwide';
};

// Rich snippets meta tags
export const getBusinessHours = () => ({
  monday: '09:00-18:00',
  tuesday: '09:00-18:00',
  wednesday: '09:00-18:00',
  thursday: '09:00-18:00',
  friday: '09:00-18:00',
  saturday: 'Closed',
  sunday: 'Closed'
});

// Optimize meta description for CTR
export const generateMetaDescription = (serviceName, benefits = []) => {
  const benefitText = benefits.length > 0 
    ? benefits.slice(0, 2).join(', ')
    : 'automation, lead management, and growth';
    
  return `${serviceName} by Gyan VaniAi: ${benefitText}. Free consultation, 30-day delivery, 90-day warranty. Book a demo now!`;
};

// Generate optimized titles
export const generateTitle = (pageName, modifier = '') => {
  const suffix = 'Gyan VaniAi';
  const maxLength = 60;
  
  let title = modifier 
    ? `${pageName} ${modifier} | ${suffix}`
    : `${pageName} | ${suffix}`;
    
  if (title.length > maxLength) {
    title = `${pageName} | ${suffix}`;
  }
  
  return title;
};

// Keywords for different pages
export const getKeywords = (category) => {
  const keywordMap = {
    whatsapp: 'WhatsApp Business API, WhatsApp Coexistence, WhatsApp Automation, WhatsApp CRM, Meta Tech Provider, WhatsApp Marketing, Bulk WhatsApp Messages',
    crm: 'AI CRM, Customer Relationship Management, Lead Management, Sales Automation, CRM Software, Custom CRM Development, Cloud CRM',
    ai: 'AI Development, Artificial Intelligence, Machine Learning, AI Chatbots, AI Agents, RAG Pipelines, OpenAI, LangChain',
    voice: 'Voice AI, Calling Bots, IVR System, Phone AI Agent, Voice Assistant, Speech Recognition, Natural Language Processing',
    automation: 'Sales Automation, Marketing Automation, Business Process Automation, Workflow Automation, Lead Nurturing',
    enterprise: 'Enterprise Software, HRMS, ERP, Custom Software Development, SaaS Development, B2B Software',
    default: 'Gyan Vani, Gyanvani, Gyan Vani AI, Gyanvani AI, GyanVani, AI Agency, Software Development, Business Automation, Digital Transformation, Custom Software'
  };
  
  return keywordMap[category] || keywordMap.default;
};

// Social sharing optimization
export const getSocialMeta = (title, description, image, url) => {
  return {
    // Open Graph
    'og:type': 'website',
    'og:site_name': 'Gyan VaniAi',
    'og:title': title,
    'og:description': description,
    'og:image': image,
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:alt': title,
    'og:url': url,
    'og:locale': 'en_US',
    
    // Twitter
    'twitter:card': 'summary_large_image',
    'twitter:title': title,
    'twitter:description': description,
    'twitter:image': image,
    'twitter:url': url
  };
};

// JSON-LD helper for rendering
export const renderJsonLd = (schema) => {
  return {
    __html: JSON.stringify(schema, null, 0)
  };
};

// Breadcrumb generation sourced from centralized seoRouteRegistry (zero 404 intermediate segments)
export const generateBreadcrumbs = (path) => {
  return getBreadcrumbTrail(path).map((item) => ({
    name: item.label,
    url: item.url,
  }));
};

// Core Web Vitals optimization hints
export const getResourceHints = () => {
  return [
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: true },
    { rel: 'preconnect', href: 'https://www.googletagmanager.com' },
    { rel: 'preconnect', href: 'https://res.cloudinary.com' },
    { rel: 'dns-prefetch', href: 'https://www.google-analytics.com' },
    { rel: 'dns-prefetch', href: 'https://www.clarity.ms' }
  ];
};

// Mobile app meta tags
export const getMobileAppMeta = () => {
  return {
    'mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
    'apple-mobile-web-app-title': 'Gyan VaniAi',
    'format-detection': 'telephone=no'
  };
};
