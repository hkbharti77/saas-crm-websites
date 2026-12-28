import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  trackEvent,
  trackBookDemo,
  trackWhatsAppClick,
  trackTelegramClick,
  trackContactFormSubmit,
  trackPricingPlanClick,
  trackPricingView,
  trackEmailClick,
  trackLiveDemoModalOpen,
  trackDemoLaunch,
  trackFunnelStage,
  resetAnalyticsDedup,
} from '../src/utils/analytics.js';
import {
  GA4_MEASUREMENT_ID,
  GA4_EVENT_MAPPING,
  PII_BLOCKLIST_KEYS,
  sanitizeEventName,
  sanitizeEventParams,
  sanitizePagePath,
} from '../src/utils/analyticsMap.js';
import {
  trackBlogView,
  trackBlogScroll,
  trackBlogCta,
  trackBlogShare,
  trackBlogSearch,
  resetBlogAnalyticsDedup,
} from '../src/utils/blogAnalytics.js';
import {
  COOKIE_CONSENT_KEY,
  ALL_PREFS,
  ESSENTIAL_PREFS,
} from '../src/utils/privacyConsent.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function readProjectFile(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
}

function buildConsentRecord(preferences = ALL_PREFS, status = 'accepted_all') {
  return JSON.stringify({
    version: '1.0',
    status,
    preferences,
    gpcOverride: false,
    timestamp: Date.now(),
  });
}

function withTestEnv(options, fn) {
  const {
    hostname = 'www.gyanvaniai.com',
    protocol = 'https:',
    pathname = '/pricing',
    search = '',
    hash = '',
    consent = ALL_PREFS,
    gpc = false,
    webdriver = false,
    gtagImpl,
    vaImpl,
    missingGtag = false,
    missingVa = false,
    throwSessionStorage = false,
  } = options;

  const prevWindow = globalThis.window;
  const prevNavDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const prevLocalStorage = globalThis.localStorage;
  const prevSessionStorage = globalThis.sessionStorage;
  const prevNodeEnv = process.env.NODE_ENV;

  const gaCalls = [];
  const vaCalls = [];

  const localStorageMock = createMemoryStorage(
    consent
      ? { [COOKIE_CONSENT_KEY]: buildConsentRecord(consent) }
      : {}
  );

  const sessionStorageMock = throwSessionStorage
    ? {
        getItem() {
          throw new Error('sessionStorage disabled');
        },
        setItem() {
          throw new Error('sessionStorage disabled');
        },
      }
    : createMemoryStorage();

  const gtagFn = missingGtag
    ? undefined
    : gtagImpl ||
      ((command, eventName, params) => {
        gaCalls.push({ command, eventName, params });
      });

  const vaFn = missingVa
    ? undefined
    : vaImpl ||
      ((command, payload) => {
        vaCalls.push({ command, payload });
      });

  const windowMock = {
    location: {
      hostname,
      protocol,
      pathname,
      search,
      hash,
      href: `${protocol}//${hostname}${pathname}${search}${hash}`,
    },
    navigator: {
      globalPrivacyControl: gpc,
      webdriver,
      userAgent: 'Mozilla/5.0 UnitTestBrowser',
    },
    localStorage: localStorageMock,
    sessionStorage: sessionStorageMock,
    vam: 'production',
    ...(gtagFn ? { gtag: gtagFn } : {}),
    ...(vaFn ? { va: vaFn } : {}),
  };

  process.env.NODE_ENV = 'production';
  globalThis.window = windowMock;
  globalThis.localStorage = localStorageMock;
  globalThis.sessionStorage = sessionStorageMock;
  Object.defineProperty(globalThis, 'navigator', {
    value: windowMock.navigator,
    configurable: true,
    writable: true,
  });

  resetAnalyticsDedup();
  resetBlogAnalyticsDedup();

  const cleanup = () => {
    resetAnalyticsDedup();
    resetBlogAnalyticsDedup();
    process.env.NODE_ENV = prevNodeEnv;

    if (prevWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = prevWindow;
    }
    if (prevLocalStorage === undefined) {
      delete globalThis.localStorage;
    } else {
      globalThis.localStorage = prevLocalStorage;
    }
    if (prevSessionStorage === undefined) {
      delete globalThis.sessionStorage;
    } else {
      globalThis.sessionStorage = prevSessionStorage;
    }
    if (prevNavDesc) {
      Object.defineProperty(globalThis, 'navigator', prevNavDesc);
    } else {
      delete globalThis.navigator;
    }
  };

  let result;
  try {
    result = fn({ gaCalls, vaCalls, windowMock, localStorageMock });
  } catch (err) {
    cleanup();
    throw err;
  }

  if (result && typeof result.then === 'function') {
    return result.finally(cleanup);
  }

  cleanup();
  return result;
}

