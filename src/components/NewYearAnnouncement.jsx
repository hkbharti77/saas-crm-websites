import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import FestiveParticles from './FestiveParticles';
import { getSafeCampaignUrl } from '../config/CampaignConfig';
import { useCampaignStatus } from '../hooks/useCampaignStatus';
import { trackBookDemo } from '../utils/analytics';
import './NewYearAnnouncement.css';

export default function NewYearAnnouncement() {
  const location = useLocation();
  const { campaign, isBarVisible, dismissBar } = useCampaignStatus();

  if (
    !isBarVisible ||
    !campaign ||
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/seo/')
  ) {
    return null;
  }

  const theme = campaign.theme || {};
  const bar = campaign.announcement || {};
  const ctaUrl = getSafeCampaignUrl(bar.ctaUrl, '/pricing/starter');
  const isInternalRoute = ctaUrl.startsWith('/');
  const isDemoModal = ctaUrl === '#demo-modal';

  const handleActionClick = (e) => {
    if (isDemoModal) {
      e.preventDefault();
      trackBookDemo('new_year_announcement');
      window.dispatchEvent(new CustomEvent('open-demo-modal', { detail: { source: 'new_year_announcement' } }));
    }
  };

  return (
    <div
      className="ny-bar"
      role="region"
      aria-label={campaign.name || 'Seasonal announcement'}
      style={{
        minHeight: `${bar.heightPx || 40}px`,
        background: `linear-gradient(90deg, ${theme.gradientFrom || '#0B1220'} 0%, ${theme.gradientTo || '#163A70'} 65%, ${theme.glowColor || '#2979FF'}55 100%)`,
        color: theme.textColor || '#FFFFFF',
        borderBottomColor: `${theme.accentColor || '#FFD700'}44`,
      }}
    >
      {bar.showParticles && (
        <FestiveParticles
          variant={theme.particleStyle || 'gold-sparkles'}
          mode="bar"
          count={16}
          accentColor={theme.accentColor || '#FFD700'}
        />
      )}

      <div className="ny-bar-inner">
        <span className="ny-bar-text">
          {bar.badgeEmoji && (
            <span className="ny-bar-emoji" aria-hidden="true">
              {bar.badgeEmoji}
            </span>
          )}
          <span>{bar.text}</span>
        </span>

        {bar.ctaLabel &&
          (isInternalRoute ? (
            <Link
              to={ctaUrl}
              className="ny-bar-cta"
              style={{ backgroundColor: theme.ctaColor || '#00C853' }}
            >
              <span>{bar.ctaLabel}</span>
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          ) : (
            <a
              href={ctaUrl}
              onClick={handleActionClick}
              className="ny-bar-cta"
              style={{ backgroundColor: theme.ctaColor || '#00C853' }}
              {...(!isDemoModal && /^https?:\/\//i.test(ctaUrl)
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {})}
            >
              <span>{bar.ctaLabel}</span>
              <ArrowRight size={13} aria-hidden="true" />
            </a>
          ))}
      </div>

      {bar.dismissible !== false && (
        <button
          type="button"
          className="ny-bar-close"
          onClick={dismissBar}
          aria-label="Dismiss announcement"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
