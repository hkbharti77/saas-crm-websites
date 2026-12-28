/**
 * Schema.org Structured Data Generator
 * Optimized for Google, Bing, Yandex, and AI search engines
 */

import { CANONICAL_GOOGLE_MAPS_URL, CANONICAL_TELEGRAM_URL } from '../config/entityIdentityConfig.js';

export const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://www.gyanvaniai.com/#organization",
  "name": "Gyan VaniAi",
  "alternateName": ["Gyan Vani", "Gyanvani", "Gyan Vani AI", "GyanVani AI", "GyanVani"],
  "url": "https://www.gyanvaniai.com/",
  "logo": {
    "@type": "ImageObject",
    "@id": "https://www.gyanvaniai.com/#logo",
    "url": "https://www.gyanvaniai.com/logo.png",
    "contentUrl": "https://www.gyanvaniai.com/logo.png",
    "width": 733,
    "height": 460,
    "caption": "Gyan VaniAi Logo"
  },
  "image": {
    "@type": "ImageObject",
    "url": "https://www.gyanvaniai.com/hero_dashboard.webp",
    "width": 1200,
    "height": 630
  },
  "description": "Enterprise AI CRM and custom software engineering platform specializing in official Meta Tech Provider WhatsApp Coexistence, Hybrid RAG (< 300ms retrieval), Full-Duplex Voice AI calling (< 600ms), and Transparent Engineering Partnerships with 100% IP ownership.",
  "disambiguatingDescription": "Gyan VaniAi (www.gyanvaniai.com) is an independent enterprise AI CRM, Meta WhatsApp Coexistence, and custom AI engineering company based in Noida / Delhi NCR and Bihar, India; not affiliated with unrelated third-party voice tools such as VaaniAI.",
  "slogan": "Build AI-Powered Software That Grows Your Business",
  "email": "contact@gyanvaniai.com",
  "telephone": "+91-87006-20913",
  "contactPoint": [
    {
      "@type": "ContactPoint",
      "telephone": "+91-87006-20913",
      "contactType": "customer service",
      "areaServed": ["IN", "US", "GB", "AE", "SG", "AU"],
      "availableLanguage": ["en", "hi"]
    },
    {
      "@type": "ContactPoint",
      "telephone": "+91-87006-20913",
      "contactType": "sales",
      "areaServed": ["IN", "US", "GB", "AE", "SG", "AU"],
      "availableLanguage": ["en", "hi"]
    }
  ],
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "Noida",
    "addressRegion": "Uttar Pradesh",
    "addressCountry": "IN"
  },
  "location": [
    {
      "@type": "Place",
      "name": "Gyan VaniAi Operational Headquarters (Delhi NCR)",
      "address": {
        "@type": "PostalAddress",
        "addressLocality": "Noida",
        "addressRegion": "Uttar Pradesh",
        "addressCountry": "IN"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": 28.5355,
        "longitude": 77.391
      }
    },
    {
      "@type": "Place",
      "name": "Gyan VaniAi Technologies Registered Office",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Dakbangla Chowk",
        "addressLocality": "Simri Bakhtiarpur",
        "addressRegion": "Bihar",
        "postalCode": "852127",
        "addressCountry": "IN"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": 25.723578,
        "longitude": 85.428694
      },
      "hasMap": CANONICAL_GOOGLE_MAPS_URL
    }
  ],
  "areaServed": [
    {
      "@type": "Country",
      "name": "India"
    },
    {
      "@type": "State",
      "name": "Bihar",
      "containedInPlace": {
        "@type": "Country",
        "name": "India"
      }
    },
    { "@type": "City", "name": "Patna" },
    { "@type": "City", "name": "Simri Bakhtiarpur" },
    { "@type": "City", "name": "Saharsa" },
    { "@type": "City", "name": "Muzaffarpur" },
    { "@type": "City", "name": "Gaya" },
    { "@type": "City", "name": "Bhagalpur" },
    { "@type": "City", "name": "Darbhanga" },
    { "@type": "City", "name": "Purnia" },
    { "@type": "City", "name": "Begusarai" },
    {
      "@type": "Country",
      "name": "United States"
    },
    {
      "@type": "Country",
      "name": "United Kingdom"
    },
    {
      "@type": "Country",
      "name": "United Arab Emirates"
    },
    {
      "@type": "Country",
      "name": "Singapore"
    },
    {
      "@type": "Country",
      "name": "Australia"
    }
  ],
  "priceRange": "$$",
  "foundingDate": "2024",
  "hasMap": CANONICAL_GOOGLE_MAPS_URL,
  "spatialCoverage": [
    "Global",
    "India",
    "Bihar",
    "Patna, Bihar",
    "North America",
    "Europe",
    "Middle East",
    "Asia-Pacific"
  ],
  "knowsAbout": [
    "Artificial Intelligence",
    "CRM Development",
    "Website Development with WhatsApp Booking Integration",
    "WhatsApp Appointment Scheduling & Reminder Automation",
    "Custom Software & Mobile App Development (Bihar & India)",
    "WhatsApp Business API",
    "WhatsApp Coexistence Mode",
    "Meta Tech Provider Architecture",
    "AI Chatbots",
    "Voice AI & Full-Duplex Calling Agents",
    "Enterprise Software",
    "Sales Automation",
    "Lead Management",
    "Hybrid RAG Pipelines",
    "AI Agent Development",
    "Model Context Protocol (MCP)",
    "Generative Engine Optimization (GEO)",
    "Answer Engine Optimization (AEO)"
  ],
  "sameAs": [
    CANONICAL_GOOGLE_MAPS_URL,
    "https://github.com/gyanvaniai",
    "https://www.facebook.com/gyanvaniai/",
    "https://www.linkedin.com/company/gyan-vaniai",
    CANONICAL_TELEGRAM_URL
  ]
};

