// ─────────────────────────────────────────────────────────────────────────────
// TITLE ART — one full-colour "Chunk" drawing per title.
//
// Same language as art/phaseArt.js (rank + league emblems, game objects):
// fat rounded silhouettes, a darker LIP under every object, light from the
// top-left (right half one shade darker + a light pill), embossed details,
// flat colour only — no gradients, glow, blur or outlines.
//
// 100×100 grid, objects kept inside ~6..90 so the 5-unit lip still fits.
// Pure strings (no React) so the Titles folder build can render the same art.
// Every drawing is its own object for its own name — Agony is a heart broken
// clean in two, Blaze is a bonfire on logs, Kingslayer is a dagger in a crown.
// ─────────────────────────────────────────────────────────────────────────────
import { slab, tone, mix, capsule, star, poly, circle, GOLD, WHITE, INK } from './phaseArt';

/* ── drawing helpers ─────────────────────────────────────────────────────── */
const f = (n) => +n.toFixed(2);
const P = (d, c, extra = '') => `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round"${extra}/>`;
const S = (d, c, w = 6, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const G = (tf, s) => `<g transform="${tf}">${s}</g>`;
const rr = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}a${r} ${r} 0 0 1 ${r} ${r}V${y + h - r}a${r} ${r} 0 0 1 ${-r} ${r}H${x + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${y + r}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
// place a 100-grid drawing centred at (x, y), scaled s
const at = (x, y, s, rot = 0) => `translate(${x} ${y}) rotate(${rot}) scale(${s}) translate(-50 -50)`;
// embossed stroke / fill: a deep copy dropped under a light copy
const eS = (d, c, deep, w = 6, dy = 3) => `<g transform="translate(0 ${dy})">${S(d, deep, w)}</g>${S(d, c, w)}`;
const eP = (d, c, deep, dy = 3) => `<g transform="translate(0 ${dy})">${P(d, deep)}</g>${P(d, c)}`;
// a ring drawn as a fat stroke, with its own lip
const ringObj = (cx, cy, r, t, w = 12) => `${S(circle(cx, cy, r), t.deep, w, ' transform="translate(0 4)"')}${S(circle(cx, cy, r), t.base, w)}`;
const spark = (x, y, r, c = WHITE) => P(star(4, r, r * 0.32, x, y), c);
const dot = (x, y, r, c) => P(circle(x, y, r), c);
const hiPill = (x1, y1, x2, y2, r = 3.4) => capsule(x1, y1, x2, y2, r);

/* ── palette (Phase pastels + the Chunk object colours) ─────────────────── */
const T = {
  fire: tone('#FF7A3D'), gold: GOLD, red: tone('#F0525A'), crimson: tone('#D93A48'),
  coral: tone('#FF8A65'), pink: tone('#FF8FB8'), rose: tone('#F6B3CE'),
  sky: tone('#4FAEE6'), ice: tone('#9DD3F7'), mint: tone('#7FE0C4'), teal: tone('#2FA89A'),
  lime: tone('#C3E64E', { deep: '#6E8A1E' }), green: tone('#7DBE3C'),
  steel: tone('#C9D1D9', { deep: '#7D8792' }), iron: tone('#8E98A3'), stone: tone('#B5B3A8'),
  dark: tone('#3A3A40', { shade: '#2E2E33', deep: '#18181B', light: '#5A5A62' }),
  night: tone('#2B3550', { shade: '#232B42', deep: '#121726', light: '#4A5A80' }),
  wood: tone('#B8865B'), bone: tone('#F3EEDF', { deep: '#B9AE8E' }), wax: tone('#FFF1BF', { deep: '#D9B860' }),
  moon: tone('#FFE08A'), white: tone('#FFFFFF', { shade: '#EEF1F4', deep: '#B7C0CA' }),
};
const CREAM = '#FFF1BF';

/* ── shared objects ──────────────────────────────────────────────────────── */
// The title flame: one clean silhouette with a single side tongue (wide enough
// to read as a tongue, never a crack), a gold core and a cream heart.
const FLAME_D = 'M50 4C56 18 70 26 76 40C82 52 80 68 72 78C66 86 58 90 50 90C42 90 34 86 28 78C20 68 18 54 24 42C27 50 32 54 38 54C34 40 38 22 50 4Z';
const FLAME_CORE = 'M50 44C56 54 65 60 65 71C65 81 58 87 50 87C42 87 35 81 35 71C35 61 44 55 50 44Z';
const FLAME_HEART = 'M50 66C54 71 57 75 57 79C57 84 54 87 50 87C46 87 43 84 43 79C43 75 46 71 50 66Z';
// A full flame (orange body · gold core · cream heart). c = body tone.
function flame(c = T.fire, core = '#FFC23D', heart = CREAM) {
  return slab(FLAME_D, c, {
    hi: capsule(31, 60, 33, 50, 3.4),
    inner: () => `${P(FLAME_CORE, core)}${heart ? P(FLAME_HEART, heart) : ''}`,
  });
}
const flameAt = (x, y, s, c, core, heart, rot = 0) => G(at(x, y, s, rot), flame(c, core, heart));

const HEART_D = 'M50 86C36 76 12 60 12 38C12 25 22 15 34 15C42 15 47 20 50 25C53 20 58 15 66 15C78 15 88 25 88 38C88 60 64 76 50 86Z';
const CROWN_D = 'M14 76L10 26L32 44L50 14L68 44L90 26L86 76Z';
function crownObj(t = GOLD, gems = true) {
  return slab(CROWN_D, t, { hi: 'M10 26L20 34L18 44L10 38Z', inner: () => P(rr(8, 62, 84, 16, 0), t.shade) })
    + (gems ? `${dot(50, 52, 6, '#F0525A')}${dot(29, 57, 4.5, '#4FAEE6')}${dot(71, 57, 4.5, '#4FAEE6')}` : '')
    + `${slab(circle(10, 24, 4.5), t, { lip: 3, r: 4, noShade: true })}${slab(circle(90, 24, 4.5), t, { lip: 3, r: 4, noShade: true })}${slab(circle(50, 11, 5.5), t, { lip: 3, r: 4, noShade: true })}`;
}
function clockObj(t, { hands = true, cx = 50, cy = 52, r = 34 } = {}) {
  const face = circle(cx, cy, r * 0.74);
  let s = slab(circle(cx, cy, r), t, { hi: hiPill(cx - r * 0.62, cy - r * 0.22, cx - r * 0.3, cy - r * 0.62) })
    + `<g transform="translate(0 2.5)">${P(face, t.deep)}</g>${P(face, WHITE)}`;
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180, r1 = r * (i % 3 ? 0.62 : 0.56), r2 = r * 0.68;
    s += S(`M${f(cx + r1 * Math.sin(a))} ${f(cy - r1 * Math.cos(a))}L${f(cx + r2 * Math.sin(a))} ${f(cy - r2 * Math.cos(a))}`, i % 3 ? '#C9D1D9' : '#8E98A3', i % 3 ? 2.6 : 3.6);
  }
  if (hands) s += `${S(`M${cx} ${cy}V${f(cy - r * 0.5)}`, INK, 5.5)}${S(`M${cx} ${cy}L${f(cx + r * 0.36)} ${f(cy + r * 0.18)}`, INK, 5.5)}${dot(cx, cy, 3.6, '#F0525A')}`;
  return s;
}
const SKULL_D = 'M50 14C30 14 18 28 18 46C18 56 22 63 30 67V80C30 84 33 86 37 86H63C67 86 70 84 70 80V67C78 63 82 56 82 46C82 28 70 14 50 14Z';
function skull(t = T.bone, menace = true) {
  return slab(SKULL_D, t, {
    hi: hiPill(26, 40, 34, 26),
    inner: () => `${P(menace ? 'M28 46L45 50C45 58 40 62 34 61C29 60 27 54 28 46Z' : circle(36, 50, 8), INK)}`
      + `${P(menace ? 'M72 46L55 50C55 58 60 62 66 61C71 60 73 54 72 46Z' : circle(64, 50, 8), INK)}`
      + `${P('M50 60L46 69H54Z', INK)}${S('M40 76V86M50 76V86M60 76V86', t.deep, 3.5)}`,
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   THE DRAWINGS — keyed by shop_items.key
   ═══════════════════════════════════════════════════════════════════════════ */
export const TITLE_DRAW = {

  /* ─────────────── COMMON · streak (the fire is lit stage by stage) ─────── */

  // A single four-point spark with a cream core, and a little one beside it.
  streak_rookie: () => slab(star(4, 40, 13, 48, 50), GOLD, { r: 9, hi: 'M40 10H48V44H40Z', inner: () => dot(48, 50, 7, CREAM) })
    + slab(star(4, 12, 4, 80, 20), GOLD, { r: 5, lip: 3, noShade: true }),

  // A struck match: wooden stick, red head, a flame catching.
  streak_contender: () => `${slab(capsule(24, 86, 58, 44, 6), T.wood, { r: 6, noShade: false })}`
    + `${slab(ell(62, 40, 11, 12), T.red, { r: 6, hi: hiPill(55, 36, 58, 31, 2.4) })}`
    + flameAt(66, 22, 0.36, T.fire, '#FFC23D', null),

  // A red pot with a lid and three curls of steam.
  streak_cooking: () => `${eS('M34 30C30 24 38 20 34 12', '#FFFFFF', '#B7C0CA', 6)}${eS('M50 28C46 22 54 18 50 9', '#FFFFFF', '#B7C0CA', 6)}${eS('M66 30C62 24 70 20 66 12', '#FFFFFF', '#B7C0CA', 6)}`
    + slab(rr(6, 52, 12, 9, 4.5), T.dark, { lip: 3, r: 4, noShade: true }) + slab(rr(82, 52, 12, 9, 4.5), T.dark, { lip: 3, r: 4, noShade: true })
    + slab('M16 46H84V62C84 77 74 86 60 86H40C26 86 16 77 16 62Z', T.red, { hi: hiPill(22, 56, 22, 70) })
    + slab(rr(12, 38, 76, 11, 5.5), T.crimson, { lip: 3, r: 5 }),

  // A real flame with two embers drifting off it.
  streak_burning: () => G(at(46, 50, 0.9), flame()) + slab(circle(82, 30, 5), GOLD, { lip: 3, r: 4, noShade: true }) + slab(circle(16, 22, 3.5), T.fire, { lip: 2.5, r: 3, noShade: true }),

  // A gold padlock — the keyhole is a little flame.
  streak_locked: () => `${S('M32 46V34C32 20 40 12 50 12C60 12 68 20 68 34V46', T.steel.deep, 11, ' transform="translate(0 4)"')}${S('M32 46V34C32 20 40 12 50 12C60 12 68 20 68 34V46', T.steel.base, 11)}`
    + slab(rr(20, 42, 60, 44, 10), GOLD, { hi: hiPill(27, 52, 27, 74), inner: (t) => `<g transform="translate(0 3)">${P('M50 54C54 59 58 62 58 68C58 73 54 77 50 77C46 77 42 73 42 68C42 63 46 60 50 54Z', t.deep)}</g>${P('M50 54C54 59 58 62 58 68C58 73 54 77 50 77C46 77 42 73 42 68C42 63 46 60 50 54Z', '#F0525A')}` }),

  /* ─────────────── COMMON · hours ─────────────────────────────────────── */

  // A gold pocket watch with its winding crown.
  hours_timekeeper: () => `${S(circle(50, 11, 6), T.gold.deep, 5, ' transform="translate(0 3)"')}${S(circle(50, 11, 6), T.gold.base, 5)}`
    + slab(rr(44, 15, 12, 9, 3), GOLD, { lip: 0, r: 4 }) + clockObj(GOLD, { cy: 55, r: 33 }),

  // An hourglass: wooden caps, glass bulbs, gold sand pouring.
  hours_chronos: () => `${P('M30 18H70C70 36 56 44 52 50C56 56 70 64 70 82H30C30 64 44 56 48 50C44 44 30 36 30 18Z', '#E3F2FB', ' transform="translate(0 0)"')}`
    + `${P('M36 26H64C62 34 56 38 50 42C44 38 38 34 36 26Z', '#FFC23D')}${P('M50 60C56 64 64 70 66 78H34C36 70 44 64 50 60Z', '#FFC23D')}${S('M50 46V66', '#FFC23D', 3)}`
    + `${S('M33 22C33 38 47 44 47 50C47 56 33 62 33 78', '#B7DCF2', 4)}${S('M67 22C67 38 53 44 53 50C53 56 67 62 67 78', '#B7DCF2', 4)}`
    + slab(rr(22, 10, 56, 11, 5), T.wood, { r: 5 }) + slab(rr(22, 80, 56, 11, 5), T.wood, { r: 5 }),

  // A sky clock flying sideways, motion streaks behind it.
  hours_temporal_drift: () => `${eS('M6 36H22', WHITE, '#B7C0CA', 7)}${eS('M2 52H20', WHITE, '#B7C0CA', 7)}${eS('M8 68H24', WHITE, '#B7C0CA', 7)}`
    + G('rotate(-10 58 52)', clockObj(T.sky, { cx: 58, cy: 50, r: 30 })),

  /* ─────────────── COMMON · shop ──────────────────────────────────────── */

  // A small glowing coal with a tiny flame that refuses to go out.
  title_starter: () => slab('M18 74C14 60 24 50 38 50C44 44 58 44 64 50C78 50 88 60 84 74C82 84 72 88 50 88C28 88 20 84 18 74Z', T.dark, {
    hi: hiPill(24, 66, 30, 58), inner: () => `${S('M34 66L42 72L38 80', '#FF7A3D', 3.5)}${S('M62 62L58 72L66 78', '#FF7A3D', 3.5)}`,
  }) + flameAt(50, 34, 0.42),

  // An ember crystal with sparks rising off it.
  title_novice: () => slab('M50 34L76 60L50 90L24 60Z', T.fire, { hi: hiPill(34, 58, 44, 46), inner: () => P('M50 48L64 61L50 78L36 61Z', '#FFC23D') })
    + slab(circle(50, 14, 5), GOLD, { lip: 3, r: 4, noShade: true }) + slab(circle(28, 24, 4), T.fire, { lip: 3, r: 3, noShade: true }) + slab(circle(73, 23, 4), GOLD, { lip: 3, r: 3, noShade: true }),

  // A pale crescent moon with a star — out after dark.
  title_grinder: () => slab('M84 51.16A36 36 0 1 1 44.84 12A28 28 0 0 0 84 51.16Z', T.moon, { hi: hiPill(22, 48, 28, 32), inner: (t) => `${dot(34, 64, 4, t.shade)}${dot(46, 76, 3, t.shade)}` })
    + slab(star(4, 12, 4, 78, 16), GOLD, { r: 4, lip: 3, noShade: true }) + slab(star(4, 6, 2, 90, 34), GOLD, { r: 3, lip: 2, noShade: true }),

  // A closed iron knight's helm, visor slit and rivets.
  title_routine: () => slab('M20 88V50C20 28 33 12 50 12C67 12 80 28 80 50V88Z', T.steel, {
    hi: hiPill(28, 54, 32, 34),
    inner: (t) => `${P(rr(26, 44, 48, 9, 4.5), INK)}${S('M50 56V86', t.deep, 4)}${S('M50 14V40', t.light, 4)}${dot(28, 76, 3, t.deep)}${dot(72, 76, 3, t.deep)}`,
  }),

  // A standing stone with angry glowing eyes and a crack down its face.
  title_steady: () => slab('M22 88V40C22 22 34 10 50 10C66 10 78 22 78 40V88Z', T.stone, {
    hi: hiPill(30, 50, 33, 30),
    inner: (t) => `${P('M32 44L46 49L44 54L33 51Z', '#D4F36B')}${P('M68 44L54 49L56 54L67 51Z', '#D4F36B')}${S('M56 62L50 72L56 80L52 88', t.deep, 3.5)}`,
  }) + slab(rr(12, 84, 76, 8, 4), T.dark, { lip: 2, r: 4, noShade: true }),

  // A flame rising out of a grey mound of ash.
  title_early_bird: () => flameAt(50, 42, 0.62) + slab('M10 86C14 70 30 62 50 62C70 62 86 70 90 86Z', T.stone, {
    hi: hiPill(22, 78, 30, 72), inner: (t) => `${dot(36, 76, 3, t.deep)}${dot(62, 72, 2.6, t.deep)}${dot(70, 80, 3, t.deep)}`,
  }),

  // A steel forge hammer with a snowflake struck off it.
  title_coldforged: () => G('rotate(-35 46 54)', slab(rr(42, 40, 10, 50, 5), T.wood, { r: 5 }) + slab(rr(22, 22, 50, 22, 6), T.steel, { hi: hiPill(28, 30, 40, 30) }))
    + G('translate(78 22)', [0, 60, 120].map((a) => G(`rotate(${a})`, eS('M0 -14V14', WHITE, '#4FAEE6', 5.5))).join('') + dot(0, 0, 3.5, '#4FAEE6')),

  // A sun dropping into the horizon, speed lines racing it.
  title_duskrunner: () => slab('M22 70A30 30 0 0 1 82 70Z', T.fire, { hi: hiPill(32, 58, 42, 48), inner: () => P('M36 70A16 16 0 0 1 68 70Z', '#FFC23D') })
    + slab(rr(14, 70, 78, 12, 6), T.night, { r: 6 })
    + `${eS('M6 46H20', WHITE, '#B7C0CA', 6)}${eS('M4 60H16', WHITE, '#B7C0CA', 6)}`,

  // A dark iron anvil with a gold spark — a vow hammered flat.
  title_ironvow: () => slab('M10 32H78C78 42 70 48 60 48H56V62H66V74H34V62H44V48H24C16 48 10 40 10 32Z', T.iron, { hi: hiPill(16, 36, 34, 36, 3) })
    + slab(rr(24, 74, 52, 14, 5), T.dark, { r: 5 })
    + slab(star(4, 12, 4, 84, 18), GOLD, { r: 4, lip: 3, noShade: true }),

  // One water drop over a perfectly calm pool.
  title_stillwater: () => slab(ell(50, 80, 40, 9), T.ice, { lip: 3, r: 5 })
    + slab('M50 8L72 34C82 46 78 70 50 70C22 70 18 46 28 34Z', T.sky, { hi: hiPill(32, 48, 36, 38) }),

  /* ─────────────── RARE · streak ──────────────────────────────────────── */

  // Two flames, one behind the other — the fire caught on something else.
  streak_aflame: () => flameAt(32, 52, 0.62, GOLD, '#FFF1BF', null, -12) + flameAt(60, 50, 0.84),

  // A heart broken clean in two, top to bottom.
  streak_agony: () => {
    const zig = 'L44 76L55 64L44 50L54 38Z';
    const left = `M50 25C47 20 42 15 34 15C22 15 12 25 12 38C12 60 36 76 50 86${zig}`;
    const right = `M50 25C53 20 58 15 66 15C78 15 88 25 88 38C88 60 64 76 50 86${zig}`;
    return G('translate(-6 0) rotate(-7 50 86)', slab(left, T.red, { hi: 'M18 30C20 24 26 20 32 20L32 27C28 27 25 30 24 34Z', noShade: true }))
      + G('translate(6 0) rotate(7 50 86)', slab(right, T.crimson, { noShade: true }));
  },

  // A bonfire: three flames on crossed logs.
  streak_blaze: () => flameAt(24, 50, 0.5, GOLD, CREAM, null, -14) + flameAt(76, 50, 0.5, GOLD, CREAM, null, 14) + flameAt(50, 44, 0.74)
    + G('rotate(14 50 82)', slab(rr(14, 76, 72, 11, 5.5), T.wood, { lip: 4, r: 5 })) + G('rotate(-14 50 82)', slab(rr(14, 76, 72, 11, 5.5), T.wood, { lip: 4, r: 5 })),

  /* ─────────────── RARE · hours ───────────────────────────────────────── */

  // A melting clock sliding off a ledge — time stopped mattering.
  hours_timeless: () => slab(rr(8, 62, 84, 12, 5), T.wood, { r: 5 })
    + slab('M14 34C14 18 30 10 50 10C70 10 86 18 86 34C86 48 80 56 76 66C72 76 74 88 66 92C58 94 58 84 58 76C58 68 50 62 38 62C22 62 14 50 14 34Z', T.lime, {
      hi: hiPill(22, 34, 30, 20),
      inner: (t) => `<g transform="translate(0 2.5)">${P('M24 34C24 24 36 18 50 18C64 18 76 24 76 34C76 44 70 50 64 56C60 52 52 52 40 52C30 52 24 44 24 34Z', t.deep)}</g>`
        + `${P('M24 34C24 24 36 18 50 18C64 18 76 24 76 34C76 44 70 50 64 56C60 52 52 52 40 52C30 52 24 44 24 34Z', WHITE)}`
        + `${S('M50 22V27M72 34H67M28 34H33M50 48V44', '#8E98A3', 3.6)}${dot(50, 35, 3.6, '#F0525A')}`,
    }),

  // A wooden spool wound with gold thread, one loose end weaving off.
  hours_era_weaver: () => `${eS('M72 58C86 58 88 74 76 80C66 86 58 78 66 72', '#FFC23D', '#B5851D', 5)}`
    + slab(rr(30, 22, 34, 58, 4), GOLD, { r: 4, inner: (t) => [32, 42, 52, 62, 72].map((y) => S(`M30 ${y}H64`, t.shade, 3)).join('') })
    + slab(rr(18, 12, 58, 12, 6), T.wood, { r: 6 }) + slab(rr(18, 76, 58, 12, 6), T.wood, { r: 6 }),

  /* ─────────────── RARE · shop ────────────────────────────────────────── */

  // A spirit flame torn into two halves that are drifting apart.
  title_consistent: () => {
    const zig = 'L46 80L54 66L45 52L53 38Z';
    const left = `M50 8C40 22 22 34 22 58C22 76 34 90 50 90${zig}`;
    const right = `M50 8C60 22 78 34 78 58C78 76 66 90 50 90${zig}`;
    return G('translate(-6 0) rotate(-6 50 90)', slab(left, T.mint, { noShade: true, hi: hiPill(30, 56, 34, 40), inner: () => P(ell(36, 62, 4.5, 7), INK) }))
      + G('translate(6 0) rotate(6 50 90)', slab(right, tone('#5CC9AE'), { noShade: true, inner: () => P(ell(64, 62, 4.5, 7), INK) }));
  },

  // A red devil's head: cream horns, angry eyes, a grin.
  title_focused: () => `${slab('M26 40C14 34 10 20 14 8C20 18 28 22 36 26Z', T.bone, { lip: 3, r: 5, noShade: true })}${slab('M74 40C86 34 90 20 86 8C80 18 72 22 64 26Z', T.bone, { lip: 3, r: 5 })}`
    + slab(circle(50, 56, 32), T.red, {
      hi: hiPill(26, 50, 32, 38),
      inner: () => `${P('M30 50L45 56C44 62 40 64 36 63C32 62 30 56 30 50Z', INK)}${P('M70 50L55 56C56 62 60 64 64 63C68 62 70 56 70 50Z', INK)}${S('M36 72C44 78 56 78 64 72', INK, 4.5)}${P('M41 74L44 79L47 75Z', WHITE)}${P('M59 74L56 79L53 75Z', WHITE)}`,
    }),

  // A swirling void portal pulling inward.
  title_ironclad: () => slab(circle(50, 50, 38), T.night, {
    hi: hiPill(22, 46, 28, 32),
    inner: () => S('M50 50C50 44 58 44 58 50C58 60 42 60 42 50C42 36 66 36 66 50C66 68 34 68 34 50C34 28 74 28 74 50', '#F6B3CE', 5),
  }) + slab(star(4, 9, 3, 84, 16), T.white, { r: 3, lip: 2.5, noShade: true }),

  // A crimson moon, cratered, with a drop of blood falling from it.
  title_momentum: () => slab(circle(48, 42, 34), T.crimson, {
    hi: hiPill(24, 40, 30, 26),
    inner: (t) => `${dot(60, 30, 7, t.deep)}${dot(38, 56, 4.5, t.deep)}${dot(64, 58, 3.5, t.deep)}`,
  }) + slab('M74 70C78 76 82 80 82 85C82 89 78 92 74 92C70 92 66 89 66 85C66 80 70 76 74 70Z', T.red, { lip: 3, r: 4, noShade: true }),

  // A wide-open watchful eye: gold iris, slit pupil, heavy lid.
  title_nightwatch: () => slab('M8 52C22 30 38 22 50 22C62 22 78 30 92 52C78 74 62 82 50 82C38 82 22 74 8 52Z', T.white, {
    inner: () => `${P(circle(50, 52, 19), '#FFC23D')}${P('M50 36C45 44 45 60 50 68C55 60 55 44 50 36Z', INK)}${dot(43, 45, 3.6, WHITE)}`,
  }) + slab('M8 50C22 26 38 16 50 16C62 16 78 26 92 50C80 36 64 30 50 30C36 30 20 36 8 50Z', T.night, { lip: 3, r: 5 }),

  // A steel razor blade with its slot and a bright edge.
  title_razorline: () => G('rotate(-12 50 50)', slab(rr(10, 28, 80, 44, 8), T.steel, {
    hi: hiPill(18, 40, 18, 60),
    inner: (t) => `${P(rr(10, 28, 80, 6, 0), t.light)}${P(rr(10, 66, 80, 6, 0), t.light)}${P(rr(28, 46, 44, 8, 4), INK)}${P(circle(28, 50, 7), INK)}${P(circle(72, 50, 7), INK)}${P('M44 28L50 36L56 28Z', t.deep)}${P('M44 72L50 64L56 72Z', t.deep)}`,
  })),

  // A storm cloud dropping a yellow bolt.
  title_relentless: () => slab('M58 46L44 66H56L48 90L72 60H60L66 46Z', GOLD, { lip: 4, r: 6 })
    + slab('M22 56C12 56 8 48 8 42C8 34 14 28 22 28C24 18 34 10 46 10C58 10 66 18 70 26C82 26 92 34 92 44C92 52 86 56 78 56Z', T.dark, { hi: hiPill(20, 40, 30, 30) }),

  // A big curling wave with a white foam crest.
  title_tidebreaker: () => slab('M8 86C8 56 24 22 58 16C78 12 92 24 92 38C84 30 70 30 64 40C58 50 66 62 80 62C72 74 60 86 40 86Z', T.sky, {
    hi: hiPill(20, 70, 26, 52),
    inner: () => `${P('M58 16C78 12 92 24 92 38C84 30 70 30 64 40C60 34 56 26 58 16Z', WHITE)}`,
  }) + slab(rr(4, 82, 92, 8, 4), T.ice, { lip: 2, r: 4, noShade: true }),

  // A stone watchtower: battlements, a wooden gate, a red pennant.
  title_unbroken: () => `${S('M50 14V2', T.dark.base, 3.5)}${P('M51 3L64 7L51 12Z', '#F0525A')}`
    + slab('M22 88V30H20V14H32V22H42V14H58V22H68V14H80V30H78V88Z', T.stone, {
      hi: hiPill(28, 40, 28, 70),
      inner: (t) => `${P('M40 88V70C40 64 44 60 50 60C56 60 60 64 60 70V88Z', '#8A5A33')}${S('M50 61V88', '#6E4526', 3)}${P(rr(44, 36, 12, 14, 6), INK)}${S('M22 52H40M60 52H78', t.shade, 3)}`,
    }),

  // A grey wolf's head: pointed ears, pale muzzle, gold eyes.
  title_wolfblood: () => slab('M50 92L22 62L18 30L14 6L36 22H64L86 6L82 30L78 62Z', T.iron, {
    hi: hiPill(24, 34, 22, 20),
    inner: (t) => `${P('M50 92L34 66L50 58L66 66Z', T.white.base)}${P('M30 42L42 48L40 52L30 48Z', '#FFC23D')}${P('M70 42L58 48L60 52L70 48Z', '#FFC23D')}${P('M44 64H56L50 72Z', INK)}${P('M22 12L32 24L24 26Z', t.deep)}${P('M78 12L68 24L76 26Z', t.deep)}`,
  }),

  // A little ghost, mid-float, gone before anyone could prove it.
  title_phantom: () => G('rotate(-8 50 50)', slab('M50 10C30 10 18 26 18 46V86L28 78L39 88L50 78L61 88L72 78L82 86V46C82 26 70 10 50 10Z', tone('#EAF4FB', { deep: '#9FB3C4', shade: '#DCEAF4' }), {
    hi: hiPill(26, 44, 30, 30),
    inner: () => `${P(ell(40, 44, 5, 7), INK)}${P(ell(62, 44, 5, 7), INK)}${P(ell(51, 60, 5, 5), INK)}`,
  })),

  // Three red claw slashes ripping across.
  title_savage: () => G('rotate(24 50 50)', [-20, 0, 20].map((dx, i) => G(`translate(${dx} ${i === 1 ? -4 : 4})`, slab('M50 6C56 30 56 62 50 94C46 62 46 30 50 6Z', T.red, { lip: 4, r: 4, noShade: true, inner: () => P('M50 22C53 38 53 60 50 78C48 60 48 38 50 22Z', T.crimson.deep) }))).join('')),

  // A lime spray can mid-tag, paint flecks flying.
  title_vandal: () => `${dot(72, 14, 4, '#FF8FB8')}${dot(84, 22, 3.5, '#FFC23D')}${dot(78, 32, 3, '#4FAEE6')}${dot(90, 12, 2.6, '#FF8FB8')}`
    + slab(rr(44, 16, 14, 12, 3), T.dark, { lip: 2, r: 3, noShade: true })
    + slab(rr(28, 26, 46, 64, 12), T.lime, { hi: hiPill(36, 40, 36, 76), inner: (t) => `${P(rr(28, 46, 46, 22, 0), WHITE)}${S('M38 57H64', '#FF8FB8', 6)}` }),

  /* ─────────────── EPIC · streak ──────────────────────────────────────── */

  // Two chain rings locked through each other — gold over steel, steel over gold.
  streak_interlocked: () => {
    const A = ringObj(36, 50, 22, GOLD, 13), B = ringObj(64, 50, 22, T.steel, 13);
    const arc = (a0, a1) => `M${f(36 + 22 * Math.cos(a0))} ${f(50 + 22 * Math.sin(a0))}A22 22 0 0 1 ${f(36 + 22 * Math.cos(a1))} ${f(50 + 22 * Math.sin(a1))}`;
    const over = `${S(arc(-1.25, -0.62), GOLD.deep, 13, ' transform="translate(0 4)"')}${S(arc(-1.25, -0.62), GOLD.base, 13)}`;
    return A + B + over + S('M24 38A16 16 0 0 1 34 32', GOLD.light, 4);
  },

  // An iron furnace, fire roaring behind its grate — excuses go in, ash comes out.
  streak_incinerate: () => {
    const body = 'M16 86V46C16 30 30 20 50 20C70 20 84 30 84 46V86Z';
    const win = 'M30 80V58C30 48 38 42 50 42C62 42 70 48 70 58V80Z';
    return `${dot(78, 10, 4, '#C9C9C2')}${dot(86, 4, 3, '#DADAD3')}`
      + slab(rr(62, 8, 12, 22, 3), T.iron, { lip: 3, r: 4 })
      + slab(rr(20, 84, 12, 8, 3), T.dark, { lip: 2, r: 3, noShade: true }) + slab(rr(68, 84, 12, 8, 3), T.dark, { lip: 2, r: 3, noShade: true })
      + slab(body, T.iron, {
        hi: hiPill(22, 52, 26, 38),
        inner: (t) => `<g transform="translate(0 3)">${P(win, t.deep)}</g>${P(win, '#2A1408')}`
          + G(at(50, 66, 0.4), flame(T.fire, '#FFC23D', CREAM)) + G(at(38, 72, 0.22), flame(T.red, '#FF7A3D', null)) + G(at(62, 72, 0.22), flame(T.red, '#FF7A3D', null))
          + [40, 50, 60].map((x) => S(`M${x} 44V80`, t.deep, 3.4)).join('') + S('M31 62H69', t.deep, 3.4)
          + `${dot(24, 30, 2.6, t.light)}${dot(76, 30, 2.6, t.light)}${dot(24, 80, 2.6, t.deep)}${dot(76, 80, 2.6, t.deep)}`,
      });
  },

  // A chunky gold trident standing in a pool of lava, a red flame roaring behind it.
  streak_infernal: () => flameAt(50, 42, 0.92, T.red, '#FF7A3D', '#FFC23D')
    + slab(rr(46, 26, 8, 60, 4), GOLD, { r: 3, hi: hiPill(48.5, 60, 48.5, 78, 1.6) })
    + slab('M20 34V44C20 54 29 60 40 60H60C71 60 80 54 80 44V34H71V44C71 49 67 52 60 52H40C33 52 29 49 29 44V34Z', GOLD, { r: 3, hi: hiPill(23, 38, 23, 48, 2) })
    + slab('M24.5 6L32 36H17Z', GOLD, { r: 2.5, lip: 4 }) + slab('M75.5 6L83 36H68Z', GOLD, { r: 2.5, lip: 4 }) + slab('M50 0L58 32H42Z', GOLD, { r: 2.5, lip: 4 })
    + slab(ell(50, 86, 30, 7), T.crimson, { lip: 3, r: 5, hi: hiPill(26, 84, 34, 82, 2.2), inner: () => `${P(ell(50, 86, 20, 4), '#FF7A3D')}${dot(38, 86, 2.4, '#FFC23D')}${dot(62, 85, 2, '#FFC23D')}` })
    + slab(rr(46, 74, 8, 11, 3), GOLD, { lip: 0, r: 3 }),

  /* ─────────────── EPIC · hours ───────────────────────────────────────── */

  // A stone archway open onto the void, footsteps walking in.
  hours_void_walker: () => slab('M18 90V40C18 20 32 8 50 8C68 8 82 20 82 40V90Z', T.stone, {
    hi: hiPill(24, 50, 26, 34),
    inner: () => `${P('M30 90V42C30 28 38 20 50 20C62 20 70 28 70 42V90Z', '#1A2033')}${spark(50, 40, 5)}${spark(60, 58, 3.5)}${spark(40, 64, 3)}`,
  }) + `${P(ell(22, 92, 4, 2.6), INK)}${P(ell(12, 86, 4, 2.6), INK)}`,

  /* ─────────────── EPIC · shop ────────────────────────────────────────── */

  // A gold star cracked through, a chunk breaking off.
  title_architect: () => {
    const left = 'M50 8L60 34L88 36L66 54L74 82L50 66L54 54L46 44L54 34Z';
    const right = 'M50 8L40 34L12 36L34 54L26 82L50 66L54 54L46 44L54 34Z';
    return G('translate(4 0) rotate(5 50 66)', slab(left, GOLD, { noShade: true, r: 7 })) + G('translate(-4 2) rotate(-5 50 66)', slab(right, tone('#FFD25E'), { noShade: true, r: 7, hi: hiPill(30, 40, 38, 34) }))
      + slab(poly(4, 5, 84, 16, 20), GOLD, { lip: 2.5, r: 3, noShade: true }) + slab(poly(3, 5, 16, 84, 10), GOLD, { lip: 2.5, r: 3, noShade: true });
  },

  // A dark steel vault door with a gold locking wheel.
  title_blackvault: () => slab(rr(10, 10, 80, 80, 14), T.dark, {
    hi: hiPill(18, 24, 18, 44),
    inner: (t) => `${P(circle(50, 50, 28), t.light)}${P(circle(50, 50, 24), t.base)}${[0, 60, 120].map((a) => G(`rotate(${a} 50 50)`, eS('M50 30V70', '#FFC23D', '#B5851D', 6))).join('')}${dot(50, 50, 7, '#FFC23D')}${dot(16, 50, 3, t.light)}${dot(84, 50, 3, t.light)}`,
  }),

  // A bone skull wearing a black spiked crown.
  title_disciplined: () => G('translate(0 6)', skull()) + slab('M22 26L24 6L34 16L42 2L50 14L58 2L66 16L76 6L78 26Z', T.dark, { lip: 4, r: 5, inner: () => dot(50, 20, 3.5, '#F0525A') }),

  // A planet split by a lava crack, chunks breaking off.
  title_machine: () => slab(circle(46, 52, 34), T.teal, {
    hi: hiPill(22, 46, 28, 32),
    inner: (t) => `${P('M24 40C32 36 36 44 44 42C48 50 40 56 30 54Z', T.green.base)}${P('M58 66C64 60 72 64 74 70C68 76 60 74 58 66Z', T.green.base)}${S('M52 18L44 38L56 50L42 64L50 86', '#FF7A3D', 6)}${S('M52 18L44 38L56 50L42 64L50 86', '#FFC23D', 2.5)}`,
  }) + slab(poly(5, 7, 84, 22, 10), T.teal, { lip: 3, r: 3, noShade: true }) + slab(poly(4, 5, 88, 42, 30), T.teal, { lip: 2.5, r: 3, noShade: true }),

  // A black hole with a bright tilted ring around it.
  title_monk: () => {
    const back = 'M10 50A40 13 0 0 1 90 50';
    const front = 'M10 50A40 13 0 0 0 90 50';
    return G('rotate(-18 50 50)', `${S(back, '#C24A7A', 8, ' transform="translate(0 3)"')}${S(back, '#F6B3CE', 8)}`)
      + slab(circle(50, 50, 24), T.night, { hi: hiPill(34, 44, 38, 36, 2.6), inner: () => dot(50, 50, 13, '#0B0E18') })
      + G('rotate(-18 50 50)', `${S(front, '#C24A7A', 8, ' transform="translate(0 3)"')}${S(front, '#FFD6E5', 8)}`);
  },

  // A sky-blue sky ripped open by a white lightning tear.
  title_skyrender: () => {
    const zig = 'L54 76L44 60L56 44L46 30Z';
    const left = `M50 12C28 12 12 30 12 50C12 72 28 88 50 88${zig}`;
    const right = `M50 12C72 12 88 30 88 50C88 72 72 88 50 88${zig}`;
    return G('translate(-7 0) rotate(-6 50 50)', slab(left, T.sky, { noShade: true, hi: hiPill(20, 52, 26, 34), inner: () => `${P(ell(30, 66, 12, 6), WHITE)}` }))
      + G('translate(7 0) rotate(6 50 50)', slab(right, tone('#3D97D0'), { noShade: true, inner: () => `${P(ell(72, 36, 10, 5), WHITE)}` }))
      + slab('M52 6L44 30L54 44L42 60L52 76L46 94L60 74L50 60L62 44L52 30Z', T.moon, { lip: 3, r: 3, noShade: true });
  },

  // A blazing sun with fat rays and a bright face.
  title_suncaller: () => {
    let rays = '';
    for (let i = 0; i < 8; i++) rays += G(`rotate(${i * 45} 50 50)`, slab('M50 2L58 18H42Z', i % 2 ? T.fire : GOLD, { lip: 3, r: 5, noShade: true }));
    return rays + slab(circle(50, 50, 26), GOLD, { hi: hiPill(32, 44, 38, 34), inner: () => P(circle(50, 50, 15), CREAM) });
  },

  // A crown of dark green thorns, curved spikes all round, a red rose on the front.
  title_thornking: () => {
    const G1 = tone('#4E9A3F', { deep: '#285A22' });
    const thorn = (x, y, rot, s = 1) => G(`translate(${x} ${y}) rotate(${rot}) scale(${s})`, `<g transform="translate(0 2.5)">${P('M-4 0L0 -9L4 0Z', G1.deep)}</g>${P('M-4 0L0 -9L4 0Z', '#6FB35B')}`);
    return slab('M12 76L8 32L26 48L30 18L42 42L50 8L58 42L70 18L74 48L92 32L88 76Z', G1, {
      hi: hiPill(13, 40, 15, 62),
      inner: (t) => `${P(rr(6, 60, 88, 18, 0), t.shade)}${S('M10 66C22 74 34 60 50 68C66 76 78 60 90 66', t.deep, 4)}`,
    })
      + thorn(17, 44, -60) + thorn(83, 44, 60) + thorn(36, 34, -40, 0.9) + thorn(64, 34, 40, 0.9) + thorn(28, 62, -100, 0.8) + thorn(72, 62, 100, 0.8)
      + G('rotate(-35 34 72)', slab(ell(34, 72, 11, 5.5), T.green, { lip: 2.5, r: 3, noShade: true }))
      + G('rotate(35 66 72)', slab(ell(66, 72, 11, 5.5), T.green, { lip: 2.5, r: 3, noShade: true }))
      + slab(circle(50, 66, 13), T.red, {
        hi: hiPill(41, 62, 43, 57, 2.2),
        inner: (t) => `${S('M50 66C46 63 50 58 54 61C58 65 53 71 47 69C40 66 42 56 51 55C59 55 63 62 61 68', t.deep, 2.8)}`,
      });
  },

  // A gold ankh — the oldest sign for a life that does not end.
  title_untouchable: () => slab('M50 50C38 42 30 32 30 22C30 12 38 6 50 6C62 6 70 12 70 22C70 32 62 42 50 50ZM50 42C56 36 60 30 60 23C60 17 56 14 50 14C44 14 40 17 40 23C40 30 44 36 50 42Z', GOLD, { hi: hiPill(34, 26, 38, 14, 2.8) })
    + slab(rr(18, 48, 64, 12, 6), GOLD, { r: 6 }) + slab(rr(44, 50, 12, 42, 6), GOLD, { r: 6, hi: hiPill(48, 62, 48, 84, 2.4) })
    + slab(poly(4, 6, 50, 54, -90), T.teal, { lip: 2, r: 3, noShade: true }),

  /* ─────────────── LEGENDARY · streak ─────────────────────────────────── */

  // A spirit: the fire burned so long it became a ghost-flame, with sparkles.
  streak_ethereal: () => slab('M50 92C30 92 18 78 18 60C18 42 32 34 36 20C40 30 46 34 50 34C46 26 50 14 60 6C60 20 82 30 82 58C82 78 70 92 50 92Z', T.mint, {
    hi: hiPill(26, 56, 30, 44),
    inner: () => `${P('M50 90C40 90 32 82 32 70C32 60 40 54 44 48C46 58 52 60 56 58C62 64 68 68 68 74C68 84 60 90 50 90Z', '#D7FFF4')}${P(ell(42, 66, 4, 6), INK)}${P(ell(58, 66, 4, 6), INK)}`,
  }) + spark(88, 22, 7, '#FFC23D') + spark(12, 30, 5, WHITE),

  // A floating pink crystal with a gold ring orbiting it and a shard drifting beside it.
  streak_unreal: () => {
    const back = 'M10 50A40 11 0 0 1 90 50', front = 'M10 50A40 11 0 0 0 90 50';
    const L = 'M50 4L30 26V64L50 88Z', R = 'M50 4L70 26V64L50 88Z';
    const t = T.pink;
    return `<path d="${ell(50, 94, 18, 3.4)}" fill="rgba(0,0,0,.12)"/>`
      + G('rotate(-14 50 50)', `${S(back, GOLD.deep, 7, ' transform="translate(0 3)"')}${S(back, GOLD.shade, 7)}`)
      + `<g transform="translate(0 5)">${P('M50 4L70 26V64L50 88L30 64V26Z', t.deep)}</g>${P(L, mix('#FF8FB8', '#FFFFFF', 0.35))}${P(R, t.base)}`
      + `${P('M50 4L30 26L50 34Z', mix('#FF8FB8', '#FFFFFF', 0.65))}${P('M50 4L70 26L50 34Z', mix('#FF8FB8', '#FFFFFF', 0.45))}${S('M50 34V88', t.shade, 2.4)}`
      + P(capsule(36, 58, 36, 36, 2.6), '#FFFFFF')
      + G('rotate(-14 50 50)', `${S(front, GOLD.deep, 7, ' transform="translate(0 3)"')}${S(front, GOLD.base, 7)}`)
      + `<g transform="translate(0 3)">${P('M14 18L20 26L14 36L8 26Z', t.deep)}</g>${P('M14 18L20 26L14 36L8 26Z', t.light)}`
      + spark(86, 14, 6) + spark(84, 80, 4.5, '#FFC23D');
  },

  /* ─────────────── LEGENDARY · hours ──────────────────────────────────── */

  // A lime clock wearing a gold crown.
  hours_lord_of_time: () => clockObj(T.lime, { cy: 60, r: 31 }) + G(at(50, 20, 0.42), crownObj(GOLD)),

  // An orrery clock — dial in a dial, a planet riding the outer track.
  hours_chrono_archon: () => ringObj(50, 50, 40, T.fire, 8) + clockObj(T.coral, { cy: 50, r: 28 })
    + slab(circle(78, 22, 9), T.sky, { lip: 3, r: 4, hi: hiPill(73, 21, 75, 17, 2), inner: () => S('M68 26L88 18', '#FFFFFF', 2.4) }),

  /* ─────────────── LEGENDARY · shop ───────────────────────────────────── */

  // A burning meteor diving in.
  title_ascendant: () => G('rotate(-45 50 50)', slab('M50 92C36 92 28 82 28 70C28 54 40 30 50 4C60 30 72 54 72 70C72 82 64 92 50 92Z', T.fire, { noShade: true, inner: () => P('M50 90C42 90 38 84 38 76C38 66 44 54 50 38C56 54 62 66 62 76C62 84 58 90 50 90Z', '#FFC23D') }))
    + slab(circle(64, 64, 17), T.dark, { hi: hiPill(54, 60, 58, 54, 2.6), inner: (t) => `${dot(70, 58, 4, t.deep)}${dot(60, 72, 3, t.deep)}` }),

  // A steel sword thrust up through a gold halo.
  title_immovable: () => `${S(ell(50, 26, 26, 8), GOLD.deep, 8, ' transform="translate(0 3)"')}${S('M24 26A26 8 0 0 1 76 26', GOLD.base, 8)}`
    + slab('M44 64V18L50 6L56 18V64Z', T.steel, { r: 5, hi: 'M44 0H50V70H44Z' })
    + S('M24 26A26 8 0 0 0 76 26', GOLD.base, 8)
    + slab(rr(28, 62, 44, 10, 5), GOLD, { r: 5 }) + slab(rr(45, 70, 10, 16, 3), T.wood, { r: 3, lip: 2 }) + slab(circle(50, 90, 5), GOLD, { lip: 2, r: 3, noShade: true }),

  // A dagger driven down into a gold crown.
  title_kingslayer: () => G(at(50, 62, 0.78), crownObj(GOLD))
    + G('rotate(-35 50 50)', slab('M46 66V20L50 10L54 20V66Z', T.steel, { r: 4, hi: 'M46 0H50V70H46Z' }) + slab(rr(36, 64, 28, 7, 3.5), T.dark, { lip: 2, r: 3 }) + slab(rr(46, 70, 8, 14, 3), T.dark, { lip: 2, r: 3 }) + dot(50, 88, 4.5, '#F0525A')),

  // The last candle: cream wax, a drip, one flame.
  title_last_light: () => flameAt(50, 22, 0.34)
    + slab(rr(32, 38, 36, 50, 6), T.wax, { hi: hiPill(38, 48, 38, 76, 3), inner: (t) => P('M60 38V52C60 56 64 56 64 52V44', t.shade) })
    + slab(ell(50, 90, 30, 6), GOLD, { lip: 3, r: 4 }),

  // A flame resting in a gold infinity loop — it never goes out.
  title_paragon: () => flameAt(50, 34, 0.6)
    + `${S('M50 74C42 62 22 62 22 74C22 86 42 86 50 74C58 62 78 62 78 74C78 86 58 86 50 74Z', GOLD.deep, 9, ' transform="translate(0 4)"')}${S('M50 74C42 62 22 62 22 74C22 86 42 86 50 74C58 62 78 62 78 74C78 86 58 86 50 74Z', GOLD.base, 9)}`,

  // A heart in armour: a steel band riveted across it.
  title_titanheart: () => slab(HEART_D, T.red, {
    hi: 'M18 30C20 24 26 20 32 20L32 27C28 27 25 30 24 34Z',
    inner: (t) => `${P('M6 40H94V56H6Z', T.steel.base)}${P('M6 52H94V56H6Z', T.steel.shade)}${[20, 38, 62, 80].map((x) => dot(x, 48, 2.8, T.steel.deep)).join('')}${P('M44 12H56V90H44Z', T.steel.base)}`,
  }),

  // A crown hovering over a dark void ring.
  title_voidmonarch: () => slab(ell(50, 74, 38, 14), T.night, { hi: hiPill(20, 72, 26, 66, 2.6), inner: () => `${P(ell(50, 74, 26, 8), '#0B0E18')}${spark(50, 74, 4)}` })
    + G(at(50, 32, 0.56), crownObj(GOLD)),

  // A cartoon mushroom cloud: a fire cap, a ring of smoke, a smoky base — the end of the world.
  title_zenith: () => {
    const smoke = tone('#A8A69E');
    return slab('M8 88C4 80 10 72 20 74C22 66 34 64 40 70C44 64 56 64 60 70C66 64 78 66 80 74C90 72 96 80 92 88Z', smoke, { hi: hiPill(14, 82, 20, 78, 2.4) })
      + slab('M40 76C43 64 43 54 38 46H62C57 54 57 64 60 76Z', T.fire, { inner: () => P('M46 76C48 64 48 56 46 46H52C51 56 51 64 53 76Z', '#FFC23D') })
      + slab(ell(50, 58, 20, 5.5), T.wax, { lip: 3, r: 4 })
      + slab('M12 38C8 26 18 16 30 19C32 8 44 4 50 9C58 4 70 8 72 19C84 16 94 26 88 38C86 47 76 50 70 46C62 52 38 52 30 46C22 50 14 46 12 38Z', T.fire, {
        hi: hiPill(20, 32, 26, 24),
        inner: () => `${P('M8 40C20 50 34 44 50 48C66 44 80 50 92 40V56H8Z', T.crimson.base)}${P('M30 20C34 14 42 14 44 20C48 16 54 16 56 22C50 26 36 26 30 20Z', '#FFC23D')}${P(circle(34, 32, 5), '#FFC23D')}${P(circle(64, 30, 4), '#FFC23D')}`,
      })
      + `${dot(10, 12, 3, '#FFC23D')}${dot(90, 10, 2.6, '#FF7A3D')}${dot(94, 56, 2.4, '#FFC23D')}`;
  },

  /* ─────────────── MYTHIC ─────────────────────────────────────────────── */

  // The grand crown: five points, rubies and sapphires, an ermine band, a laurel.
  streak_sovereign_overlord: () => {
    let leaves = '';
    for (let i = 0; i < 5; i++) {
      const a = ((140 + i * 18) * Math.PI) / 180;
      leaves += `<path d="M-8 0C-4 -5 4 -5 8 0C4 5 -4 5 -8 0Z" transform="translate(${f(50 + 46 * Math.cos(a))} ${f(56 + 40 * Math.sin(a))}) rotate(${f(140 + i * 18 + 70)})"/>`;
    }
    const laurel = (c, dy) => `<g fill="${c}" transform="translate(0 ${dy})">${leaves}</g>`;
    const one = laurel(T.green.deep, 3) + laurel(T.green.base, 0);
    return `${one}<g transform="translate(100 0) scale(-1 1)">${one}</g>`
      + slab('M14 72L8 24L28 40L36 14L50 32L64 14L72 40L92 24L86 72Z', GOLD, { hi: 'M8 24L18 32L16 44L8 38Z' })
      + slab(rr(12, 66, 76, 18, 9), T.white, { lip: 4, r: 6, inner: (t) => [24, 40, 56, 72].map((x) => P(ell(x, 75, 2.4, 3.6), INK)).join('') })
      + `${dot(50, 52, 6.5, '#F0525A')}${dot(30, 54, 4.5, '#4FAEE6')}${dot(70, 54, 4.5, '#4FAEE6')}`
      + [[8, 22], [36, 12], [64, 12], [92, 22]].map(([x, y]) => slab(circle(x, y, 4.5), GOLD, { lip: 3, r: 4, noShade: true })).join('')
      + slab(poly(4, 8, 50, 30, -90), T.red, { lip: 3, r: 3 });
  },

  // A steel infinity loop with a sword cutting straight through it.
  hours_eternitys_edge: () => slab('M44 76V18L50 4L56 18V76Z', T.steel, { r: 5, hi: 'M44 0H50V80H44Z' })
    + `${S('M50 50C42 36 18 36 18 50C18 64 42 64 50 50C58 36 82 36 82 50C82 64 58 64 50 50Z', T.sky.deep, 10, ' transform="translate(0 4)"')}${S('M50 50C42 36 18 36 18 50C18 64 42 64 50 50C58 36 82 36 82 50C82 64 58 64 50 50Z', T.sky.base, 10)}`
    + slab('M45 30V18L50 6L55 18V30Z', T.steel, { r: 5, lip: 0, hi: 'M45 0H50V30H45Z' })
    + slab(rr(32, 74, 36, 8, 4), GOLD, { r: 4 }) + slab(rr(46, 80, 8, 10, 3), T.dark, { r: 3, lip: 2 }),

  // A cube glitching out of place — slices shifted sideways.
  title_anomaly: () => {
    const top = 'M50 10L84 28L50 46L16 28Z', l = 'M16 28L50 46V88L16 70Z', r = 'M50 46L84 28V70L50 88Z';
    const t = T.pink;
    const cube = `<g transform="translate(0 5)">${P(top, t.deep)}${P(l, t.deep)}${P(r, t.deep)}</g>${P(l, t.base)}${P(r, t.shade)}${P(top, t.light)}`;
    return `<defs><clipPath id="§gA"><rect x="-10" y="-10" width="120" height="58"/></clipPath><clipPath id="§gB"><rect x="-10" y="48" width="120" height="14"/></clipPath><clipPath id="§gC"><rect x="-10" y="62" width="120" height="50"/></clipPath></defs>`
      + `<g clip-path="url(#§gA)">${cube}</g><g clip-path="url(#§gB)" transform="translate(10 0)">${cube}</g><g clip-path="url(#§gC)" transform="translate(-4 0)">${cube}</g>`
      + `${P(rr(4, 52, 10, 5, 2.5), '#4FAEE6')}${P(rr(86, 64, 10, 5, 2.5), '#D4F36B')}`;
  },

  // An ink domino mask with red bandana tails.
  title_anti_hero: () => `${slab('M78 44C88 36 98 40 98 48C92 46 88 48 86 54Z', T.crimson, { lip: 3, r: 4, noShade: true })}${slab('M80 50C92 52 96 62 92 70C88 64 84 62 78 62Z', T.crimson, { lip: 3, r: 4, noShade: true })}`
    + slab('M8 44C8 34 26 28 50 28C74 28 92 34 92 44C92 62 82 72 70 72C60 72 56 62 50 62C44 62 40 72 30 72C18 72 8 62 8 44Z', T.red, {
      hi: hiPill(16, 44, 22, 36),
      inner: () => `${P('M20 46C24 40 36 40 42 48C36 54 26 54 20 46Z', INK)}${P('M80 46C76 40 64 40 58 48C64 54 74 54 80 46Z', INK)}${dot(31, 47, 2.6, WHITE)}${dot(69, 47, 2.6, WHITE)}`,
    }),

  // The impact itself — a twelve-point blast with a white-hot core.
  title_cataclysm: () => slab(star(12, 46, 30, 50, 50), T.fire, { r: 6, noShade: true, hi: hiPill(22, 40, 30, 28) })
    + slab(star(12, 30, 19, 50, 50, -75), GOLD, { lip: 0, r: 5, noShade: true })
    + slab(circle(50, 50, 12), T.white, { lip: 0, r: 4, noShade: true })
    + slab(poly(5, 5, 90, 14, 0), T.dark, { lip: 2.5, r: 3, noShade: true }) + slab(poly(4, 4, 10, 86, 20), T.dark, { lip: 2.5, r: 3, noShade: true }),

  // A sky badge-shield with a gold star and rank chevrons.
  title_enforcer: () => slab('M50 6L86 18V46C86 68 72 82 50 92C28 82 14 68 14 46V18Z', T.sky, {
    hi: 'M18 22L34 14L36 20L20 28Z',
    inner: (t) => `<g transform="translate(0 3)">${P(star(5, 15, 6.5, 50, 36), t.deep)}</g>${P(star(5, 15, 6.5, 50, 36), '#FFC23D')}`
      + `${eS('M34 60L50 70L66 60', WHITE, t.deep, 7)}${eS('M34 72L50 82L66 72', WHITE, t.deep, 7)}`,
  }),

  // The executioner's axe: steel head, dark wooden haft.
  title_executioner: () => G('rotate(-30 50 50)', slab(rr(44, 18, 11, 76, 5.5), T.wood, { r: 5, inner: (t) => `${S('M44 70H55M44 78H55', t.deep, 3)}` })
    + slab('M54 12C70 10 86 22 88 42C88 50 84 58 78 62C72 52 64 46 54 46Z', T.steel, { hi: hiPill(62, 18, 74, 18, 2.8), inner: (t) => P('M78 62C84 58 88 50 88 42L82 42C82 48 80 54 76 58Z', t.light) })
    + slab(rr(40, 8, 19, 10, 4), T.dark, { lip: 2, r: 3 })),

  // The all-seeing eye in a gold pyramid, wearing its own halo.
  title_god_complex: () => `${S(ell(50, 12, 18, 5), GOLD.deep, 6, ' transform="translate(0 3)"')}${S(ell(50, 12, 18, 5), GOLD.base, 6)}`
    + slab('M50 22L90 88H10Z', GOLD, {
      hi: hiPill(34, 56, 42, 42),
      inner: () => `${P('M26 66C34 54 66 54 74 66C66 78 34 78 26 66Z', WHITE)}${P(circle(50, 66, 9), '#4FAEE6')}${P(circle(50, 66, 4.5), INK)}${dot(46, 62, 2, WHITE)}`,
    }),

  /* ─────────────── retired (still in some inventories) ────────────────── */
  title_apex_mind: () => slab('M50 12C34 12 22 22 20 36C10 40 8 56 16 64C16 78 28 88 42 86C46 90 54 90 58 86C72 88 84 78 84 64C92 56 90 40 80 36C78 22 66 12 50 12Z', T.pink, { hi: hiPill(26, 40, 32, 28), inner: (t) => S('M50 14V86M32 32C40 34 44 40 44 48M68 32C60 34 56 40 56 48M26 58C34 58 40 62 42 70M74 58C66 58 60 62 58 70', t.deep, 3.5) }),
  title_eternal: () => `${S('M50 50C42 34 14 34 14 50C14 66 42 66 50 50C58 34 86 34 86 50C86 66 58 66 50 50Z', T.sky.deep, 13, ' transform="translate(0 4)"')}${S('M50 50C42 34 14 34 14 50C14 66 42 66 50 50C58 34 86 34 86 50C86 66 58 66 50 50Z', T.sky.base, 13)}`,
  title_the_standard: () => slab(rr(20, 8, 8, 84, 4), T.dark, { r: 4 }) + slab('M28 12H84L74 30L84 48H28Z', T.lime, { hi: hiPill(34, 18, 50, 18, 2.8) }),
};

export const TITLE_KEYS = Object.keys(TITLE_DRAW);
const FALLBACK = () => slab('M10 26H64L90 50L64 74H10Z', GOLD, { hi: hiPill(16, 32, 40, 32) });

// Markup for one title's art (100-grid, uses "§" id tokens like phaseArt).
export function titleArt(key) {
  return (TITLE_DRAW[key] || FALLBACK)();
}