test('centralized GA4 measurement ID and event mapping stay consistent', () => {
  assert.equal(GA4_MEASUREMENT_ID, 'G-RN6FQWDQ6M');
  assert.equal(GA4_EVENT_MAPPING.contact_form_submit.ga4Event, 'generate_lead');
  assert.equal(GA4_EVENT_MAPPING.contact_form_submit.vercelEvent, 'contact_form_submit');
  assert.equal(GA4_EVENT_MAPPING.book_demo_click.ga4Event, 'book_demo_click');
  assert.equal(GA4_EVENT_MAPPING.whatsapp_click.ga4Event, 'whatsapp_click');
  assert.equal(GA4_EVENT_MAPPING.telegram_click.ga4Event, 'telegram_click');
  assert.equal(GA4_EVENT_MAPPING.pricing_plan_click.ga4Event, 'pricing_plan_click');
  assert.equal(GA4_EVENT_MAPPING.pricing_view.ga4Event, 'pricing_view');
  assert.equal(GA4_EVENT_MAPPING.email_click.ga4Event, 'email_click');
  assert.equal(GA4_EVENT_MAPPING.live_demo_modal_open.ga4Event, 'live_demo_modal_open');
  assert.equal(GA4_EVENT_MAPPING.demo_launch_click.ga4Event, 'demo_launch_click');
  for (const outcome of ['book_demo', 'start_trial', 'sign_up', 'purchase']) {
    assert.equal(GA4_EVENT_MAPPING[outcome].externalOnly, true);
  }
});

test('each intended action fires once per provider (GA4 + Vercel Analytics) with mapped parameters', () => {
  withTestEnv({ pathname: '/pricing' }, ({ gaCalls, vaCalls }) => {
    const actions = [
      () => trackBookDemo('hero_primary'),
      () => trackWhatsAppClick('hero'),
      () => trackTelegramClick('footer'),
      () =>
        trackContactFormSubmit({
          form_name: 'contact_modal',
          source: 'hero_primary',
          inquiry_type: 'demo_request',
          service_type: 'whatsapp_automation',
        }),
      () =>
        trackPricingPlanClick('Growth', {
          billing_cycle: 'yearly',
          source: 'pricing_section',
        }),
      () => trackPricingView({ source: 'pricing_page', view_mode: 'saas' }),
      () => trackEmailClick('footer'),
      () => trackLiveDemoModalOpen('header_desktop'),
      () => trackDemoLaunch('pricing_cta_band'),
    ];

    for (const run of actions) {
      assert.equal(run(), true);
    }

    assert.equal(gaCalls.length, 9);
    assert.equal(vaCalls.length, 9);

    assert.deepEqual(
      gaCalls.map((c) => c.eventName),
      [
        'book_demo_click',
        'whatsapp_click',
        'telegram_click',
        'generate_lead',
        'pricing_plan_click',
        'pricing_view',
        'email_click',
        'live_demo_modal_open',
        'demo_launch_click',
      ]
    );
    assert.deepEqual(
      vaCalls.map((c) => c.payload.name),
      [
        'book_demo_click',
        'whatsapp_click',
        'telegram_click',
        'contact_form_submit',
        'pricing_plan_click',
        'pricing_view',
        'email_click',
        'live_demo_modal_open',
        'demo_launch_click',
      ]
    );

    const leadCall = gaCalls[3];
    assert.equal(leadCall.command, 'event');
    assert.deepEqual(leadCall.params, {
      contact_method: 'form',
      form_name: 'contact_modal',
      source: 'hero_primary',
      inquiry_type: 'demo_request',
      service_type: 'whatsapp_automation',
      page_path: '/pricing',
      page_location: 'https://www.gyanvaniai.com/pricing',
    });

    const launchCall = gaCalls[8];
    assert.deepEqual(launchCall.params, {
      source: 'pricing_cta_band',
      contact_method: 'external_demo_portal',
      destination: 'connect.gyanvaniai.com',
      page_path: '/pricing',
      page_location: 'https://www.gyanvaniai.com/pricing',
    });
  });
});

