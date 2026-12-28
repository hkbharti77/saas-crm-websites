import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ShieldCheck,
  Cookie,
  SlidersHorizontal,
  Check,
  Lock,
  Sparkles,
  BarChart3,
  Eye,
  Megaphone,
  ChevronDown,
  X,
  RotateCcw,
} from 'lucide-react';
import { getVisitorGeo } from '../utils/geoDetection';
import { BACKEND_URL } from '../config/apiConfig';
import { MOTION_EASE } from '../lib/motion.config';
import {
  COOKIE_CONSENT_KEY,
  ESSENTIAL_PREFS,
  ALL_PREFS,
  BALANCED_PREFS,
  hasAnyOptionalConsent,
  isGpcActive,
  resolveEffectiveConsent,
} from '../utils/privacyConsent.js';
import './CookieConsentBanner.css';

const COOKIE_CATEGORIES = [
  {
    key: 'necessary',
    label: 'Strictly Necessary',
    shortLabel: 'Essential',
    summary: 'Site security, login sessions, and live support chat',
    description:
      'Keeps the website working safely and powers our live support chat. These cannot be turned off.',
    alwaysOn: true,
    legalBasis: 'Legitimate Interest — GDPR Art.6(1)(f)',
    retention: 'Session / 24h (chat saved until cleared)',
    icon: Lock,
    examples: [
      { name: 'gyanvani_session', purpose: 'Keeps your session active and secure', duration: '24h', provider: '1st Party' },
      {
        name: 'Support Chat Widget',
        purpose: 'Saves your chat history so messages stay after reload',
        duration: 'Until cleared',
        provider: '1st Party',
      },
    ],
  },
  {
    key: 'functional',
    label: 'Functional',
    shortLabel: 'Functional',
    summary: 'Remembers your theme, language, and form settings',
    description:
      'Saves choices like dark/light mode, language, and form details. (Live support chat stays on under Strictly Necessary.)',
    alwaysOn: false,
    legalBasis: 'Consent — GDPR Art.6(1)(a) / DPDP Act 2023 §6',
    retention: '30 days',
    icon: Sparkles,
    examples: [{ name: 'gyanvani_prefs', purpose: 'Remembers your theme and display settings', duration: '30d', provider: '1st Party' }],
  },
  {
    key: 'analytics',
    label: 'Analytics & Performance',
    shortLabel: 'Analytics',
    summary: 'Shows which pages work best and helps fix errors',
    description: 'Helps us understand which pages visitors use and how fast the site loads so we can improve it.',
    alwaysOn: false,
    legalBasis: 'Consent — GDPR Art.6(1)(a) / CCPA §1798.120',
    retention: '90 days',
    icon: BarChart3,
    examples: [
      { name: '_ga', purpose: 'Counts visits and page views', duration: '2yr', provider: 'Google' },
      { name: '_gid', purpose: 'Tracks activity during your current visit', duration: '24h', provider: 'Google' },
    ],
  },
  {
    key: 'sessionReplay',
    label: 'Session Replay & Heatmaps',
    shortLabel: 'Session Replay',
    summary: 'Shows clicks and scrolling to help improve design',
    description:
      'Records anonymous clicks and scrolling with Microsoft Clarity so we can find and fix confusing parts of the site.',
    alwaysOn: false,
    legalBasis: 'Consent — GDPR Art.6(1)(a) & ePrivacy Art.5(3) / DPDP Act 2023 §6',
    retention: '30 days',
    icon: Eye,
    examples: [
      { name: '_clck', purpose: 'Identifies repeat visits anonymously', duration: '1yr', provider: 'Microsoft' },
      { name: '_clsk', purpose: 'Groups actions from a single visit', duration: '24h', provider: 'Microsoft' },
    ],
  },
  {
    key: 'marketing',
    label: 'Marketing & Personalisation',
    shortLabel: 'Marketing',
    summary: 'Measures ads and campaign results',
    description: 'Helps us see if our ads work and show more relevant offers. May share data with ad partners.',
    alwaysOn: false,
    legalBasis: 'Consent — GDPR Art.6(1)(a) / DPDP Act 2023 §6',
    retention: '365 days',
    icon: Megaphone,
    examples: [
      { name: '_fbp', purpose: 'Tracks ad performance', duration: '90d', provider: 'Meta' },
      { name: 'fr', purpose: 'Shows more relevant ads', duration: '90d', provider: 'Meta' },
    ],
  },
];

