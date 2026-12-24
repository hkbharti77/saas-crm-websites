import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin } from 'lucide-react';
import { trackEmailClick, trackNewsletterSubscribe, trackTelegramClick, trackWhatsAppClick } from '../utils/analytics';
import { fetchLandingPageData } from '../services/landingPageService';
import { API_BASE_URL } from '../config/apiConfig';
import {
  CANONICAL_GOOGLE_MAPS_URL,
  CANONICAL_TELEGRAM_BOT_TAG,
  buildTelegramUrl,
  buildWhatsAppUrl,
} from '../config/entityIdentityConfig';
import TelegramIcon from './icons/TelegramIcon';
import { formatDynamicCopyright, getISTYear } from '../config/CampaignConfig';
import { useCampaignStatus } from '../hooks/useCampaignStatus';
import './Footer.css';

const FacebookIcon = ({ size = 20 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
  </svg>
);

const LinkedinIcon = ({ size = 20 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
    <rect x="2" y="9" width="4" height="12"></rect>
    <circle cx="4" cy="4" r="2"></circle>
  </svg>
);

const GithubIcon = ({ size = 20 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path>
  </svg>
);


const WhatsAppIcon = ({ size = 20, color = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.886-9.888 9.886m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
  </svg>
);

export default function Footer({
  tagline: customTagline,
  socialLinks: customSocialLinks,
  copyright: customCopyright,
}) {
  const { istYear } = useCampaignStatus();
  const resolvedYear = istYear || getISTYear();
  const [footerData, setFooterData] = useState({
    tagline: customTagline || 'Autonomous AI CRM and revenue operations software engineered for high-velocity teams.',
    socialLinks: customSocialLinks || {
      whatsapp: buildWhatsAppUrl('Hi Gyan VaniAi, I would like to connect regarding your AI CRM solutions.'),
      telegram: buildTelegramUrl(),
      email: 'mailto:contact@gyanvaniai.com',
      maps: CANONICAL_GOOGLE_MAPS_URL,
      facebook: 'https://www.facebook.com/gyanvaniai/',
      linkedin: 'https://www.linkedin.com/company/gyan-vaniai',
      github: 'https://github.com/gyanvaniai',
    },
    copyright: customCopyright || `© ${resolvedYear} Gyan VaniAi. All rights reserved.`,
  });

  useEffect(() => {
    if (customTagline && customSocialLinks) return;
    let mounted = true;
    fetchLandingPageData().then((data) => {
      if (mounted && data?.sections?.footer) {
        const f = data.sections.footer;
        setFooterData((prev) => ({
          tagline: customTagline || f.tagline || prev.tagline,
          socialLinks: customSocialLinks || (f.socialLinks ? {
            ...prev.socialLinks,
            ...f.socialLinks,
            telegram: f.socialLinks.telegram || prev.socialLinks.telegram,
          } : prev.socialLinks),
          copyright: customCopyright || f.copyright || prev.copyright,
        }));
      }
    });
    const handleUpdate = (e) => {
      if (mounted && e.detail?.sections?.footer) {
        const f = e.detail.sections.footer;
        setFooterData((prev) => ({
          tagline: customTagline || f.tagline || prev.tagline,
          socialLinks: customSocialLinks || (f.socialLinks ? {
            ...prev.socialLinks,
            ...f.socialLinks,
            telegram: f.socialLinks.telegram || prev.socialLinks.telegram,
          } : prev.socialLinks),
          copyright: customCopyright || f.copyright || prev.copyright,
        }));
      }
    };

    window.addEventListener('gyanvani:landing_page_updated', handleUpdate);
    return () => {
      mounted = false;
      window.removeEventListener('gyanvani:landing_page_updated', handleUpdate);
    };
  }, [customTagline, customSocialLinks, customCopyright]);

  const tagline = footerData.tagline;
  const socialLinks = footerData.socialLinks;
  const copyright = formatDynamicCopyright(footerData.copyright, resolvedYear);

  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [statusType, setStatusType] = useState('success'); // 'success' | 'info' | 'error'

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email || isSubmitting) return;

    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const cmsApiBase = API_BASE_URL;
      const response = await fetch(`${cmsApiBase}/api/public/newsletter/subscribe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          source: 'footer',
          consent: true,
          consentVersion: 'DPDP-2023-v2',
          _hp_company: honeypot,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        if (data.alreadySubscribed) {
          setStatusType('info');
          setStatusMessage("You're already subscribed to our newsletter.");
        } else {
          setStatusType('success');
          setStatusMessage('Thank you for subscribing! Stay tuned for updates.');
          setEmail('');
          trackNewsletterSubscribe();
        }
      } else {
        setStatusType('error');
        setStatusMessage(data.error || 'Failed to subscribe. Please try again.');
      }
    } catch (err) {
      console.warn('Newsletter subscription error:', err);
      setStatusType('error');
      setStatusMessage('Network connection error. Please try again shortly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <footer className="footer" id="footer">
      <div className="container footer-container">
        <div className="footer-top">
          <div className="footer-brand">
            <div className="logo" style={{ marginBottom: '1rem' }}>
              <img src="/logo-sm.webp" alt="" width="61" height="38" className="logo-img" style={{ display: 'block' }} loading="lazy" decoding="async" />
              <span className="logo-text">Gyan VaniAi</span>
            </div>
            <p className="text-muted text-sm" style={{ maxWidth: '300px' }}>
              {tagline}
            </p>
            <div className="social-links">
              {socialLinks.whatsapp && (
                <a
                  href={socialLinks.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  id="link-footer-whatsapp"
                  className="social-icon"
                  onClick={() => trackWhatsAppClick('footer')}
                  aria-label="Chat with us on WhatsApp"
                >
                  <WhatsAppIcon size={20} color="currentColor" />
                </a>
              )}
              {socialLinks.telegram && (
                <a
                  href={socialLinks.telegram}
                  target="_blank"
                  rel="noopener noreferrer"
                  id="link-footer-telegram"
                  className="social-icon"
                  onClick={() => trackTelegramClick('footer')}
                  aria-label={`Chat with Gyan VaniAi on Telegram (${CANONICAL_TELEGRAM_BOT_TAG})`}
                  title={`Telegram Bot (${CANONICAL_TELEGRAM_BOT_TAG})`}
                >
                  <TelegramIcon size={20} color="currentColor" />
                </a>
              )}
              {socialLinks.email && (
                <a
                  href={socialLinks.email.startsWith('mailto:') ? socialLinks.email : `mailto:${socialLinks.email}`}
                  id="link-footer-email"
                  className="social-icon"
                  onClick={() => trackEmailClick('footer')}
                  aria-label="Email Us"
                >
                  <Mail size={20} />
                </a>
              )}
              {socialLinks.maps && (
                <a
                  href={socialLinks.maps}
                  target="_blank"
                  rel="noopener noreferrer"
                  id="link-footer-maps"
                  className="social-icon"
                  aria-label="Find Gyan VaniAi Technologies on Google Maps"
                  title="Office Location on Google Maps"
                >
                  <MapPin size={20} />
                </a>
              )}
              {socialLinks.facebook && (
                <a href={socialLinks.facebook} target="_blank" rel="noopener noreferrer" className="social-icon" aria-label="Visit our Facebook page"><FacebookIcon size={20} /></a>
              )}
              {socialLinks.linkedin && (
                <a href={socialLinks.linkedin} target="_blank" rel="noopener noreferrer" className="social-icon" aria-label="Visit our LinkedIn page"><LinkedinIcon size={20} /></a>
              )}
              {socialLinks.github && (
                <a href={socialLinks.github} target="_blank" rel="noopener noreferrer" className="social-icon" aria-label="Visit Gyan VaniAi on GitHub"><GithubIcon size={20} /></a>
              )}
            </div>
          </div>

          <div className="footer-links">
            <div className="link-group">
              <h3 className="link-title">Product & Tools</h3>
              <Link to="/services/crm-development" className="footer-link">Platform & CRM</Link>
              <Link to="/services/whatsapp-coexistence" className="footer-link">WhatsApp Coexistence</Link>
              <Link to="/services/whatsapp-catalog-crm" className="footer-link">WhatsApp Catalog CRM</Link>
              <Link to="/tools/whatsapp-pricing-calculator" className="footer-link">WhatsApp Cost Calculator</Link>
              <Link to="/services/whatsapp-calling-agent" className="footer-link">WhatsApp Calling Agent</Link>
              <Link to="/services/voice-bot-assistant" className="footer-link">Voice AI Assistants</Link>
              <Link to="/services/ai-agent-development" className="footer-link">AI Agents & RAG</Link>
              <button
                type="button"
                className="footer-link footer-demo-link"
                onClick={() => window.dispatchEvent(new CustomEvent('open-live-demo'))}
              >
                Live CRM Demo (7-Day Trial)
              </button>
            </div>
            <div className="link-group">
              <h3 className="link-title">Enterprise Solutions</h3>
              <Link to="/services/sales-automation" className="footer-link">Sales Automation</Link>
              <Link to="/services/ai-chatbots" className="footer-link">AI Chatbots</Link>
              <Link to="/services/lead-management" className="footer-link">Lead Management</Link>
              <Link to="/services/hrms-development" className="footer-link">HRMS Solutions</Link>
              <Link to="/services/erp-development" className="footer-link">ERP Solutions</Link>
              <Link to="/services/web-development" className="footer-link">Websites &amp; Booking Portals</Link>
              <Link to="/services/mobile-app-development" className="footer-link">Mobile App Development</Link>
              <Link to="/services/website-whatsapp-booking-bihar" className="footer-link">WhatsApp Booking (Bihar)</Link>
              <Link to="/industries/enterprise" className="footer-link">Enterprise CRM</Link>
            </div>
            <div className="link-group">
              <h3 className="link-title">Resources & Guides</h3>
              <Link to="/compare" className="footer-link">Platform Comparisons</Link>
              <Link to="/compare/wati-vs-respond-io-vs-gyanvaniai" className="footer-link">Gyan VaniAi vs Wati &amp; Respond.io</Link>
              <Link to="/guides/crm-migration" className="footer-link">CRM Migration Guide</Link>
              <Link to="/resources" className="footer-link">Resources Hub</Link>
              <Link to="/resources/voice-ai-latency-benchmark" className="footer-link">Voice AI Latency Benchmark</Link>
              <Link to="/resources/sip-architecture" className="footer-link">SIP Architecture</Link>
              <Link to="/resources/voice-ai-infrastructure" className="footer-link">Voice AI Infrastructure</Link>
              <Link to="/resources/mcp-ai-agent-tool-calling" className="footer-link">MCP & Tool Calling Guide</Link>
              <Link to="/resources/where-to-find-us" className="footer-link">Where to Find Us</Link>
              <Link to="/blog" className="footer-link">Blog & Insights</Link>
              <Link to="/documentation" className="footer-link">Documentation</Link>
            </div>
            <div className="link-group">
              <h3 className="link-title">Company</h3>
              <Link to="/about" className="footer-link">About Us</Link>
              <a href={CANONICAL_GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer" className="footer-link">Office Location ↗</a>
              <Link to="/pricing" className="footer-link">Pricing Plans</Link>
              <Link to="/#contact" className="footer-link">Contact</Link>
              <Link to="/security" className="footer-link">Security Center</Link>
              <Link to="/privacy" className="footer-link">Privacy Policy</Link>
              <Link to="/terms" className="footer-link">Terms & Conditions</Link>
            </div>
          </div>

          <div className="footer-cta">
            <h3 className="link-title" style={{ letterSpacing: '0.08em', fontWeight: 800 }}>STAY UPDATED</h3>

            {statusMessage && (
              <div
                style={{
                  padding: '0.75rem 0.85rem',
                  marginBottom: '0.65rem',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  lineHeight: '1.4',
                  background:
                    statusType === 'success'
                      ? 'rgba(16, 185, 129, 0.12)'
                      : statusType === 'info'
                        ? 'rgba(56, 189, 248, 0.12)'
                        : 'rgba(239, 68, 68, 0.12)',
                  color:
                    statusType === 'success'
                      ? '#10b981'
                      : statusType === 'info'
                        ? '#38bdf8'
                        : '#ef4444',
                  border: `1px solid ${statusType === 'success'
                    ? 'rgba(16, 185, 129, 0.25)'
                    : statusType === 'info'
                      ? 'rgba(56, 189, 248, 0.25)'
                      : 'rgba(239, 68, 68, 0.25)'
                    }`,
                }}
              >
                {statusType === 'success' && '✓ '}
                {statusMessage}
              </div>
            )}

            <form onSubmit={handleSubscribe} className="newsletter-form">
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

              <div style={{ display: 'flex', gap: '0.5rem', width: '100%' }}>
                <input
                  type="email"
                  placeholder="Enter work email"
                  className="input-field"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isSubmitting}
                  aria-label="Work email for newsletter subscription"
                />

                <button
                  type="submit"
                  className="btn btn-primary btn-subscribe"
                  disabled={isSubmitting || !newsletterConsent}
                  aria-label="Subscribe to newsletter"
                >
                  <span>{isSubmitting ? 'Subscribing...' : 'Subscribe'}</span>
                </button>
              </div>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', cursor: 'pointer', fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.5rem', lineHeight: '1.4' }}>
                <input
                  type="checkbox"
                  checked={newsletterConsent}
                  onChange={(e) => setNewsletterConsent(e.target.checked)}
                  style={{ marginTop: '2px', cursor: 'pointer' }}
                  required
                />
                <span>
                  I consent to Gyan VaniAi sending me product updates and tech insights under India's <strong>DPDP Act, 2023</strong>. <Link to="/privacy" style={{ color: 'var(--primary-color)', textDecoration: 'underline' }}>Privacy Notice</Link>. Unsubscribe anytime with 1-click.
                </span>
              </label>
            </form>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="text-sm text-muted">
            {copyright} · <Link to="/privacy" className="link-inline">Privacy</Link> · <Link to="/terms" className="link-inline">Terms</Link> · <Link to="/security" className="link-inline">Security</Link> · <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('open-cookie-banner'))} className="link-inline" style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', cursor: 'pointer' }}>Cookie Settings</button> · <Link to="/unsubscribe" className="link-inline">Unsubscribe</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