test('externalOnly outcomes never fire on marketing site without explicit verifiedOutcome flag', () => {
  withTestEnv({}, ({ gaCalls, vaCalls }) => {
    assert.equal(trackDemoLaunch('hero_trust_bar'), true);
    assert.equal(trackEvent('book_demo', { source: 'test' }), false);
    assert.equal(trackEvent('start_trial', { source: 'test' }), false);
    assert.equal(trackEvent('sign_up', { source: 'test' }), false);
    assert.equal(trackEvent('purchase', { source: 'test' }), false);

    assert.equal(gaCalls.length, 1);
    assert.equal(vaCalls.length, 1);
    assert.equal(gaCalls[0].eventName, 'demo_launch_click');

    assert.equal(trackEvent('sign_up', { source: 'verified_callback' }, { verifiedOutcome: true }), true);
    assert.equal(gaCalls.length, 2);
    assert.equal(gaCalls[1].eventName, 'sign_up');
  });
});

test('blog analytics tracks CTA positions, share without GA4 duplicate, and skips drafts', () => {
  withTestEnv({ pathname: '/blog/ai-crm' }, ({ gaCalls, vaCalls }) => {
    const draft = { id: 'draft-1', status: 'draft', category: 'Engineering' };
    const post = { id: 'ai-crm-2026', status: 'published', category: 'AI CRM' };

    trackBlogView(draft);
    trackBlogCta(draft, 'book_demo', 'inline');
    assert.equal(gaCalls.length, 0);
    assert.equal(vaCalls.length, 0);

    trackBlogView(post);
    trackBlogView(post); // session dedup
    trackBlogScroll(post, 50);
    trackBlogCta(post, 'book_demo', 'inline');
    trackBlogShare(post, 'linkedin');
    trackBlogSearch('whatsapp jane@acme.com automation', 4);

    assert.deepEqual(
      gaCalls.map((c) => c.eventName),
      ['blog_post_view', 'blog_scroll', 'blog_cta_click', 'blog_share', 'blog_search']
    );
    assert.equal(vaCalls.length, 1);
    assert.equal(vaCalls[0].payload.name, 'blog_share');

    assert.deepEqual(gaCalls[2].params, {
      blog_id: 'ai-crm-2026',
      cta_name: 'book_demo',
      cta_position: 'inline',
    });
    assert.deepEqual(gaCalls[4].params, {
      search_performed: true,
      search_length: 'whatsapp jane@acme.com automation'.length,
      results_count: 4,
    });
    assert.equal(Object.prototype.hasOwnProperty.call(gaCalls[4].params, 'search_term'), false);
  });
});

test('overlapping and duplicate submissions are deduplicated across helpers', () => {
  withTestEnv({}, ({ gaCalls, vaCalls }) => {
    assert.equal(trackBookDemo('hero'), true);
    assert.equal(trackBookDemo('hero'), false);
    assert.equal(trackBookDemo('footer'), true); // distinct source allowed

    assert.equal(
      trackContactFormSubmit({ form_name: 'contact_modal', source: 'hero', inquiry_type: 'demo_request' }),
      true
    );
    assert.equal(
      trackContactFormSubmit({ form_name: 'contact_modal', source: 'hero', inquiry_type: 'demo_request' }),
      false
    );

    assert.equal(trackLiveDemoModalOpen('header_desktop'), true);
    assert.equal(trackLiveDemoModalOpen('header_desktop'), false);

    assert.equal(gaCalls.length, 4);
    assert.equal(vaCalls.length, 4);
  });
});

