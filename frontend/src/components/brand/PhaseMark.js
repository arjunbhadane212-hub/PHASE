import { Link } from 'react-router-dom';

// The Phase mark (Nov 2026 redraw, see ~/Desktop/Phase/Icons): a chunky "P"
// whose bowl is a waxing crescent — the moon caught mid-phase IS the letter.
// Lime tile on a darker lime lip, a white spark in the hollow. Flat, no glow.
// Static JSX on purpose: this sits on landing/auth screens, so it must not pull
// the art module (src/art/phaseArt.js) into those bundles. Keep the two in sync.
export function PhaseMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="-4 -4 108 108" aria-hidden="true">
      <rect x="4" y="10" width="92" height="86" rx="26" fill="#9DBA2E" />
      <rect x="4" y="4" width="92" height="86" rx="26" fill="#D4F36B" />
      <rect x="14.5" y="18.5" width="7" height="17" rx="3.5" fill="#EDFAC1" />
      <circle cx="54" cy="41" r="22" fill="#2B3A06" />
      <circle cx="46" cy="41" r="15" fill="#D4F36B" />
      <rect x="26" y="20" width="15" height="62" rx="7.5" fill="#2B3A06" />
      <path d="M47 34L48.56 39.44L54 41L48.56 42.56L47 48L45.44 42.56L40 41L45.44 39.44Z"
        fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export default function PhaseWordmark({ size = 28, to = '/', testId }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5" data-testid={testId}>
      <PhaseMark size={size} />
      <span
        className="font-display font-black text-[var(--gm-ink)] uppercase"
        style={{ fontSize: Math.round(size * 0.7), letterSpacing: '-0.01em' }}
      >
        Phase
      </span>
    </Link>
  );
}
