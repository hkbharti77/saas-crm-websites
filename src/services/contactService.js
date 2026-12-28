/**
 * Shared Contact Lead API Service with Structured Pricing & Consent-Gated Attribution.
 *
 * Privacy contract:
 * - `source_page` is always sanitized path-only (no query string, no hash, no secrets/PII).
 * - UTM attribution (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`) is ONLY
 *   attached when affirmative analytics consent is granted on the approved production
 *   hostname (and not overridden by Global Privacy Control).
 */

import { API_BASE_URL } from '../config/apiConfig.js';
import { getConsentCapabilities } from '../utils/privacyConsent.js';
import { getSafeAttributionParams, sanitizePathOnly } from '../utils/urlPrivacy.js';

export function buildContactAttribution({
  pathname = typeof window !== 'undefined' && window.location ? window.location.pathname : '/',
  search = typeof window !== 'undefined' && window.location ? window.location.search : '',
  canAttachUtm = getConsentCapabilities().canTrackAnalytics,
} = {}) {
  const sourcePage = sanitizePathOnly(pathname || '/');
  if (!canAttachUtm) {
    return { source_page: sourcePage };
  }

  const utm = getSafeAttributionParams(search || '');
  return {
    source_page: sourcePage,
    ...(utm.utmSource ? { utm_source: utm.utmSource } : {}),
    ...(utm.utmMedium ? { utm_medium: utm.utmMedium } : {}),
    ...(utm.utmCampaign ? { utm_campaign: utm.utmCampaign } : {}),
    ...(utm.utmContent ? { utm_content: utm.utmContent } : {}),
  };
}

/**
 * Builds the backward-compatible POST /api/public/contact request payload.
 * Preserves legacy `source` alongside canonical structured fields (`plan_name`,
 * `billing_cycle`, `inquiry_type`, `source_page`, consent-gated `utm_*`).
 */
export function buildContactLeadPayload({
  name,
  email,
  phone = '',
  company = '',
  subject,
  message,
  source = 'website_contact',
  channel = 'crm',
  consent = false,
  consentVersion = 'DPDP-2023-v1',
  ndaRequired = false,
  honeypot = '',
  planName = '',
  billingCycle = '',
  inquiryType = '',
  attribution = buildContactAttribution(),
} = {}) {
  const payload = {
    name: String(name || '').trim(),
    email: String(email || '').trim(),
    phone: phone || '',
    subject: String(subject || '').trim(),
    message: String(message || '').trim(),
    channel,
    source,
    lead_source: source,
    consent,
    consentVersion,
    ndaRequired: Boolean(ndaRequired),
    _hp_company: honeypot,
    ...attribution,
  };

  if (company && String(company).trim()) {
    payload.company = String(company).trim();
  }
  if (inquiryType && String(inquiryType).trim()) {
    payload.inquiry_type = String(inquiryType).trim();
  }
  if (planName && String(planName).trim()) {
    payload.plan_name = String(planName).trim();
  }
  if (billingCycle && String(billingCycle).trim()) {
    payload.billing_cycle = String(billingCycle).trim().toLowerCase();
  }

  return payload;
}

export function submitContactLead(payload, { fetchImpl = globalThis.fetch } = {}) {
  return fetchImpl(`${API_BASE_URL}/api/public/contact`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
}
