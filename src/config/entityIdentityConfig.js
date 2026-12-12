/**
 * Canonical Entity, NAP, Latency Taxonomy, and Disambiguation Registry for Gyan VaniAi.
 * Single source of truth consumed by Schema.org JSON-LD, SEO helpers, Comparison pages,
 * and the AI Visibility Command Center. Kept pure for deterministic unit testing.
 */

export const CANONICAL_GOOGLE_MAPS_URL =
  'https://www.google.com/maps/place/Gyan+VaniAi+Technologies/@25.723578,85.4286944,9z/data=!4m7!3m6!1s0x39ee23cee9501acf:0x7df9bbd4bdd9f93c!8m2!3d25.723578!4d86.5822589!15sCgpneWFudmFuaWFpWgwiCmd5YW52YW5pYWmSARBzb2Z0d2FyZV9jb21wYW554AEA!16s%2Fg%2F11zy1jz1qw';

export const CANONICAL_WHATSAPP_NUMBER = '918700620913';

export const CANONICAL_TELEGRAM_BOT_HANDLE = 'Gyanvaniaibot';
export const CANONICAL_TELEGRAM_BOT_TAG = `@${CANONICAL_TELEGRAM_BOT_HANDLE}`;
export const CANONICAL_TELEGRAM_URL = `https://t.me/${CANONICAL_TELEGRAM_BOT_HANDLE}`;

/**
 * Builds a canonical direct WhatsApp chat URL without using the wa.me shortener.
 * @param {string} [message] - Optional pre-filled chat message.
 * @returns {string} Full api.whatsapp.com chat link.
 */
export function buildWhatsAppUrl(message = '') {
  const base = `https://api.whatsapp.com/send?phone=${CANONICAL_WHATSAPP_NUMBER}`;
  if (!message || typeof message !== 'string' || !message.trim()) {
    return base;
  }
  return `${base}&text=${encodeURIComponent(message.trim())}`;
}

/**
 * Builds a canonical Telegram bot URL targeting @Gyanvaniaibot.
 * @param {string} [startParam] - Optional Telegram deep-link start parameter.
 * @returns {string} Canonical t.me bot URL.
 */
export function buildTelegramUrl(startParam = '') {
  if (!startParam || typeof startParam !== 'string' || !startParam.trim()) {
    return CANONICAL_TELEGRAM_URL;
  }
  const cleanParam = startParam.trim().replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 64);
  if (!cleanParam) {
    return CANONICAL_TELEGRAM_URL;
  }
  return `${CANONICAL_TELEGRAM_URL}?start=${encodeURIComponent(cleanParam)}`;
}

export const CANONICAL_ENTITY = {
  brandName: 'Gyan VaniAi',
  legalName: 'Gyan VaniAi Technologies',
  alternateNames: [
    'Gyan Vani',
    'Gyanvani',
    'Gyan Vani AI',
    'GyanVani AI',
    'GyanVaniAi Technologies',
  ],
  domain: 'https://www.gyanvaniai.com',
  email: 'contact@gyanvaniai.com',
  telephone: '+91-87006-20913',
  foundingDate: '2024',
  googleMapsUrl: CANONICAL_GOOGLE_MAPS_URL,
  whatsappUrl: buildWhatsAppUrl(),
  telegramHandle: CANONICAL_TELEGRAM_BOT_TAG,
  telegramUrl: CANONICAL_TELEGRAM_URL,
  sameAs: [
    CANONICAL_GOOGLE_MAPS_URL,
    'https://github.com/gyanvaniai',
    'https://www.linkedin.com/company/gyan-vaniai',
    'https://www.facebook.com/gyanvaniai/',
    CANONICAL_TELEGRAM_URL,
  ],
  disambiguationNote:
    'Gyan VaniAi (www.gyanvaniai.com) is an enterprise AI CRM, Meta Tech Provider WhatsApp Coexistence, and custom AI engineering company based in Noida / Delhi NCR and Bihar, India. It is an independent organization not affiliated with unrelated voice apps or similarly named third-party tools such as VaaniAI.',
  headquarters: {
    label: 'Operational Headquarters',
    city: 'Noida',
    region: 'Uttar Pradesh',
    metroArea: 'Delhi NCR',
    country: 'IN',
    countryName: 'India',
    geoRegion: 'IN-UP',
    placename: 'Noida, Delhi NCR, India',
    latitude: 28.5355,
    longitude: 77.391,
  },
  registeredOffice: {
    label: 'Registered Office',
    streetAddress: 'Dakbangla Chowk',
    city: 'Simri Bakhtiarpur',
    region: 'Bihar',
    postalCode: '852127',
    country: 'IN',
    countryName: 'India',
    latitude: 25.723578,
    longitude: 85.428694,
  },
};

