import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  ShieldCheck,
  MailX,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Info,
  Mail,
  MessageSquare,
  Loader2,
} from 'lucide-react';
import SeoHead from '../components/SeoHead';
import { API_BASE_URL } from '../config/apiConfig';
import {
  CANONICAL_TELEGRAM_BOT_TAG,
  buildTelegramUrl,
  buildWhatsAppUrl,
} from '../config/entityIdentityConfig';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const UNSUBSCRIBE_MESSAGES = Object.freeze({
  INVALID_TOKEN:
    'This unsubscribe link is invalid or cannot be used for this account. You can submit a manual opt-out request below.',
  MISSING_TOKEN:
    'No unsubscribe token was found in this link. Please submit a manual opt-out request below.',
  TOKEN_EXPIRED:
    'This unsubscribe link has expired for your security. Please submit a manual opt-out request below.',
  RATE_LIMIT_EXCEEDED:
    'Please wait a moment before trying again.',
  SERVICE_UNAVAILABLE:
    'Our unsubscribe service is temporarily unavailable. Please try again shortly or use one of the direct contact options below.',
  MANUAL_SUBMIT_ERROR:
    'We could not record your request right now. Please try again shortly or use one of the direct contact channels below.',
  MANUAL_NETWORK_ERROR:
    'We could not connect to our service. Please check your internet connection and try again.',
});

function mapUnsubscribeErrorMessage(code) {
  if (!code || typeof code !== 'string') {
    return UNSUBSCRIBE_MESSAGES.SERVICE_UNAVAILABLE;
  }
  return UNSUBSCRIBE_MESSAGES[code.trim().toUpperCase()] || UNSUBSCRIBE_MESSAGES.SERVICE_UNAVAILABLE;
}

const REASONS = [
  { id: 'too_frequent', label: 'Messages are too frequent' },
  { id: 'not_relevant', label: 'Content is no longer relevant to my workflow' },
  { id: 'never_signed_up', label: 'I did not request these communications' },
  { id: 'different_address', label: 'I am switching to a different email address' },
  { id: 'other', label: 'Other / withdraw all marketing consent' },
];

/**
 * Privacy-hardened /unsubscribe & Consent Withdrawal page.
 *
 * - Visiting with `?token=` performs a strictly READ-ONLY GET verification (`/api/public/unsubscribe/verify`).
 *   Automated email scanners and link previews never mutate subscription state.
 * - Actual opt-out runs ONLY after explicit click on "Confirm Unsubscribe" (`POST /api/public/unsubscribe`).
 * - Raw backend error strings are NEVER displayed — only approved code-mapped messages.
 * - Preserves `POST /api/public/privacy-requests` as manual DPDP Act 2023 fallback.
 * - Optional analytics, third-party trackers, and campaign popups remain completely suppressed on this route.
 */
