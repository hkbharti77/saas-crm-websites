/**
 * Festival Campaign Configuration & IST Scheduling Helpers — GyanVaniAI
 * Connects to CMS backend (/api/public/campaigns/active?site=gyanvaniai).
 * The offline fallback below is only used if the backend API cannot be reached
 * and automatically follows the exact IST start/end window.
 */
import { API_BASE_URL } from './apiConfig.js';

export const CAMPAIGN_SITE_ID = 'gyanvaniai';
export const CAMPAIGN_API_URL = `${API_BASE_URL}/api/public/campaigns/active?site=${CAMPAIGN_SITE_ID}`;
export const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export const CAMPAIGN_STORAGE_KEYS = {
  dismissedBarPrefix: 'gyanvani_campaign_bar_dismissed_',
  popupLastShownPrefix: 'gyanvani_campaign_popup_shown_',
};

export const CAMPAIGN_THEME_TOKENS = {
  backgroundColor: '#121212',
  cardColor: '#0B1220',
  glowColor: '#2979FF',
  ctaColor: '#00C853',
  accentColor: '#FFD700',
  textColor: '#FFFFFF',
  gradientFrom: '#0B1220',
  gradientTo: '#163A70',
};

/**
 * Returns the current year in IST (Asia/Kolkata, UTC+5:30).
 * Flips from 2026 -> 2027 precisely at 2027-01-01T00:00:00+05:30.
 */
export function getISTYear(nowMs = Date.now()) {
  const istDate = new Date(nowMs + IST_OFFSET_MS);
  return istDate.getUTCFullYear();
}

/**
 * Ensures any copyright string (including CMS-stored "© 2026 ...") stays up to date
 * automatically when the year rolls over in IST.
 */
export function formatDynamicCopyright(rawText = '', istYear = getISTYear()) {
  const yearStr = String(istYear);
  if (!rawText || typeof rawText !== 'string') {
    return `© ${yearStr} Gyan VaniAi. All rights reserved.`;
  }
  if (/©\s*20\d{2}/.test(rawText)) {
    return rawText.replace(/©\s*20\d{2}/g, `© ${yearStr}`);
  }
  return rawText;
}

/**
 * Check if a start/end ISO timestamp window is active at `nowMs`.
 */
export function isWindowActive(startAt, endAt, nowMs = Date.now()) {
  if (startAt) {
    const startMs = new Date(startAt).getTime();
    if (Number.isFinite(startMs) && nowMs < startMs) return false;
  }
  if (endAt) {
    const endMs = new Date(endAt).getTime();
    if (Number.isFinite(endMs) && nowMs >= endMs) return false;
  }
  return true;
}

/**
 * Validate navigation URLs from CMS (allows relative, hash, or http/https only).
 */
export function getSafeCampaignUrl(url, fallback = '/pricing/starter') {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') || trimmed.startsWith('#') || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

/**
 * Scheduled fallback mirroring the seeded New Year 2027 campaign.
 * Used ONLY when the backend request fails (network/timeout/offline).
 * If the backend returns `{ campaign: null }` with HTTP 200 (e.g. paused/deleted in CMS),
 * this fallback is NOT used.
 */
export const FALLBACK_NEW_YEAR_2027_CAMPAIGN = {
  id: 'fallback-new-year-2027-gyanvaniai',
  slug: 'new-year-2027-gyanvaniai',
  name: 'Happy New Year 2027 — GyanVaniAI',
  preset: 'new_year',
  targetSites: ['gyanvaniai'],
  timezone: 'Asia/Kolkata',
  startAt: '2026-12-28T00:00:00+05:30',
  endAt: '2027-01-06T00:00:00+05:30',
  theme: {
    ...CAMPAIGN_THEME_TOKENS,
    particleStyle: 'gold-sparkles',
    popupParticles: 'confetti',
  },
  announcement: {
    enabled: true,
    badgeEmoji: '🎉',
    text: 'Happy New Year 2027! Automate Your Business with AI. Enjoy a 7-Day Free Trial & Save 20% on Annual Plans.',
    ctaLabel: 'Get Started',
    ctaUrl: '/pricing/starter',
    heightPx: 40,
    dismissible: true,
    showParticles: true,
    startAt: '2026-12-28T00:00:00+05:30',
    endAt: '2027-01-06T00:00:00+05:30',
  },
  popup: {
    enabled: true,
    eyebrow: '✨ Happy New Year 2027!',
    yearDisplay: '2027',
    headline: 'New Year. Smarter Business.',
    body: 'Thank you for being part of our journey in 2026. May 2027 bring new opportunities, stronger customer relationships and greater business success.',
    subtext: 'Start your year with intelligent business automation.',
    features: [
      'AI-Powered CRM',
      'WhatsApp Business Automation',
      'Automated Lead Management',
      'Appointment & Booking Automation',
      'Voice AI Assistants',
    ],
    offerHighlight: '7 Days Free | Save 20% Annually',
    primaryCtaLabel: 'Start Free Trial',
    primaryCtaUrl: '/pricing/starter',
    secondaryCtaLabel: 'Book a Demo',
    secondaryCtaUrl: '#demo-modal',
    signOff: 'With warm wishes from GyanVaniAI Technologies.',
    delayMs: 4000,
    maxWidthPx: 520,
    frequencyHours: 24,
    showConfetti: true,
    startAt: '2026-12-30T00:00:00+05:30',
    endAt: '2027-01-06T00:00:00+05:30',
  },
  heroBadge: {
    enabled: true,
    text: 'Happy New Year',
    year: '2027',
    position: 'hero-pill',
    startAt: '2026-12-28T00:00:00+05:30',
    endAt: '2027-01-06T00:00:00+05:30',
  },
  heroDecoration: {
    enabled: true,
    style: 'subtle-glow',
  },
};

export function resolveActiveFlags(campaign, nowMs = Date.now()) {
  if (!campaign) {
    return {
      barActive: false,
      popupActive: false,
      badgeActive: false,
      decorationActive: false,
    };
  }
  const campaignActive = isWindowActive(campaign.startAt, campaign.endAt, nowMs);
  if (!campaignActive) {
    return {
      barActive: false,
      popupActive: false,
      badgeActive: false,
      decorationActive: false,
    };
  }
  return {
    barActive: Boolean(
      campaign.announcement?.enabled &&
      isWindowActive(campaign.announcement.startAt || campaign.startAt, campaign.announcement.endAt || campaign.endAt, nowMs)
    ),
    popupActive: Boolean(
      campaign.popup?.enabled &&
      isWindowActive(campaign.popup.startAt || campaign.startAt, campaign.popup.endAt || campaign.endAt, nowMs)
    ),
    badgeActive: Boolean(
      campaign.heroBadge?.enabled &&
      isWindowActive(campaign.heroBadge.startAt || campaign.startAt, campaign.heroBadge.endAt || campaign.endAt, nowMs)
    ),
    decorationActive: Boolean(campaign.heroDecoration?.enabled),
  };
}
