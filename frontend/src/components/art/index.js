// React wrappers for the Phase art system (src/art/phaseArt.js).
//
//   <LevelEmblem level={7} size={64} />        rank-ladder badge (1–15)
//   <LeagueEmblem tier={4} size={56} locked />  weekly-league badge (1–10)
//   <GameArt name="gem" size={28} />            full-colour object (gem, flame, xp…)
//   <PhaseLogo size={28} />                     the app mark
//   monoIcon('gem')                             currentColor UI icon component
//
// Strings are built once and cached; each instance swaps the "§" id token for
// its own useId() prefix so masks never collide between copies on one page.
import { forwardRef, useId, useMemo } from 'react';
import {
  levelEmblem, leagueEmblem, GAME, monoIcon as monoMarkup, phaseMark, svgDoc, VB, uniq,
} from '../../art/phaseArt';
import { titleArt } from '../../art/titleDrawings';
import { RANKS } from '../../data/levels';
import { tierInfo } from '../../data/leaderboardTiers';

const cache = new Map();
const cached = (k, build) => { if (!cache.has(k)) cache.set(k, build()); return cache.get(k); };
const usePrefix = () => 'a' + useId().replace(/[^a-zA-Z0-9]/g, '');

function Art({ markup, vb, size, className = '', style, label }) {
  const prefix = usePrefix();
  const html = useMemo(() => uniq(svgDoc(markup, vb), prefix), [markup, vb, prefix]);
  return (
    <span
      className={`inline-block flex-none leading-none [&>svg]:block ${className}`}
      style={{ width: size, height: size, ...style }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export function LevelEmblem({ level = 1, size = 56, locked = false, className, style }) {
  const lvl = Math.min(15, Math.max(1, Number(level) || 1));
  const r = RANKS[lvl - 1];
  const markup = cached(`lv${lvl}${locked}`, () => levelEmblem(lvl, r.color, { locked }));
  return <Art markup={markup} vb={VB.emblem} size={size} className={className} style={style} label={locked ? `Locked rank ${r.name}` : `${r.name} rank emblem`} />;
}

export function LeagueEmblem({ tier = 1, size = 56, locked = false, className, style }) {
  const info = tierInfo(tier);
  const markup = cached(`lg${info.n}${locked}`, () => leagueEmblem(info.n, info.a, { locked }));
  return <Art markup={markup} vb={VB.emblem} size={size} className={className} style={style} label={locked ? 'Locked league' : `${info.key} league emblem`} />;
}

export function GameArt({ name, size = 24, className, style, label }) {
  const markup = cached(`g${name}`, () => (GAME[name] ? GAME[name].art() : ''));
  return <Art markup={markup} vb={VB.art} size={size} className={className} style={style} label={label} />;
}

// Full-colour title art (art/titleDrawings.js) — the same drawing in the
// chip, the shop, the profile, the box opening and the Titles folder.
export function TitleArt({ titleKey, size = 28, className, style, label }) {
  const markup = cached(`t${titleKey}`, () => titleArt(titleKey));
  return <Art markup={markup} vb={VB.art} size={size} className={className} style={style} label={label} />;
}

export function PhaseLogo({ size = 28, tile = true, className, style }) {
  const markup = cached(`mark${tile}`, () => phaseMark({ tile }));
  return <Art markup={markup} vb={VB.art} size={size} className={className} style={style} label="Phase" />;
}

// Mono (currentColor) icon component with the same props as the Phosphor
// wrapper in components/icons: size, color, variant ('solid' | 'outline'),
// className, style. Phase concept icons default to SOLID (chunky silhouette,
// details cut out); pass variant="outline" for the stroked version.
export function monoIcon(name, displayName, defaultVariant = 'solid') {
  const Icon = forwardRef(function Icon(
    { size = 24, color = 'currentColor', variant, weight, strokeWidth, fill, absoluteStrokeWidth, className, style, title, ...rest }, // eslint-disable-line no-unused-vars
    ref,
  ) {
    const prefix = usePrefix();
    const v = variant || (weight === 'fill' ? 'solid' : defaultVariant);
    const solid = v !== 'outline';
    const inner = useMemo(
      () => uniq(cached(`m${name}${solid}`, () => monoMarkup(name, { solid })), prefix),
      [solid, prefix],
    );
    return (
      <svg
        ref={ref}
        viewBox={VB.mono}
        width={size}
        height={size}
        fill="none"
        className={className}
        style={color && color !== 'currentColor' ? { color, ...style } : style}
        aria-hidden={title ? undefined : true}
        role={title ? 'img' : undefined}
        aria-label={title}
        {...rest}
        dangerouslySetInnerHTML={{ __html: inner }}
      />
    );
  });
  Icon.displayName = displayName;
  return Icon;
}
