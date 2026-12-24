import React from 'react';
import { Sparkles } from 'lucide-react';
import { useCampaignStatus } from '../hooks/useCampaignStatus';

/**
 * Subtle CMS-driven festive pill displayed inside the Hero section.
 * Zero heavy animation or clutter; auto-hides when campaign expires in IST.
 */
export default function NewYearHeroBadge() {
  const { campaign, isHeroBadgeVisible } = useCampaignStatus();

  if (!isHeroBadgeVisible || !campaign?.heroBadge) return null;

  const theme = campaign.theme || {};
  const badge = campaign.heroBadge;
  const accent = theme.accentColor || '#FFD700';
  const glow = theme.glowColor || '#2979FF';

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.45rem',
        padding: '0.32rem 0.85rem',
        borderRadius: '999px',
        marginBottom: '0.9rem',
        fontSize: '0.76rem',
        fontWeight: 700,
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
        background: `linear-gradient(90deg, ${theme.cardColor || '#0B1220'}E6, ${glow}29)`,
        border: `1px solid ${accent}66`,
        color: theme.textColor || '#FFFFFF',
        boxShadow: `0 0 22px ${glow}2B`,
      }}
    >
      <Sparkles size={13} style={{ color: accent }} aria-hidden="true" />
      <span>{badge.text}</span>
      {badge.year && <span style={{ color: accent }}>{badge.year}</span>}
    </div>
  );
}