export const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://www.gyanvaniai.com/#website",
  "url": "https://www.gyanvaniai.com/",
  "name": "Gyan VaniAi",
  "description": "Enterprise AI CRM, WhatsApp Automation, and Custom Software Development Platform",
  "publisher": {
    "@id": "https://www.gyanvaniai.com/#organization"
  },
  "inLanguage": "en-US",
  "potentialAction": {
    "@type": "SearchAction",
    "target": {
      "@type": "EntryPoint",
      "urlTemplate": "https://www.gyanvaniai.com/blog/search?q={search_term_string}"
    },
    "query-input": "required name=search_term_string"
  }
};

export const localBusinessSchema = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": "https://www.gyanvaniai.com/#localbusiness",
  "name": "Gyan VaniAi Technologies",
  "alternateName": ["Gyan VaniAi", "Gyan Vani AI"],
  "description": "Gyan VaniAi Technologies engineers custom business websites with WhatsApp booking and appointment automation, WhatsApp Business API workflows, custom CRM/ERP software, and Android/iOS mobile apps across Bihar (Patna, Simri Bakhtiarpur, Saharsa, Muzaffarpur, Gaya, Bhagalpur, Darbhanga, Purnia, Begusarai), Delhi NCR, India, and worldwide.",
  "image": "https://www.gyanvaniai.com/hero_dashboard.webp",
  "url": "https://www.gyanvaniai.com/",
  "hasMap": CANONICAL_GOOGLE_MAPS_URL,
  "email": "contact@gyanvaniai.com",
  "telephone": "+91-87006-20913",
  "priceRange": "$$",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Dakbangla Chowk",
    "addressLocality": "Simri Bakhtiarpur",
    "addressRegion": "Bihar",
    "postalCode": "852127",
    "addressCountry": "IN"
  },
  "areaServed": [
    { "@type": "State", "name": "Bihar", "containedInPlace": { "@type": "Country", "name": "India" } },
    { "@type": "City", "name": "Patna" },
    { "@type": "City", "name": "Simri Bakhtiarpur" },
    { "@type": "City", "name": "Saharsa" },
    { "@type": "City", "name": "Muzaffarpur" },
    { "@type": "City", "name": "Gaya" },
    { "@type": "City", "name": "Bhagalpur" },
    { "@type": "City", "name": "Darbhanga" },
    { "@type": "City", "name": "Purnia" },
    { "@type": "City", "name": "Begusarai" },
    { "@type": "City", "name": "Noida" },
    { "@type": "Country", "name": "India" }
  ],
  "hasOfferCatalog": {
    "@type": "OfferCatalog",
    "name": "Website, WhatsApp Booking, Software & Mobile App Solutions in Bihar & India",
    "itemListElement": [
      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Website Development with WhatsApp Booking & Appointment Integration" } },
      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Official Meta WhatsApp Automation & Coexistence Mode" } },
      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Custom Business Software, CRM, HRMS & ERP Development" } },
      { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Android & iOS Mobile App Development with WhatsApp Alerts" } }
    ]
  },
  "sameAs": [
    CANONICAL_GOOGLE_MAPS_URL,
    "https://github.com/gyanvaniai",
    "https://www.facebook.com/gyanvaniai/",
    "https://www.linkedin.com/company/gyan-vaniai",
    CANONICAL_TELEGRAM_URL
  ],
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": 25.723578,
    "longitude": 85.428694
  },
  "openingHoursSpecification": [
    {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      "opens": "09:00",
      "closes": "18:00"
    }
  ]
};

