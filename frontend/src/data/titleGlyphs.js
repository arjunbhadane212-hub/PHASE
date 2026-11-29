import { TITLE_ART } from './titleArt';

// Title identity: one distinct glyph + one accent colour per title.
//
// Replaces the old plate system, which gave every title in a source the SAME
// silhouette (all streak titles were one flame, all hours titles one dial) and
// leaned on heavy glow/halo/sheen to signal rarity. That read as loud and
// generic. Here the DISTINCTION is the glyph and the colour -- 56 titles, 56
// glyphs -- and rarity only controls how much presentation the chip is allowed.
//
// Glyph house style matches components/ShopIcons.js exactly: 48x48 box, no
// fill, stroke=currentColor, 2.4 weight, round caps/joins, no gradient, no
// glow. Single colour so a glyph sits dark on a solid pastel surface, the same
// way the shop's item tiles do.

/* ── Accent palette (UI v3, Nov 2026) ───────────────────────────────────────
   Only the five Phase pastels, each a SURFACE with its own dark ink (pastels
   are never text). The chip's main colour comes from RARITY (TitlePlate.js);
   the accent is the title's personal colour — it fills the coin on legendary
   and mythic chips and the whole card in the box-opening reveal, so two
   mythics never look like the same object. No purple, no greys. */
export const ACCENTS = {
  lime:  { surface: '#D4F36B', ink: '#2B3A06' },
  sun:   { surface: '#FFD25E', ink: '#4A3500' },
  coral: { surface: '#FF9F82', ink: '#4D1A0B' },
  sky:   { surface: '#9DD3F7', ink: '#0B2E45' },
  pink:  { surface: '#F6B3CE', ink: '#4B1530' },
};

// Live titles take their art from titleArt.js (generated from
// Titles/source/titles.mjs — the design spec). The tables below are the
// fallback for retired titles that may still sit in someone's inventory.
export function accentFor(key) {
  return ACCENTS[TITLE_ART[key]?.accent] || ACCENTS[TITLE_VISUALS[key]?.accent] || ACCENTS.sky;
}

/* ── Glyph geometry ──────────────────────────────────────────────────────────
   Each glyph is a list of path `d` strings. Paths only (circles are drawn as
   two arcs) so one <path> renderer covers the whole set and the table stays
   readable instead of 56 bespoke components. */
const ring = (cx, cy, r) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;

// A flame, parameterised so the streak family escalates structurally rather
// than just getting brighter: more cores = further up the ladder.
const flame = (cx, s = 1) =>
  `M${cx} ${38 - 4 * s}c${-5 * s} 0 ${-8 * s} ${-4 * s} ${-8 * s} ${-8 * s}c0 ${-6 * s} ${8 * s} ${-9 * s} ${8 * s} ${-18 * s}c0 ${9 * s} ${8 * s} ${12 * s} ${8 * s} ${18 * s}c0 ${4 * s} ${-3 * s} ${8 * s} ${-8 * s} ${8 * s}z`;

