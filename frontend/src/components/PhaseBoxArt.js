// Shared loot-box artwork (v5 — Dec 2026: clean 3D gift boxes).
// The drawings live in art/phaseArt.js (boxArt / BOX3D) so the app and the
// Desktop reference sheets render the same boxes: Starter grey · Delta sky ·
// Phase charcoal with gold ribbon + trim and a lime gem. Two ribbons cross over
// the lid with the tier emblem on a medallion. The lid is its own group so the
// opening sequence can lift / spin it off, revealing the light in the mouth.
import { boxArt } from '../art/phaseArt';

// accent = vivid (beams on the dark opening screen) · text = deep, for labels on
// light cards (UI v3 rule: pastels are never text on paper).
export const BOX_TIERS = {
  starter: { key: 'starter', label: 'STARTER', accent: '#C9C3B3', text: '#77715F', glow: '#FFF3D6' },
  delta:   { key: 'delta',   label: 'DELTA',   accent: '#4FAEE6', text: '#1F6FA3', glow: '#DDF2FF' },
  phase:   { key: 'phase',   label: 'PHASE',   accent: '#D4F36B', text: '#4F6115', glow: '#EAFBB0', legendary: true },
};

export const tierFor = (id) => BOX_TIERS[id] || BOX_TIERS.starter;

export default function PhaseBoxArt({ tier = 'starter', className = '', style, lidLift = 0, lidSpin = 0 }) {
  const art = boxArt(BOX_TIERS[tier] ? tier : 'starter');
  const lidY = -lidLift * 34;            // viewBox units the lid rises
  const open = Math.min(lidLift * 1.1, 1);
  return (
    <svg viewBox="-4 -4 128 128" className={className} aria-hidden="true" style={{ overflow: 'visible', ...style }}>
      {lidLift > 0.01 && <g opacity={open} dangerouslySetInnerHTML={{ __html: art.glow }} />}
      <g dangerouslySetInnerHTML={{ __html: art.body }} />
      <g
        style={{ transform: `translateY(${lidY}px) rotate(${lidSpin}deg)`, transformOrigin: '60px 46px', transition: 'transform 0.28s cubic-bezier(.2,1.3,.3,1)' }}
        dangerouslySetInnerHTML={{ __html: art.lid }}
      />
    </svg>
  );
}