export const breadcrumbSchema = (items) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": items.map((item, index) => ({
    "@type": "ListItem",
    "position": index + 1,
    "name": item.name,
    "item": item.url
  }))
});

export const serviceSchema = (service) => ({
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `https://www.gyanvaniai.com${service.url}#service`,
  "serviceType": service.name,
  "name": service.name,
  "description": service.description,
  "provider": {
    "@id": "https://www.gyanvaniai.com/#organization"
  },
  "areaServed": "Worldwide",
  "hasOfferCatalog": {
    "@type": "OfferCatalog",
    "name": service.name,
    "itemListElement": service.features?.map((feature) => ({
      "@type": "Offer",
      "itemOffered": {
        "@type": "Service",
        "name": feature
      }
    })) || []
  },
  "image": service.image,
  "url": `https://www.gyanvaniai.com${service.url}`
});

export const faqSchema = (faqs) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": faqs.map(faq => ({
    "@type": "Question",
    "name": faq.question,
    "acceptedAnswer": {
      "@type": "Answer",
      "text": faq.answer
    }
  }))
});

export const articleSchema = (article) => ({
  "@context": "https://schema.org",
  "@type": ["Article", "BlogPosting"],
  "@id": `https://www.gyanvaniai.com/blog/${article.id}#article`,
  "headline": article.title,
  "description": article.excerpt || article.description,
  "image": [article.image || "https://www.gyanvaniai.com/hero_dashboard.webp"],
  "datePublished": article.publishDate || article.createdAt,
  "dateModified": article.updatedAt || article.publishDate || article.createdAt,
  "author": {
    "@type": "Organization",
    "@id": "https://www.gyanvaniai.com/#organization"
  },
  "publisher": {
    "@type": "Organization",
    "@id": "https://www.gyanvaniai.com/#organization",
    "name": "Gyan VaniAi",
    "logo": {
      "@type": "ImageObject",
      "@id": "https://www.gyanvaniai.com/#logo"
    }
  },
  "mainEntityOfPage": {
    "@type": "WebPage",
    "@id": `https://www.gyanvaniai.com/blog/${article.id}`
  },
  "keywords": article.tags?.join(", ") || article.keywords,
  "articleSection": article.category || "Technology",
  "inLanguage": "en-US",
  "url": `https://www.gyanvaniai.com/blog/${article.id}`
});

export const videoSchema = (video) => ({
  "@context": "https://schema.org",
  "@type": "VideoObject",
  "name": video.title,
  "description": video.description,
  "thumbnailUrl": video.thumbnail,
  "uploadDate": video.uploadDate,
  "contentUrl": video.url,
  "embedUrl": video.embedUrl,
  "duration": video.duration
});