test('lead form submission gating never emits generate_lead on failure or double submit', async () => {
  // Mirrors the exact guard and backend-verification flow enforced by ContactModal.jsx and ContactSection.jsx
  async function runFormSubmitFlow({ fetchFn, validInput = true, consentGiven = true, state }) {
    if (state.isSubmitting || state.hasSucceeded || state.isSuccess) return 'blocked_duplicate';
    if (!consentGiven || !validInput) return 'validation_failed';
    state.isSubmitting = true;
    try {
      const response = await fetchFn();
      const data = await response.json().catch(() => null);
      if (response.ok && data && data.success !== false && !data.error) {
        state.hasSucceeded = true;
        state.isSuccess = true;
        trackContactFormSubmit({
          form_name: 'contact_modal',
          source: 'hero_primary',
          inquiry_type: 'demo_request',
        });
        return 'confirmed';
      }
      return 'backend_rejected';
    } catch {
      return 'network_error';
    } finally {
      state.isSubmitting = false;
    }
  }

  await withTestEnv({}, async ({ gaCalls, vaCalls }) => {
    const scenarios = [
      { label: 'invalid_form', validInput: false, fetchFn: async () => { throw new Error('must not fetch'); } },
      { label: 'no_dpdp_consent', consentGiven: false, fetchFn: async () => { throw new Error('must not fetch'); } },
      { label: 'http_500', fetchFn: async () => ({ ok: false, status: 500, json: async () => ({ error: 'Server error' }) }) },
      { label: 'ok_success_false', fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ success: false }) }) },
      { label: 'ok_with_error', fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ error: 'Validation rejected' }) }) },
      { label: 'ok_null_json', fetchFn: async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('empty'); } }) },
      { label: 'network_reject', fetchFn: async () => { throw new Error('ECONNREFUSED'); } },
    ];

    for (const s of scenarios) {
      const state = { isSubmitting: false, hasSucceeded: false, isSuccess: false };
      await runFormSubmitFlow({
        fetchFn: s.fetchFn,
        validInput: s.validInput ?? true,
        consentGiven: s.consentGiven ?? true,
        state,
      });
    }
    assert.equal(gaCalls.length, 0, 'failed/invalid submissions must never fire generate_lead');
    assert.equal(vaCalls.length, 0);

    // Concurrent double submission: only first succeeds and tracks once
    const sharedState = { isSubmitting: false, hasSucceeded: false, isSuccess: false };
    let fetchCount = 0;
    const delayedSuccess = () =>
      new Promise((resolve) => {
        fetchCount += 1;
        setTimeout(() => resolve({ ok: true, status: 200, json: async () => ({ success: true, id: 'lead_1' }) }), 10);
      });

    const [r1, r2] = await Promise.all([
      runFormSubmitFlow({ fetchFn: delayedSuccess, state: sharedState }),
      runFormSubmitFlow({ fetchFn: delayedSuccess, state: sharedState }),
    ]);
    const r3 = await runFormSubmitFlow({ fetchFn: delayedSuccess, state: sharedState });

    assert.equal(r1, 'confirmed');
    assert.equal(r2, 'blocked_duplicate');
    assert.equal(r3, 'blocked_duplicate');
    assert.equal(fetchCount, 1);
    assert.equal(gaCalls.length, 1);
    assert.equal(vaCalls.length, 1);
    assert.equal(gaCalls[0].eventName, 'generate_lead');
  });
});

test('consent denial, consent revocation, and GPC suppress all conversion tracking', () => {
  // 1. Fresh visitor with no consent stored
  withTestEnv({ consent: null }, ({ gaCalls, vaCalls }) => {
    assert.equal(trackBookDemo('hero'), false);
    assert.equal(trackContactFormSubmit({ form_name: 'contact_modal' }), false);
    assert.equal(gaCalls.length, 0);
    assert.equal(vaCalls.length, 0);
  });

  // 2. Rejected optional analytics
  withTestEnv({ consent: { ...ALL_PREFS, analytics: false } }, ({ gaCalls, vaCalls }) => {
    assert.equal(trackWhatsAppClick('hero'), false);
    assert.equal(trackPricingPlanClick('Starter'), false);
    assert.equal(gaCalls.length, 0);
    assert.equal(vaCalls.length, 0);
  });

  // 3. Active GPC overrides stored consent
  withTestEnv({ consent: ALL_PREFS, gpc: true }, ({ gaCalls, vaCalls }) => {
    assert.equal(trackBookDemo('header'), false);
    assert.equal(trackDemoLaunch('pricing_cta_band'), false);
    assert.equal(gaCalls.length, 0);
    assert.equal(vaCalls.length, 0);
  });

  // 4. Mid-session revocation halts subsequent dispatches
  withTestEnv({ consent: ALL_PREFS }, ({ gaCalls, vaCalls, localStorageMock }) => {
    assert.equal(trackBookDemo('hero'), true);
    assert.equal(gaCalls.length, 1);
    assert.equal(vaCalls.length, 1);

    localStorageMock.setItem(COOKIE_CONSENT_KEY, buildConsentRecord(ESSENTIAL_PREFS, 'rejected'));
    assert.equal(trackWhatsAppClick('footer'), false);
    assert.equal(trackContactFormSubmit({ form_name: 'contact_section' }), false);
    assert.equal(gaCalls.length, 1);
    assert.equal(vaCalls.length, 1);
  });
});

