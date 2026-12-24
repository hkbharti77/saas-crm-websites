import React, { useMemo } from 'react';
import './FestiveParticles.css';

const PALETTES = {
  'gold-sparkles': ['#FDE68A', '#F5D061', '#FFFFFF', '#E5C05B'],
  confetti: ['#FDE68A', '#FFFFFF', '#93C5FD', '#F5D061', '#6EE7B7'],
  tricolor: ['#FF9933', '#FFFFFF', '#34D399', '#FDE68A'],
  'holi-dots': ['#F472B6', '#FCD34D', '#34D399', '#60A5FA', '#C084FC'],
  'diwali-glow': ['#FDE68A', '#F59E0B', '#FEF3C7', '#FDBA74'],
};

/**
 * Refined GPU-only starlight particle layer (no blurry rectangles, no fireworks, no audio).
 * Automatically hides when user prefers reduced motion.
 */
export default function FestiveParticles({
  variant = 'gold-sparkles',
  mode = 'bar',
  count = 14,
  accentColor,
  zone = 'full',
}) {
  const particles = useMemo(() => {
    if (!variant || variant === 'none') return [];
    const palette = PALETTES[variant] || PALETTES['gold-sparkles'];
    const total = Math.max(0, Math.min(24, count));
    return Array.from({ length: total }, (_, i) => {
      const seed = (i * 37 + 11) % 100;
      const seedY = (i * 47 + 17) % 82;
      const color = accentColor && i % 3 === 0 ? accentColor : palette[i % palette.length];
      const isTinyStar = mode !== 'bar';
      return {
        id: i,
        left: `${(seed * 0.92 + 4).toFixed(1)}%`,
        top: `${(seedY + 8).toFixed(1)}%`,
        color,
        dur: `${(2.8 + (i % 4) * 0.65).toFixed(1)}s`,
        delay: `${((i % 6) * 0.42).toFixed(2)}s`,
        size: `${(isTinyStar ? 2 + (i % 3) * 0.9 : 2.5).toFixed(1)}px`,
        drift: `${(i % 2 === 0 ? 1 : -1) * (2 + (i % 3) * 2)}px`,
      };
    });
  }, [variant, mode, count, accentColor]);

  if (particles.length === 0) return null;

  const modeClass =
    mode === 'confetti'
      ? 'festive-particles--confetti'
      : mode === 'sparkles'
        ? 'festive-particles--sparkles'
        : 'festive-particles--bar';

  const zoneClass = zone === 'header' ? 'festive-particles--header-zone' : '';

  return (
    <div className={`festive-particles ${modeClass} ${zoneClass}`} aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className="festive-particle"
          style={{
            left: p.left,
            top: p.top,
            backgroundColor: p.color,
            boxShadow: `0 0 ${mode === 'bar' ? 4 : 8}px ${p.color}`,
            '--fp-dur': p.dur,
            '--fp-delay': p.delay,
            '--fp-size': p.size,
            '--fp-drift': p.drift,
          }}
        />
      ))}
    </div>
  );
}
