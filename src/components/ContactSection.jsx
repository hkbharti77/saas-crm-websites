import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, Check, XCircle, CheckCircle2, Lock, MapPin, AlertCircle } from 'lucide-react';
import 'react-phone-number-input/style.css';
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input';
import { trackContactFormSubmit, trackEmailClick, trackTelegramClick, trackWhatsAppClick } from '../utils/analytics';
import { buildContactLeadPayload, submitContactLead } from '../services/contactService';
import {
  CONTACT_ERROR_MESSAGES,
  classifyContactError,
  isConfirmedContactSuccess,
} from '../utils/contactErrors';
import {
  CANONICAL_GOOGLE_MAPS_URL,
  CANONICAL_TELEGRAM_BOT_TAG,
  buildTelegramUrl,
  buildWhatsAppUrl,
} from '../config/entityIdentityConfig';
import TelegramIcon from './icons/TelegramIcon';
import './ContactSection.css';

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

const WhatsAppIcon = ({ size = 18, color = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.886-9.888 9.886m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
  </svg>
);

export default function ContactSection({ 
  eyebrow: _eyebrow = "Get in Touch",
  title = "Ready to transform your revenue operations?", 
  subtitle = "See how AI can automate your lead management, qualification, enrichment and customer conversations.",
  checklist = null,
  ctaImage = null,
  ctaImageAlt = "AI Agent Solution Architecture"
}) {
  const [phone, setPhone] = useState();
  const [values, setValues] = useState({ name: '', email: '', company: '', message: '' });
  const [honeypot, setHoneypot] = useState('');
  const [touched, setTouched] = useState({ name: false, email: false, company: false, phone: false, message: false });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [serverFieldErrors, setServerFieldErrors] = useState({});
  const [serviceType, setServiceType] = useState('');
  const isSubmittingRef = useRef(false);
  const hasSucceededRef = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const service = params.get('service');
    if (service && !values.message) {
       const serviceNames = {
         'crm-development': 'CRM Development',
         'ai-chatbots': 'AI Chatbots',
         'whatsapp-automation': 'WhatsApp Automation'
       };
       if(serviceNames[service]) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setServiceType(service);
          setValues(prev => ({...prev, message: `I am interested in your ${serviceNames[service]} services. Please provide more information.`}));
       }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      newErrors.name = 'Please enter your full name';
    }
    if (touched.email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) || values.email.length > 266)) {
      newErrors.email = 'Please enter a valid work email';
    }
    if (touched.company && values.company.length > 120) {
      newErrors.company = 'Company name must be 120 characters or fewer';
    }
    if (touched.phone && phone && !isValidPhoneNumber(phone)) {
      newErrors.phone = 'Please enter a valid phone number';
    }
    if (touched.message && (values.message.trim().length < 5 || values.message.length > 1000)) {
      newErrors.message = 'Please enter between 5 and 1000 characters';
    }
    return newErrors;
  };

  const [consentGiven, setConsentGiven] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [ndaRequired, setNdaRequired] = useState(false);

  const errors = getErrors();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingRef.current || hasSucceededRef.current || isSuccess) {
      return;
    }
    
    setTouched({ name: true, email: true, company: true, phone: true, message: true });
    setSubmitError(null);
    setServerFieldErrors({});

    const submitErrors = {};
    if (values.name.trim().length < 2 || values.name.length > 66) submitErrors.name = 'Please enter your full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) || values.email.length > 266) submitErrors.email = 'Please enter a valid work email';
    if (values.company.length > 120) submitErrors.company = 'Company name must be 120 characters or fewer';
    if (phone && !isValidPhoneNumber(phone)) submitErrors.phone = 'Please enter a valid phone number';
    if (values.message.trim().length < 5 || values.message.length > 1000) submitErrors.message = 'Please enter between 5 and 1000 characters';

    if (!consentGiven) {
      setConsentError(true);
    } else {
      setConsentError(false);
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

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      const payload = buildContactLeadPayload({
        name: values.name,
        email: values.email,
        phone: phone || '',
        company: values.company || '',
        subject: `Lead from ${values.company?.trim() || 'Website Contact Form'}`,
        message: values.message,
        channel: 'crm',
        source: 'website_contact_section',
        consent: consentGiven,
        consentVersion: 'DPDP-2023-v1',
        ndaRequired,
        honeypot,
        inquiryType: serviceType ? 'Service Inquiry' : 'demo_request',
      });

      const response = await submitContactLead(payload);

      const data = await response.json().catch(() => null);
      if (isConfirmedContactSuccess(response, data)) {
        hasSucceededRef.current = true;
        setIsSuccess(true);
        setSubmitError(null);
        setServerFieldErrors({});
        trackContactFormSubmit({
          form_name: 'contact_section',
          source: 'website_contact_section',
          inquiry_type: 'demo_request',
          ...(serviceType ? { service_type: serviceType } : {}),
        });
      } else {
        const classified = classifyContactError({ response, data });
        if (classified.field === 'consent') {
          setConsentError(true);
        } else if (classified.field) {
          const fieldLabels = {
            name: 'Please enter your full name',
            email: 'Please enter a valid work email',
            phone: 'Please enter a valid phone number',
            company: 'Company name must be 120 characters or fewer',
            message: 'Please enter between 5 and 1000 characters',
          };
          setServerFieldErrors({ [classified.field]: fieldLabels[classified.field] || CONTACT_ERROR_MESSAGES.validation });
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

  return (
    <section className="contact-section section" id="contact" style={{ background: 'transparent' }}>
      <div className="container" style={{ maxWidth: '1220px' }}>
        <div className="contact-grid">
          
          {/* Left Column: Heading, Description, Benefits, Direct Channels */}
          <div className="contact-info premium-card">
            <div>
<h2 className="contact-main-heading">{title}</h2>
              <p className="contact-main-desc">
                {subtitle}
              </p>

              {/* Core Value Checklist */}
              <div className="contact-checklist">
                {(checklist || [
                  'AI Lead Enrichment & Scoring',
                  'Intelligent Skill-Based Assignment',
                  '24/7 Autonomous AI Sales Agent',
                  'Omnichannel Communication Hub'
                ]).map((item, idx) => (
                  <div key={idx} className="contact-check-item">
                    <CheckCircle2 size={18} className="contact-check-icon" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {ctaImage && (
                <div className="seo-diagram-card" style={{ marginBottom: '1.25rem' }}>
                  <img 
                    src={ctaImage} 
                    alt={ctaImageAlt} 
                    width="540" 
                    height="405" 
                    style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'cover' }} 
                    loading="lazy" 
                  />
                </div>
              )}
            </div>

            <div className="contact-direct-channels">
              <div>
                <h3 className="h3 contact-channel-label">Office Location</h3>
                <p style={{ margin: 0 }}>
                  <a
                    href={CANONICAL_GOOGLE_MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    id="link-office-maps-contact"
                    className="contact-channel-link contact-channel-location"
                    title="View Gyan VaniAi Technologies on Google Maps"
                  >
                    <MapPin size={18} color="var(--primary-color)" />
                    <span>Gyan VaniAi Technologies ↗</span>
                  </a>
                </p>
              </div>
              <div>
                <h3 className="h3 contact-channel-label">WhatsApp Direct</h3>
                <p style={{ margin: 0 }}>
                  <a
                    href={buildWhatsAppUrl('Hi Gyan VaniAi, I would like to connect regarding your AI CRM solutions.')}
                    target="_blank"
                    rel="noopener noreferrer"
                    id="link-whatsapp-contact"
                    className="contact-channel-link contact-channel-whatsapp"
                    onClick={() => trackWhatsAppClick('contact-section')}
                  >
                    <WhatsAppIcon size={18} color="#25D366" />
                    <span>+91 87006 20913</span>
                  </a>
                </p>
              </div>
              <div>
                <h3 className="h3 contact-channel-label">Telegram AI Bot</h3>
                <p style={{ margin: 0 }}>
                  <a
                    href={buildTelegramUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    id="link-telegram-contact"
                    className="contact-channel-link contact-channel-telegram"
                    onClick={() => trackTelegramClick('contact-section')}
                  >
                    <TelegramIcon size={18} color="#2AABEE" />
                    <span>{CANONICAL_TELEGRAM_BOT_TAG}</span>
                  </a>
                </p>
              </div>
              <div>
                <h3 className="h3 contact-channel-label">Email</h3>
                <p style={{ margin: 0 }}>
                  <a
                    href="mailto:contact@gyanvaniai.com"
                    id="link-email-contact"
                    className="contact-channel-link contact-channel-email"
                    onClick={() => trackEmailClick('contact-section')}
                  >
                    contact@gyanvaniai.com
                  </a>
                </p>
              </div>
            </div>
          </div>
          
          {/* Right Column: Compact, Content-Driven Form Card */}
          <div className="contact-form-container premium-card">
            {isSuccess ? (
              <div className="contact-success-box" role="status" aria-live="polite">
                <CheckCircle size={56} color="var(--primary-color)" style={{ margin: '0 auto 1rem' }} />
                <h3 className="h3" style={{ marginBottom: '0.5rem', fontSize: '1.35rem' }}>
                  {CONTACT_ERROR_MESSAGES.success}
                </h3>
                <p className="text-muted" style={{ fontSize: '0.98rem', lineHeight: '1.55' }}>
                  A senior solutions architect will review your workflow and get back to you within 24 hours.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                {/* Invisible bot honeypot field */}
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

                {/* 1. Full Name */}
                <div className="form-group">
                  <label htmlFor="input-contact-name" className="form-label">
                    <span>Full Name</span>
                    {touched.name && !errors.name && <Check size={15} color="#10b981" />}
                    {touched.name && errors.name && <XCircle size={15} color="#ef4444" />}
                  </label>
                  <input
                    id="input-contact-name"
                    type="text"
                    name="name"
                    value={values.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`form-input ${errors.name ? 'error' : ''}`}
                    placeholder="Jane Doe"
                    maxLength={66}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'contact-name-error' : undefined}
                    required
                  />
                  {errors.name && <span id="contact-name-error" className="form-error-msg" role="alert">{errors.name}</span>}
                </div>

                {/* 2. Work Email */}
                <div className="form-group">
                  <label htmlFor="input-contact-email" className="form-label">
                    <span>Work Email</span>
                    {touched.email && !errors.email && <Check size={15} color="#10b981" />}
                    {touched.email && errors.email && <XCircle size={15} color="#ef4444" />}
                  </label>
                  <input
                    id="input-contact-email"
                    type="email"
                    name="email"
                    value={values.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`form-input ${errors.email ? 'error' : ''}`}
                    placeholder="name@company.com"
                    maxLength={266}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    required
                  />
                  {errors.email && <span id="contact-email-error" className="form-error-msg" role="alert">{errors.email}</span>}
                </div>

                {/* 3. Company Name */}
                <div className="form-group">
                  <label htmlFor="input-contact-company" className="form-label">
                    <span>Company Name</span>
                  </label>
                  <input
                    id="input-contact-company"
                    type="text"
                    name="company"
                    value={values.company}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`form-input ${errors.company ? 'error' : ''}`}
                    placeholder="Acme Corp"
                    maxLength={120}
                    aria-invalid={Boolean(errors.company)}
                    aria-describedby={errors.company ? 'contact-company-error' : undefined}
                  />
                  {errors.company && <span id="contact-company-error" className="form-error-msg" role="alert">{errors.company}</span>}
                </div>

                {/* 4. Phone Number (Optional) with Integrated Country Selector */}
                <div className="form-group">
                  <label htmlFor="input-contact-phone" className="form-label">
                    <span>Phone Number <span className="form-label-opt">(Optional)</span></span>
                    {touched.phone && phone && !errors.phone && <Check size={15} color="#10b981" />}
                    {touched.phone && errors.phone && <XCircle size={15} color="#ef4444" />}
                  </label>
                  <div className={`phone-input-unified ${errors.phone ? 'error' : ''}`}>
                    <PhoneInput
                      id="input-contact-phone"
                      international
                      defaultCountry="IN"
                      flagComponent={PhoneFlag}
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
                      onBlur={() => setTouched(prev => ({...prev, phone: true}))}
                      name="phone"
                      placeholder="Enter phone number"
                      className="form-input-phone"
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
                    />
                  </div>
                  {errors.phone && <span id="contact-phone-error" className="form-error-msg" role="alert">{errors.phone}</span>}
                </div>

                {/* 5. What are you looking for? */}
                <div className="form-group">
                  <label htmlFor="input-contact-message" className="form-label" style={{ justifyContent: 'space-between' }}>
                    <span>What are you looking for?</span>
                  </label>
                  <div className="textarea-wrapper">
                    <textarea
                      id="input-contact-message"
                      name="message"
                      value={values.message}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={`form-textarea ${errors.message ? 'error' : ''}`}
                      rows="3"
                      placeholder="Tell us about your team, CRM requirements, or automation goals..."
                      maxLength={1000}
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={errors.message ? 'contact-message-error' : undefined}
                      required
                    ></textarea>
                    <span className="char-counter" style={{ color: values.message.length > 1000 ? '#ef4444' : 'var(--text-muted)' }}>
                      {values.message.length}/1000
                    </span>
                  </div>
                  {errors.message && <span id="contact-message-error" className="form-error-msg" role="alert">{errors.message}</span>}
                </div>

                {/* NDA Optional Checkbox */}
                <div className="form-group" style={{ margin: '0.5rem 0 0 0' }}>
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', cursor: 'pointer', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    <input
                      type="checkbox"
                      checked={ndaRequired}
                      onChange={(e) => setNdaRequired(e.target.checked)}
                      style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: 'var(--primary-color)', marginTop: '1px', flexShrink: 0 }}
                    />
                    <span>
                      Mutual Non-Disclosure Agreement (NDA) required prior to code examination or architecture handover.{' '}
                      <span style={{ opacity: 0.6 }}>(OPTIONAL)</span>
                    </span>
                  </label>
                </div>

                {/* Terms and Privacy Agreement */}
                <div className="form-group" style={{ margin: '0.75rem 0 0.85rem 0' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    <input
                      type="checkbox"
                      checked={consentGiven}
                      onChange={(e) => {
                        setConsentGiven(e.target.checked);
                        if (e.target.checked) setConsentError(false);
                        if (submitError?.kind === 'validation') setSubmitError(null);
                      }}
                      style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: 'var(--primary-color)' }}
                      required
                    />
                    <span>
                      I confirm I am 18 years of age or older, and agree to the <Link to="/terms" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-color)', textDecoration: 'underline' }}>Terms &amp; Conditions</Link> and <Link to="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-color)', textDecoration: 'underline' }}>Privacy Policy</Link>.
                    </span>
                  </label>
                  {consentError && <span className="form-error-msg" role="alert">Please confirm you are 18+ and accept the Terms &amp; Privacy Policy to proceed.</span>}
                </div>

                {/* 6. CTA Button */}
                <button
                  id="btn-submit-contact-demo"
                  type="submit"
                  className="btn btn-primary contact-submit-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Booking Demo...' : 'Book a Demo →'}
                </button>

                {submitError && (
                  <div className="contact-inline-error" role="alert" aria-live="assertive">
                    <div className="contact-inline-error-row">
                      <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                      <span>{submitError.message}</span>
                    </div>
                    {submitError.showDirectFallback && (
                      <div className="contact-inline-error-fallbacks">
                        <a
                          href={buildWhatsAppUrl('Hi Gyan VaniAi, I tried submitting an enquiry on your website and would like to connect.')}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="contact-inline-error-link"
                          onClick={() => trackWhatsAppClick('contact_section_error')}
                        >
                          Chat on WhatsApp
                        </a>
                        <a
                          href="mailto:contact@gyanvaniai.com?subject=Website%20Enquiry"
                          className="contact-inline-error-link"
                          onClick={() => trackEmailClick('contact_section_error')}
                        >
                          Email contact@gyanvaniai.com
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {/* 7. Trust Microcopy */}
                <p className="contact-trust-microcopy">
                  <Lock size={12} className="microcopy-lock-icon" />
                  <span>Your information is kept private under our <Link to="/privacy" style={{ color: 'var(--primary-color)', textDecoration: 'underline', fontWeight: 500 }}>Privacy Policy</Link>. No spam.</span>
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