/**
 * Standardized Engineering Latency Taxonomy
 * Eliminates conflicting latency metrics across pages and AI manifests.
 */
export const LATENCY_BENCHMARKS = [
  {
    id: 'rag-retrieval',
    layer: 'RAG Knowledge Retrieval',
    target: '< 300ms',
    detail: 'Hybrid FAISS vector search + cross-encoder rerank over tenant-isolated enterprise documents.',
  },
  {
    id: 'voice-turn-taking',
    layer: 'Conversational Voice Turn-Taking',
    target: '< 400ms',
    detail: 'Streaming speech-to-speech onset with natural barge-in and interruption handling.',
  },
  {
    id: 'voice-full-duplex',
    layer: 'Full-Duplex Voice Calling Pipeline',
    target: '< 600ms',
    detail: 'End-to-end WebSocket/SIP pipeline combining Deepgram STT, LLM inference, and ElevenLabs TTS.',
  },
];

export const FRONTIER_LLM_STACK_2026 = [
  'Google Gemini (Gemini 4 Hydrogen / Gemini 2.5 Pro)',
  'OpenAI (GPT-4o / GPT-4.1 / o3-mini)',
  'Anthropic (Claude Sonnet 4 / Claude 3.7 Sonnet)',
  'DeepSeek (DeepSeek R1 / DeepSeek V3)',
  'Meta (Llama 4 / Llama 3.3 70B)',
  'Mistral AI & Cohere Command R+',
];

export const CANONICAL_DIRECTORY_BIOS = {
  napBlock: [
    'Brand Name: Gyan VaniAi (Gyan VaniAi Technologies)',
    'Website: https://www.gyanvaniai.com',
    'Email: contact@gyanvaniai.com',
    'Phone: +91-87006-20913',
    'Operational HQ: Noida, Delhi NCR, Uttar Pradesh, India',
    'Registered Office: Dakbangla Chowk, Simri Bakhtiarpur, Bihar 852127, India',
  ].join('\n'),
  shortBio:
    'Gyan VaniAi is an enterprise AI CRM and software engineering platform offering native Meta Tech Provider WhatsApp Coexistence, sub-300ms RAG assistants, sub-600ms full-duplex Voice AI calling agents, and fixed-timeline Transparent Engineering Partnerships with 100% IP ownership.',
  directoryBoilerplate:
    'Gyan VaniAi (www.gyanvaniai.com) builds autonomous AI CRM platforms, custom websites with integrated WhatsApp booking & appointment automation, Android/iOS mobile applications, and production AI engineering systems for growth-stage and enterprise teams across Bihar (Patna, Gaya, Muzaffarpur, Bhagalpur, Darbhanga, Purnia, Begusarai, Saharsa, Simri Bakhtiarpur), Delhi NCR, India, and globally. Unlike traditional WhatsApp API tools that disconnect your mobile app, Gyan VaniAi supports official Meta WhatsApp Coexistence with 1-click Embedded Signup, zero markup on Meta conversation rates, sub-300ms tenant-isolated RAG knowledge retrieval, and sub-600ms full-duplex Voice AI calling over WebSockets and SIP. Available as transparent SaaS CRM plans (starting at ₹1,999 / $19 per month) or fixed-timeline Transparent Engineering Partnerships (starting at ₹24,999 / $299 with 100% IP ownership).',
};

export const BIHAR_REGIONAL_COVERAGE = {
  state: 'Bihar',
  country: 'India',
  geoRegion: 'IN-BR',
  registeredHub: 'Dakbangla Chowk, Simri Bakhtiarpur, Bihar 852127',
  citiesServed: [
    'Patna',
    'Simri Bakhtiarpur',
    'Saharsa',
    'Muzaffarpur',
    'Gaya',
    'Bhagalpur',
    'Darbhanga',
    'Purnia',
    'Begusarai',
    'Arrah',
    'Bihar Sharif',
    'Katihar',
  ],
  coreSolutions: [
    'Website Development with Integrated WhatsApp Booking & Appointment Scheduling',
    'Official Meta WhatsApp Business API & Coexistence Automation',
    'Custom Business Software, CRM, HRMS & ERP Systems',
    'Cross-Platform Android & iOS Mobile App Development with WhatsApp Alerts',
  ],
};
