/**
 * Shared, customer-friendly contact form error classification and copy.
 * Never exposes backend ports, internal URLs, stack traces, raw server errors, or PII.
 */

export const CONTACT_ERROR_MESSAGES = Object.freeze({
  network:
    "We couldn't send your enquiry. Please check your internet connection and try again.",
  server:
    "We're unable to process your request right now. Please try again or contact us directly.",
  validation:
    'Please review the highlighted fields and try again.',
  rateLimit:
    'Please wait a moment before submitting another enquiry.',
  success:
    'Thank you! Your enquiry has been received.',
});

const BACKEND_CODE_TO_FIELD = Object.freeze({
  INVALID_NAME: 'name',
  INVALID_EMAIL: 'email',
  INVALID_PHONE: 'phone',
  INVALID_COMPANY: 'company',
  INVALID_MESSAGE: 'message',
  CONSENT_REQUIRED: 'consent',
});

export function mapBackendErrorCodeToField(code) {
  if (!code || typeof code !== 'string') return null;
  return BACKEND_CODE_TO_FIELD[code.trim().toUpperCase()] || null;
}

/**
 * Classifies a failed contact submission into a safe customer-facing error state.
 * Accepts `{ response, data, isOffline }`.
 */
export function classifyContactError({ response = null, data = null, isOffline = false } = {}) {
  if (isOffline || !response) {
    return {
      kind: 'network',
      message: CONTACT_ERROR_MESSAGES.network,
      field: null,
      showDirectFallback: true,
    };
  }

  const status = Number(response.status) || 0;

  if (status === 429) {
    return {
      kind: 'rate_limit',
      message: CONTACT_ERROR_MESSAGES.rateLimit,
      field: null,
      showDirectFallback: true,
    };
  }

  if (status === 400 || status === 422) {
    return {
      kind: 'validation',
      message: CONTACT_ERROR_MESSAGES.validation,
      field: mapBackendErrorCodeToField(data?.code),
      showDirectFallback: false,
    };
  }

  return {
    kind: 'server',
    message: CONTACT_ERROR_MESSAGES.server,
    field: null,
    showDirectFallback: true,
  };
}

/**
 * Safe check for confirmed backend lead creation response.
 */
export function isConfirmedContactSuccess(response, data) {
  return Boolean(response && response.ok && data && data.success !== false && !data.error);
}
