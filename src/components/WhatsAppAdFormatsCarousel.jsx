import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  X,
  BadgeCheck,
  RotateCcw,
  Smartphone,
} from 'lucide-react';
import {
  WHATSAPP_AD_FORMATS,
  WHATSAPP_AD_FORMAT_CATEGORIES,
  filterWhatsAppAdFormats,
  getWhatsAppAdFormatById,
  getAdjacentTemplateId,
  simulateTemplateAction,
} from '../data/whatsappAdFormatsData';
import { trackBookDemo } from '../utils/analytics';
import './WhatsAppAdFormatsCarousel.css';

function TemplateMediaImage({ src, alt, fallbackTitle, className }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="wa-ad-img-fallback" role="img" aria-label={alt}>
        <Smartphone size={18} aria-hidden="true" />
        <span>{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width="600"
      height="448"
      className={className}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

function PhoneFormatCard({ template, onSelect, isDuplicate = false }) {
  const primaryBtnClass =
    template.buttonTheme === 'blue' ? 'wa-ad-mini-cta--blue' : 'wa-ad-mini-cta--emerald';

  return (
    <button
      type="button"
      className="wa-ad-card"
      onClick={() => onSelect(template.id)}
      tabIndex={isDuplicate ? -1 : 0}
      aria-hidden={isDuplicate ? 'true' : undefined}
      aria-label={isDuplicate ? undefined : `Preview ${template.title} (${template.industry}) interactive WhatsApp template`}
    >
      <div className="wa-ad-stage" style={{ '--wa-stage-accent': template.accentColor }}>
        <div className="wa-ad-stage-scrim" aria-hidden="true" />
        <span className="wa-ad-industry-tag">{template.industry}</span>

        <div className="wa-ad-phone" aria-hidden="true">
          <div className="wa-ad-phone-screen">
            <div className="wa-ad-phone-viewport">
              <div className="wa-ad-phone-notch" />
              <div className="wa-ad-wa-bar">
                <span className="wa-ad-wa-avatar">{template.businessInitials}</span>
                <span className="wa-ad-wa-biz">
                  <span>{template.businessName}</span>
                  <BadgeCheck size={14} className="wa-ad-wa-verified" />
                </span>
              </div>

              <div className="wa-ad-chat-body">
                <div className="wa-ad-bubble">
                  <div className="wa-ad-bubble-media">
                    <TemplateMediaImage
                      src={template.mediaSrc}
                      alt={template.mediaAlt}
                      fallbackTitle={template.title}
                      className="wa-ad-bubble-img"
                    />
                    <span className="wa-ad-bubble-price">{template.priceOrTag}</span>
                  </div>

                  <div className="wa-ad-bubble-copy">
                    <p className="wa-ad-bubble-heading">{template.messageHeading}</p>
                    <p className="wa-ad-bubble-text">{template.messageBody}</p>
                  </div>

                  <div className="wa-ad-bubble-ctas">
                    {template.actions.slice(0, 2).map((act, idx) => (
                      <span
                        key={act.label}
                        className={`wa-ad-mini-cta ${idx === 0 ? primaryBtnClass : 'wa-ad-mini-cta--ghost'}`}
                      >
                        {act.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="wa-ad-card-footer">
        <h3 className="wa-ad-card-title">{template.title}</h3>
        <div className="wa-ad-card-meta-row">
          <span>{template.subtitle}</span>
          <ArrowRight size={16} className="wa-ad-card-arrow" aria-hidden="true" />
        </div>
      </div>
    </button>
  );
}

export default function WhatsAppAdFormatsCarousel({
  variant = 'coexistence', // 'coexistence' | 'landing'
  tinted = true,
  onBookDemo,
  sectionId = 'whatsapp-ad-formats',
}) {
  const [activeCategory, setActiveCategory] = useState('all');
  const [isPaused, setIsPaused] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [simulatedLogs, setSimulatedLogs] = useState([]);

  const scrollerRef = useRef(null);
  const lastFocusedRef = useRef(null);
  const closeBtnRef = useRef(null);

  const visibleTemplates = filterWhatsAppAdFormats(activeCategory);
  const isMarqueeMode = activeCategory === 'all';
  const selectedTemplate = getWhatsAppAdFormatById(selectedTemplateId);
  const selectedIndex = selectedTemplate
    ? WHATSAPP_AD_FORMATS.findIndex((item) => item.id === selectedTemplate.id)
    : -1;

  const openPreview = useCallback((templateId) => {
    if (typeof document !== 'undefined') {
      lastFocusedRef.current = document.activeElement;
    }
    setSelectedTemplateId(templateId);
    setSimulatedLogs([]);
  }, []);

  const closePreview = useCallback(() => {
    setSelectedTemplateId(null);
    setSimulatedLogs([]);
    if (lastFocusedRef.current && typeof lastFocusedRef.current.focus === 'function') {
      setTimeout(() => {
        lastFocusedRef.current?.focus();
      }, 0);
    }
  }, []);

  const stepPreview = useCallback(
    (direction) => {
      if (!selectedTemplateId) return;
      const nextId = getAdjacentTemplateId(selectedTemplateId, direction, WHATSAPP_AD_FORMATS);
      if (nextId) {
        setSelectedTemplateId(nextId);
        setSimulatedLogs([]);
      }
    },
    [selectedTemplateId]
  );

  // Modal keyboard controls (Escape, ArrowLeft, ArrowRight) + body scroll lock
  useEffect(() => {
    if (!selectedTemplateId) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePreview();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepPreview(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepPreview(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedTemplateId, closePreview, stepPreview]);

  const handleCategoryChange = (categoryId) => {
    setActiveCategory(categoryId);
    if (scrollerRef.current) {
      scrollerRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  };

  const handleScrollStep = (direction) => {
    const el = scrollerRef.current;
    if (!el) return;
    setIsPaused(true);
    const cardStep = 340;
    const nextLeft = el.scrollLeft + direction * cardStep;
    el.scrollTo({
      left: Math.max(0, nextLeft),
      behavior: 'smooth',
    });
  };

  const handleSimulatedAction = (actionIndex) => {
    if (!selectedTemplate) return;
    const entry = simulateTemplateAction(selectedTemplate, actionIndex);
    if (!entry) return;
    setSimulatedLogs((prev) => [...prev, { ...entry, key: `${entry.id}-${prev.length}` }]);
  };

  const handleBookFromModal = () => {
    const source = variant === 'landing' ? 'home-whatsapp-formats-modal' : 'coexistence-whatsapp-formats-modal';
    trackBookDemo(source);
    closePreview();
    if (onBookDemo) {
      onBookDemo();
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('open-demo-modal'));
    }
  };

  return (
    <section
      id={sectionId}
      className={`wa-ad-section ${tinted ? 'wa-ad-section--tinted' : ''}`}
      aria-labelledby={`${sectionId}-heading`}
    >
      <div className="container wa-ad-section-inner">
        <div className="wa-ad-header">
          <span className="wa-ad-eyebrow">
            <span>Meta Cloud API Rich Messaging</span>
            <span aria-hidden="true">·</span>
            <span>India (INR) &amp; Global (USD)</span>
          </span>
          <h2 id={`${sectionId}-heading`} className="wa-ad-title">
            Interactive 2027 WhatsApp Ad Formats
          </h2>
          <p className="wa-ad-subtitle">
            Send rich catalog items, interactive buttons, appointment passes, and personalized promo cards that drive instant clicks.
          </p>
        </div>

        {/* Category Filters & Carousel Controls */}
        <div className="wa-ad-toolbar">
          <div className="wa-ad-filters" role="tablist" aria-label="Filter WhatsApp ad format categories">
            {WHATSAPP_AD_FORMAT_CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`wa-ad-filter-btn ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleCategoryChange(cat.id)}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="wa-ad-controls">
            <span className="wa-ad-count-label" aria-live="polite">
              Showing {visibleTemplates.length} templates
            </span>

            {isMarqueeMode && (
              <button
                type="button"
                className="wa-ad-ctrl-btn"
                onClick={() => setIsPaused((prev) => !prev)}
                aria-pressed={isPaused}
                aria-label={isPaused ? 'Resume auto-rotating carousel' : 'Pause auto-rotating carousel'}
              >
                {isPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
                <span>{isPaused ? 'Resume' : 'Pause'}</span>
              </button>
            )}

            <button
              type="button"
              className="wa-ad-ctrl-btn"
              onClick={() => handleScrollStep(-1)}
              aria-label="Scroll templates left"
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="wa-ad-ctrl-btn"
              onClick={() => handleScrollStep(1)}
              aria-label="Scroll templates right"
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Full-bleed Marquee Stage */}
      <div className="wa-ad-viewport-wrap">
        <div className="wa-ad-scroller" ref={scrollerRef}>
          <div
            className={`wa-ad-track ${
              isMarqueeMode ? 'wa-ad-track--marquee' : 'wa-ad-track--filtered'
            } ${isPaused || selectedTemplateId ? 'wa-ad-track--paused' : ''}`}
            data-testid="wa-ad-formats-track"
          >
            {visibleTemplates.map((template) => (
              <PhoneFormatCard
                key={template.id}
                template={template}
                onSelect={openPreview}
              />
            ))}

            {/* Seamless duplicate track for continuous auto-rotation */}
            {isMarqueeMode &&
              visibleTemplates.map((template) => (
                <PhoneFormatCard
                  key={`dup-${template.id}`}
                  template={template}
                  onSelect={openPreview}
                  isDuplicate
                />
              ))}
          </div>
        </div>
      </div>

      {/* Context Footer & Conversion Action */}
      <div className="container wa-ad-section-inner">
        <div className="wa-ad-bottom-row">
          <p className="wa-ad-bottom-note">
            Hover any card to pause rotation, or click a template to test live interactive WhatsApp buttons.
          </p>

          <div className="wa-ad-bottom-actions">
            {variant === 'landing' && (
              <Link to="/services/whatsapp-coexistence" className="wa-ad-link-cta">
                <span>Explore WhatsApp Coexistence</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                trackBookDemo(variant === 'landing' ? 'home-whatsapp-formats' : 'coexistence-whatsapp-formats');
                if (onBookDemo) {
                  onBookDemo();
                } else if (typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('open-demo-modal'));
                }
              }}
            >
              <span>Launch These Templates</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================
          LIVE TEMPLATE PREVIEW MODAL (Portaled to document.body above overlays)
          ======================================================================== */}
      {selectedTemplate &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="wa-ad-modal-backdrop"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget) closePreview();
            }}
          >
            <div
              className="wa-ad-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="wa-ad-modal-heading"
            >
            <button
              ref={closeBtnRef}
              type="button"
              className="wa-ad-modal-close"
              onClick={closePreview}
              aria-label="Close template preview"
            >
              <X size={18} aria-hidden="true" />
            </button>

            {/* Left Column: Interactive Full-Size Smartphone Mockup */}
            <div className="wa-ad-modal-phone-stage">
              <div className="wa-ad-modal-phone">
                <div className="wa-ad-modal-screen">
                  <div className="wa-ad-modal-wa-bar">
                    <div className="wa-ad-modal-wa-left">
                      <span className="wa-ad-modal-wa-avatar">
                        {selectedTemplate.businessInitials}
                      </span>
                      <div>
                        <div className="wa-ad-modal-wa-name">
                          <span>{selectedTemplate.businessName}</span>
                          <BadgeCheck size={14} color="#34d399" aria-hidden="true" />
                        </div>
                        <div className="wa-ad-modal-wa-sub">Official Business Account</div>
                      </div>
                    </div>
                  </div>

                  <div className="wa-ad-modal-chat-scroll" aria-live="polite">
                    <div className="wa-ad-modal-bubble">
                      <div className="wa-ad-modal-bubble-media">
                        <TemplateMediaImage
                          src={selectedTemplate.mediaSrc}
                          alt={selectedTemplate.mediaAlt}
                          fallbackTitle={selectedTemplate.title}
                        />
                        <span className="wa-ad-modal-price-tag">
                          {selectedTemplate.priceOrTag}
                        </span>
                      </div>

                      <div className="wa-ad-modal-bubble-body">
                        <h4>{selectedTemplate.messageHeading}</h4>
                        <p>{selectedTemplate.messageBody}</p>
                        <ul className="wa-ad-modal-meta-list">
                          {selectedTemplate.metaLines.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="wa-ad-modal-phone-ctas">
                        {selectedTemplate.actions.map((action, idx) => {
                          const btnVariantClass =
                            idx === 0
                              ? selectedTemplate.buttonTheme === 'blue'
                                ? 'wa-ad-phone-cta--blue'
                                : 'wa-ad-phone-cta--primary'
                              : 'wa-ad-phone-cta--secondary';
                          return (
                            <button
                              key={action.label}
                              type="button"
                              className={`wa-ad-phone-cta ${btnVariantClass}`}
                              onClick={() => handleSimulatedAction(idx)}
                            >
                              {action.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {simulatedLogs.map((entry) => (
                      <React.Fragment key={entry.key}>
                        <div className="wa-ad-sim-user">{entry.customerTap}</div>
                        <div className="wa-ad-sim-bot">
                          <span>{entry.botReply}</span>
                          <span className="wa-ad-sim-crm-note">✓ {entry.crmSyncNote}</span>
                        </div>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>

              <p className="wa-ad-phone-hint">
                Tap any WhatsApp button inside the phone to test the live automated reply.
              </p>
            </div>

            {/* Right Column: Context, Specs, Navigation & Book Demo */}
            <div className="wa-ad-modal-details">
              <div>
                <div className="wa-ad-modal-meta-line">
                  <span>{selectedTemplate.industry}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedTemplate.formatType}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedTemplate.market}</span>
                </div>

                <h3 id="wa-ad-modal-heading" className="wa-ad-modal-title">
                  {selectedTemplate.title}
                </h3>

                <p className="wa-ad-modal-desc">
                  Delivered natively over official Meta WhatsApp Cloud API with full Coexistence mirroring—so your sales team sees every button tap on both their mobile app and Gyan VaniAi CRM simultaneously.
                </p>

                <div className="wa-ad-modal-outcome">
                  <span className="wa-ad-modal-outcome-label">Measured Conversion Impact</span>
                  <p>{selectedTemplate.conversionOutcome}</p>
                </div>

                <div className="wa-ad-modal-specs">
                  <div className="wa-ad-modal-spec-item">
                    <span>Business Sender</span>
                    <strong>{selectedTemplate.businessName}</strong>
                  </div>
                  <div className="wa-ad-modal-spec-item">
                    <span>Offer / Highlight</span>
                    <strong>{selectedTemplate.priceOrTag}</strong>
                  </div>
                </div>
              </div>

              <div className="wa-ad-modal-footer">
                <div className="wa-ad-modal-nav-row">
                  <div className="wa-ad-modal-nav-group">
                    <button
                      type="button"
                      className="wa-ad-ctrl-btn"
                      onClick={() => stepPreview(-1)}
                      aria-label="Previous template"
                    >
                      <ChevronLeft size={16} aria-hidden="true" />
                      <span>Prev</span>
                    </button>
                    <button
                      type="button"
                      className="wa-ad-ctrl-btn"
                      onClick={() => stepPreview(1)}
                      aria-label="Next template"
                    >
                      <span>Next</span>
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                    {simulatedLogs.length > 0 && (
                      <button
                        type="button"
                        className="wa-ad-ctrl-btn"
                        onClick={() => setSimulatedLogs([])}
                        aria-label="Reset simulated chat"
                      >
                        <RotateCcw size={14} aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    )}
                  </div>

                  <span className="wa-ad-modal-counter">
                    {selectedIndex + 1} / {WHATSAPP_AD_FORMATS.length}
                  </span>
                </div>

                <button
                  type="button"
                  className="btn btn-primary wa-ad-modal-primary-btn"
                  onClick={handleBookFromModal}
                >
                  <span>Deploy This Template — Book Live Demo</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>,
          document.body
        )}
    </section>
  );
}