const GLYPHS = {
  /* ── shop · common ── deliberately plain: one simple mark, nothing else. */
  g_dot:        [ring(24, 24, 9)],
  g_chevron:    ['M12 29 L24 18 L36 29'],
  g_grind:      ['M14 34 L34 14', 'M14 24 L24 14', 'M24 34 L34 24'],
  g_loop:       ['M13 20a11 11 0 0 1 22 2', 'M35 28a11 11 0 0 1-22-2', 'M31 14v8h-8', 'M17 34v-8h8'],
  g_level:      ['M10 24h28', 'M16 17h16', 'M16 31h16'],
  g_sunrise:    ['M10 34h28', 'M17 34a7 7 0 0 1 14 0', 'M24 13v5', 'M13 19l3 3', 'M35 19l-3 3'],

  /* ── shop · rare ── */
  g_bars:       ['M14 32v-8', 'M24 32V18', 'M34 32v-12'],
  g_dblchev:    ['M12 25 L24 14 L36 25', 'M12 35 L24 24 L36 35'],
  g_target:     [ring(24, 24, 12), ring(24, 24, 4), 'M24 6v4', 'M24 38v4', 'M6 24h4', 'M38 24h4'],
  g_shield:     ['M24 7l14 5v11c0 9-6 16-14 19-8-3-14-10-14-19V12z'],
  g_speed:      ['M14 24h20', 'M27 17l7 7-7 7', 'M9 18h6', 'M9 30h6'],
  g_chain:      ['M20 28a7 7 0 0 1 0-10l3-3a7 7 0 0 1 10 10l-2 2', 'M28 20a7 7 0 0 1 0 10l-3 3a7 7 0 0 1-10-10l2-2'],

  /* ── shop · epic ── */
  g_grid:       ['M10 10h28v28H10z', 'M19 19h10v10H19z'],
  g_lotus:      ['M24 34c-8 0-13-5-13-5s5-5 13-5 13 5 13 5-5 5-13 5z', 'M24 24c0-7 4-11 4-11s4 4 4 11', 'M24 24c0-7-4-11-4-11s-4 4-4 11'],
  g_cog:        [ring(24, 24, 7), 'M24 8v6', 'M24 34v6', 'M8 24h6', 'M34 24h6', 'M13 13l4 4', 'M31 31l4 4', 'M35 13l-4 4', 'M17 31l-4 4'],
  g_prism:      ['M24 8l14 16-14 16L10 24z', 'M24 16l7 8-7 8-7-8z'],
  g_compass:    ['M24 9l13 28-13-7-13 7z', 'M24 9v21'],

  /* ── shop · legendary ── */
  g_mountain:   ['M6 36l12-18 7 10 5-7 12 15z', 'M18 18l3 4'],
  g_laurel:     ['M24 38c-9-4-13-12-13-21', 'M24 38c9-4 13-12 13-21', 'M11 17c6 0 9 3 10 7', 'M37 17c-6 0-9 3-10 7'],
  g_ascend:     ['M24 10l12 20H12z', 'M24 40v-4', 'M12 36l3-2', 'M36 36l-3-2'],
  g_zenith:     ['M24 8l4 9 9 1-7 7 2 9-8-5-8 5 2-9-7-7 9-1z'],

  /* ── shop · mythic ── the three biggest flexes in the shop. */
  g_mind:       [ring(24, 24, 5), ring(24, 24, 14), 'M10 24a14 14 0 0 0 28 0', 'M24 10v4', 'M24 34v4'],
  g_infinity:   ['M18 24a6 6 0 1 1 6 6a6 6 0 1 0 6-6a6 6 0 1 0-6 6a6 6 0 1 1-6-6z'],
  g_standard:   ['M14 40V8', 'M14 10h20l-5 7 5 7H14'],

  /* ── streak ladder ── a flame family that grows structurally, then breaks
     into non-flame marks at the very top so the rarest tiers feel different. */
  g_spark:      ['M24 12v8', 'M24 28v8', 'M12 24h8', 'M28 24h8', 'M16 16l5 5', 'M32 32l-5-5', 'M32 16l-5 5', 'M16 32l5-5'],
  g_twobar:     ['M18 34V16', 'M30 34V22'],
  g_pot:        ['M12 24h24v6a8 8 0 0 1-8 8h-8a8 8 0 0 1-8-8z', 'M20 18c0-3 3-3 3-6', 'M28 18c0-3 3-3 3-6'],
  g_flame1:     [flame(24, 1)],
  g_lock:       ['M14 22h20v16H14z', 'M18 22v-5a6 6 0 0 1 12 0v5'],
  g_flame2:     [flame(20, 0.85), flame(30, 0.6)],
  g_bolt:       ['M27 7L13 27h9l-2 14 14-20h-9z'],
  g_flame3:     [flame(17, 0.6), flame(24, 0.9), flame(31, 0.6)],
  g_interlock:  [ring(18, 24, 9), ring(30, 24, 9)],
  g_flamering:  [ring(24, 24, 15), flame(24, 0.55)],
  g_trident:    ['M24 40V16', 'M12 16v-6', 'M36 16v-6', 'M12 16h24', 'M24 16V8', 'M16 22l-4-4', 'M32 22l4-4'],
  g_wisp:       ['M24 38c0-8 10-9 10-17a10 10 0 0 0-20 0c0 5 4 7 7 7a5 5 0 0 0 0-10'],
  g_burst:      ['M24 6v12', 'M24 30v12', 'M6 24h12', 'M30 24h12', 'M11 11l8 8', 'M29 29l8 8', 'M37 11l-8 8', 'M11 37l8-8'],
  g_crown:      ['M10 32h28', 'M10 32L8 14l9 7 7-11 7 11 9-7-2 18'],

  /* ── hours ladder ── a time family. */
  g_clock:      [ring(24, 24, 15), 'M24 15v9l6 4'],
  g_hourglass:  ['M14 8h20', 'M14 40h20', 'M16 8c0 10 8 14 8 16s-8 6-8 16', 'M32 8c0 10-8 14-8 16s8 6 8 16'],
  g_drift:      [ring(28, 24, 12), 'M28 16v8l5 3', 'M6 18h8', 'M4 24h8', 'M6 30h8'],
  g_noHands:    [ring(24, 24, 15), ring(24, 24, 3)],
  g_weave:      ['M10 16c7 0 7 16 14 16s7-16 14-16', 'M10 32c7 0 7-16 14-16s7 16 14 16'],
  g_void:       [ring(24, 24, 14), 'M24 10a14 14 0 0 0 0 28z'],
  g_timecrown:  [ring(24, 27, 11), 'M24 20v7l5 3', 'M11 12l5 4 8-8 8 8 5-4'],
  g_orbit:      [ring(24, 24, 5), ring(24, 24, 15), 'M9 24a15 15 0 0 0 30 0'],
  g_edge:       ['M10 38L34 10l4 4-20 24z', 'M10 38l8-2', ring(32, 14, 3)],

  /* ── loot-box titles ── sharper marks; these are pulls, not grinds. */
  g_fang:       ['M14 10c0 14 4 20 10 28 6-8 10-14 10-28', 'M19 14v8', 'M29 14v8'],
  g_phantom:    ['M12 38V22a12 12 0 0 1 24 0v16l-4-4-4 4-4-4-4 4z', 'M19 22h.01', 'M29 22h.01'],
  g_vandal:     ['M12 12l24 24', 'M36 12L12 36', 'M24 8v4', 'M24 36v4'],
  g_anomaly:    ['M12 12h12v12H12z', 'M24 24h12v12H24z', 'M24 12h12', 'M12 24h12'],
  g_enforcer:   ['M24 7l14 5v11c0 9-6 16-14 19-8-3-14-10-14-19V12z', 'M16 24h16'],
  g_halo:       [ring(24, 28, 9), 'M12 14a12 5 0 0 0 24 0a12 5 0 0 0-24 0'],
  g_antihero:   ['M8 14h32L24 40z', 'M14 24h20'],
  g_impact:     ['M24 4l5 14 14-5-9 11 9 11-14-5-5 14-5-14-14 5 9-11-9-11 14 5z'],
  g_axe:        ['M18 40L34 8', 'M12 18c6-8 16-10 22-8-2 8-8 14-16 15z'],
  /* ── shop · rotation drop (Nov 2026) ── straight-cut marks, same grid */
  g_anvil:      ['M10 18h28l-7 7v8H17v-8z', 'M16 38h16'],
  g_dusk:       ['M8 32h32', 'M15 32l9-11 9 11', 'M24 10v5'],
  g_snow:       ['M24 8v32', 'M10 16l28 16', 'M38 16L10 32'],
  g_still:      ['M8 18h32', 'M12 26h24', 'M18 34h12'],
  g_eye:        ['M6 24l9-9h18l9 9-9 9H15z', 'M24 20l4 4-4 4-4-4z'],
  g_razor:      ['M8 34L34 8l6 6-26 26z', 'M12 40h24'],
  g_wolf:       ['M12 10l6 8h12l6-8v18L24 40 12 28z', 'M20 26h8'],
  g_tide:       ['M6 30l6-6 6 6 6-6 6 6 6-6 6 6', 'M6 20l6-6 6 6 6-6 6 6 6-6 6 6'],
  g_split:      ['M24 6v36', 'M12 18L24 6l12 12', 'M16 30l8-8 8 8'],
  g_vault:      ['M10 10h28v28H10z', 'M24 18l6 6-6 6-6-6z', 'M10 24h8', 'M30 24h8'],
  g_sun:        ['M24 16l8 8-8 8-8-8z', 'M24 5v6', 'M24 37v6', 'M5 24h6', 'M37 24h6', 'M11 11l4 4', 'M37 37l-4-4', 'M37 11l-4 4', 'M11 37l4-4'],
  g_thorn:      ['M10 32l6-15 8 8 8-8 6 15z', 'M10 39h28', 'M24 7v6'],
  g_blade:      ['M24 4l5 8v18H19V12z', 'M13 30h22', 'M24 30v12'],
  g_voidcrown:  ['M9 33l2-19 8 8 5-12 5 12 8-8 2 19z', 'M24 24l3 3-3 3-3-3z'],
  g_lastlight:  ['M24 5l11 19-11 19-11-19z', 'M24 14v20'],
  g_titan:      ['M24 41L8 22l6-10h8l2 4 2-4h8l6 10z', 'M17 23h14'],
};