test('non-production hosts, preview deployments, HTTP, and webdriver suppress tracking', () => {
  const blockedHosts = [
    { hostname: 'localhost', protocol: 'http:' },
    { hostname: '127.0.0.1', protocol: 'http:' },
    { hostname: '::1', protocol: 'http:' },
    { hostname: 'gyanvaniai-git-feat.vercel.app', protocol: 'https:' },
    { hostname: 'staging.gyanvaniai.com', protocol: 'https:' },
    { hostname: 'gyanvaniai.com', protocol: 'https:' },
    { hostname: 'www.gyanvaniai.com', protocol: 'http:' },
    { hostname: 'www.gyanvaniai.com', protocol: 'https:', webdriver: true },
  ];

  for (const hostCfg of blockedHosts) {
    withTestEnv({ ...hostCfg, consent: ALL_PREFS }, ({ gaCalls, vaCalls }) => {
      assert.equal(trackBookDemo('hero'), false, `expected blocked on ${hostCfg.protocol}//${hostCfg.hostname}`);
      assert.equal(trackContactFormSubmit({ form_name: 'contact_modal' }), false);
      assert.equal(gaCalls.length, 0);
      assert.equal(vaCalls.length, 0);
    });
  }
});

test('missing or throwing analytics SDKs never throw and remain fault-isolated', () => {
  // Missing gtag: Vercel still dispatches
  withTestEnv({ missingGtag: true }, ({ vaCalls }) => {
    assert.equal(trackWhatsAppClick('hero'), true);
    assert.equal(vaCalls.length, 1);
  });

  // Missing va: GA4 still dispatches
  withTestEnv({ missingVa: true }, ({ gaCalls }) => {
    assert.equal(trackEmailClick('footer'), true);
    assert.equal(gaCalls.length, 1);
  });

  // Both missing: @vercel/analytics queues without throwing and window.gtag is safely skipped
  withTestEnv({ missingGtag: true, missingVa: true }, () => {
    assert.doesNotThrow(() => trackBookDemo('hero'));
    assert.doesNotThrow(() => trackDemoLaunch('footer'));
  });

  // Both SDKs throwing: UI never interrupted and skipVercel returns false when GA4 throws
  withTestEnv(
    {
      gtagImpl: () => {
        throw new Error('gtag crashed');
      },
      vaImpl: () => {
        throw new Error('va crashed');
      },
    },
    () => {
      assert.doesNotThrow(() => trackBookDemo('hero'));
      assert.doesNotThrow(() => trackDemoLaunch('footer'));
      assert.equal(trackEvent('book_demo_click', { source: 'direct' }, { skipVercel: true }), false);
    }
  );

  // Throwing gtag: Vercel still receives event
  withTestEnv(
    {
      gtagImpl: () => {
        throw new Error('gtag crashed');
      },
    },
    ({ vaCalls }) => {
      assert.equal(trackBookDemo('hero'), true);
      assert.equal(vaCalls.length, 1);
    }
  );

  // Throwing va and throwing sessionStorage: GA4 still receives event
  withTestEnv(
    {
      throwSessionStorage: true,
      vaImpl: () => {
        throw new Error('va crashed');
      },
    },
    ({ gaCalls }) => {
      assert.equal(trackFunnelStage('demo_request', { source: 'hero' }), true);
      assert.equal(gaCalls.length, 1);
    }
  );
});

