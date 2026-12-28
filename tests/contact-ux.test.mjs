import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  CONTACT_ERROR_MESSAGES,
  classifyContactError,
  isConfirmedContactSuccess,
  mapBackendErrorCodeToField,
} from '../src/utils/contactErrors.js';
import {
  ENTERPRISE_INQUIRY_TYPE,
  INQUIRY_OPTIONS,
  SAAS_TRIAL_INQUIRY_TYPE,
  buildPlanModalDetail,
  resolvePlanInquiryType,
} from '../src/config/contactInquiryConfig.js';
import {
  buildContactAttribution,
  buildContactLeadPayload,
} from '../src/services/contactService.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readText = (relPath) => fs.readFileSync(path.join(ROOT, relPath), 'utf8');

test('UX-001: contactErrors returns exact customer-friendly messages without internal leaks', () => {
  assert.equal(
    CONTACT_ERROR_MESSAGES.network,
    "We couldn't send your enquiry. Please check your internet connection and try again."
  );
  assert.equal(
    CONTACT_ERROR_MESSAGES.server,
    "We're unable to process your request right now. Please try again or contact us directly."
  );
  assert.equal(
    CONTACT_ERROR_MESSAGES.validation,
    'Please review the highlighted fields and try again.'
  );
  assert.equal(
    CONTACT_ERROR_MESSAGES.rateLimit,
    'Please wait a moment before submitting another enquiry.'
  );
  assert.equal(
    CONTACT_ERROR_MESSAGES.success,
    'Thank you! Your enquiry has been received.'
  );

  const cases = [
    classifyContactError({ isOffline: true }),
    classifyContactError({ response: null }),
    classifyContactError({
      response: { status: 400 },
      data: { code: 'INVALID_EMAIL', error: 'Stack: http://localhost:5000/api/public/contact' },
    }),
    classifyContactError({
      response: { status: 422 },
      data: { code: 'INVALID_MESSAGE', message: 'SequelizeDatabaseError at /app/src' },
    }),
    classifyContactError({
      response: { status: 429 },
      data: { error: 'Too many requests from 127.0.0.1' },
    }),
    classifyContactError({
      response: { status: 500 },
      data: { error: 'ECONNREFUSED 127.0.0.1:5000', stack: 'Error: boom' },
    }),
    classifyContactError({ response: { status: 502 } }),
    classifyContactError({ response: { status: 503 } }),
  ];

  assert.equal(cases[0].kind, 'network');
  assert.equal(cases[0].showDirectFallback, true);
  assert.equal(cases[1].kind, 'network');
  assert.equal(cases[2].kind, 'validation');
  assert.equal(cases[2].field, 'email');
  assert.equal(cases[2].showDirectFallback, false);
  assert.equal(cases[3].kind, 'validation');
  assert.equal(cases[3].field, 'message');
  assert.equal(cases[4].kind, 'rate_limit');
  assert.equal(cases[4].showDirectFallback, true);
  assert.equal(cases[5].kind, 'server');
  assert.equal(cases[5].showDirectFallback, true);
  assert.equal(cases[6].kind, 'server');
  assert.equal(cases[7].kind, 'server');

  for (const item of cases) {
    assert.doesNotMatch(item.message, /5000|localhost|127\.0\.0\.1|stack|sequelize|econnrefused|\/api\//i);
  }
});

test('UX-001: backend validation error codes map cleanly to form fields', () => {
  assert.equal(mapBackendErrorCodeToField('INVALID_NAME'), 'name');
  assert.equal(mapBackendErrorCodeToField('INVALID_EMAIL'), 'email');
  assert.equal(mapBackendErrorCodeToField('INVALID_PHONE'), 'phone');
  assert.equal(mapBackendErrorCodeToField('INVALID_COMPANY'), 'company');
  assert.equal(mapBackendErrorCodeToField('INVALID_MESSAGE'), 'message');
  assert.equal(mapBackendErrorCodeToField('CONSENT_REQUIRED'), 'consent');
  assert.equal(mapBackendErrorCodeToField(' invalid_email '), 'email');
  assert.equal(mapBackendErrorCodeToField('UNKNOWN_CODE'), null);
  assert.equal(mapBackendErrorCodeToField(null), null);
});

test('UX-001: isConfirmedContactSuccess only accepts valid backend confirmations', () => {
  assert.equal(isConfirmedContactSuccess({ ok: true }, { success: true, id: 123 }), true);
  assert.equal(isConfirmedContactSuccess({ ok: true }, { success: true, duplicate: true }), true);
  assert.equal(isConfirmedContactSuccess({ ok: true }, { ok: true }), true);
  assert.equal(isConfirmedContactSuccess({ ok: true }, { success: false }), false);
  assert.equal(isConfirmedContactSuccess({ ok: true }, { error: 'Rejected' }), false);
  assert.equal(isConfirmedContactSuccess({ ok: true }, null), false);
  assert.equal(isConfirmedContactSuccess({ ok: false }, { success: true }), false);
  assert.equal(isConfirmedContactSuccess(null, { success: true }), false);
});

test('UX-001: mocked submission lifecycle handles offline, 400, 429, 500, duplicates, retry, and success', async () => {
  function createSubmissionHarness(mockFetch, online = true) {
    let isSubmitting = false;
    let hasSucceeded = false;
    let fetchCalls = 0;
    let leadEvents = 0;
    let lastError = null;
    const savedValues = {
      name: 'Test User',
      email: 'test@example.com',
      message: 'Testing mocked lead flow safely.',
    };

    return {
      getState: () => ({ isSubmitting, hasSucceeded, fetchCalls, leadEvents, lastError, savedValues }),
      async submit() {
        if (isSubmitting || hasSucceeded) return;
        if (!online) {
          lastError = classifyContactError({ isOffline: true });
          return;
        }
        isSubmitting = true;
        try {
          fetchCalls += 1;
          const response = await mockFetch();
          const data = await response.json().catch(() => null);
          if (isConfirmedContactSuccess(response, data)) {
            hasSucceeded = true;
            lastError = null;
            leadEvents += 1;
          } else {
            lastError = classifyContactError({ response, data });
          }
        } catch {
          lastError = classifyContactError({ response: null });
        } finally {
          isSubmitting = false;
        }
      },
    };
  }

  // Offline browser
  const offline = createSubmissionHarness(async () => {
    throw new Error('Should not be called while offline');
  }, false);
  await offline.submit();
  assert.equal(offline.getState().fetchCalls, 0);
  assert.equal(offline.getState().leadEvents, 0);
  assert.equal(offline.getState().lastError.message, CONTACT_ERROR_MESSAGES.network);

  // Network / backend unavailable
  const unreachable = createSubmissionHarness(async () => {
    throw new TypeError('Failed to fetch');
  });
  await unreachable.submit();
  assert.equal(unreachable.getState().leadEvents, 0);
  assert.equal(unreachable.getState().lastError.message, CONTACT_ERROR_MESSAGES.network);
  assert.equal(unreachable.getState().savedValues.email, 'test@example.com');

  // HTTP 400 validation failure
  const badReq = createSubmissionHarness(async () => ({
    ok: false,
    status: 400,
    json: async () => ({ code: 'INVALID_EMAIL', error: 'Invalid email' }),
  }));
  await badReq.submit();
  assert.equal(badReq.getState().leadEvents, 0);
  assert.equal(badReq.getState().lastError.kind, 'validation');
  assert.equal(badReq.getState().lastError.field, 'email');

  // HTTP 429 rate limit
  const rateLimited = createSubmissionHarness(async () => ({
    ok: false,
    status: 429,
    json: async () => ({ error: 'Too many requests' }),
  }));
  await rateLimited.submit();
  assert.equal(rateLimited.getState().leadEvents, 0);
  assert.equal(rateLimited.getState().lastError.message, CONTACT_ERROR_MESSAGES.rateLimit);

  // HTTP 500 followed by manual retry succeeding, plus repeated submit clicks
  let attempt = 0;
  let resolveSecond;
  const retryAndDedup = createSubmissionHarness(() => {
    attempt += 1;
    if (attempt === 1) {
      return Promise.resolve({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Internal server error' }),
      });
    }
    return new Promise((resolve) => {
      resolveSecond = () =>
        resolve({
          ok: true,
          status: 200,
          json: async () => ({ success: true, id: 42 }),
        });
    });
  });

  await retryAndDedup.submit();
  assert.equal(retryAndDedup.getState().leadEvents, 0);
  assert.equal(retryAndDedup.getState().isSubmitting, false);
  assert.equal(retryAndDedup.getState().lastError.message, CONTACT_ERROR_MESSAGES.server);

  // Fire two concurrent clicks on retry
  const p1 = retryAndDedup.submit();
  const p2 = retryAndDedup.submit();
  resolveSecond();
  await Promise.all([p1, p2]);
  // Third click after confirmed success
  await retryAndDedup.submit();

  assert.equal(retryAndDedup.getState().fetchCalls, 2);
  assert.equal(retryAndDedup.getState().leadEvents, 1);
  assert.equal(retryAndDedup.getState().hasSucceeded, true);
  assert.equal(retryAndDedup.getState().lastError, null);
});

test('UX-002: inquiry options and plan modal prefill builder stay consistent across all plans', () => {
  assert.equal(SAAS_TRIAL_INQUIRY_TYPE, 'SaaS Plan / Free Trial');
  assert.equal(ENTERPRISE_INQUIRY_TYPE, 'Enterprise Consultation');
  assert.ok(INQUIRY_OPTIONS.includes(SAAS_TRIAL_INQUIRY_TYPE));
  assert.ok(INQUIRY_OPTIONS.includes(ENTERPRISE_INQUIRY_TYPE));

  const starterMonthly = buildPlanModalDetail(
    { plan: 'starter', name: 'Starter' },
    { billingCycle: 'monthly', source: 'pricing_section_starter' }
  );
  assert.deepEqual(starterMonthly, {
    inquiryType: 'SaaS Plan / Free Trial',
    planName: 'Starter',
    billingCycle: 'monthly',
    source: 'pricing_section_starter',
    prefill: "I'm interested in the Starter plan (monthly billing).",
  });

  const growthYearly = buildPlanModalDetail(
    { plan: 'growth', name: 'Growth' },
    { billingCycle: 'yearly', source: 'pricing_section_growth' }
  );
  assert.equal(growthYearly.inquiryType, 'SaaS Plan / Free Trial');
  assert.equal(growthYearly.planName, 'Growth');
  assert.equal(growthYearly.billingCycle, 'yearly');
  assert.match(growthYearly.prefill, /Growth plan \(yearly billing\)/);

  const scaleDetail = buildPlanModalDetail(
    { plan: 'scale', name: 'Scale' },
    { billingCycle: 'monthly', source: 'plan_detail_scale' }
  );
  assert.equal(scaleDetail.inquiryType, 'SaaS Plan / Free Trial');
  assert.equal(scaleDetail.planName, 'Scale');
  assert.equal(scaleDetail.source, 'plan_detail_scale');

  const enterprise = buildPlanModalDetail(
    { plan: 'enterprise', name: 'Enterprise', isContactUs: true },
    { billingCycle: 'yearly', source: 'pricing_section_enterprise' }
  );
  assert.equal(enterprise.inquiryType, 'Enterprise Consultation');
  assert.equal(enterprise.planName, 'Enterprise');
  assert.equal(enterprise.billingCycle, 'custom');
  assert.equal(enterprise.prefill, "I'm interested in the Enterprise plan.");
  assert.equal(resolvePlanInquiryType({ name: 'Enterprise' }), 'Enterprise Consultation');
});

test('UX-001 & UX-002: ContactSection, ContactModal, Pricing, PlanDetailPage, and App wire safeguards cleanly', () => {
  const section = readText('src/components/ContactSection.jsx');
  const sectionCss = readText('src/components/ContactSection.css');
  const modal = readText('src/components/ContactModal.jsx');
  const modalCss = readText('src/components/ContactModal.css');
  const pricing = readText('src/components/Pricing.jsx');
  const planDetail = readText('src/pages/PlanDetailPage.jsx');
  const app = readText('src/App.jsx');

  // No native alert(), port 5000, or console.error leaks
  for (const [label, src] of [['ContactSection', section], ['ContactModal', modal]]) {
    assert.doesNotMatch(src, /\balert\s*\(/, `${label} must not use native alert()`);
    assert.doesNotMatch(src, /5000|localhost:5000/i, `${label} must not leak backend port 5000`);
    assert.doesNotMatch(src, /console\.error\(/, `${label} must not log raw errors/PII`);
    assert.match(src, /isConfirmedContactSuccess\(response,\s*data\)/, `${label} must gate lead event on confirmed backend response`);
    assert.match(src, /classifyContactError\(/, `${label} must classify errors safely`);
    assert.match(src, /navigator\.onLine === false/, `${label} must handle offline state explicitly`);
    assert.match(src, /isSubmittingRef\.current \|\| hasSucceededRef\.current/, `${label} must guard against duplicate submissions`);
    assert.match(src, /role="alert" aria-live="assertive"/, `${label} must expose assertive alert banner`);
    assert.match(src, /role="status" aria-live="polite"/, `${label} must expose accessible success status`);
    assert.match(src, /CONTACT_ERROR_MESSAGES\.success/, `${label} must render exact success message`);
    assert.match(src, /aria-invalid=/, `${label} must expose aria-invalid on fields`);
    assert.match(src, /aria-describedby=/, `${label} must wire aria-describedby to field errors`);
    assert.match(src, /buildWhatsAppUrl\(/, `${label} must provide verified WhatsApp fallback`);
    assert.match(src, /mailto:contact@gyanvaniai\.com/, `${label} must provide verified email fallback`);
    assert.match(src, /disabled=\{isSubmitting\}/, `${label} must disable submit button while submitting`);
  }

  // ContactModal keyboard, focus, edit preservation, and stale plan guard
  assert.match(modal, /e\.key === 'Escape'/);
  assert.match(modal, /nameInputRef\.current\?\.focus\(\)/);
  assert.match(modal, /values\.inquiryType \?\? prefillInquiryType/);
  assert.match(modal, /const isPlanContextActive =/);
  assert.match(modal, /INQUIRY_OPTIONS\.map/);

  // Pricing and PlanDetailPage emit consistent inquiryType/planName/billingCycle/source/prefill
  assert.match(pricing, /buildPlanModalDetail\(plan,\s*\{\s*billingCycle:\s*billing,\s*source\s*\}\)/);
  assert.match(pricing, /inquiryType:\s*SAAS_TRIAL_INQUIRY_TYPE/);
  assert.match(pricing, /inquiryType:\s*ENTERPRISE_INQUIRY_TYPE/);
  assert.match(planDetail, /buildPlanModalDetail\(plan,\s*\{/);
  assert.match(planDetail, /inquiryType:\s*SAAS_TRIAL_INQUIRY_TYPE/);

  // App sets and clears all 5 modal prefill props to avoid stale plan state on reopen
  assert.match(app, /setModalPlanName\(e\?\.detail\?\.planName \|\| ''\)/);
  assert.match(app, /setModalBillingCycle\(e\?\.detail\?\.billingCycle \|\| ''\)/);
  assert.match(app, /setModalPlanName\(''\);/);
  assert.match(app, /setModalBillingCycle\(''\);/);
  assert.match(app, /prefillPlanName=\{modalPlanName\}/);
  assert.match(app, /prefillBillingCycle=\{modalBillingCycle\}/);

  // Mobile CSS breakpoints and dark-mode error contrast exist
  assert.match(sectionCss, /\.contact-inline-error/);
  assert.match(sectionCss, /#fca5a5/);
  assert.match(sectionCss, /@media \(max-width: 960px\)/);
  assert.match(sectionCss, /@media \(max-width: 580px\)/);
  assert.match(modalCss, /\.enterprise-inline-error/);
  assert.match(modalCss, /#fca5a5/);
  assert.match(modalCss, /@media \(max-width: 600px\)/);
});

test('Structured lead payload respects consent-gated UTMs and omits stale plan fields', () => {
  const deniedAttr = buildContactAttribution({
    pathname: '/pricing',
    search: '?view=saas&utm_source=linkedin&utm_medium=cpc&token=TEST_SECRET',
    canAttachUtm: false,
  });
  assert.deepEqual(deniedAttr, { source_page: '/pricing' });

  const consentedAttr = buildContactAttribution({
    pathname: '/pricing/starter',
    search: '?utm_source=linkedin&utm_medium=social&utm_campaign=launch&utm_content=card_a&token=TEST_SECRET',
    canAttachUtm: true,
  });
  assert.deepEqual(consentedAttr, {
    source_page: '/pricing/starter',
    utm_source: 'linkedin',
    utm_medium: 'social',
    utm_campaign: 'launch',
    utm_content: 'card_a',
  });

  const planPayload = buildContactLeadPayload({
    name: 'Test Buyer',
    email: 'buyer@example.com',
    subject: '[SaaS Plan / Free Trial] Starter Plan (yearly)',
    message: 'Interested in Starter yearly.',
    source: 'pricing_section_starter',
    inquiryType: 'SaaS Plan / Free Trial',
    planName: 'Starter',
    billingCycle: 'YEARLY',
    consent: true,
    attribution: consentedAttr,
  });
  assert.equal(planPayload.source, 'pricing_section_starter');
  assert.equal(planPayload.lead_source, 'pricing_section_starter');
  assert.equal(planPayload.plan_name, 'Starter');
  assert.equal(planPayload.billing_cycle, 'yearly');
  assert.equal(planPayload.inquiry_type, 'SaaS Plan / Free Trial');
  assert.equal(planPayload.source_page, '/pricing/starter');
  assert.equal(planPayload.utm_source, 'linkedin');
  assert.equal(JSON.stringify(planPayload).includes('TEST_SECRET'), false);

  const nonPlanPayload = buildContactLeadPayload({
    name: 'General User',
    email: 'general@example.com',
    subject: '[General Inquiry] Website Inquiry',
    message: 'Just asking a general question.',
    source: 'header',
    inquiryType: 'General Inquiry',
    consent: true,
    attribution: deniedAttr,
  });
  assert.equal('plan_name' in nonPlanPayload, false);
  assert.equal('billing_cycle' in nonPlanPayload, false);
  assert.equal('utm_source' in nonPlanPayload, false);
});
