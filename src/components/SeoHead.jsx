import React, { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { 
  generateHreflangTags, 
  getGeoTargeting, 
  getSocialMeta,
  generateBreadcrumbs
} from '../utils/seoHelpers';
import { 
  organizationSchema, 
  websiteSchema, 
  breadcrumbSchema,
  speakableSchema,
  faqSchema
} from '../utils/schemas';

/**
 * SEOHead Component
 * Centralized SEO meta tags, structured data, and hreflang implementation
 * 
 * @param {string} title - Page title
 * @param {string} description - Meta description
 * @param {string} canonical - Canonical URL
 * @param {string} image - OG image URL
 * @param {Object} schema - Additional JSON-LD schema (optional)
 * @param {string} type - og:type (default: website)
 * @param {Array} keywords - Keywords array
 * @param {boolean} noindex - Set to true to prevent indexing
 * @param {string} aeoQuestion - Direct Question for AEO QAPage Schema
 * @param {string} aeoAnswer - Direct Answer for AEO QAPage Schema
 */
export default function SEOHead({
  title = 'Enterprise AI, CRM & Automation Solutions | Gyan VaniAi',
  description = 'Gyan VaniAi builds AI software, CRM, WhatsApp automation, chatbots and custom business solutions to automate operations, generate leads and scale growth.',
  canonical,
  url,
  image = 'https://www.gyanvaniai.com/hero_dashboard.webp',
  schema = null,
  type = 'website',
  keywords = [],
  noindex = false,
  publishDate = null,
  modifiedDate = null,
  author = 'Gyan VaniAi',
  preloadImage = null,
  aeoQuestion = null,
  aeoAnswer = null,
  geo = null,
  citationTitle = null
}) {
  const effectiveCanonical = noindex
    ? null
    : (canonical !== undefined ? canonical : (url || 'https://www.gyanvaniai.com/'));
  const currentPath = effectiveCanonical ? effectiveCanonical.replace('https://www.gyanvaniai.com', '') : '';
  const hreflangs = noindex ? [] : generateHreflangTags(currentPath || '/');
  const geoMeta = getGeoTargeting(geo);
  const socialMeta = getSocialMeta(title, description, image, effectiveCanonical || 'https://www.gyanvaniai.com/');
  const breadcrumbs = currentPath && currentPath !== '/' ? generateBreadcrumbs(currentPath) : null;

  // Handle keywords that could be string, array, or other types
  let keywordString = 'AI Agency, Enterprise AI, WhatsApp Automation, CRM Development, AI Chatbots, Sales Automation';
  if (typeof keywords === 'string' && keywords.length > 0) {
    keywordString = keywords;
  } else if (Array.isArray(keywords) && keywords.length > 0) {
    keywordString = keywords.join(', ');
  }

  // Consolidate extra schemas passed by page
  const extraSchemas = schema 
    ? (Array.isArray(schema) ? schema : [schema]).filter(Boolean)
    : [];

  // Check if caller already provided BreadcrumbList
  const hasCallerBreadcrumbs = extraSchemas.some((s) => {
    const t = s && s['@type'];
    return t === 'BreadcrumbList' || (Array.isArray(t) && t.includes('BreadcrumbList'));
  });

  // Check if caller already provided FAQPage
  const existingFaq = extraSchemas.find((s) => {
    const t = s && s['@type'];
    return t === 'FAQPage' || (Array.isArray(t) && t.includes('FAQPage'));
  });

  const schemas = [organizationSchema, websiteSchema, speakableSchema()];

  // Only add auto-generated breadcrumbs if the caller hasn't provided explicit ones
  if (!hasCallerBreadcrumbs && breadcrumbs) {
    schemas.push(breadcrumbSchema(breadcrumbs));
  }

  // Handle FAQPage consolidation: merge aeoQuestion/aeoAnswer into existing FAQPage, or create a single one
  if (aeoQuestion && aeoAnswer) {
    if (existingFaq && Array.isArray(existingFaq.mainEntity)) {
      const alreadyHasQuestion = existingFaq.mainEntity.some(
        (q) => q.name === aeoQuestion || q.question === aeoQuestion
      );
      if (!alreadyHasQuestion) {
        existingFaq.mainEntity.unshift({
          '@type': 'Question',
          name: aeoQuestion,
          acceptedAnswer: {
            '@type': 'Answer',
            text: aeoAnswer,
          },
        });
      }
    } else if (!existingFaq) {
      schemas.push(faqSchema([{ question: aeoQuestion, answer: aeoAnswer }]));
    }
  }

  // Add localized GEO Schema if specified
  if (geo && (geo.targetCountry || geo.country || geo.city)) {
    const geoCountry = geo.targetCountry || geo.country;
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'Place',
      'name': geo.city ? `${geo.city}, ${geoCountry}` : geoCountry,
      'address': {
        '@type': 'PostalAddress',
        'addressCountry': geoCountry,
        ...(geo.city ? { 'addressLocality': geo.city } : {})
      },
      ...(geo.latitude && geo.longitude ? {
        'geo': {
          '@type': 'GeoCoordinates',
          'latitude': geo.latitude,
          'longitude': geo.longitude
        }
      } : {})
    });
  }

  // Add extra schemas with deduplication
  for (const s of extraSchemas) {
    if (!s) continue;
    const t = s['@type'];
    const id = s['@id'];
    const isOrg = t === 'Organization' || id === 'https://www.gyanvaniai.com/#organization';
    const isWeb = t === 'WebSite' || id === 'https://www.gyanvaniai.com/#website';
    if (!isOrg && !isWeb) {
      schemas.push(s);
    }
  }

  // Ensure every indexable page declares a canonical page-level Schema.org node
  const PAGE_LEVEL_TYPES = new Set([
    'WebPage',
    'AboutPage',
    'ContactPage',
    'CollectionPage',
    'Article',
    'BlogPosting',
    'TechArticle',
  ]);
  const hasPageSchema = schemas.some((s) => {
    const t = s && s['@type'];
    const types = Array.isArray(t) ? t : [t];
    return types.some((name) => PAGE_LEVEL_TYPES.has(name));
  });
  if (!noindex && effectiveCanonical && !hasPageSchema) {
    schemas.push({
      '@type': 'WebPage',
      '@id': `${effectiveCanonical}#webpage`,
      url: effectiveCanonical,
      name: title,
      description,
      isPartOf: { '@id': 'https://www.gyanvaniai.com/#website' },
    });
  }

  // Emit a single unified Schema.org @graph for unambiguous entity linking across AI crawlers
  const graphNodes = schemas.map((node) => {
    if (!node || typeof node !== 'object') return node;
    const { '@context': _ignoredContext, ...rest } = node;
    return rest;
  });
  const unifiedJsonLd = {
    '@context': 'https://schema.org',
    '@graph': graphNodes,
  };

  // Ensure no stale canonical or JSON-LD schema (e.g. from index.html or a previous article)
  // remains active in <head> when navigating to a noindex / 404 / unsubscribe page.
  useEffect(() => {
    if (!noindex || typeof document === 'undefined' || !document.head) return;
    document.head.querySelectorAll('link[rel="canonical"]').forEach((el) => el.remove());
    document.head.querySelectorAll('script[type="application/ld+json"]').forEach((el) => el.remove());
  }, [noindex]);

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{title}</title>
      <meta name="title" content={title} />
      <meta name="description" content={description} />
      <meta name="keywords" content={keywordString} />
      <meta name="author" content={author} />
      {effectiveCanonical && <link rel="canonical" href={effectiveCanonical} />}
      
      {/* Robots */}
      <meta 
        name="robots" 
        content={noindex 
          ? 'noindex, nofollow' 
          : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
        } 
      />
      <meta name="googlebot" content={noindex ? 'noindex, nofollow' : 'index, follow'} />
      <meta name="bingbot" content={noindex ? 'noindex, nofollow' : 'index, follow'} />

      {/* PWA / Mobile Browser */}
      <meta name="theme-color" content="#0f766e" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      <meta name="apple-mobile-web-app-title" content="Gyan VaniAi" />

      {/* Geographic Targeting (rendered only when specified) */}
      {geoMeta['geo.region'] && <meta name="geo.region" content={geoMeta['geo.region']} />}
      {geoMeta['geo.placename'] && <meta name="geo.placename" content={geoMeta['geo.placename']} />}

      {/* Distribution & Coverage */}
      <meta name="distribution" content="Global" />
      <meta name="coverage" content="Worldwide" />
      <meta name="target" content="all" />
      <meta name="audience" content="all" />
      <meta name="rating" content="General" />

      {/* Article-specific meta */}
      {publishDate && <meta property="article:published_time" content={publishDate} />}
      {modifiedDate && <meta property="article:modified_time" content={modifiedDate} />}
      {author && <meta property="article:author" content={author} />}

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      {effectiveCanonical && <meta property="og:url" content={effectiveCanonical} />}
      <meta property="og:site_name" content={socialMeta['og:site_name']} />
      <meta property="og:title" content={socialMeta['og:title']} />
      <meta property="og:description" content={socialMeta['og:description']} />
      <meta property="og:image" content={socialMeta['og:image']} />
      <meta property="og:image:width" content={socialMeta['og:image:width']} />
      <meta property="og:image:height" content={socialMeta['og:image:height']} />
      <meta property="og:image:alt" content={socialMeta['og:image:alt']} />
      <meta property="og:locale" content={socialMeta['og:locale']} />

      {/* Twitter */}
      <meta name="twitter:card" content={socialMeta['twitter:card']} />
      <meta name="twitter:url" content={socialMeta['twitter:url']} />
      <meta name="twitter:title" content={socialMeta['twitter:title']} />
      <meta name="twitter:description" content={socialMeta['twitter:description']} />
      <meta name="twitter:image" content={socialMeta['twitter:image']} />
      {socialMeta['twitter:site'] && <meta name="twitter:site" content={socialMeta['twitter:site']} />}
      {socialMeta['twitter:creator'] && <meta name="twitter:creator" content={socialMeta['twitter:creator']} />}

      {/* Generative Engine Optimization (GEO) Discovery Links */}
      <link rel="author" href="https://www.gyanvaniai.com/llms.txt" />
      <link rel="alternate" type="text/plain" href="https://www.gyanvaniai.com/llms.txt" title="LLM Context Summary" />
      <link rel="alternate" type="text/plain" href="https://www.gyanvaniai.com/llms-full.txt" title="Full LLM Technical Documentation" />
      <link rel="alternate" type="application/json" href="https://www.gyanvaniai.com/api/llm-summary.json" title="Structured LLM Entity Summary" />
      <link rel="alternate" type="application/rss+xml" href="https://www.gyanvaniai.com/rss.xml" title="Gyan VaniAi RSS Feed" />

      {/* Academic / Answer-Engine Citation Metadata */}
      <meta name="citation_title" content={citationTitle || title} />
      <meta name="citation_publisher" content="Gyan VaniAi Enterprise AI & Software" />
      {effectiveCanonical && <meta name="citation_fulltext_html_url" content={effectiveCanonical} />}
      <meta name="citation_language" content="en" />

      {/* Hreflang Tags for International SEO (rendered only when localized versions exist) */}
      {hreflangs.map((tag, index) => (
        <link 
          key={index}
          rel={tag.rel}
          hrefLang={tag.hreflang}
          href={tag.href}
        />
      ))}

      {hreflangs.length > 0 && <link rel="alternate" hrefLang="x-default" href={effectiveCanonical} />}

      {/* Unified Structured Data (Schema.org @graph JSON-LD) */}
      {!noindex && (
        <script type="application/ld+json">
          {JSON.stringify(unifiedJsonLd, null, 0)}
        </script>
      )}

      {/* LCP Image Preload */}
      {preloadImage && <link rel="preload" as="image" href={preloadImage} fetchPriority="high" />}
    </Helmet>
  );
}