/* ── Title → glyph + accent ──────────────────────────────────────────────────
   Colour is chosen per title, not per rarity, so two Rare titles never look
   like the same object. Within a progression ladder the hue warms or cools as
   you climb, which gives the family a direction without changing its shape. */
export const TITLE_VISUALS = {
  /* shop · common -- neutral/cool, intentionally unremarkable */
  title_starter:     { glyph: 'g_dot',       accent: 'sun'   },
  title_novice:      { glyph: 'g_chevron',   accent: 'coral'   },
  title_grinder:     { glyph: 'g_grind',     accent: 'sky'  },
  title_routine:     { glyph: 'g_loop',      accent: 'lime'  },
  title_steady:      { glyph: 'g_level',     accent: 'sky'   },
  title_early_bird:  { glyph: 'g_sunrise',   accent: 'coral'   },
  /* shop · rare */
  title_consistent:  { glyph: 'g_bars',      accent: 'pink'   },
  title_relentless:  { glyph: 'g_dblchev',   accent: 'sky'  },
  title_focused:     { glyph: 'g_target',    accent: 'coral'    },
  title_ironclad:    { glyph: 'g_shield',    accent: 'pink'  },
  title_momentum:    { glyph: 'g_speed',     accent: 'coral'   },
  title_unbroken:    { glyph: 'g_chain',     accent: 'lime' },
  /* shop · epic */
  title_disciplined: { glyph: 'g_grid',      accent: 'lime'   },
  title_monk:        { glyph: 'g_lotus',     accent: 'sky'   },
  title_machine:     { glyph: 'g_cog',       accent: 'coral'  },
  title_untouchable: { glyph: 'g_prism',     accent: 'sun'    },
  title_architect:   { glyph: 'g_compass',   accent: 'sky' },
  /* shop · legendary */
  title_immovable:   { glyph: 'g_mountain',  accent: 'lime'   },
  title_paragon:     { glyph: 'g_laurel',    accent: 'coral'   },
  title_ascendant:   { glyph: 'g_ascend',    accent: 'coral'   },
  title_zenith:      { glyph: 'g_zenith',    accent: 'pink'   },
  /* shop · mythic */
  title_apex_mind:   { glyph: 'g_mind',      accent: 'pink' },
  title_eternal:     { glyph: 'g_infinity',  accent: 'sky'   },
  title_the_standard:{ glyph: 'g_standard',  accent: 'lime'   },

  /* streak ladder -- warm (sun/coral/pink) like a fire, ending on lime, the
     brand colour, at 1000 days. */
  streak_rookie:            { glyph: 'g_spark',     accent: 'sun'   },
  streak_contender:         { glyph: 'g_twobar',    accent: 'sun'   },
  streak_cooking:           { glyph: 'g_pot',       accent: 'coral'   },
  streak_burning:           { glyph: 'g_flame1',    accent: 'coral'   },
  streak_locked:            { glyph: 'g_lock',      accent: 'sun'  },
  streak_aflame:            { glyph: 'g_flame2',    accent: 'coral'  },
  streak_agony:             { glyph: 'g_bolt',      accent: 'pink'   },
  streak_blaze:             { glyph: 'g_flame3',    accent: 'sun'  },
  streak_interlocked:       { glyph: 'g_interlock', accent: 'lime' },
  streak_incinerate:        { glyph: 'g_flamering', accent: 'coral'   },
  streak_infernal:          { glyph: 'g_trident',   accent: 'pink'   },
  streak_ethereal:          { glyph: 'g_wisp',      accent: 'sky'    },
  streak_unreal:            { glyph: 'g_burst',     accent: 'pink' },
  streak_sovereign_overlord:{ glyph: 'g_crown',     accent: 'lime'   },

  /* hours ladder -- sky/lime (Focus colours), so an hours title never reads
     as a streak title at a glance. */
  hours_timekeeper:    { glyph: 'g_clock',     accent: 'sky'   },
  hours_chronos:       { glyph: 'g_hourglass', accent: 'lime'  },
  hours_temporal_drift:{ glyph: 'g_drift',     accent: 'sky'    },
  hours_timeless:      { glyph: 'g_noHands',   accent: 'lime'   },
  hours_era_weaver:    { glyph: 'g_weave',     accent: 'lime' },
  hours_void_walker:   { glyph: 'g_void',      accent: 'sky' },
  hours_lord_of_time:  { glyph: 'g_timecrown', accent: 'sun'   },
  hours_chrono_archon: { glyph: 'g_orbit',     accent: 'lime' },
  hours_eternitys_edge:{ glyph: 'g_edge',      accent: 'sky'   },

  /* loot-box titles */
  title_savage:      { glyph: 'g_fang',     accent: 'coral'   },
  title_phantom:     { glyph: 'g_phantom',  accent: 'pink'  },
  title_vandal:      { glyph: 'g_vandal',   accent: 'lime'  },
  title_anomaly:     { glyph: 'g_anomaly',  accent: 'pink' },
  title_enforcer:    { glyph: 'g_enforcer', accent: 'sky' },
  title_god_complex: { glyph: 'g_halo',     accent: 'sun'   },
  title_anti_hero:   { glyph: 'g_antihero', accent: 'coral'   },
  title_cataclysm:   { glyph: 'g_impact',   accent: 'lime'   },
  title_executioner: { glyph: 'g_axe',      accent: 'coral'  },
  /* shop · rotation drop (Nov 2026) */
  title_ironvow:     { glyph: 'g_anvil',     accent: 'sun'  },
  title_duskrunner:  { glyph: 'g_dusk',      accent: 'coral'  },
  title_coldforged:  { glyph: 'g_snow',      accent: 'sky'    },
  title_stillwater:  { glyph: 'g_still',     accent: 'lime'   },
  title_nightwatch:  { glyph: 'g_eye',       accent: 'sun' },
  title_razorline:   { glyph: 'g_razor',     accent: 'lime'   },
  title_wolfblood:   { glyph: 'g_wolf',      accent: 'coral'   },
  title_tidebreaker: { glyph: 'g_tide',      accent: 'lime'   },
  title_skyrender:   { glyph: 'g_split',     accent: 'sun'   },
  title_blackvault:  { glyph: 'g_vault',     accent: 'lime'  },
  title_suncaller:   { glyph: 'g_sun',       accent: 'sun'   },
  title_thornking:   { glyph: 'g_thorn',     accent: 'lime'   },
  title_kingslayer:  { glyph: 'g_blade',     accent: 'pink'   },
  title_voidmonarch: { glyph: 'g_voidcrown', accent: 'sky' },
  title_last_light:  { glyph: 'g_lastlight', accent: 'sun'   },
  title_titanheart:  { glyph: 'g_titan',     accent: 'coral'  },
};