export const howToSchema = (howTo) => ({
  "@context": "https://schema.org",
  "@type": "HowTo",
  "name": howTo.title,
  "description": howTo.description,
  "image": howTo.image,
  "totalTime": howTo.duration,
  "estimatedCost": {
    "@type": "MonetaryAmount",
    "currency": "USD",
    "value": howTo.cost || "0"
  },
  "step": howTo.steps.map((step, index) => ({
    "@type": "HowToStep",
    "position": index + 1,
    "name": step.name,
    "text": step.description,
    "image": step.image,
    "url": step.url
  }))
});

export const speakableSchema = (cssSelectors = [
  'h1',
  '.blog-post-content',
  '.faq-answer-text',
  '.seo-overview',
  '.aeo-answer-definition',
  '.ai-answer-summary',
  '.key-takeaways'
]) => ({
  "@context": "https://schema.org",
  "@type": "SpeakableSpecification",
  "cssSelector": cssSelectors
});

export const qapageSchema = (question, answer) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [{
    "@type": "Question",
    "name": question,
    "acceptedAnswer": {
      "@type": "Answer",
      "text": answer
    }
  }]
});

export const definedTermSchema = (term, definition, inDefinedTermSet = 'Gyan VaniAi AI & CRM Glossary') => ({
  "@context": "https://schema.org",
  "@type": "DefinedTerm",
  "name": term,
  "description": definition,
  "inDefinedTermSet": inDefinedTermSet,
  "url": "https://www.gyanvaniai.com/documentation"
});

export const softwareAppSchema = (app = {}) => ({
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "@id": "https://www.gyanvaniai.com/#software",
  "name": app.name || "Gyan VaniAi Custom AI CRM & Automation Platform",
  "description": app.description || "Enterprise AI platform featuring custom CRM, Meta Tech Provider WhatsApp Coexistence mode, Hybrid RAG chatbots (< 300ms retrieval), full-duplex Voice AI calling (< 600ms), and automated lead management.",
  "applicationCategory": "BusinessApplication",
  "operatingSystem": "Web, iOS, Android",
  "offers": [
    {
      "@type": "AggregateOffer",
      "priceCurrency": "INR",
      "lowPrice": "1999",
      "highPrice": "9999",
      "offerCount": "4"
    },
    {
      "@type": "AggregateOffer",
      "priceCurrency": "USD",
      "lowPrice": "19",
      "highPrice": "119",
      "offerCount": "4"
    }
  ],
  "aggregateRating": app.rating && app.ratingCount ? {
    "@type": "AggregateRating",
    "ratingValue": app.rating,
    "ratingCount": app.ratingCount
  } : undefined,
  "author": {
    "@id": "https://www.gyanvaniai.com/#organization"
  },
  "publisher": {
    "@id": "https://www.gyanvaniai.com/#organization"
  }
});

export const comparisonItemListSchema = ({ name, description, url, items = [] }) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  "@id": `${url}#comparison-list`,
  "name": name,
  "description": description,
  "url": url,
  "numberOfItems": items.length,
  "itemListElement": items.map((item, idx) => ({
    "@type": "ListItem",
    "position": idx + 1,
    "name": item.name,
    ...(item.url ? { "url": item.url } : {}),
    ...(item.description ? { "description": item.description } : {})
  }))
});

