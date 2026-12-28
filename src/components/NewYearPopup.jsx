import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Check, X, ArrowRight, Sparkles } from 'lucide-react';
import FestiveParticles from './FestiveParticles';
import { getSafeCampaignUrl } from '../config/CampaignConfig';
import { useCampaignStatus } from '../hooks/useCampaignStatus';
import { trackBookDemo } from '../utils/analytics';
import { COOKIE_CONSENT_KEY } from '../utils/privacyConsent.js';
import './NewYearPopup.css';

function isAnyBlockingOverlayOpen() {
  if (typeof document === 'undefined') return false;
  if (document.body.classList.contains('has-cookie-banner-open')) return true;
  if (
    document.querySelector(
      '.cookie-consent-banner, .enterprise-modal-overlay, .demo-modal-overlay'
    )
  ) {
    return true;
  }
  return false;
}

function hasSavedCookieChoice() {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(localStorage.getItem(COOKIE_CONSENT_KEY));
  } catch {
    return false;
  }
}

export default function NewYearPopup() {
  const location = useLocation();
  const { campaign, isPopupEligible, markPopupShown, dismissPopup } = useCampaignStatus();
  const [isOpen, setIsOpen] = useState(false);
  const [overlaySignal, setOverlaySignal] = useState(0);
  const cardRef = useRef(null);
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);

  const isExcludedRoute =
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/seo/') ||
    location.pathname.startsWith('/unsubscribe');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const bump = () => setOverlaySignal((n) => n + 1);
    window.addEventListener('cookie-consent-updated', bump);
    window.addEventListener('cookie-consent-ui-state', bump);
    return () => {
      window.removeEventListener('cookie-consent-updated', bump);
      window.removeEventListener('cookie-consent-ui-state', bump);
    };
  }, []);

  // Open after configured delay ONLY when cookie consent is resolved and no other dialog is active
  useEffect(() => {
    if (!isPopupEligible || !campaign || isExcludedRoute || isOpen) {
      return undefined;
    }

    if (!hasSavedCookieChoice() || isAnyBlockingOverlayOpen()) {
      return undefined;
    }

    const delayMs = Number.isFinite(Number(campaign.popup?.delayMs))
      ? Math.max(0, Number(campaign.popup.delayMs))
      : 4000;

    const timer = setTimeout(() => {
      if (!hasSavedCookieChoice() || isAnyBlockingOverlayOpen()) {
        return;
      }
      previousFocusRef.current = document.activeElement;
      setIsOpen(true);
      markPopupShown();
    }, delayMs);

    return () => clearTimeout(timer);
  }, [isPopupEligible, campaign, isExcludedRoute, isOpen, overlaySignal, markPopupShown]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    dismissPopup();
    const prev = previousFocusRef.current;
    previousFocusRef.current = null;
    if (prev && prev.isConnected && typeof prev.focus === 'function') {
      prev.focus({ preventScroll: true });
    }
  }, [dismissPopup]);

  // Initial focus, Escape close, and Tab/Shift+Tab focus containment
  useEffect(() => {
    if (!isOpen) return undefined;
    const raf =
      typeof window.requestAnimationFrame === 'function'
        ? window.requestAnimationFrame(() => closeBtnRef.current?.focus())
        : null;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        handleClose();
        return;
      }
      if (e.key === 'Tab' && cardRef.current) {
        const focusables = [
          ...cardRef.current.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          ),
        ];
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (raf !== null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(raf);
      }
    };
  }, [isOpen, handleClose]);

  if (!isOpen || !campaign || isExcludedRoute) return null;

  const theme = campaign.theme || {};
  const popup = campaign.popup || {};
  const accent = theme.accentColor || '#FFD700';
  const glow = theme.glowColor || '#2979FF';
  const ctaColor = theme.ctaColor || '#00C853';
  const cardColor = theme.cardColor || '#0B1220';
  const bgColor = theme.backgroundColor || '#090D16';
  const textColor = theme.textColor || '#FFFFFF';

  const primaryUrl = getSafeCampaignUrl(popup.primaryCtaUrl, '/pricing/starter');
  const secondaryUrl = getSafeCampaignUrl(popup.secondaryCtaUrl, '#demo-modal');
  const features = Array.isArray(popup.features) ? popup.features : [];
  const hasOddFeatureCount = features.length > 2 && features.length % 2 === 1;

  const handlePrimaryClick = (e) => {
    if (primaryUrl === '#demo-modal') {
      e.preventDefault();
      handleClose();
      trackBookDemo('new_year_popup');
      window.dispatchEvent(new CustomEvent('open-demo-modal', { detail: { source: 'new_year_popup' } }));
      return;
    }
    handleClose();
  };

  const handleSecondaryClick = (e) => {
    if (secondaryUrl === '#demo-modal') {
      e.preventDefault();
      handleClose();
      trackBookDemo('new_year_popup');
      window.dispatchEvent(new CustomEvent('open-demo-modal', { detail: { source: 'new_year_popup' } }));
      return;
    }
    handleClose();
  };

  return (
    <div
      className="ny-popup-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ny-popup-title"
      onClick={handleClose}
    >
      <div className="ny-popup-perspective">
        <div
          ref={cardRef}
          className="ny-popup-card"
          style={{
            maxWidth: `${Math.min(540, Math.max(320, Math.min(popup.maxWidthPx || 492, 520)))}px`,
            background: `radial-gradient(ellipse 95% 58% at 50% -10%, ${glow}38, transparent 62%), radial-gradient(ellipse 70% 42% at 50% 0%, ${accent}20, transparent 58%), linear-gradient(165deg, ${cardColor}F7 0%, ${bgColor}FC 100%)`,
            borderColor: 'rgba(255, 255, 255, 0.14)',
            color: textColor,
            boxShadow: `0 32px 90px -12px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.04), 0 0 56px -14px ${glow}45`,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Specular crown border highlight */}
          <div
            className="ny-popup-crown"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${accent}BB 50%, transparent 100%)`,
            }}
            aria-hidden="true"
          />

          {/* Architectural dot grid + ambient halo */}
          <div className="ny-popup-grid" aria-hidden="true" />
          <div
            className="ny-popup-halo"
            style={{ background: `radial-gradient(circle, ${accent}66 0%, ${glow}33 55%, transparent 75%)` }}
            aria-hidden="true"
          />

          {/* Crisp starlight micro-particles restricted cleanly to the header zone */}
          {popup.showConfetti && (
            <FestiveParticles
              variant={theme.popupParticles || 'gold-sparkles'}
              mode="sparkles"
              count={14}
              accentColor={accent}
              zone="header"
            />
          )}

          <button
            ref={closeBtnRef}
            type="button"
            className="ny-popup-close"
            onClick={handleClose}
            aria-label="Close greeting popup"
          >
            <X size={15} strokeWidth={2.2} />
          </button>

          <div className="ny-popup-content">
            {popup.eyebrow && (
              <p
                className="ny-popup-eyebrow"
                style={{
                  color: '#FDE68A',
                  borderColor: `${accent}4D`,
                  backgroundColor: `${accent}14`,
                }}
              >
                <span>{popup.eyebrow}</span>
              </p>
            )}

            {popup.yearDisplay && (
              <div
                className="ny-popup-year"
                style={{
                  backgroundImage: `linear-gradient(110deg, #D4AF37 0%, ${accent} 22%, #FFFBEB 46%, ${accent} 68%, #FEF08A 86%, #D4AF37 100%)`,
                }}
                aria-hidden="true"
              >
                {popup.yearDisplay}
              </div>
            )}

            <h2
              id="ny-popup-title"
              className="ny-popup-headline"
              style={{ color: textColor }}
            >
              {popup.headline}
            </h2>

            {popup.body && <p className="ny-popup-body">{popup.body}</p>}
            {popup.subtext && <p className="ny-popup-subtext">{popup.subtext}</p>}

            {features.length > 0 && (
              <ul className="ny-popup-features">
                {features.map((item, idx) => {
                  const isWide = hasOddFeatureCount && idx === features.length - 1;
                  return (
                    <li
                      key={idx}
                      className={`ny-popup-feature ${isWide ? 'ny-popup-feature--wide' : ''}`}
                    >
                      <span
                        className="ny-popup-feature-icon"
                        style={{
                          backgroundColor: `${ctaColor}22`,
                          borderColor: `${ctaColor}55`,
                        }}
                        aria-hidden="true"
                      >
                        <Check size={11} strokeWidth={3} style={{ color: '#4ADE80' }} />
                      </span>
                      <span>{item}</span>
                    </li>
                  );
                })}
              </ul>
            )}

            {popup.offerHighlight && (
              <div className="ny-popup-offer-row">
                <span className="ny-popup-offer-line" aria-hidden="true" />
                <div
                  className="ny-popup-offer"
                  style={{
                    color: '#FDE68A',
                    borderColor: `${accent}55`,
                    backgroundColor: `${accent}14`,
                  }}
                >
                  <Sparkles size={12} style={{ color: accent }} aria-hidden="true" />
                  <span>{popup.offerHighlight}</span>
                </div>
                <span className="ny-popup-offer-line" aria-hidden="true" />
              </div>
            )}

            <div className="ny-popup-actions">
              {popup.primaryCtaLabel &&
                (primaryUrl.startsWith('/') ? (
                  <Link
                    to={primaryUrl}
                    className="ny-popup-btn-primary"
                    style={{
                      background: `linear-gradient(180deg, #22E574 0%, ${ctaColor} 100%)`,
                    }}
                    onClick={handlePrimaryClick}
                  >
                    <span>{popup.primaryCtaLabel}</span>
                    <ArrowRight size={15} strokeWidth={2.4} aria-hidden="true" />
                  </Link>
                ) : (
                  <a
                    href={primaryUrl}
                    className="ny-popup-btn-primary"
                    style={{
                      background: `linear-gradient(180deg, #22E574 0%, ${ctaColor} 100%)`,
                    }}
                    onClick={handlePrimaryClick}
                    {...(primaryUrl.startsWith('http')
                      ? { target: '_blank', rel: 'noopener noreferrer' }
                      : {})}
                  >
                    <span>{popup.primaryCtaLabel}</span>
                    <ArrowRight size={15} strokeWidth={2.4} aria-hidden="true" />
                  </a>
                ))}

              {popup.secondaryCtaLabel &&
                (secondaryUrl.startsWith('/') ? (
                  <Link
                    to={secondaryUrl}
                    className="ny-popup-btn-secondary"
                    style={{ borderColor: `${glow}7A` }}
                    onClick={handleSecondaryClick}
                  >
                    <span>{popup.secondaryCtaLabel}</span>
                  </Link>
                ) : (
                  <a
                    href={secondaryUrl}
                    className="ny-popup-btn-secondary"
                    style={{ borderColor: `${glow}7A` }}
                    onClick={handleSecondaryClick}
                    {...(secondaryUrl.startsWith('http')
                      ? { target: '_blank', rel: 'noopener noreferrer' }
                      : {})}
                  >
                    <span>{popup.secondaryCtaLabel}</span>
                  </a>
                ))}
            </div>

            {popup.signOff && <p className="ny-popup-signoff">{popup.signOff}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