/* One renderer for all 56. `size` is the rendered box; the geometry is authored
   in a 48x48 space exactly like ShopIcons.js. */
// Rendered in the Phase "Chunk" style (src/art/phaseArt.js): fat round strokes
// with an embossed drop under them, so a title glyph reads as a pressed sticker
// like every other Phase icon instead of thin clip-art line work.
export function TitleGlyph({ titleKey, size = 16, className = '', strokeWidth = 4.2, emboss = true }) {
  const art = TITLE_ART[titleKey];
  const paths = art?.glyph || GLYPHS[TITLE_VISUALS[titleKey]?.glyph] || GLYPHS.g_dot;
  const k = art?.scale ?? 1;
  const sw = Math.max(strokeWidth, 4.2);
  const t = k === 1 ? '' : `translate(${24 - 24 * k} ${24 - 24 * k}) scale(${k})`;
  return (
    <svg viewBox="-1 -1 50 52" width={size} height={size} className={className}
      fill="none" stroke="currentColor" strokeWidth={sw}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {emboss && (
        <g transform={`translate(0 2.6) ${t}`} opacity="0.32">
          {paths.map((d, i) => <path key={i} d={d} />)}
        </g>
      )}
      <g transform={t || undefined}>
        {paths.map((d, i) => <path key={i} d={d} />)}
      </g>
    </svg>
  );
}

export default TitleGlyph;
