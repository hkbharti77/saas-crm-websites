import React, { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ExternalLink, ArrowLeft } from 'lucide-react';
import SeoHead from '../components/SeoHead';
import TelegramIcon from '../components/icons/TelegramIcon';
import { CANONICAL_TELEGRAM_BOT_TAG, buildTelegramUrl } from '../config/entityIdentityConfig';
import { trackTelegramClick } from '../utils/analytics';

/**
 * Client-side fallback route for /telegram, /telegram-bot, and /bot.
 * Production edge routing (vercel.json) and Express (server.ts) return HTTP 301 directly
 * to https://t.me/Gyanvaniaibot; this component ensures SPA client navigation works identically.
 */
export default function TelegramBotRedirect() {
  const [searchParams] = useSearchParams();
  const startParam = searchParams.get('start') || '';
  const targetUrl = buildTelegramUrl(startParam);

  const hasTrackedRef = useRef(false);

  useEffect(() => {
    if (!hasTrackedRef.current) {
      hasTrackedRef.current = true;
      trackTelegramClick('route_redirect');
    }
    window.location.replace(targetUrl);
  }, [targetUrl]);

  return (
    <>
      <SeoHead
        title={`Redirecting to Telegram Bot (${CANONICAL_TELEGRAM_BOT_TAG}) | Gyan VaniAi`}
        description={`Connect directly with the official Gyan VaniAi Telegram AI Bot (${CANONICAL_TELEGRAM_BOT_TAG}).`}
        noindex
      />
      <section
        className="section"
        style={{
          minHeight: '65vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '6rem 1.5rem 4rem',
        }}
      >
        <div
          style={{
            maxWidth: '520px',
            width: '100%',
            textAlign: 'center',
            padding: '2.5rem 2rem',
            borderRadius: '1.25rem',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <div
            style={{
              width: '64px',
              height: '64px',
              margin: '0 auto 1.25rem',
              borderRadius: '9999px',
              background: 'linear-gradient(135deg, #2aabee 0%, #229ed9 100%)',
              color: '#ffffff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 24px rgba(34, 158, 217, 0.35)',
            }}
          >
            <TelegramIcon size={30} color="#ffffff" />
          </div>
          <h1 className="h2" style={{ marginBottom: '0.75rem' }}>
            Opening Telegram Bot
          </h1>
          <p className="text-muted" style={{ marginBottom: '1.75rem', lineHeight: 1.6 }}>
            Routing you to <strong>{CANONICAL_TELEGRAM_BOT_TAG}</strong> on Telegram. If Telegram does not open automatically, click below.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', alignItems: 'center' }}>
            <a
              href={targetUrl}
              rel="noopener noreferrer"
              className="btn btn-primary"
              style={{
                background: '#229ED9',
                borderColor: '#229ED9',
                color: '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.85rem 1.75rem',
                fontWeight: '700',
              }}
            >
              <TelegramIcon size={18} color="#ffffff" />
              <span>Open {CANONICAL_TELEGRAM_BOT_TAG}</span>
              <ExternalLink size={15} />
            </a>
            <Link
              to="/"
              className="text-muted"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.9rem',
                textDecoration: 'none',
                marginTop: '0.5rem',
              }}
            >
              <ArrowLeft size={15} />
              <span>Return to Gyan VaniAi Home</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