// Service definitions for structured data
export const services = [
  {
    name: "WhatsApp Business API Integration",
    url: "/services/whatsapp-automation",
    description: "Official WhatsApp Business API with cloud hosting, interactive buttons, automated campaigns, and team inbox management.",
    image: "https://www.gyanvaniai.com/whatsapp-features-new.webp",
    features: ["Official WhatsApp API", "Interactive Buttons", "Broadcast Campaigns", "Team Inbox", "Automation Workflows"]
  },
  {
    name: "WhatsApp Coexistence Platform",
    url: "/services/whatsapp-coexistence",
    description: "Keep your personal WhatsApp app while running business automation on the same number. Official Meta Cloud API dual-surface solution.",
    image: "https://www.gyanvaniai.com/whatsapp_coexistence_light.webp",
    features: ["Dual Surface Support", "Official Meta API Integration", "Personal + Business", "Same Phone Number", "Zero Disruption"]
  },
  {
    name: "AI CRM Development",
    url: "/services/crm-development",
    description: "Custom CRM systems with lead management, pipeline tracking, automated follow-ups, and revenue analytics.",
    image: "https://www.gyanvaniai.com/hero_dashboard.webp",
    features: ["Lead Management", "Pipeline Tracking", "Sales Automation", "Analytics Dashboard", "Team Collaboration"]
  },
  {
    name: "AI Chatbot Development",
    url: "/services/ai-chatbots",
    description: "Intelligent AI chatbots powered by RAG pipelines, answering from your knowledge base with sub-300ms latency.",
    image: "https://www.gyanvaniai.com/service-ai-chatbot.webp",
    features: ["RAG Architecture", "Custom Knowledge Base", "Multi-Channel Support", "Natural Language Processing", "24/7 Availability"]
  },
  {
    name: "Voice AI & Calling Agents",
    url: "/services/whatsapp-calling-agent",
    description: "Autonomous voice bots for inbound support and outbound campaigns with human-like conversations.",
    image: "https://www.gyanvaniai.com/voice-bot-hero.webp",
    features: ["Natural Voice AI", "Inbound & Outbound", "Call Recording", "Sentiment Analysis", "Live Handoff"]
  },
  {
    name: "AI Agent Development",
    url: "/services/ai-agent-development",
    description: "Multi-agent orchestration systems that automate complex business workflows with reasoning and tool usage.",
    image: "https://www.gyanvaniai.com/ai-agent-hero.webp",
    features: ["Multi-Agent Systems", "Tool Integration", "Reasoning Engine", "Workflow Automation", "Self-Learning"]
  },
  {
    name: "Sales Automation Platform",
    url: "/services/sales-automation",
    description: "End-to-end sales automation with lead capture, qualification, enrichment, scoring, and intelligent assignment.",
    image: "https://www.gyanvaniai.com/hero_slide_2_light.webp",
    features: ["Lead Capture", "Auto-Enrichment", "AI Scoring", "Smart Routing", "Conversion Tracking"]
  },
  {
    name: "Lead Management System",
    url: "/services/lead-management",
    description: "Centralized lead database with source tracking, funnel analytics, and automated nurturing campaigns.",
    image: "https://www.gyanvaniai.com/lead-hero.webp",
    features: ["Source Attribution", "Funnel Analytics", "Lead Scoring", "Nurture Campaigns", "ROI Tracking"]
  },
  {
    name: "Website Development with WhatsApp Booking & Appointment Automation in Bihar",
    url: "/services/website-whatsapp-booking-bihar",
    description: "Custom SEO/GEO-optimized business websites, appointment & booking portals, WhatsApp automation, custom software, and Android/iOS mobile apps across Patna, Simri Bakhtiarpur, Saharsa, Muzaffarpur, Gaya, Bhagalpur, Darbhanga, Purnia, Begusarai & across Bihar.",
    image: "https://www.gyanvaniai.com/web_development_hero.jpg",
    features: ["WhatsApp Appointment Booking", "Website + WhatsApp API Sync", "Automated Booking Reminders", "Custom Software & Mobile Apps", "Bihar & Pan-India Support"]
  },
  {
    name: "Custom Web Application & WhatsApp Booking Websites",
    url: "/services/web-development",
    description: "High-speed React websites and client portals with built-in WhatsApp appointment booking, lead capture forms, and automated confirmations.",
    image: "https://www.gyanvaniai.com/web_development_hero.jpg",
    features: ["Sub-Second Page Load", "WhatsApp Booking Integration", "SEO & AI Discovery Ready", "Custom API Workflows"]
  },
  {
    name: "Custom Android & iOS Mobile App Development",
    url: "/services/mobile-app-development",
    description: "Cross-platform Android and iOS mobile apps built with React Native and Flutter featuring WhatsApp booking alerts, offline sync, and CRM integration.",
    image: "https://www.gyanvaniai.com/mobile_app_dev_hero.jpg",
    features: ["Android & iOS Single Codebase", "WhatsApp Order & Booking Alerts", "Offline-First Sync", "CRM & ERP Connected"]
  }
];
