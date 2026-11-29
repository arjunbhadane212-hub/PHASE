import { LeagueEmblem } from './art';

// Weekly-league emblem — hand-drawn "Chunk" badges from src/art/phaseArt.js.
// Families are told apart by SILHOUETTE, not just colour:
//   hex crest (Bronze/Silver/Gold, 1–3 jewels) · octagon gem (Platinum diamond,
//   Nova star, Eclipse moon) · flame crest (Zenith sun, Vertex arrowhead, Apex
//   winged flame) · Prime = black seal, gold crown, gold laurel.
// `current` adds an ink ring under the badge; `plate`/`glow` are legacy props.
export default function TierEmblem({ tier, size = 56, locked = false, current = false, className = '', plate, glow }) { // eslint-disable-line no-unused-vars
  return (
    <span className={`relative inline-flex items-center justify-center flex-none ${className}`} style={{ width: size, height: size }}>
      {/* Locked tiers still show their REAL badge, greyed — you can see the prize. */}
      <LeagueEmblem tier={tier} size={size} style={locked ? { filter: 'grayscale(0.9)', opacity: 0.45 } : undefined} />
      {current && !locked && (
        <span aria-hidden className="absolute left-1/2 -translate-x-1/2 rounded-full bg-[color:var(--gm-ink)]"
          style={{ bottom: -Math.max(3, size * 0.08), width: size * 0.36, height: Math.max(3, size * 0.06) }} />
      )}
    </span>
  );
}
