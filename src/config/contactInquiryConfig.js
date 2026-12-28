/**
 * Shared inquiry dropdown options and pricing-plan prefill builder for ContactModal.
 * Pure & SSR-safe so unit tests can import directly with node:test.
 */

export const SAAS_TRIAL_INQUIRY_TYPE = 'SaaS Plan / Free Trial';
export const ENTERPRISE_INQUIRY_TYPE = 'Enterprise Consultation';

export const INQUIRY_OPTIONS = Object.freeze([
  SAAS_TRIAL_INQUIRY_TYPE,
  'WhatsApp Coexistence & Multi-Agent CRM',
  'Custom AI CRM Development',
  'Autonomous AI Workflow Agents',
  'WhatsApp Calling Agent (Voice AI)',
  'Voice AI & Calling Bots',
  'Omnichannel Support Architecture',
  ENTERPRISE_INQUIRY_TYPE,
  'General Inquiry',
]);

export function resolvePlanInquiryType(plan) {
  if (plan?.isContactUs || String(plan?.plan || plan?.name || '').toLowerCase() === 'enterprise') {
    return ENTERPRISE_INQUIRY_TYPE;
  }
  return SAAS_TRIAL_INQUIRY_TYPE;
}

/**
 * Builds a consistent `open-demo-modal` event detail object for SaaS pricing plans.
 */
export function buildPlanModalDetail(plan, { billingCycle = 'monthly', source = 'pricing_section' } = {}) {
  const planName = plan?.name || 'SaaS';
  const normalizedCycle = billingCycle === 'yearly' ? 'yearly' : 'monthly';
  const isEnterprise = Boolean(plan?.isContactUs || planName.toLowerCase() === 'enterprise');
  const inquiryType = resolvePlanInquiryType(plan);

  const prefill = isEnterprise
    ? `I'm interested in the Enterprise plan.`
    : `I'm interested in the ${planName} plan (${normalizedCycle} billing).`;

  return {
    inquiryType,
    planName,
    billingCycle: isEnterprise ? 'custom' : normalizedCycle,
    source,
    prefill,
  };
}