const CONSENT_PRESETS = [
  { id: 'strict', label: 'Essential Only', count: '1/5', prefs: ESSENTIAL_PREFS },
  { id: 'balanced', label: 'Balanced', count: '3/5', prefs: BALANCED_PREFS },
  { id: 'full', label: 'Full Experience', count: '5/5', prefs: ALL_PREFS },
];

const prefsMatch = (a, b) =>
  COOKIE_CATEGORIES.every((cat) => Boolean(a[cat.key]) === Boolean(b[cat.key]));

const CookieConsentBanner = () => {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [hasInlineEdits, setHasInlineEdits] = useState(false);
  const [inspectedCatKey, setInspectedCatKey] = useState(null);
  const [showFloating, setShowFloating] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const isTest = window.location.search.includes('show_cookies=1') || window.location.hash.includes('cookie-consent');
        if (isTest) return false;
        return Boolean(localStorage.getItem(COOKIE_CONSENT_KEY));
      }
    } catch {
      /* ignore */
    }
    return false;
  });
  const [gpcActive] = useState(() => (typeof window !== 'undefined' ? isGpcActive() : false));
  const [expandedCat, setExpandedCat] = useState(null);
  const [preferences, setPreferences] = useState(() => {
    if (typeof window === 'undefined') return { ...ESSENTIAL_PREFS };
    return resolveEffectiveConsent().preferences;
  });

  useEffect(() => {
    let timer;
    const isTest =
      typeof window !== 'undefined' &&
      (window.location.search.includes('show_cookies=1') || window.location.hash.includes('cookie-consent'));
    try {
      const saved = localStorage.getItem(COOKIE_CONSENT_KEY);
      if (!saved || isTest) {
        timer = setTimeout(() => setVisible(true), isTest ? 250 : 900);
      }
    } catch {
      timer = setTimeout(() => setVisible(true), 900);
    }
    const handleOpen = () => {
      setPreferences(resolveEffectiveConsent().preferences);
      setHasInlineEdits(false);
      setInspectedCatKey(null);
      setVisible(true);
      setShowFloating(false);
    };
    window.addEventListener('open-cookie-banner', handleOpen);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('open-cookie-banner', handleOpen);
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const isBannerOpen = Boolean(visible || showPreferences);
    document.body.classList.toggle('has-cookie-banner-open', isBannerOpen);
    window.dispatchEvent(
      new CustomEvent('cookie-consent-ui-state', { detail: { open: isBannerOpen } })
    );
    return () => {
      document.body.classList.remove('has-cookie-banner-open');
    };
  }, [visible, showPreferences]);

  useEffect(() => {
    if (!showPreferences || typeof window === 'undefined') return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setShowPreferences(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showPreferences]);

  const saveConsent = useCallback(async (status, customPrefs = null) => {
    const finalPrefs = customPrefs
      ? { ...ESSENTIAL_PREFS, ...customPrefs, necessary: true }
      : {
          necessary: true,
          functional: status === 'all',
          analytics: status === 'all',
          sessionReplay: status === 'all',
          marketing: status === 'all',
        };
    const currentGpc = isGpcActive();
    const gpcOverride = Boolean(currentGpc && hasAnyOptionalConsent(finalPrefs));
    setPreferences(finalPrefs);
    setHasInlineEdits(false);
    try {
      localStorage.setItem(
        COOKIE_CONSENT_KEY,
        JSON.stringify({
          status,
          preferences: finalPrefs,
          gpcActiveAtSave: currentGpc,
          gpcOverride,
          timestamp: new Date().toISOString(),
          version: '2.1',
        })
      );
      window.dispatchEvent(
        new CustomEvent('cookie-consent-updated', {
          detail: { preferences: finalPrefs, status, gpcActive: currentGpc, gpcOverride },
        })
      );
    } catch {
      /* ignore */
    }
    setVisible(false);
    setShowPreferences(false);
    setShowFloating(true);

    let geo = { city: null, region: null, country: null, countryCode: null };
    try {
      if (finalPrefs.analytics || status === 'all') {
        const geoData = await getVisitorGeo();
        if (geoData) {
          geo = {
            city: geoData.city || null,
            region: geoData.region || null,
            country: geoData.countryName || geoData.country || null,
            countryCode: geoData.country || null,
          };
        }
      }
    } catch {
      /* ignore */
    }

    const payload = {
      status,
      preferences: finalPrefs,
      channel: 'crm',
      source: 'crm_cookie_banner',
      userAgent: navigator.userAgent,
      language: navigator.language || null,
      referrer: document.referrer || null,
      pageUrl: window.location.href,
      consentVersion: '2.0',
      ...geo,
    };

    if (!BACKEND_URL) return;
    try {
      await fetch(BACKEND_URL + '/api/public/cookie-consent/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      // Non-blocking error handling
    }
  }, []);

  const handleAcceptAll = () => saveConsent('all');
  const handleEssentialOnly = () => saveConsent('essential', ESSENTIAL_PREFS);
  const handleRejectAll = () => saveConsent('rejected', ESSENTIAL_PREFS);
  const handleSavePrefs = () => {
    if (prefsMatch(preferences, ALL_PREFS)) {
      saveConsent('all', ALL_PREFS);
      return;
    }
    if (prefsMatch(preferences, ESSENTIAL_PREFS)) {
      saveConsent('essential', ESSENTIAL_PREFS);
      return;
    }
    saveConsent('custom', preferences);
  };

  const togglePref = (key) => {
    if (key === 'necessary') {
      setInspectedCatKey('necessary');
      return;
    }
    setPreferences((prev) => ({ ...prev, [key]: !prev[key] }));
    setHasInlineEdits(true);
    setInspectedCatKey(key);
  };

  const applyPreset = (preset) => {
    setPreferences({ ...preset.prefs });
    setHasInlineEdits(true);
  };

  const acceptedCount = COOKIE_CATEGORIES.filter((cat) => Boolean(preferences[cat.key])).length;
  const statusSummary =
    acceptedCount === COOKIE_CATEGORIES.length
      ? `${acceptedCount}/${COOKIE_CATEGORIES.length} All Active`
      : acceptedCount === 1
        ? `1/${COOKIE_CATEGORIES.length} Essential Only`
        : `${acceptedCount}/${COOKIE_CATEGORIES.length} Custom`;

  const inspectedCategory = inspectedCatKey
    ? COOKIE_CATEGORIES.find((cat) => cat.key === inspectedCatKey) || null
    : null;

  const activePresetId = CONSENT_PRESETS.find((preset) => prefsMatch(preferences, preset.prefs))?.id || null;

  const bannerMotion = prefersReducedMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.1 } }
    : {
        initial: { opacity: 0, y: 24, scale: 0.98 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 18, scale: 0.98 },
        transition: { duration: 0.28, ease: MOTION_EASE.enter },
      };

  const modalMotion = prefersReducedMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.1 } }
    : {
        initial: { opacity: 0, y: 18, scale: 0.97 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 14, scale: 0.98 },
        transition: { duration: 0.24, ease: MOTION_EASE.enter },
      };

  return (
    <>
      <AnimatePresence>
        {visible && !showPreferences && (
          <motion.div
            key="cookie-banner"
            className="cookie-consent-banner"
            role="dialog"
            aria-modal="false"
            aria-label="Privacy and Cookie Controls"
            {...bannerMotion}
          >
            <div className="cookie-banner-accent" aria-hidden="true" />
            <div className="cookie-consent-container">
              <div className="cookie-banner-header">
                <div className="cookie-title-row">
                  <span className="cookie-icon-badge" aria-hidden="true">
                    <ShieldCheck size={18} strokeWidth={2.2} />
                  </span>
                  <div className="cookie-title-stack">
                    <h3 className="cookie-heading">Your privacy choices</h3>
                    <span className="cookie-compliance-meta" aria-label="Compliance frameworks">
                      {gpcActive ? 'GDPR · DPDP 2023 · CCPA · GPC ACTIVE' : 'GDPR · DPDP 2023 · CCPA'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className={`cookie-status-pill ${acceptedCount > 1 ? 'cookie-status-pill-active' : ''}`}
                  onClick={() => setShowPreferences(true)}
                  aria-label={`Currently ${statusSummary}. Open detailed cookie studio`}
                >
                  <span className="cookie-status-dot" aria-hidden="true" />
                  <span>{statusSummary}</span>
                </button>
              </div>

              <p className="cookie-description">
                Toggle optional categories directly below or pick a quick privacy option. Non-essential tracking remains off unless enabled.{' '}
                <Link to="/privacy" className="cookie-privacy-link">
                  Privacy Policy
                </Link>
                {' · '}
                <Link to="/privacy#cookie-consent-data" className="cookie-privacy-link">
                  Cookie Audit
                </Link>
              </p>

              <div className="cookie-quick-toggles" role="group" aria-label="Interactive cookie category toggles">
                {COOKIE_CATEGORIES.map((cat) => {
                  const IconComponent = cat.icon;
                  const isEnabled = Boolean(preferences[cat.key]);
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      className={`cookie-chip ${isEnabled ? 'cookie-chip-active' : ''} ${cat.alwaysOn ? 'cookie-chip-locked' : ''}`}
                      aria-pressed={isEnabled}
                      onClick={() => togglePref(cat.key)}
                      onMouseEnter={() => setInspectedCatKey(cat.key)}
                      onFocus={() => setInspectedCatKey(cat.key)}
                      title={cat.alwaysOn ? `${cat.label}: Always required` : `Toggle ${cat.label}`}
                    >
                      <span className="cookie-chip-icon" aria-hidden="true">
                        <IconComponent size={14} strokeWidth={2.1} />
                      </span>
                      <span className="cookie-chip-label">{cat.shortLabel}</span>
                      <span className="cookie-chip-state" aria-hidden="true">
                        {cat.alwaysOn ? <Lock size={12} /> : isEnabled ? <Check size={12} strokeWidth={2.6} /> : <span className="cookie-chip-dot" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="cookie-live-hint" aria-live="polite">
                {inspectedCategory ? (
                  <>
                    <strong className="cookie-hint-title">{inspectedCategory.label}:</strong>{' '}
                    <span>{inspectedCategory.summary}</span>{' '}
                    <span className="cookie-hint-meta">
                      ({inspectedCategory.retention} ·{' '}
                      {inspectedCategory.alwaysOn ? 'Required' : preferences[inspectedCategory.key] ? 'Enabled' : 'Blocked'})
                    </span>
                  </>
                ) : gpcActive ? (
                  <span>Global Privacy Control (GPC) signal detected — optional tracking categories are blocked by default.</span>
                ) : (
                  <span>Click any pill above to allow or block tracking categories live before saving.</span>
                )}
              </div>

              <div className="cookie-actions-row">
                <button type="button" className="cookie-btn cookie-btn-reject" onClick={handleRejectAll}>
                  Reject All
                </button>

                {hasInlineEdits ? (
                  <div className="cookie-custom-actions">
                    <button
                      type="button"
                      className="cookie-btn cookie-btn-customize cookie-btn-details-icon"
                      onClick={() => setShowPreferences(true)}
                      aria-label="Inspect full cookie table and legal details"
                      title="Inspect full cookie audit details"
                    >
                      <SlidersHorizontal size={15} />
                      <span>Details</span>
                    </button>
                    <button type="button" className="cookie-btn cookie-btn-save" onClick={handleSavePrefs}>
                      Save ({acceptedCount}/5)
                    </button>
                  </div>
                ) : (
                  <button type="button" className="cookie-btn cookie-btn-customize" onClick={() => setShowPreferences(true)}>
                    <SlidersHorizontal size={15} />
                    <span>Customize</span>
                  </button>
                )}

                <button type="button" className="cookie-btn cookie-btn-primary" onClick={handleAcceptAll}>
                  <Check size={15} strokeWidth={2.4} />
                  <span>Accept All</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showFloating && !visible && !showPreferences && (
          <motion.button
            key="cookie-floating-pill"
            type="button"
            className="cookie-floating-pill"
            onClick={() => {
              setHasInlineEdits(false);
              setInspectedCatKey(null);
              setVisible(true);
              setShowFloating(false);
            }}
            aria-label="Manage cookie preferences"
            title="Manage cookie preferences"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.2 }}
          >
            <Cookie size={18} strokeWidth={2.1} aria-hidden="true" />
            <span className="cookie-floating-label">Privacy</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPreferences && (
          <motion.div
            key="cookie-modal-overlay"
            className="cookie-modal-overlay"
            role="presentation"
            onClick={() => setShowPreferences(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.08 : 0.2 }}
          >
            <motion.div
              className="cookie-modal-card"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Cookie Preferences Studio"
              {...modalMotion}
            >
              <div className="cookie-modal-header">
                <div className="cookie-title-row">
                  <span className="cookie-icon-badge" aria-hidden="true">
                    <SlidersHorizontal size={18} strokeWidth={2.2} />
                  </span>
                  <div className="cookie-title-stack">
                    <h3 className="cookie-modal-title">Cookie &amp; Privacy Studio</h3>
                    <span className="cookie-compliance-meta">
                      {gpcActive
                        ? 'GDPR Art.6 & 7 · DPDP Act 2023 §6 · CCPA §1798.120 · GPC ACTIVE'
                        : 'GDPR Art.6 & 7 · DPDP Act 2023 §6 · CCPA §1798.120'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="cookie-modal-close"
                  onClick={() => setShowPreferences(false)}
                  aria-label="Close cookie studio"
                >
                  <X size={18} strokeWidth={2.2} />
                </button>
              </div>

              <div className="cookie-preset-bar" role="group" aria-label="Quick privacy presets">
                <span className="cookie-preset-caption">Quick preset:</span>
                <div className="cookie-preset-pills">
                  {CONSENT_PRESETS.map((preset) => {
                    const isActive = activePresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        className={`cookie-preset-btn ${isActive ? 'cookie-preset-btn-active' : ''}`}
                        aria-pressed={isActive}
                        onClick={() => applyPreset(preset)}
                      >
                        <span>{preset.label}</span>
                        <span className="cookie-preset-count">{preset.count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="cookie-modal-intro">
                Customise individual telemetry and storage categories below. Your selection takes effect immediately and is recorded for audit compliance.
              </p>

              <div className="cookie-pref-list">
                {COOKIE_CATEGORIES.map((cat) => {
                  const IconComponent = cat.icon;
                  const isEnabled = Boolean(preferences[cat.key]);
                  const isExpanded = expandedCat === cat.key;
                  return (
                    <div
                      key={cat.key}
                      className={`cookie-pref-item ${isEnabled ? 'cookie-pref-item-active' : ''}`}
                    >
                      <div className="cookie-pref-main">
                        <div className="cookie-pref-text">
                          <button
                            type="button"
                            className="cookie-pref-expand-btn"
                            aria-expanded={isExpanded}
                            onClick={() => setExpandedCat(isExpanded ? null : cat.key)}
                          >
                            <span className={`cookie-cat-icon ${isEnabled ? 'cookie-cat-icon-active' : ''}`} aria-hidden="true">
                              <IconComponent size={15} strokeWidth={2.1} />
                            </span>
                            <h4>{cat.label}</h4>
                            <span className="cookie-cat-count">
                              {cat.examples.length}{' '}
                              {cat.key === 'necessary'
                                ? 'items'
                                : cat.examples.length === 1
                                  ? 'cookie'
                                  : 'cookies'}
                            </span>
                            <ChevronDown
                              size={15}
                              className={`cookie-expand-chevron ${isExpanded ? 'cookie-expand-chevron-open' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                          <p>{cat.description}</p>
                          <span className="cookie-legal-basis">
                            {cat.legalBasis} · Retention: {cat.retention}
                          </span>
                        </div>
                        {cat.alwaysOn ? (
                          <div className="cookie-switch-badge">
                            <Lock size={12} aria-hidden="true" />
                            <span>Always Active</span>
                          </div>
                        ) : (
                          <label className="cookie-switch" aria-label={`Toggle ${cat.label}`}>
                            <input type="checkbox" checked={isEnabled} onChange={() => togglePref(cat.key)} />
                            <span className="cookie-switch-slider" />
                          </label>
                        )}
                      </div>

                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            className="cookie-detail-table"
                            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
                            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                            transition={{ duration: 0.18, ease: MOTION_EASE.enter }}
                          >
                            <table>
                              <thead>
                                <tr>
                                  <th>{cat.key === 'necessary' ? 'Cookie / Storage' : 'Cookie'}</th>
                                  <th>Purpose</th>
                                  <th>Duration</th>
                                  <th>Provider</th>
                                </tr>
                              </thead>
                              <tbody>
                                {cat.examples.map((ex, i) => (
                                  <tr key={i}>
                                    <td>
                                      <code>{ex.name}</code>
                                    </td>
                                    <td>{ex.purpose}</td>
                                    <td>{ex.duration}</td>
                                    <td>{ex.provider}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              <div className="cookie-modal-footer">
                <div className="cookie-footer-meta">
                  <span className="cookie-accepted-count">
                    {acceptedCount} of {COOKIE_CATEGORIES.length} categories enabled
                  </span>
                  {acceptedCount > 1 && (
                    <button
                      type="button"
                      className="cookie-reset-link"
                      onClick={() => applyPreset(CONSENT_PRESETS[0])}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>Reset to Essential</span>
                    </button>
                  )}
                </div>

                <div className="cookie-footer-btns">
                  <button type="button" className="cookie-btn cookie-btn-reject" onClick={handleRejectAll}>
                    Reject All
                  </button>
                  <button type="button" className="cookie-btn cookie-btn-customize" onClick={handleEssentialOnly}>
                    Essential Only
                  </button>
                  <button type="button" className="cookie-btn cookie-btn-primary" onClick={handleSavePrefs}>
                    <Check size={15} strokeWidth={2.4} />
                    <span>Save Preferences</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default CookieConsentBanner;