export default function Unsubscribe() {
  const [searchParams] = useSearchParams();
  const rawToken = (searchParams.get('token') || '').trim();
  const tenantParam = (searchParams.get('tenant') || 'crm').trim().toLowerCase();
  const hasTokenParam = Boolean(rawToken);

  // Token-verified flow state:
  // 'manual_only' | 'verifying' | 'confirm_required' | 'unsubscribing' | 'unsubscribed' |
  // 'already_unsubscribed' | 'invalid_link' | 'expired_link' | 'service_unavailable'
  const [tokenState, setTokenState] = useState(hasTokenParam ? 'verifying' : 'manual_only');
  const [tokenMessage, setTokenMessage] = useState('');
  const [retrySeq, setRetrySeq] = useState(0);
  const confirmInFlightRef = useRef(false);

  // Manual fallback privacy request state
  const [showManualForm, setShowManualForm] = useState(!hasTokenParam);
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [selectedReason, setSelectedReason] = useState('too_frequent');
  const [customReason, setCustomReason] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [requestState, setRequestState] = useState('idle'); // idle | recorded | already_recorded | error
  const [ticketId, setTicketId] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const isSubmittingRef = useRef(false);

  // Read-only token verification (GET never mutates subscription status)
  useEffect(() => {
    if (!hasTokenParam) {
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    async function verifyToken() {
      setTokenState('verifying');
      setTokenMessage('');
      try {
        const query = new URLSearchParams({ token: rawToken });
        if (tenantParam) query.set('tenant', tenantParam);

        const response = await fetch(
          `${API_BASE_URL}/api/public/unsubscribe/verify?${query.toString()}`,
          {
            method: 'GET',
            headers: { Accept: 'application/json' },
            signal: controller.signal,
            referrerPolicy: 'no-referrer',
            cache: 'no-store',
          }
        );

        const data = await response.json().catch(() => null);
        if (cancelled) return;

        if (response.ok && data && data.valid === true) {
          if (data.alreadyUnsubscribed || data.status === 'unsubscribed') {
            setTokenState('already_unsubscribed');
          } else {
            setTokenState('confirm_required');
          }
          setShowManualForm(false);
          return;
        }

        const code = typeof data?.code === 'string' ? data.code.toUpperCase() : '';
        if (response.status === 410 || code === 'TOKEN_EXPIRED') {
          setTokenState('expired_link');
          setTokenMessage(UNSUBSCRIBE_MESSAGES.TOKEN_EXPIRED);
          setShowManualForm(true);
        } else if (response.status === 400 || code === 'INVALID_TOKEN' || code === 'MISSING_TOKEN') {
          setTokenState('invalid_link');
          setTokenMessage(mapUnsubscribeErrorMessage(code || 'INVALID_TOKEN'));
          setShowManualForm(true);
        } else if (response.status === 429 || code === 'RATE_LIMIT_EXCEEDED') {
          setTokenState('service_unavailable');
          setTokenMessage(UNSUBSCRIBE_MESSAGES.RATE_LIMIT_EXCEEDED);
        } else {
          setTokenState('service_unavailable');
          setTokenMessage(UNSUBSCRIBE_MESSAGES.SERVICE_UNAVAILABLE);
          setShowManualForm(true);
        }
      } catch {
        if (cancelled) return;
        setTokenState('service_unavailable');
        setTokenMessage(UNSUBSCRIBE_MESSAGES.SERVICE_UNAVAILABLE);
        setShowManualForm(true);
      } finally {
        clearTimeout(timer);
      }
    }

    verifyToken();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [hasTokenParam, rawToken, tenantParam, retrySeq]);

  const handleConfirmUnsubscribe = async () => {
    if (confirmInFlightRef.current || tokenState !== 'confirm_required') return;
    confirmInFlightRef.current = true;
    setTokenState('unsubscribing');
    setTokenMessage('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/public/unsubscribe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        body: JSON.stringify({
          token: rawToken,
          tenant: tenantParam || 'crm',
        }),
      });

      const data = await response.json().catch(() => null);
      if (response.ok && data && (data.ok === true || data.success === true)) {
        setTokenState(data.alreadyUnsubscribed ? 'already_unsubscribed' : 'unsubscribed');
        return;
      }

      const code = typeof data?.code === 'string' ? data.code.toUpperCase() : '';
      if (response.status === 410 || code === 'TOKEN_EXPIRED') {
        setTokenState('expired_link');
        setTokenMessage(UNSUBSCRIBE_MESSAGES.TOKEN_EXPIRED);
        setShowManualForm(true);
      } else if (response.status === 400 || code === 'INVALID_TOKEN' || code === 'MISSING_TOKEN') {
        setTokenState('invalid_link');
        setTokenMessage(mapUnsubscribeErrorMessage(code || 'INVALID_TOKEN'));
        setShowManualForm(true);
      } else if (response.status === 429 || code === 'RATE_LIMIT_EXCEEDED') {
        setTokenState('confirm_required');
        setTokenMessage(UNSUBSCRIBE_MESSAGES.RATE_LIMIT_EXCEEDED);
      } else {
        setTokenState('service_unavailable');
        setTokenMessage(UNSUBSCRIBE_MESSAGES.SERVICE_UNAVAILABLE);
        setShowManualForm(true);
      }
    } catch {
      setTokenState('service_unavailable');
      setTokenMessage(UNSUBSCRIBE_MESSAGES.SERVICE_UNAVAILABLE);
      setShowManualForm(true);
    } finally {
      confirmInFlightRef.current = false;
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingRef.current || requestState === 'recorded' || requestState === 'already_recorded') {
      return;
    }

    const trimmedName = nameInput.trim();
    const trimmedEmail = emailInput.trim();

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setErrorMessage('Please enter your name (2 to 100 characters) so our Grievance Officer can verify the request.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail) || trimmedEmail.length > 255) {
      setErrorMessage('Please provide a valid email address for opt-out processing.');
      return;
    }

    const reasonEntry = REASONS.find((r) => r.id === selectedReason);
    const reasonText =
      selectedReason === 'other' && customReason.trim()
        ? customReason.trim().slice(0, 300)
        : reasonEntry?.label || 'Email opt-out request';

    // Never transmit raw URL token to privacy-requests endpoint
    const description = `Email unsubscribe & marketing consent withdrawal request submitted via /unsubscribe. Reason: ${reasonText}.`;

    isSubmittingRef.current = true;
    setSubmitting(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/public/privacy-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          requestType: 'Consent Withdrawal',
          description,
          channel: 'crm',
          source: 'website_unsubscribe_page',
          _hp_company: honeypot,
        }),
      });

      const data = await response.json().catch(() => null);

      if (response.ok && data && data.success === true && data.ticketId) {
        setTicketId(String(data.ticketId));
        if (data.duplicate === true) {
          setRequestState('already_recorded');
          setStatusMessage('A recent opt-out request for this email is already being processed by our team.');
        } else {
          setRequestState('recorded');
          setStatusMessage('Your consent withdrawal and email opt-out request has been recorded for processing.');
        }
      } else {
        setRequestState('error');
        const code = typeof data?.code === 'string' ? data.code.toUpperCase() : '';
        setErrorMessage(
          code === 'RATE_LIMIT_EXCEEDED'
            ? UNSUBSCRIBE_MESSAGES.RATE_LIMIT_EXCEEDED
            : UNSUBSCRIBE_MESSAGES.MANUAL_SUBMIT_ERROR
        );
      }
    } catch {
      setRequestState('error');
      setErrorMessage(UNSUBSCRIBE_MESSAGES.MANUAL_NETWORK_ERROR);
    } finally {
      isSubmittingRef.current = false;
      setSubmitting(false);
    }
  };

  const effectiveTokenState = hasTokenParam ? tokenState : 'manual_only';
  const effectiveShowManualForm = !hasTokenParam || showManualForm;
  const isTokenCompleted = effectiveTokenState === 'unsubscribed' || effectiveTokenState === 'already_unsubscribed';
  const isManualCompleted = requestState === 'recorded' || requestState === 'already_recorded';
  const isPositiveState = isTokenCompleted || isManualCompleted;

  const heading = (() => {
    if (effectiveTokenState === 'verifying') return 'Verifying Unsubscribe Link';
    if (effectiveTokenState === 'confirm_required' || effectiveTokenState === 'unsubscribing') return 'Confirm Unsubscribe';
    if (effectiveTokenState === 'unsubscribed') return 'Successfully Unsubscribed';
    if (effectiveTokenState === 'already_unsubscribed') return 'Already Unsubscribed';
    if (effectiveTokenState === 'expired_link') return 'Unsubscribe Link Expired';
    if (effectiveTokenState === 'invalid_link') return 'Invalid Unsubscribe Link';
    if (effectiveTokenState === 'service_unavailable') return 'Service Temporarily Unavailable';
    if (requestState === 'already_recorded') return 'Request Already Recorded';
    if (requestState === 'recorded') return 'Opt-Out Request Recorded';
    return 'Email Preferences & Opt-Out';
  })();

  return (
    <div
      className="unsubscribe-page"
      style={{
        minHeight: '80vh',
        padding: '6.5rem 1.5rem 4rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <SeoHead
        title="Email Preferences & Unsubscribe | Gyan VaniAi"
        description="Manage email communication preferences or submit a consent withdrawal request to Gyan VaniAi."
        noindex={true}
      />
      <Helmet>
        <meta name="referrer" content="no-referrer" />
      </Helmet>

      <div
        style={{
          maxWidth: '560px',
          width: '100%',
          background: 'var(--bg-card, rgba(15, 23, 42, 0.85))',
          backdropFilter: 'blur(16px)',
          border: '1px solid var(--border-color, rgba(255, 255, 255, 0.12))',
          borderRadius: '16px',
          padding: '2.5rem 2rem',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.25)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '14px',
              background: isPositiveState ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.12)',
              color: isPositiveState ? '#10b981' : '#ef4444',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem',
            }}
          >
            {effectiveTokenState === 'verifying' ? (
              <Loader2 size={28} className="animate-spin" aria-hidden="true" />
            ) : isPositiveState ? (
              <CheckCircle2 size={30} aria-hidden="true" />
            ) : (
              <MailX size={30} aria-hidden="true" />
            )}
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 0.5rem 0', color: 'var(--text-primary)' }}>
            {heading}
          </h1>
          <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
            {effectiveTokenState === 'verifying' && 'Checking your unsubscribe link safely without changing your preferences.'}
            {(effectiveTokenState === 'confirm_required' || effectiveTokenState === 'unsubscribing') &&
              'Click the button below to unsubscribe from Gyan VaniAi marketing emails. Essential transactional and security messages are not affected.'}
            {effectiveTokenState === 'unsubscribed' &&
              'You have been removed from future Gyan VaniAi marketing emails. Essential transactional messages remain unaffected.'}
            {effectiveTokenState === 'already_unsubscribed' &&
              'This subscription is already opted out of marketing emails. No further action is required.'}
            {(effectiveTokenState === 'manual_only' || effectiveTokenState === 'invalid_link' || effectiveTokenState === 'expired_link' || effectiveTokenState === 'service_unavailable') &&
              !isManualCompleted &&
              'Visiting this page alone never changes your preferences. Use the options below to manage marketing communications.'}
            {isManualCompleted &&
              'Your manual consent withdrawal request has been logged with our Grievance Officer.'}
          </p>
        </div>

        {/* Token Status Alert */}
        {tokenMessage && !isTokenCompleted && !isManualCompleted && (
          <div
            role="alert"
            aria-live="assertive"
            style={{
              background: effectiveTokenState === 'service_unavailable' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(56, 189, 248, 0.1)',
              border: `1px solid ${effectiveTokenState === 'service_unavailable' ? 'rgba(245, 158, 11, 0.35)' : 'rgba(56, 189, 248, 0.3)'}`,
              color: effectiveTokenState === 'service_unavailable' ? '#f59e0b' : '#38bdf8',
              borderRadius: '10px',
              padding: '0.85rem 1rem',
              fontSize: '0.85rem',
              lineHeight: 1.5,
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.6rem',
            }}
          >
            <Info size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <span>{tokenMessage}</span>
          </div>
        )}

        {/* Confirmation Required State */}
        {(effectiveTokenState === 'confirm_required' || effectiveTokenState === 'unsubscribing') && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <button
              type="button"
              id="btn-confirm-unsubscribe"
              onClick={handleConfirmUnsubscribe}
              disabled={effectiveTokenState === 'unsubscribing'}
              className="btn btn-primary"
              style={{
                width: '100%',
                padding: '0.85rem',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.95rem',
                cursor: effectiveTokenState === 'unsubscribing' ? 'not-allowed' : 'pointer',
              }}
            >
              {effectiveTokenState === 'unsubscribing' ? 'Unsubscribing...' : 'Confirm Unsubscribe'}
            </button>
            <Link
              to="/"
              style={{
                textAlign: 'center',
                color: 'var(--text-secondary)',
                textDecoration: 'none',
                fontSize: '0.88rem',
              }}
            >
              Cancel and return to homepage
            </Link>
          </div>
        )}

        {/* Retry button for temporary service errors */}
        {effectiveTokenState === 'service_unavailable' && hasTokenParam && (
          <button
            type="button"
            onClick={() => setRetrySeq((n) => n + 1)}
            className="btn btn-outline"
            style={{ width: '100%', marginBottom: '1.25rem', padding: '0.7rem', borderRadius: '8px', fontWeight: 600 }}
          >
            Try Verifying Again
          </button>
        )}

        {/* Completed Token Unsubscribe */}
        {isTokenCompleted && (
          <div role="status" aria-live="polite" style={{ marginBottom: '1.25rem', textAlign: 'center' }}>
            <Link
              to="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                color: 'var(--primary-color)',
                textDecoration: 'none',
                fontSize: '0.92rem',
                fontWeight: 600,
              }}
            >
              <ArrowLeft size={16} aria-hidden="true" /> Return to Gyan VaniAi Homepage
            </Link>
          </div>
        )}

        {/* Completed Manual Privacy Request Fallback */}
        {isManualCompleted && (
          <div role="status" aria-live="polite" style={{ marginTop: '1.25rem' }}>
            <div
              style={{
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.28)',
                color: '#10b981',
                borderRadius: '10px',
                padding: '1rem',
                fontSize: '0.9rem',
                lineHeight: 1.55,
                marginBottom: '1.5rem',
              }}
            >
              <p style={{ margin: '0 0 0.5rem 0', fontWeight: 600 }}>{statusMessage}</p>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                Reference Ticket: <code style={{ fontWeight: 700 }}>{ticketId}</code>
              </p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <Link
                to="/"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                  color: 'var(--primary-color)',
                  textDecoration: 'none',
                  fontSize: '0.92rem',
                  fontWeight: 600,
                }}
              >
                <ArrowLeft size={16} aria-hidden="true" /> Return to Gyan VaniAi Homepage
              </Link>
            </div>
          </div>
        )}

        {/* Manual DPDP Consent Withdrawal Fallback Form */}
        {effectiveShowManualForm && !isTokenCompleted && !isManualCompleted && (
          <form onSubmit={handleManualSubmit} noValidate>
            {errorMessage && (
              <div
                role="alert"
                aria-live="assertive"
                style={{
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#ef4444',
                  borderRadius: '8px',
                  padding: '0.75rem 0.9rem',
                  fontSize: '0.85rem',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.5rem',
                }}
              >
                <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <input
              type="text"
              name="_hp_company"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }}
            />

            <div style={{ marginBottom: '1rem' }}>
              <label
                htmlFor="unsub-name"
                style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem' }}
              >
                Your Name
              </label>
              <input
                id="unsub-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Full name"
                maxLength={100}
                required
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  background: 'rgba(255, 255, 255, 0.05)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  fontSize: '0.925rem',
                }}
              />
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <label
                htmlFor="unsub-email"
                style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem' }}
              >
                Email Address to Opt Out
              </label>
              <input
                id="unsub-email"
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="name@company.com"
                maxLength={255}
                required
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  background: 'rgba(255, 255, 255, 0.05)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  fontSize: '0.925rem',
                }}
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <span style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                Reason (Optional)
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {REASONS.map((r) => (
                  <label
                    key={r.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      fontSize: '0.85rem',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                      padding: '0.2rem 0',
                    }}
                  >
                    <input
                      type="radio"
                      name="unsubscribe_reason"
                      value={r.id}
                      checked={selectedReason === r.id}
                      onChange={() => setSelectedReason(r.id)}
                    />
                    <span>{r.label}</span>
                  </label>
                ))}
              </div>

              {selectedReason === 'other' && (
                <input
                  type="text"
                  placeholder="Optional details"
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  maxLength={300}
                  aria-label="Additional details"
                  style={{
                    width: '100%',
                    marginTop: '0.5rem',
                    padding: '0.6rem 0.85rem',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color)',
                    background: 'rgba(255, 255, 255, 0.04)',
                    color: 'var(--text-primary)',
                    fontSize: '0.85rem',
                  }}
                />
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary"
              style={{
                width: '100%',
                padding: '0.85rem',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.95rem',
                cursor: submitting ? 'not-allowed' : 'pointer',
              }}
            >
              {submitting ? 'Submitting Opt-Out Request...' : 'Submit Opt-Out Request'}
            </button>
          </form>
        )}

        {/* Verified direct contact fallback */}
        <div
          style={{
            marginTop: '1.75rem',
            paddingTop: '1.25rem',
            borderTop: '1px solid var(--border-color, rgba(255, 255, 255, 0.1))',
            fontSize: '0.84rem',
            color: 'var(--text-secondary)',
            lineHeight: 1.55,
          }}
        >
          <p style={{ margin: '0 0 0.65rem 0', fontWeight: 600, color: 'var(--text-primary)' }}>
            Direct verified opt-out channels
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginBottom: '0.75rem' }}>
            <a
              href="mailto:contact@gyanvaniai.com?subject=Unsubscribe%20%2F%20Consent%20Withdrawal%20Request"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--primary-color)', textDecoration: 'none' }}
            >
              <Mail size={14} aria-hidden="true" /> contact@gyanvaniai.com
            </a>
            <a
              href={buildWhatsAppUrl('STOP — Please unsubscribe me from marketing communications.')}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--primary-color)', textDecoration: 'none' }}
            >
              <MessageSquare size={14} aria-hidden="true" /> WhatsApp (+91 87006 20913)
            </a>
            <a
              href={buildTelegramUrl()}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--primary-color)', textDecoration: 'none' }}
            >
              Telegram ({CANONICAL_TELEGRAM_BOT_TAG})
            </a>
          </div>
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <ShieldCheck size={13} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: '4px' }} aria-hidden="true" />
            To stop WhatsApp broadcasts immediately, reply <strong>STOP</strong>, <strong>CANCEL</strong>, or{' '}
            <strong>UNSUBSCRIBE</strong>. Optional analytics and third-party trackers are disabled on this page.
          </p>
        </div>
      </div>
    </div>
  );
}
