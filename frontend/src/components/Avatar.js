// <Avatar> — the one place a user's picture renders. Shows the chosen default
// profile picture (one of 15, art/phaseArt.js AVATARS) when the user has an
// avatar_id, otherwise falls back to their initials on the neutral badge
// surface (the old behaviour, so nothing is ever blank).
//
// The avatar art is real Chunk markup (slab masks use the "§" id token), so it
// goes through svgDoc + uniq with a per-instance prefix, exactly like the
// components/art renderers — two copies on one page never share a mask id.
//
// Props: avatarId, name (initials fallback + a11y label), size (px),
// shape ('circle' | 'rounded'), ring ({ width, color }), className, style.

import { useId, useMemo } from 'react';
import { avatarArt, svgDoc, uniq } from '../art/phaseArt';

function initials(name) {
  if (!name) return 'PH';
  return name.replace(/[^a-zA-Z]/g, '').slice(0, 2).toUpperCase() || 'PH';
}

export default function Avatar({ avatarId, name, size = 40, shape = 'circle', ring, className = '', style }) {
  const prefix = 'av' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const html = useMemo(
    () => (avatarId ? uniq(svgDoc(avatarArt(avatarId), '0 0 100 100'), prefix) : null),
    [avatarId, prefix]
  );

  const radius = shape === 'circle' ? '50%' : Math.round(size * 0.28);
  const base = {
    width: size,
    height: size,
    borderRadius: radius,
    ...(ring ? { boxShadow: `0 0 0 ${ring.width ?? 3}px ${ring.color ?? 'var(--gm-card)'}` } : {}),
    ...style,
  };

  if (html) {
    return (
      <span
        className={`inline-block flex-none overflow-hidden leading-none [&>svg]:block [&>svg]:w-full [&>svg]:h-full ${className}`}
        style={base}
        role="img"
        aria-label={name ? `${name}'s profile picture` : 'Profile picture'}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className={`inline-flex flex-none items-center justify-center font-display font-black ${className}`}
      style={{ ...base, background: 'var(--gm-badge)', color: 'var(--gm-ink)', fontSize: Math.round(size * 0.36) }}
      aria-label={name || 'Profile picture'}
    >
      {initials(name)}
    </span>
  );
}