test('strict PII sanitization strips blocked keys, credentials, emails, phones, and query strings', () => {
  assert.equal(sanitizeEventName('Book Demo Click!'), 'book_demo_click');
  assert.equal(
    sanitizePagePath('/auth-token/abc123/user@acme.com/dashboard?token=xyz&email=a@b.com'),
    '/[redacted_sensitive]/abc123/[redacted_email]/dashboard'
  );

  const sanitized = sanitizeEventParams({
    name: 'Jane Doe',
    full_name: 'Jane Doe',
    email: 'jane@acme.com',
    phone: '+919876543210',
    message: 'Please call me back',
    token: 'secret_abc123',
    password: 'hunter2',
    full_url: 'https://www.gyanvaniai.com/?email=jane@acme.com',
    ip_address: '10.0.0.1',
    company: 'Acme Corp',
    source: 'Lead jane@acme.com call 9876543210',
    destination: 'https://connect.gyanvaniai.com/signup?token=secret123&email=jane@acme.com',
    planName: 'Growth',
    billingCycle: 'yearly',
    inquiry_type: 'demo_request',
    unlisted_custom_key: 'dropped',
  });

  for (const blockedKey of PII_BLOCKLIST_KEYS) {
    assert.equal(Object.prototype.hasOwnProperty.call(sanitized, blockedKey), false);
  }
  assert.equal(Object.prototype.hasOwnProperty.call(sanitized, 'unlisted_custom_key'), false);
  assert.equal(sanitized.plan_name, 'Growth');
  assert.equal(sanitized.billing_cycle, 'yearly');
  assert.equal(sanitized.destination, 'connect.gyanvaniai.com');
  assert.equal(sanitized.source.includes('jane@acme.com'), false);
  assert.equal(sanitized.source.includes('9876543210'), false);

  withTestEnv(
    { pathname: '/pricing?utm_token=secret&email=test@example.com' },
    ({ gaCalls, vaCalls }) => {
      trackContactFormSubmit({
        form_name: 'contact_modal',
        source: 'hero test@example.com',
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+919999988888',
        message: 'Raw secret message',
        token: 'Bearer xyz123',
        inquiry_type: 'enterprise_demo',
      });

      const serialized = JSON.stringify({ ga: gaCalls, va: vaCalls });
      assert.equal(serialized.includes('John Doe'), false);
      assert.equal(serialized.includes('john@example.com'), false);
      assert.equal(serialized.includes('9999988888'), false);
      assert.equal(serialized.includes('Raw secret message'), false);
      assert.equal(serialized.includes('Bearer xyz123'), false);
      assert.equal(serialized.includes('utm_token'), false);
    }
  );
});

test('source components preserve required conversion triggers, lead guards, and single GA4 script', () => {
  const indexHtml = readProjectFile('index.html');
  assert.equal(indexHtml.includes("var GA_ID = 'G-RN6FQWDQ6M'"), true);
  assert.equal(indexHtml.includes('googletagmanager.com/gtm.js'), false);
  assert.equal(indexHtml.match(/googletagmanager\.com\/gtag\/js/g)?.length, 1);

  const hero = readProjectFile('src/components/Hero.jsx');
  assert.match(hero, /id="btn-hero-whatsapp"/);
  assert.match(hero, /trackWhatsAppClick\('hero'\)/);

  const demoModal = readProjectFile('src/components/DemoModal.jsx');
  assert.match(demoModal, /wasOpenRef/);
  assert.match(demoModal, /trackLiveDemoModalOpen\(source\)/);
  assert.match(demoModal, /href="https:\/\/connect\.gyanvaniai\.com\/"/);
  assert.match(demoModal, /trackDemoLaunch\(source\)/);
  assert.equal(demoModal.includes('start_trial'), false);
  assert.equal(demoModal.includes('sign_up'), false);

  const contactErrors = readProjectFile('src/utils/contactErrors.js');
  assert.match(contactErrors, /response\.ok\s*&&\s*data\s*&&\s*data\.success\s*!==\s*false\s*&&\s*!data\.error/);

  for (const formPath of ['src/components/ContactModal.jsx', 'src/components/ContactSection.jsx']) {
    const src = readProjectFile(formPath);
    assert.match(src, /isSubmittingRef\.current\s*\|\|\s*hasSucceededRef\.current\s*\|\|\s*isSuccess/);
    assert.match(src, /isConfirmedContactSuccess\(response,\s*data\)/);
    assert.match(src, /hasSucceededRef\.current\s*=\s*true/);
    assert.match(src, /trackContactFormSubmit\(/);
  }

  const tgRedirect = readProjectFile('src/pages/TelegramBotRedirect.jsx');
  assert.match(tgRedirect, /useRef\(false\)/);
  assert.match(tgRedirect, /trackTelegramClick\('route_redirect'\)/);
});
