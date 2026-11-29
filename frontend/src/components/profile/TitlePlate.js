// The title chip — UI v3 (Nov 2026).
//
// Brief (Arjun, after the UI v3 port): every title looked boring and still wore
// the old dark-card style (tiny uppercase type, near-invisible common plate on
// light paper). Titles must match the flat, colourful minimalism AND say "look
// how rare this is" at a glance.
//
// Rules this keeps:
//   - ONE geometry for every tier (Arjun: "size should be same, design should be
//     different"). Nothing below is keyed by rarity for size.
//   - Flat only: solid colour blocks, no glow, shimmer, gradient or shadow
//     (memory feedback-no-neon-glow, docs/UI_DESIGN_SYSTEM.md §10).
//   - Rarity colours are the app's rarity colours (shop/shopModel.js RARITY):
//     common grey · rare sky · epic pink · legendary sun · mythic ink (inverse).
//
// The flex comes from a ladder where every step ADDS one physical thing, so a
// higher title visibly carries more than a lower one:
//
//   common     grey pill · art · name
//   rare       + sky colour
//   epic       + pink · trailing sparkle
//   legendary  + sun · dark crown cap · the art flips every 7s
//   mythic     the whole chip inverts · the full Phase palette as a
//              five-colour signature · the art flips every 7s
//
// Identity (which title) = its own full-colour Chunk drawing (art/titleDrawings.js),
// sitting at the front of the chip like a sticker. Every tier uses the same art size.
// API unchanged: titleKey / name / tier / size / showTier.

import { TitleArt } from '../art';

const BASE = { h: 32, font: 14.5, art: 27 };
const SCALE = { sm: 0.86, md: 1, lg: 1.15 };

// Fixed palette (constant in both themes — see UI_DESIGN_SYSTEM.md §2.1).
const P = {
  lime: '#D4F36B', sun: '#FFD25E', coral: '#FF9F82', sky: '#9DD3F7', pink: '#F6B3CE',
  ink: '#141416', skyInk: '#0B2E45', pinkInk: '#4B1530', sunInk: '#4A3500',
};
const SPECTRUM = [P.lime, P.sun, P.coral, P.sky, P.pink];

// Per-tier chip colours. The art brings its own colour, so no coin is needed.
const TIERS = {
  // --gm-track, not --gm-badge: badge is almost the paper colour, so a common
  // chip vanished on shop previews (which sit on paper).
  common:    { bg: 'var(--gm-track)', name: 'var(--gm-ink)' },
  rare:      { bg: P.sky,  name: P.skyInk },
  epic:      { bg: P.pink, name: P.pinkInk },
  legendary: { bg: P.sun,  name: P.sunInk },
  // Mythic follows the app's inverse rule: ink on light, near-white on dark —
  // either way it is the one chip that is the opposite of everything around it.
  mythic:    { bg: 'var(--gm-ink)', name: 'var(--gm-bg)' },
};

// Small filled marks, 24×24, drawn flat.
const SPARKLE = 'M12 1.5c.6 5.6 4.9 9.9 10.5 10.5-5.6.6-9.9 4.9-10.5 10.5C11.4 16.9 7.1 12.6 1.5 12 7.1 11.4 11.4 7.1 12 1.5z';
const CROWN = 'M3 19h18l1.2-11.5-5.7 4.3L12 4.5l-4.5 7.3-5.7-4.3z';

export default function TitlePlate({ titleKey, name, tier = 'common', size = 'md', showTier = false }) {
  const k = SCALE[size] ?? 1;
  const px = (n) => Math.round(n * k * 100) / 100;
  const t = TIERS[tier] || TIERS.common;
  const h = px(BASE.h);
  const coinD = px(BASE.h - 8);

  // Legendary + mythic art flips once every few seconds (tp-coin in index.css):
  // flat physical motion, the "this one is special" tell. Off for reduced motion.
  const spins = tier === 'legendary' || tier === 'mythic';
  const lead = (
    <span className={spins ? 'tp-coin' : undefined} style={{ display: 'inline-flex', flex: 'none', marginLeft: px(3) }}>
      <TitleArt titleKey={titleKey} size={px(BASE.art)} />
    </span>
  );

  // What sits after the name — the "trophy" that grows with rarity.
  let tail = null;
  if (tier === 'epic') {
    tail = (
      <svg viewBox="0 0 24 24" width={px(11)} height={px(11)} aria-hidden="true"
        style={{ flex: 'none', marginRight: px(11), fill: P.pinkInk }}>
        <path d={SPARKLE} />
      </svg>
    );
  } else if (tier === 'legendary') {
    tail = (
      <span style={{
        height: coinD, padding: `0 ${px(7)}px`, marginRight: px(4), flex: 'none', borderRadius: 999,
        background: P.ink, display: 'grid', placeItems: 'center',
      }}>
        <svg viewBox="0 0 24 24" width={px(13)} height={px(13)} aria-hidden="true" style={{ fill: P.sun }}>
          <path d={CROWN} />
        </svg>
      </span>
    );
  } else if (tier === 'mythic') {
    tail = (
      <span aria-hidden="true" style={{ display: 'inline-flex', gap: px(2), marginRight: px(11), flex: 'none' }}>
        {SPECTRUM.map((c) => (
          <span key={c} style={{ width: px(4), height: px(14), borderRadius: 999, background: c }} />
        ))}
      </span>
    );
  }

  // Names in a chip without a trailing mark need the same breathing room the
  // lead has, so every tier's text sits centred in its own colour field.
  const nameRight = tail ? px(8) : px(13);

  const tierTag = showTier ? (
    <span style={{
      fontFamily: "'Figtree', sans-serif", fontWeight: 800, fontSize: px(10.5),
      color: t.name, opacity: 0.62, marginRight: px(11), marginLeft: tail ? 0 : -px(5), flex: 'none',
      textTransform: 'capitalize', letterSpacing: 0,
    }}>{tier}</span>
  ) : null;

  return (
    <span
      style={{
        display: 'inline-flex', alignItems: 'center', overflow: 'hidden',
        height: h, borderRadius: 999, background: t.bg, color: t.name,
        fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: px(BASE.font),
        letterSpacing: '-0.015em', lineHeight: 1, whiteSpace: 'nowrap',
        verticalAlign: 'middle', maxWidth: '100%',
      }}
      data-testid="title-plate" data-title={titleKey} data-tier={tier} title={name}
    >
      {lead}
      <span style={{
        padding: `0 ${nameRight}px 0 ${px(5)}px`,
        overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0,
      }}>{name}</span>
      {tail}
      {tierTag}
    </span>
  );
}
