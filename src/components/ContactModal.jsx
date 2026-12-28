import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle2, Send, ChevronDown, Check, XCircle, AlertCircle } from 'lucide-react';
import 'react-phone-number-input/style.css';
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input';
import { trackContactFormSubmit, trackEmailClick, trackTelegramClick, trackWhatsAppClick } from '../utils/analytics';
import { buildContactLeadPayload, submitContactLead } from '../services/contactService';
import { CANONICAL_TELEGRAM_BOT_TAG, buildTelegramUrl, buildWhatsAppUrl } from '../config/entityIdentityConfig';
import { INQUIRY_OPTIONS } from '../config/contactInquiryConfig';
import {
  CONTACT_ERROR_MESSAGES,
  classifyContactError,
  isConfirmedContactSuccess,
} from '../utils/contactErrors';
import TelegramIcon from './icons/TelegramIcon';
import './ContactModal.css';

const PhoneFlag = ({ country, countryName, flagUrl, ...rest }) => (
  <img
    {...rest}
    alt={countryName}
    role={countryName ? undefined : 'presentation'}
    width="24"
    height="16"
    loading="lazy"
    decoding="async"
    src={flagUrl.replace('{XX}', country).replace('{xx}', country.toLowerCase())}
  />
);

const WhatsAppIcon = ({ size = 16, color = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.886-9.888 9.886m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
  </svg>
);

export default function ContactModal({
  isOpen,
  onClose,
  prefillMessage = '',
  prefillInquiryType = '',
  prefillSource = '',
  prefillPlanName = '',
  prefillBillingCycle = '',
}) {
  const [phone, setPhone] = useState();
  const [values, setValues] = useState({
    name: '',
    email: '',
    inquiryType: null,
    message: null
  });
  const [honeypot, setHoneypot] = useState('');
  const [touched, setTouched] = useState({
    name: false,
    email: false,
    phone: false,
    inquiryType: false,
    message: false
  });
  const [consentGiven, setConsentGiven] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [ndaRequired, setNdaRequired] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [serverFieldErrors, setServerFieldErrors] = useState({});
  const isSubmittingRef = useRef(false);
  const hasSucceededRef = useRef(false);
  const modalCardRef = useRef(null);
  const previousFocusRef = useRef(null);
  const nameInputRef = useRef(null);

  const effectiveInquiryType = values.inquiryType ?? prefillInquiryType ?? '';
  const effectiveMessage = values.message ?? prefillMessage ?? '';
  const isPlanContextActive =
    Boolean(prefillPlanName) &&
    (values.inquiryType === null || values.inquiryType === prefillInquiryType);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement;
      document.body.style.overflow = 'hidden';
      const raf = typeof window.requestAnimationFrame === 'function'
        ? window.requestAnimationFrame(() => nameInputRef.current?.focus())
        : null;
      return () => {
        document.body.style.overflow = '';
        if (raf !== null && typeof window.cancelAnimationFrame === 'function') {
          window.cancelAnimationFrame(raf);
        }
        const prev = previousFocusRef.current;
        previousFocusRef.current = null;
        if (prev && prev.isConnected && typeof prev.focus === 'function') {
          prev.focus({ preventScroll: true });
        }
      };
    }
    document.body.style.overflow = '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleClose = useCallback(() => {
    isSubmittingRef.current = false;
    hasSucceededRef.current = false;
    setIsSuccess(false);
    setSubmitError(null);
    setServerFieldErrors({});
    setPhone();
    setValues({ name: '', email: '', inquiryType: null, message: null });
    setTouched({ name: false, email: false, phone: false, inquiryType: false, message: false });
    setConsentGiven(false);
    setConsentError(false);
    setNdaRequired(false);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose();
        return;
      }
      if (e.key === 'Tab' && modalCardRef.current) {
        const focusables = [
          ...modalCardRef.current.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          ),
        ].filter((el) => el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || !modalCardRef.current.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !modalCardRef.current.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues(prev => ({ ...prev, [name]: value }));
    if (serverFieldErrors[name]) {
      setServerFieldErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (submitError) setSubmitError(null);
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
  };

  const getErrors = () => {
    const newErrors = { ...serverFieldErrors };
    if (touched.name && (values.name.trim().length < 2 || values.name.length > 66)) {
      newErrors.name = 'Name must be between 2 and 66 characters';
    }
    if (touched.email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) || values.email.length > 266)) {
      newErrors.email = 'Please provide a valid work email';
    }
    if (touched.phone && phone && !isValidPhoneNumber(phone)) {
      newErrors.phone = 'Please enter a valid phone number';
    }
    if (touched.inquiryType && !effectiveInquiryType) {
      newErrors.inquiryType = 'Please select an inquiry type';
    }
    if (touched.message && (effectiveMessage.trim().length < 5 || effectiveMessage.length > 1000)) {
      newErrors.message = 'Message must be between 5 and 1000 characters';
    }
    return newErrors;
  };

  const errors = getErrors();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingRef.current || hasSucceededRef.current || isSuccess) {
      return;
    }

    setTouched({
      name: true,
      email: true,
      phone: true,
      inquiryType: true,
      message: true
    });

    setSubmitError(null);
    setServerFieldErrors({});

    if (!consentGiven) {
      setConsentError(true);
    } else {
      setConsentError(false);
    }

    const submitErrors = {};
    if (values.name.trim().length < 2 || values.name.length > 66) {
      submitErrors.name = 'Name must be between 2 and 66 characters';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) || values.email.length > 266) {
      submitErrors.email = 'Please provide a valid work email';
    }
    if (phone && !isValidPhoneNumber(phone)) {
      submitErrors.phone = 'Please enter a valid phone number';
    }
    if (!effectiveInquiryType) {
      submitErrors.inquiryType = 'Please select an inquiry type';
    }
    if (effectiveMessage.trim().length < 5 || effectiveMessage.length > 1000) {
      submitErrors.message = 'Message must be between 5 and 1000 characters';
    }

    if (Object.keys(submitErrors).length > 0 || !consentGiven) {
      setSubmitError({
        kind: 'validation',
        message: CONTACT_ERROR_MESSAGES.validation,
        showDirectFallback: false,
      });
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSubmitError(classifyContactError({ isOffline: true }));
      return;
    }

    const cycleSuffix =
      isPlanContextActive && prefillBillingCycle && prefillBillingCycle !== 'custom'
        ? ` (${prefillBillingCycle})`
        : '';
    const subjectLine = isPlanContextActive
      ? `[${effectiveInquiryType || 'General'}] ${prefillPlanName} Plan${cycleSuffix}`
      : `[${effectiveInquiryType || 'General'}] Website Inquiry`;

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      const leadSource = prefillSource || 'website_connect_modal';
      const payload = buildContactLeadPayload({
        name: values.name,
        email: values.email,
        phone: phone || '',
        subject: subjectLine,
        message: effectiveMessage,
        channel: 'crm',
        source: leadSource,
        consent: consentGiven,
        consentVersion: 'DPDP-2023-v1',
        ndaRequired,
        honeypot,
        inquiryType: effectiveInquiryType || 'General Inquiry',
        planName: isPlanContextActive ? prefillPlanName : '',
        billingCycle: isPlanContextActive ? prefillBillingCycle : '',
      });

      const response = await submitContactLead(payload);

      const data = await response.json().catch(() => null);
      if (isConfirmedContactSuccess(response, data)) {
        hasSucceededRef.current = true;
        setIsSuccess(true);
        setSubmitError(null);
        setServerFieldErrors({});
        trackContactFormSubmit({
          form_name: 'contact_modal',
          source: prefillSource || 'website_connect_modal',
          inquiry_type: effectiveInquiryType || 'General Inquiry',
          ...(isPlanContextActive ? { plan_name: prefillPlanName } : {}),
          ...(isPlanContextActive && prefillBillingCycle && prefillBillingCycle !== 'custom'
            ? { billing_cycle: prefillBillingCycle }
            : {}),
        });
      } else {
        const classified = classifyContactError({ response, data });
        if (classified.field === 'consent') {
          setConsentError(true);
        } else if (classified.field) {
          const fieldLabels = {
            name: 'Name must be between 2 and 66 characters',
            email: 'Please provide a valid work email',
            phone: 'Please enter a valid phone number',
            message: 'Message must be between 5 and 1000 characters',
          };
          if (fieldLabels[classified.field]) {
            setServerFieldErrors({ [classified.field]: fieldLabels[classified.field] });
          }
        }
        setSubmitError(classified);
      }
    } catch {
      setSubmitError(classifyContactError({ response: null }));
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (typeof document === 'undefined' || !isOpen) return null;

  return createPortal(
    <div
      className="enterprise-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-modal-title"
    >
      <div className="enterprise-modal-card" ref={modalCardRef}>
        {/* Close Button */}
        <button
          className="enterprise-modal-close"
          onClick={handleClose}
          aria-label="Close dialog"
          type="button"
        >
          <X size={17} />
        </button>

        {isSuccess ? (
          <div className="enterprise-modal-success" role="status" aria-live="polite">
            <div className="enterprise-success-icon-badge">
              <CheckCircle2 size={32} />
            </div>
            <h3 className="enterprise-success-title">{CONTACT_ERROR_MESSAGES.success}</h3>
            <p className="enterprise-success-desc">
              A dedicated solution architect from Gyan VaniAi will review your requirements and connect with you shortly.
            </p>
            <button
              type="button"
              className="enterprise-submit-btn"
              onClick={handleClose}
              style={{ margin: '0 auto' }}
            >
              Done
            </button>
          </div>
        ) : (
          <>
            {/* Header with Brand Logo, Title & Subtitle */}
            <div className="enterprise-modal-header">
              <div className="enterprise-modal-brand">
                <img
                  src="/logo-sm.webp"
                  alt=""
                  width="35"
                  height="22"
                  className="enterprise-modal-brand-logo"
                />
                <span className="enterprise-modal-brand-name">Gyan VaniAi</span>
              </div>
              <h2 className="enterprise-modal-title" id="connect-modal-title">Let&apos;s Connect</h2>
              <p className="enterprise-modal-subtitle">Our experts are here to help you.</p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} noValidate>
              {/* Anti-spam honeypot */}
              <input
                type="text"
                name="_hp_company"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                style={{ display: 'none' }}
                tabIndex="-1"
                autoComplete="off"
                aria-hidden="true"
              />

              <div className="enterprise-modal-grid">
                {/* YOUR NAME */}
                <div className="enterprise-field-group">
                  <label className="enterprise-field-label" htmlFor="connect-name">
                    <span className="enterprise-field-label-left">
                      Your Name <span className="enterprise-required-star">*</span>
                    </span>
                    {touched.name && !errors.name && <Check size={12} color="#10b981" />}
                    {touched.name && errors.name && <XCircle size={12} color="#ef4444" />}
                  </label>
                  <input
                    ref={nameInputRef}
                    id="connect-name"
                    type="text"
                    name="name"
                    value={values.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`enterprise-input ${errors.name ? 'field-error' : ''}`}
                    placeholder="John Doe"
                    maxLength={66}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'connect-name-error' : undefined}
                    required
                  />
                  {errors.name && (
                    <span id="connect-name-error" className="enterprise-field-error-msg" role="alert">{errors.name}</span>
                  )}
                </div>

                {/* EMAIL ADDRESS */}
                <div className="enterprise-field-group">
                  <label className="enterprise-field-label" htmlFor="connect-email">
                    <span className="enterprise-field-label-left">
                      Email Address <span className="enterprise-required-star">*</span>
                    </span>
                    {touched.email && !errors.email && <Check size={12} color="#10b981" />}
                    {touched.email && errors.email && <XCircle size={12} color="#ef4444" />}
                  </label>
                  <input
                    id="connect-email"
                    type="email"
                    name="email"
                    value={values.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`enterprise-input ${errors.email ? 'field-error' : ''}`}
                    placeholder="john@example.com"
                    maxLength={266}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'connect-email-error' : undefined}
                    required
                  />
                  {errors.email && (
                    <span id="connect-email-error" className="enterprise-field-error-msg" role="alert">{errors.email}</span>
                  )}
                </div>

                {/* PHONE NUMBER */}
                <div className="enterprise-field-group enterprise-phone-wrapper">
                  <label className="enterprise-field-label" htmlFor="connect-phone">
                    <span className="enterprise-field-label-left">
                      Phone Number
                    </span>
                    {touched.phone && phone && !errors.phone && <Check size={12} color="#10b981" />}
                    {touched.phone && errors.phone && <XCircle size={12} color="#ef4444" />}
                  </label>
                  <PhoneInput
                    id="connect-phone"
                    international
                    flagComponent={PhoneFlag}
                    defaultCountry="IN"
                    value={phone}
                    onChange={(val) => {
                      setPhone(val);
                      setTouched(prev => ({ ...prev, phone: true }));
                      if (serverFieldErrors.phone) {
                        setServerFieldErrors(prev => {
                          const next = { ...prev };
                          delete next.phone;
                          return next;
                        });
                      }
                      if (submitError) setSubmitError(null);
                    }}
                    onBlur={() => setTouched(prev => ({ ...prev, phone: true }))}
                    name="phone"
                    className={errors.phone ? 'field-error' : ''}
                    placeholder="Enter phone number"
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'connect-phone-error' : undefined}
                  />
                  {errors.phone && (
                    <span id="connect-phone-error" className="enterprise-field-error-msg" role="alert">{errors.phone}</span>
                  )}
                </div>

                {/* INQUIRY TYPE */}
                <div className="enterprise-field-group">
                  <label className="enterprise-field-label" htmlFor="connect-inquiry">
                    <span className="enterprise-field-label-left">
                      Inquiry Type <span className="enterprise-required-star">*</span>
                    </span>
                    {touched.inquiryType && !errors.inquiryType && <Check size={12} color="#10b981" />}
                    {touched.inquiryType && errors.inquiryType && <XCircle size={12} color="#ef4444" />}
                  </label>
                  <div className="enterprise-select-wrapper">
                    <select
                      id="connect-inquiry"
                      name="inquiryType"
                      value={effectiveInquiryType}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={`enterprise-select ${!effectiveInquiryType ? 'is-placeholder' : ''} ${errors.inquiryType ? 'field-error' : ''}`}
                      aria-invalid={Boolean(errors.inquiryType)}
                      aria-describedby={errors.inquiryType ? 'connect-inquiry-error' : undefined}
                      required
                    >
                      <option value="" disabled>Select inquiry type</option>
                      {INQUIRY_OPTIONS.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="enterprise-select-chevron" />
                  </div>
                  {errors.inquiryType && (
                    <span id="connect-inquiry-error" className="enterprise-field-error-msg" role="alert">{errors.inquiryType}</span>
                  )}
                </div>

                {/* MESSAGE */}
                <div className="enterprise-field-group enterprise-modal-col-span-2">
                  <label className="enterprise-field-label" htmlFor="connect-message">
                    <span className="enterprise-field-label-left">
                      Message <span className="enterprise-required-star">*</span>
                    </span>
                    {touched.message && !errors.message && <Check size={12} color="#10b981" />}
                    {touched.message && errors.message && <XCircle size={12} color="#ef4444" />}
                  </label>
                  <div className="enterprise-textarea-wrapper">
                    <textarea
                      id="connect-message"
                      name="message"
                      value={effectiveMessage}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={`enterprise-textarea ${errors.message ? 'field-error' : ''}`}
                      rows="2"
                      placeholder="Write your message here..."
                      maxLength={1000}
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={errors.message ? 'connect-message-error' : undefined}
                      required
                    />
                    <span className="enterprise-char-count">
                      {effectiveMessage.length}/1000
                    </span>
                  </div>
                  {errors.message && (
                    <span id="connect-message-error" className="enterprise-field-error-msg" role="alert">{errors.message}</span>
                  )}
                </div>
              </div>

              {/* NDA Optional Checkbox — full-width row above consent+submit */}
              <label className="enterprise-terms-label" style={{ marginTop: '0.9rem', width: '100%', alignItems: 'flex-start' }}>
                <input
                  type="checkbox"
                  className="enterprise-checkbox"
                  checked={ndaRequired}
                  onChange={(e) => setNdaRequired(e.target.checked)}
                  style={{ marginTop: '1px' }}
                />
                <span>
                  Mutual Non-Disclosure Agreement (NDA) required prior to code examination or architecture handover.{' '}
                  <span style={{ opacity: 0.6 }}>(OPTIONAL)</span>
                </span>
              </label>

              {/* Consent and Submit Button */}
              <div className="enterprise-modal-footer">
                <label className="enterprise-terms-label">
                  <input
                    type="checkbox"
                    className="enterprise-checkbox"
                    checked={consentGiven}
                    onChange={(e) => {
                      setConsentGiven(e.target.checked);
                      if (e.target.checked) setConsentError(false);
                      if (submitError?.kind === 'validation') setSubmitError(null);
                    }}
                    required
                  />
                  <span>
                    I confirm I am 18 years of age or older, and agree to the Gyan VaniAi <a href="/privacy" target="_blank" rel="noopener noreferrer" className="enterprise-terms-link">Privacy Policy</a> and <a href="/terms" target="_blank" rel="noopener noreferrer" className="enterprise-terms-link">Terms</a> <span className="enterprise-required-star">*</span>
                  </span>
                </label>

                <button
                  type="submit"
                  className="enterprise-submit-btn"
                  disabled={isSubmitting}
                >
                  <span>{isSubmitting ? 'Sending...' : 'Send Request'}</span>
                  <Send size={13} />
                </button>
              </div>

              {consentError && (
                <span className="enterprise-field-error-msg" role="alert" style={{ marginTop: '0.35rem' }}>
                  Please confirm you are 18+ and agree to the Privacy Policy and Terms to submit your request.
                </span>
              )}

              {submitError && (
                <div className="enterprise-inline-error" role="alert" aria-live="assertive">
                  <span className="enterprise-inline-error-row">
                    <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                    <span>{submitError.message}</span>
                  </span>
                  {submitError.showDirectFallback && (
                    <span className="enterprise-inline-error-fallbacks">
                      <a
                        href={buildWhatsAppUrl('Hi Gyan VaniAi, I tried submitting an enquiry on your website and would like to connect.')}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="enterprise-terms-link"
                        onClick={() => trackWhatsAppClick('contact_modal_error')}
                      >
                        Chat on WhatsApp
                      </a>
                      <a
                        href="mailto:contact@gyanvaniai.com?subject=Website%20Enquiry"
                        className="enterprise-terms-link"
                        onClick={() => trackEmailClick('contact_modal_error')}
                      >
                        Email contact@gyanvaniai.com
                      </a>
                    </span>
                  )}
                </div>
              )}

              {/* Instant WhatsApp & Telegram Options */}
              <div className="enterprise-instant-chat">
                <span>Prefer instant chat?</span>
                <div className="enterprise-instant-links">
                  <a
                    href={buildWhatsAppUrl('Hi Gyan VaniAi, I would like to connect regarding an inquiry.')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="enterprise-whatsapp-link"
                    onClick={() => trackWhatsAppClick('contact_modal')}
                  >
                    <WhatsAppIcon size={12} color="#25D366" />
                    Chat on WhatsApp
                  </a>
                  <span className="enterprise-instant-sep" aria-hidden="true">·</span>
                  <a
                    href={buildTelegramUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    id="link-modal-telegram"
                    className="enterprise-telegram-link"
                    onClick={() => trackTelegramClick('contact_modal')}
                    title={`Chat with ${CANONICAL_TELEGRAM_BOT_TAG} on Telegram`}
                  >
                    <TelegramIcon size={12} color="#2AABEE" />
                    Chat on Telegram
                  </a>
                </div>
              </div>
            </form>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
