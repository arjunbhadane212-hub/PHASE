// ─────────────────────────────────────────────────────────────────────────────
// PHASE ART — the one hand-drawn icon language for the whole app.
//
// Pure string builders (no React, no imports) so the SAME source renders inside
// the app (components/art) AND builds the blueprint folder on the Desktop
// (~/Desktop/Phase/Icons/source/build.mjs). Change a drawing here and both move.
//
// THE STYLE — "Chunk" (see ~/Desktop/Phase/Icons/README.md for the full rules)
//   1. Every object is a fat, friendly silhouette with ROUNDED corners
//      (drawn by stroking the shape in its own colour, round joins).
//   2. It sits on a LIP: the same silhouette in a deep tone, dropped 5 units,
//      so it reads like a pressed sticker / toy, never a flat clip-art glyph.
//   3. Light comes from the top-left: the right half is one SHADE darker, and
//      a small LIGHT pill catches the top-left edge.
//   4. Symbols are EMBOSSED: a solid symbol with a deep drop under it.
//   5. Flat colour only. No gradients, no glow, no blur, no outlines.
//
// Grid: 100 × 100 for all art. Colour art = tone layers. Mono (UI) icons reuse
// the same silhouettes and cut their details out with a mask, so the nav glyph
// for "Level" is literally the level insignia, not a stock icon.
//
// Mask/clip ids use the token "§". Renderers replace it with a per-instance
// prefix so two copies of an icon on one page never share an id.
// ─────────────────────────────────────────────────────────────────────────────

/* ── colour ─────────────────────────────────────────────────────────────── */
const rgb = (h) => { const x = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)); };
const hex = (a) => '#' + a.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
export function tone(base, o = {}) {
  return {
    base,
    shade: o.shade || mix(base, '#000000', 0.12),
    deep: o.deep || mix(base, '#000000', 0.34),
    light: o.light || mix(base, '#FFFFFF', 0.55),
  };
}

/* ── geometry helpers ───────────────────────────────────────────────────── */
const f = (n) => +n.toFixed(2);
export function poly(n, R, cx = 50, cy = 50, rot = -90) {
  const p = [];
  for (let i = 0; i < n; i++) { const a = ((rot + (360 * i) / n) * Math.PI) / 180; p.push(`${f(cx + R * Math.cos(a))} ${f(cy + R * Math.sin(a))}`); }
  return `M${p.join('L')}Z`;
}
export function star(n, R, r, cx = 50, cy = 50, rot = -90) {
  const p = [];
  for (let i = 0; i < n * 2; i++) { const rr = i % 2 ? r : R; const a = ((rot + (180 * i) / n) * Math.PI) / 180; p.push(`${f(cx + rr * Math.cos(a))} ${f(cy + rr * Math.sin(a))}`); }
  return `M${p.join('L')}Z`;
}
export const circle = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const rrect = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}a${r} ${r} 0 0 1 ${r} ${r}V${y + h - r}a${r} ${r} 0 0 1 ${-r} ${r}H${x + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${y + r}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const RIGHT = 'M50 -40H160V160H50Z';
// rounded capsule from (x1,y1) to (x2,y2) with radius r — the "light catch"
export function capsule(x1, y1, x2, y2, r) {
  const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a) * r, ny = Math.cos(a) * r;
  return `M${f(x1 + nx)} ${f(y1 + ny)}L${f(x2 + nx)} ${f(y2 + ny)}A${r} ${r} 0 0 0 ${f(x2 - nx)} ${f(y2 - ny)}L${f(x1 - nx)} ${f(y1 - ny)}A${r} ${r} 0 0 0 ${f(x1 + nx)} ${f(y1 + ny)}Z`;
}
const MIRROR = 'translate(100 0) scale(-1 1)';
const about = (s, cx = 50, cy = 50) => `translate(${cx} ${cy}) scale(${s}) translate(${-cx} ${-cy})`;

let K = 0;
const key = () => `§m${(K++).toString(36)}`;

/* ── primitives ─────────────────────────────────────────────────────────── */
// A rounded, lipped, side-lit slab. `inner(t)` draws extra layers inside the
// silhouette (they're masked to it).
export function slab(d, t, { lip = 5, r = 7, shade = RIGHT, hi = null, inner = null, noShade = false } = {}) {
  const k = key();
  const sw = `stroke-width="${r}" stroke-linejoin="round" stroke-linecap="round"`;
  const lipM = lip ? `<path d="${d}" fill="${t.deep}" stroke="${t.deep}" ${sw} transform="translate(0 ${lip})"/>` : '';
  return `${lipM}<path d="${d}" fill="${t.base}" stroke="${t.base}" ${sw}/>`
    + `<mask id="${k}" maskUnits="userSpaceOnUse" x="-60" y="-60" width="220" height="220"><path d="${d}" fill="#fff" stroke="#fff" ${sw}/></mask>`
    + `<g mask="url(#${k})">${noShade ? '' : `<path d="${shade}" fill="${t.shade}"/>`}${hi ? `<path d="${hi}" fill="${t.light}"/>` : ''}${inner ? inner(t) : ''}</g>`;
}
// Embossed symbol: draw(color|null) returns markup; null = its own colours.
export const emboss = (draw, drop, dy = 3.5) => `<g transform="translate(0 ${dy})">${draw(drop)}</g>${draw(null)}`;
const P = (d, c, extra = '') => `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round"${extra}/>`;
const S = (d, c, w = 6, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const pill = (x, y, w, h, rot = -35) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"/>`;

/* ── fixed palette ──────────────────────────────────────────────────────── */
export const INK = '#141416';
export const WHITE = '#FFFFFF';
export const GOLD = tone('#FFC23D');
export const PAL = {
  lime: '#D4F36B', sun: '#FFD25E', coral: '#FF9F82', sky: '#9DD3F7', pink: '#F6B3CE',
  orange: '#FF7A3D', red: '#F0525A', blue: '#4FAEE6', teal: '#2FA89A', green: '#7DBE3C', gold: '#FFC23D',
};

/* ══════════════════════════════════════════════════════════════════════════
   FRAMES (shared by level + league emblems)
   ════════════════════════════════════════════════════════════════════════ */
export const FRAME = {
  coin: circle(50, 49, 40),
  shield: 'M50 7L85 17V45C85 67 71 81 50 92C29 81 15 67 15 45V17Z',
  spikeShield: 'M50 7L72 13L86 6L85 45C85 67 71 81 50 92C29 81 15 67 15 45L14 6L28 13Z',
  hex: poly(6, 44, 50, 50, -90),
  oct: poly(8, 43, 50, 50, -67.5),
  flame: 'M50 4C57 15 69 20 77 30C86 42 86 60 78 72C71 84 61 92 50 92C39 92 29 84 22 72C14 60 14 44 22 32C25 40 30 44 36 45C33 30 40 14 50 4Z',
  seal: star(14, 46, 39, 50, 50),
  star8: star(8, 46, 34, 50, 50, -90),
  burst: star(12, 47, 39, 50, 50),
  diamond: 'M50 3L90 48L50 95L10 48Z',
};
// "face" = recessed inner panel; same path scaled toward the centre.
function framed(d, t, { faceScale = 0.76, cy = 50, faceTone } = {}) {
  const ft = faceTone || tone(mix(t.base, '#000000', 0.2));
  return slab(d, t, { hi: capsule(19, 30, 31, 17, 3.6) })
    + `<g transform="${about(faceScale, 50, cy)}">${slab(d, ft, { lip: 0, r: 6 })}</g>`;
}

// Wings (left drawn, right mirrored). Feathers separated by shade cuts.
const WING = 'M39 31C29 21 14 17 1 21C6 25 9 27 12 29C5 31 2 34 0 39C7 38 11 39 15 40C9 43 6 47 5 52C11 50 16 50 20 51C15 55 13 59 13 65C19 61 24 60 28 60C25 65 25 69 28 75C33 67 37 58 39 49Z';
function wings(t) {
  const wt = tone(mix(t.base, '#FFFFFF', 0.42), { deep: mix(t.base, '#000000', 0.28) });
  const cuts = `${S('M12 29C21 31 28 34 34 38', mix(t.base, '#000000', 0.08), 3.5)}${S('M15 40C22 41 28 43 33 46', mix(t.base, '#000000', 0.08), 3.5)}${S('M20 51C25 51 30 52 34 54', mix(t.base, '#000000', 0.08), 3.5)}${S('M28 60C31 60 34 60 36 61', mix(t.base, '#000000', 0.08), 3.5)}`;
  const one = slab(WING, wt, { noShade: true, inner: () => cuts });
  return `<g>${one}</g><g transform="${MIRROR}">${one}</g>`;
}
function crown(c = GOLD, y = 0) {
  const d = 'M27 26L29 8L40 17L50 2L60 17L71 8L73 26Z';
  return `<g transform="translate(0 ${y})">${slab(d, c, { lip: 4, r: 6, hi: 'M20 0L40 0L40 30L20 30Z' })}`
    + `${P(circle(50, 18, 3.2), '#F0525A')}${P(circle(36, 21, 2.4), '#4FAEE6')}${P(circle(64, 21, 2.4), '#4FAEE6')}</g>`;
}
function laurel(c = GOLD) {
  let leaves = '';
  for (let i = 0; i < 6; i++) {
    const a = ((118 + i * 19) * Math.PI) / 180;
    const x = 50 + 47 * Math.cos(a), y = 54 + 44 * Math.sin(a);
    const rot = (118 + i * 19) + 70;
    leaves += `<path d="M-9 0C-5 -5.5 4 -5.5 9 0C4 5.5 -5 5.5 -9 0Z" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"/>`;
  }
  const side = (fill, dy = 0) => `<g fill="${fill}" transform="translate(0 ${dy})">${leaves}</g>`;
  const one = side(c.deep, 3) + side(c.base);
  return `<g>${one}</g><g transform="${MIRROR}">${one}</g>`;
}
function rays(c) {
  let r = '';
  for (let i = 0; i < 12; i++) r += `<path d="M50 50L46 -2H54Z" transform="rotate(${i * 30} 50 50)"/>`;
  return `<g fill="${c}" stroke="${c}" stroke-width="4" stroke-linejoin="round">${r}</g>`;
}
function gemDot(cx, cy, r, base) {
  const t = tone(base);
  return slab(poly(4, r, cx, cy, -90), t, { lip: 2.5, r: 3 });
}

/* ══════════════════════════════════════════════════════════════════════════
   MOTIFS — 100-grid, centred ~(50,49), fit a 44-unit box. draw(c): c = drop.
   ════════════════════════════════════════════════════════════════════════ */
const W = WHITE;
export const MOTIF = {
  sprout: (c) => `${P('M36 72C40 65 60 65 64 72Z', c || '#B8865B')}${S('M50 70V50', c || '#D4F36B', 6)}`
    + `${P('M49 55C38 56 30 49 29 38C40 38 48 44 49 55Z', c || '#D4F36B')}${P('M51 49C51 38 58 30 71 29C71 41 63 49 51 49Z', c || '#D4F36B')}`,
  chevron: (c) => `${S('M31 66L50 47L69 66', c || W, 11)}${S('M37 44L50 31L63 44', c || W, 8)}`,
  hammer: (c) => `<g transform="rotate(-38 50 50)">${P(rrect(31, 27, 38, 15, 4), c || W)}${P(rrect(45.5, 41, 9, 33, 4), c || W)}</g>`,
  bolt: (c) => P('M57 23L35 53H49L43 76L66 44H52Z', c || W),
  flag: (c) => `${S('M37 25V74', c || W, 5)}${P('M40 27C48 22 56 32 67 27V50C56 55 48 45 40 50Z', c || '#F0525A')}${P(circle(37, 23, 3.5), c || W)}`,
  flame: (c) => `<g transform="translate(23 22) scale(0.54)">${P(FLAME.d, c || W)}${c ? '' : P(FLAME.core, '#FFC23D')}</g>`,
  swords: (c) => { const sw = (rot) => `<g transform="rotate(${rot} 50 50)">${P('M50 17L55 24V56H45V24Z', c || W)}${P(rrect(38, 55, 24, 6, 3), c || '#FFC23D')}${P(rrect(47, 60, 6, 11, 2), c || W)}${P(circle(50, 74, 3.6), c || '#FFC23D')}</g>`; return sw(-38) + sw(38); },
  claws: (c) => [-13, 0, 13].map((dx) => `<g transform="translate(${dx} 0)">${P('M58 20C61 40 55 58 40 77C47 59 50 41 52 21Z', c || W)}</g>`).join(''),
  trophy: (c) => `${S('M35 30C24 30 24 45 37 47', c || W, 5)}${S('M65 30C76 30 76 45 63 47', c || W, 5)}`
    + `${P('M34 24H66V38C66 50 59 57 50 57C41 57 34 50 34 38Z', c || W)}${P(rrect(46, 55, 8, 10, 2), c || W)}${P(rrect(35, 64, 30, 9, 3), c || W)}`
    + `${c ? '' : P(star(5, 7, 3, 50, 38), '#FFC23D')}`,
  peak: (c) => `${P('M23 73L43 34L52 49L59 40L77 73Z', c || W)}${c ? '' : P('M37 46L43 34L49 45L45 43L41 47Z', '#9DD3F7')}`
    + `${S('M43 34V19', c || W, 3.5)}${P('M44 19L57 23L44 28Z', c || '#F0525A')}`,
  rise: (c) => `${P('M50 17L71 41H58V73H42V41H29Z', c || W)}${S('M27 58V72', c || W, 5)}${S('M73 58V72', c || W, 5)}`,
  eye: (c) => `${P('M22 49C34 30 66 30 78 49C66 68 34 68 22 49Z', c || W)}${c ? '' : `${P(circle(50, 49, 12), '#FFC23D')}${P('M50 38C46 44 46 54 50 60C54 54 54 44 50 38Z', INK)}${P(circle(45, 44, 2.4), W)}`}`,
  planet: (c) => `<g transform="rotate(-22 50 50)">${S('M24 50A26 8 0 0 1 76 50', c || '#FFD25E', 5)}</g>${P(circle(50, 50, 14), c || W)}`
    + `<g transform="rotate(-22 50 50)">${S('M24 50A26 8 0 0 0 76 50', c || '#FFD25E', 5)}</g>${P(star(4, 6, 2, 26, 27), c || W)}${P(star(4, 4.5, 1.5, 75, 72), c || W)}`,
  phoenix: (c) => {
    const wing = P('M49 47C41 41 29 39 17 26C19 34 22 38 26 41C19 41 15 39 11 36C15 46 23 50 31 51C26 53 22 53 18 52C24 59 36 59 46 56Z', c || W);
    return `${wing}<g transform="${MIRROR}">${wing}</g>`
      + `${P('M50 36C55 40 56 47 54 54C59 60 59 68 50 79C41 68 41 60 46 54C44 47 45 40 50 36Z', c || W)}${P(circle(50, 33, 5.5), c || W)}${P('M54 31L61 33L54 36Z', c || '#FFC23D')}`
      + `${c ? '' : P('M50 60C53 64 55 67 50 75C45 67 47 64 50 60Z', '#FFC23D')}`;
  },
  infinity: (c) => S('M50 50C44 39 28 39 28 50C28 61 44 61 50 50C56 39 72 39 72 50C72 61 56 61 50 50Z', c || '#FFC23D', 9),
  // league motifs
  crown: (c, step = 1) => `${P('M30 62L28 33L40 44L50 27L60 44L72 33L70 62Z', c || W)}${P(rrect(29, 60, 42, 10, 3), c || W)}`
    + (c ? '' : [[50], [43, 57], [38, 50, 62]][step - 1].map((x) => P(circle(x, 65, 2.6), '#F0525A')).join('')),
  brilliant: (c) => `${P('M36 30H64L75 43L50 73L25 43Z', c || W)}${c ? '' : `${S('M25 43H75', '#9DD3F7', 3)}${S('M43 30L39 43L50 73L61 43L57 30', '#9DD3F7', 3)}`}`,
  nova: (c) => `${P(star(4, 26, 8, 50, 50, -90), c || W)}${P(star(4, 8, 2.5, 72, 28, -90), c || W)}`,
  eclipse: (c, _s, face) => `${P(circle(50, 50, 21), c || W)}${c ? '' : P(circle(59, 44, 17), face)}`,
  sun: (c) => { let r = ''; for (let i = 0; i < 8; i++) r += `<g transform="rotate(${i * 45} 50 50)">${S('M50 22V28', c || W, 6)}</g>`; return r + P(circle(50, 50, 13), c || W); },
  arrowhead: (c) => `${P('M50 20L71 54L56 51L50 76L44 51L29 54Z', c || W)}`,
  wingedFlame: (c) => MOTIF.flame(c),
  lock: (c) => `${S('M39 47V38C39 25 61 25 61 38V47', c || W, 7)}${P(rrect(31, 45, 38, 29, 6), c || W)}${c ? '' : P(rrect(47.5, 54, 5, 11, 2.5), 'rgba(0,0,0,.35)')}`,
};

/* ══════════════════════════════════════════════════════════════════════════
   LEVEL EMBLEMS (rank ladder, 15) — the frame GROWS as you climb:
   1–3 coin · 4–6 shield · 7–9 winged shield · 10 crowned · 11–15 prestige.
   ════════════════════════════════════════════════════════════════════════ */
export const LEVEL_ART = {
  1:  { frame: 'coin', motif: 'sprout' },
  2:  { frame: 'coin', motif: 'chevron', rivets: 0 },
  3:  { frame: 'coin', motif: 'hammer', rivets: 4 },
  4:  { frame: 'shield', motif: 'bolt' },
  5:  { frame: 'shield', motif: 'flag' },
  6:  { frame: 'spikeShield', motif: 'flame' },
  7:  { frame: 'shield', motif: 'swords', wings: true },
  8:  { frame: 'spikeShield', motif: 'claws', wings: true },
  9:  { frame: 'shield', motif: 'trophy', wings: true, laurel: true },
  10: { frame: 'shield', motif: 'peak', wings: true, crown: true },
  11: { frame: 'hex', motif: 'rise', wings: true, gem: '#FFFFFF' },
  12: { frame: 'diamond', motif: 'eye', wings: true, crown: true },
  13: { frame: 'star8', motif: 'planet', wings: true, crown: true, laurel: true },
  14: { frame: 'flame', motif: 'phoenix', wings: true, crown: true, laurel: true },
  15: { frame: 'burst', motif: 'infinity', wings: true, crown: true, laurel: true, rays: true, faceTone: '#1C1C20', motifDrop: '#000000' },
};

export function levelEmblem(level, color, { locked = false } = {}) {
  const spec = LEVEL_ART[level] || LEVEL_ART[1];
  const t = locked ? tone('#C9C9C2') : tone(color);
  const ft = spec.faceTone && !locked ? tone(spec.faceTone) : tone(mix(t.base, '#000000', 0.2));
  const deco = spec.wings || spec.laurel;
  const s = deco ? (spec.crown ? 0.72 : 0.76) : 1;
  const cy = spec.crown ? 56 : 50;
  let out = '';
  if (spec.rays && !locked) out += rays(GOLD.base);
  if (spec.laurel && !locked) out += laurel();
  if (spec.wings && !locked) out += `<g transform="translate(0 ${spec.crown ? 6 : 2})">${wings(t)}</g>`;
  let body = framed(FRAME[spec.frame], t, { faceTone: ft });
  if (spec.rivets) for (let i = 0; i < 4; i++) { const a = (i * 90 + 45) * Math.PI / 180; body += P(circle(f(50 + 35 * Math.cos(a)), f(49 + 35 * Math.sin(a)), 2.4), t.light); }
  const mot = locked ? MOTIF.lock : MOTIF[spec.motif];
  body += `<g transform="${about(0.9, 50, 50)}">${emboss(mot, spec.motifDrop && !locked ? spec.motifDrop : ft.deep)}</g>`;
  if (spec.gem && !locked) body += gemDot(50, 86, 7, '#F0525A');
  out += `<g transform="translate(0 ${cy - 50}) ${about(s, 50, 50)}">${body}</g>`;
  if (spec.crown && !locked) out += crown(GOLD, 0);
  return out;
}

/* ══════════════════════════════════════════════════════════════════════════
   LEAGUE EMBLEMS (weekly league, 10) — families by SILHOUETTE:
   hex crest (Bronze/Silver/Gold) · octagon gem (Platinum/Nova/Eclipse) ·
   flame crest (Zenith/Vertex/Apex) · gold seal + laurel (Prime).
   ════════════════════════════════════════════════════════════════════════ */
export const LEAGUE_ART = {
  1: { frame: 'hex', motif: 'crown', step: 1 },
  2: { frame: 'hex', motif: 'crown', step: 2 },
  3: { frame: 'hex', motif: 'crown', step: 3 },
  4: { frame: 'oct', motif: 'brilliant' },
  5: { frame: 'oct', motif: 'nova' },
  6: { frame: 'oct', motif: 'eclipse' },
  7: { frame: 'flame', motif: 'sun' },
  8: { frame: 'flame', motif: 'arrowhead' },
  9: { frame: 'flame', motif: 'wingedFlame', wings: true },
  10: { frame: 'seal', motif: 'crown', step: 3, laurel: true, prime: true },
};
export function leagueEmblem(n, a, { locked = false } = {}) {
  const spec = LEAGUE_ART[n] || LEAGUE_ART[1];
  const t = locked ? tone('#C9C9C2') : tone(a, spec.prime ? { shade: '#000000', deep: '#3A3A40', light: '#3A3A40' } : {});
  const ft = spec.prime && !locked ? tone('#26262A', { shade: '#1F1F22' }) : tone(mix(t.base, '#000000', 0.2));
  let out = '';
  if (spec.laurel && !locked) out += laurel();
  if (spec.wings && !locked) out += `<g transform="translate(0 4)">${wings(t)}</g>`;
  const s = spec.laurel || spec.wings ? 0.8 : 1;
  let body = framed(FRAME[spec.frame], t, { faceTone: ft, faceScale: spec.frame === 'flame' ? 0.72 : 0.76, cy: spec.frame === 'flame' ? 56 : 50 });
  const mot = locked ? MOTIF.lock : (c) => MOTIF[spec.motif](spec.prime && !c ? null : c, spec.step, ft.base);
  const motCy = spec.frame === 'flame' ? 56 : 50;
  const drop = spec.prime ? '#000000' : ft.deep;
  const primeMotif = spec.prime && !locked ? (c) => (c ? MOTIF.crown(c, 3) : MOTIF.crown('#FFC23D').replace(/#FFC23D/g, '#FFC23D') + [38, 50, 62].map((x) => P(circle(x, 65, 2.6), '#F0525A')).join('')) : mot;
  body += `<g transform="translate(0 ${motCy - 50}) ${about(spec.frame === 'flame' ? 0.78 : 0.9, 50, 50)}">${emboss(primeMotif, drop)}</g>`;
  out += `<g transform="${about(s, 50, 52)}">${body}</g>`;
  return out;
}

/* ══════════════════════════════════════════════════════════════════════════
   GAME OBJECTS — colour art + mono silhouette (for inline UI icons).
   mono: { d: silhouette paths (filled), cut: detail strokes (cut out) }
   ════════════════════════════════════════════════════════════════════════ */
const GEM_D = 'M29 18H71L89 40L50 88L11 40Z';
const SHIELD_D = 'M50 8L84 18V46C84 67 70 81 50 91C30 81 16 67 16 46V18Z';
const HEART_D = 'M50 86C36 76 12 60 12 38C12 25 22 15 34 15C42 15 47 20 50 25C53 20 58 15 66 15C78 15 88 25 88 38C88 60 64 76 50 86Z';
const BOLT_D = 'M60 6L18 56H44L36 94L82 40H56Z';
const STAR4_D = star(4, 44, 13, 50, 50);
// THE PHASE FLAME (Dec 2026) — one drawing for every flame in the app: streak
// card, home, the mono Flame icon, the rank-6 emblem, the Apex league crest and
// the fire titles. Plump teardrop body, tip curling over to the right, ONE wide
// side tongue (wide enough to read as a tongue, never a crack), a gold inner
// flame that leans the same way, a cream heart.
export const FLAME = {
  d: 'M60 4C64 20 82 30 82 58C82 78 68 92 50 92C32 92 18 79 18 60C18 46 23 36 28 28C30 38 34 43 40 45C37 31 43 15 60 4Z',
  core: 'M55 40C60 53 70 59 70 72C70 83 61 90 50 90C39 90 30 83 30 72C30 62 37 55 42 51C43 57 46 60 50 60C48 53 49 46 55 40Z',
  heart: 'M51 64C55 70 59 74 59 79C59 85 55 89 50 89C45 89 41 85 41 79C41 74 46 70 51 64Z',
  hi: 'M27.27 62.42L28.27 52.42A3.4 3.4 0 0 0 21.51 51.75L20.51 61.75A3.4 3.4 0 0 0 27.27 62.42Z',
  body: '#FF8A2B',
};
const FLAME_D = FLAME.d;
const CROWN_D = 'M14 76L10 26L32 44L50 14L68 44L90 26L86 76Z';
const CLOCK_D = circle(50, 55, 36);
const TAG_D = 'M10 26H64L90 50L64 74H10Z';
const BELL_D = 'M50 10C66 10 76 22 76 40V58L86 72H14L24 58V40C24 22 34 10 50 10Z';
const CAL_D = rrect(12, 16, 76, 74, 12);
function gear(n = 8, R = 45, r = 34, cx = 50, cy = 50) {
  const p = []; const step = 360 / n;
  for (let i = 0; i < n; i++) {
    const a0 = -90 + i * step;
    [[a0 - step * 0.2, R], [a0 + step * 0.2, R], [a0 + step * 0.32, r], [a0 + step * 0.68, r]].forEach(([a, rr]) => { const t = a * Math.PI / 180; p.push(`${f(cx + rr * Math.cos(t))} ${f(cy + rr * Math.sin(t))}`); });
  }
  return `M${p.join('L')}Z`;
}
const GEAR_D = gear();
const BOX_TOP = 'M50 8L88 26L50 44L12 26Z', BOX_L = 'M12 26L50 44V92L12 74Z', BOX_R = 'M50 44L88 26V74L50 92Z';

/* ══════════════════════════════════════════════════════════════════════════
   LOOT BOXES (Dec 2026) — Starter / Delta / Phase as clean 3D gift boxes.
   2:1 isometric, three flat-shaded faces (lid top lit, left base, right shade),
   two ribbons crossing over the lid, the tier emblem on a medallion where they
   meet. Deliberately NOT cartoony: no planks, studs, keyholes or gloss.
   Split into BODY / LID / GLOW so components/PhaseBoxArt can lift the lid off
   during the opening. 120×120 grid. Ladder: Starter grey · Delta sky · Phase
   charcoal with gold ribbon + trim and a lime gem.
   ════════════════════════════════════════════════════════════════════════ */
export const BOX3D = {
  starter: { body: '#D9D5C9', ribbon: '#8F8A7E', emblem: 'ring', glow: '#FFF3D6' },
  delta:   { body: '#3E9EE3', ribbon: '#FFFFFF', emblem: 'delta', glow: '#DDF2FF' },
  phase:   { body: '#24242B', ribbon: '#F5B93A', emblem: 'gem', glow: '#EAFBB0', trim: '#F5B93A' },
};
const BF = (d, c) => `<path d="${d}" fill="${c}"/>`;
function boxGlyph(kind, c) {
  if (kind === 'ring') return `<path d="${circle(0, 0, 6.5)}" fill="none" stroke="${c}" stroke-width="3.4"/>`;
  if (kind === 'delta') return `<path d="M0 -8.5L8.5 6.5H-8.5Z" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`;
  const lime = '#C9EC5A';
  return `<path d="M0 -9.5L8.5 0L0 9.5L-8.5 0Z" fill="${lime}" stroke="${lime}" stroke-width="1.5" stroke-linejoin="round"/>`
    + `<path d="M0 -9.5L-8.5 0H0Z" fill="${mix(lime, '#FFFFFF', 0.45)}"/><path d="M0 9.5L8.5 0H0Z" fill="${mix(lime, '#000000', 0.18)}"/>`;
}
const boxCache = {};
export function boxArt(tier) {
  const key = BOX3D[tier] ? tier : 'starter';
  if (boxCache[key]) return boxCache[key];
  const t = BOX3D[key];
  const base = t.body;
  const left = base, right = mix(base, '#000000', 0.2), top = mix(base, '#FFFFFF', key === 'phase' ? 0.12 : 0.26);
  const edge = mix(base, '#FFFFFF', key === 'phase' ? 0.22 : 0.45);
  const rb = t.ribbon, rbR = mix(rb, '#000000', 0.18), rbT = mix(rb, '#FFFFFF', 0.15);
  const T = 'M60 20L102 41L60 62L18 41Z', LL = 'M18 41L60 62V72L18 51Z', LR = 'M60 62L102 41V51L60 72Z';
  const BL = 'M21 52.5L60 72V110L21 90.5Z', BR = 'M60 72L99 52.5V90.5L60 110Z';
  const strip = (x0, x1, y0, sl, h) => `M${x0} ${y0}L${x1} ${y0 + (x1 - x0) * sl}V${y0 + (x1 - x0) * sl + h}L${x0} ${y0 + h}Z`;
  const ribBody = BF(strip(37, 43, 61.5, 0.5, 38), rb) + BF(strip(77, 83, 63.5, -0.5, 38), rbR);
  const ribLid = BF(strip(37, 43, 50.5, 0.5, 10), rb) + BF(strip(77, 83, 53.5, -0.5, 10), rbR)
    + BF('M36 50L42 53L84 32L78 29Z', rbT) + BF('M78 53L84 50L42 29L36 32Z', rbT);
  const ink = key === 'starter' ? '#FFFFFF' : key === 'delta' ? base : null;
  const medal = `<g transform="translate(60 41)"><ellipse cx="0" cy="1.6" rx="11.5" ry="6.2" fill="${mix(rb, '#000000', 0.3)}"/><ellipse cx="0" cy="0" rx="11.5" ry="6.2" fill="${rb}"/>`
    + `<g transform="scale(1 0.55)">${boxGlyph(t.emblem, ink)}</g></g>`;
  const body = `<ellipse cx="60" cy="109" rx="44" ry="7" fill="rgba(0,0,0,.14)"/>`
    + BF(BL, left) + BF(BR, right) + ribBody
    + `<path d="M60 72V110" stroke="${mix(right, '#000000', 0.12)}" stroke-width="1"/>`;
  let lid = BF(LL, left) + BF(LR, right) + BF(T, top) + ribLid + medal
    + `<path d="M18 41L60 62L102 41" fill="none" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/>`;
  if (t.trim) lid += `<path d="M18 51L60 72L102 51" fill="none" stroke="${t.trim}" stroke-width="2.4" stroke-linejoin="round"/><path d="M18 41L60 20L102 41" fill="none" stroke="${t.trim}" stroke-width="1.6" stroke-linejoin="round"/>`;
  const glow = `<path d="M22 52L8 -8H112L98 52Z" fill="${t.glow}" opacity="0.45"/>`
    + BF('M60 33L99 52.5L60 72L21 52.5Z', mix(base, '#000000', 0.45)) + BF('M60 42L80 52.5L60 63L40 52.5Z', t.glow);
  boxCache[key] = { body, lid, glow };
  return boxCache[key];
}
export const boxArtClosed = (tier) => { const b = boxArt(tier); return b.body + b.lid; };

export const GAME = {
  gem: {
    art: () => { const t = tone('#3FB6F2'); return `${P(GEM_D, t.deep, ' transform="translate(0 5)"')}${P(GEM_D, t.base)}`
      + `${P('M29 18L39 40H11Z', t.light)}${P('M29 18H71L61 40H39Z', mix(t.base, '#FFFFFF', .3))}${P('M71 18L89 40H61Z', t.base)}`
      + `${P('M11 40H39L50 88Z', t.base)}${P('M39 40H61L50 88Z', mix(t.base, '#FFFFFF', .2))}${P('M61 40H89L50 88Z', t.shade)}${P(star(4, 8, 2, 30, 28), WHITE)}`; },
    mono: { d: [GEM_D], cut: ['M11 40H89', 'M39 40L50 88L61 40', 'M29 18L39 40', 'M71 18L61 40'] },
  },
  flame: {
    art: () => slab(FLAME_D, tone(FLAME.body), { hi: FLAME.hi, inner: () => `${P(FLAME.core, '#FFC23D')}${P(FLAME.heart, '#FFF1BF')}` }),
    mono: { d: [FLAME_D], cut: ['M51 62C56 69 60 73 60 79C60 85 55 88 50 88C45 88 40 85 40 79C40 73 46 69 51 62Z'], cutFill: true },
  },
  xp: {
    art: () => slab(STAR4_D, tone('#FFC23D'), { r: 9, hi: 'M42 6H50V40H42Z', inner: () => P(circle(50, 50, 7), '#FFF1BF') }),
    mono: { d: [STAR4_D], cut: [circle(50, 50, 6)], cutFill: true },
  },
  bolt: {
    art: () => slab(BOLT_D, tone('#C3E64E', { deep: '#6E8A1E' }), { r: 8, hi: 'M50 10L56 14L30 50L24 46Z' }),
    mono: { d: [BOLT_D], cut: [] },
  },
  shield: {
    art: () => slab(SHIELD_D, tone('#4FAEE6'), { hi: 'M18 22L34 14L36 20L20 28Z', inner: (t) => `<g transform="translate(0 3)">${S('M33 50L45 62L68 37', t.deep, 11)}</g>${S('M33 50L45 62L68 37', WHITE, 11)}` }),
    mono: { d: [SHIELD_D], cut: ['M34 50L45 61L67 38'] },
  },
  revive: {
    art: () => slab(HEART_D, tone('#FF6B8A'), { hi: 'M18 30C20 24 26 20 32 20L32 27C28 27 25 30 24 34Z', inner: (t) => `<g transform="translate(0 3)">${S('M50 34V64M35 49H65', t.deep, 11)}</g>${S('M50 34V64M35 49H65', WHITE, 11)}` }),
    mono: { d: [HEART_D], cut: ['M50 36V62M37 49H63'] },
  },
  box: {
    // the Boxes category icon = the Delta gift box, fitted to the 100 grid
    art: () => `<g transform="translate(-1 -3) scale(0.85)">${boxArtClosed('delta').replace(/<ellipse cx="60" cy="109"[^>]*>/, '')}</g>`,
    mono: { d: ['M50 14L85.7 31.85V40.35L83.15 41.6V73.9L50 90.5L16.85 73.9V41.6L14.3 40.35V31.85Z'], cut: ['M16 40.5L50 58.2L84 40.5', 'M50 58.2V90.5'] },
  },
  level: {
    // the rank-up insignia: three stacked chevrons on a shield
    art: () => slab(SHIELD_D, tone('#FF7F66'), { hi: 'M18 22L34 14L36 20L20 28Z', inner: (t) => ['M32 44L50 30L68 44', 'M32 60L50 46L68 60', 'M32 76L50 62L68 76'].map((d) => `<g transform="translate(0 3)">${S(d, t.deep, 9)}</g>${S(d, WHITE, 9)}`).join('') }),
    mono: { d: [SHIELD_D], cut: ['M33 43L50 30L67 43', 'M33 59L50 46L67 59', 'M36 74L50 63L64 74'] },
  },
  crown: {
    art: () => `${slab(CROWN_D, GOLD, { hi: 'M10 26L20 34L18 44L10 38Z', inner: () => `${P(rrect(10, 64, 80, 14, 0), GOLD.shade)}` })}${P(circle(50, 52, 6), '#F0525A')}${P(circle(28, 56, 4.5), '#4FAEE6')}${P(circle(72, 56, 4.5), '#4FAEE6')}${P(circle(10, 24, 5), GOLD.base)}${P(circle(90, 24, 5), GOLD.base)}${P(circle(50, 12, 6), GOLD.base)}`,
    mono: { d: [CROWN_D, circle(10, 24, 6), circle(90, 24, 6), circle(50, 11, 7)], cut: ['M14 64H86'] },
  },
  trophy: {
    art: () => `${S('M28 26C10 26 10 54 32 54', GOLD.deep, 9, ' transform="translate(0 4)"')}${S('M72 26C90 26 90 54 68 54', GOLD.deep, 9, ' transform="translate(0 4)"')}${S('M28 26C10 26 10 54 32 54', GOLD.base, 9)}${S('M72 26C90 26 90 54 68 54', GOLD.shade, 9)}`
      + slab('M26 12H74V40C74 58 63 68 50 68C37 68 26 58 26 40Z', GOLD, { hi: 'M30 16H38V44H30Z' }) + slab(rrect(43, 66, 14, 12, 2), GOLD, { lip: 0 }) + slab(rrect(28, 76, 44, 14, 5), GOLD) + P(star(5, 10, 4.5, 50, 38), '#FFF1BF'),
    mono: { d: ['M26 12H74V40C74 58 63 68 50 68C37 68 26 58 26 40Z', rrect(43, 64, 14, 14, 2), rrect(28, 76, 44, 14, 5)], cut: [], strokes: ['M27 22C12 22 12 52 32 54', 'M73 22C88 22 88 52 68 54'] },
  },
  medal: {
    art: () => `${P('M30 6H46L56 40H40Z', '#4FAEE6')}${P('M70 6H54L44 40H60Z', '#F0525A')}` + slab(circle(50, 60, 30), GOLD, { hi: 'M24 50L36 36L40 40L28 54Z', inner: () => `<g transform="translate(0 3)">${P(star(5, 15, 6.5, 50, 61), GOLD.deep)}</g>${P(star(5, 15, 6.5, 50, 61), '#FFF1BF')}` }),
    mono: { d: ['M30 6H46L56 40H40Z', 'M70 6H54L44 40H60Z', circle(50, 60, 30)], cut: [star(5, 13, 5.5, 50, 61)], cutFill: true },
  },
  sparkle: {
    art: () => slab(star(4, 40, 11, 44, 54), tone('#FF7FB0'), { r: 9, inner: () => '' }) + slab(star(4, 18, 5, 78, 20), tone('#FFD25E'), { r: 6, lip: 3 }),
    mono: { d: [star(4, 40, 11, 44, 54), star(4, 18, 5, 78, 20)], cut: [] },
  },
  title: {
    art: () => slab(TAG_D, tone('#FFD25E'), { hi: 'M12 30H40V36H12Z', inner: (t) => `${P(circle(70, 50, 6), t.deep)}${S('M22 44H52M22 57H44', t.deep, 6)}` }),
    mono: { d: [TAG_D], cut: [circle(69, 50, 5), 'M22 44H50', 'M22 57H42'], cutFill: true },
  },
  banner: {
    art: () => `${S('M18 10V92', '#8C6A3F', 8)}` + slab('M24 12H86L74 34L86 56H24Z', tone('#4FAEE6'), { hi: 'M26 16H50V22H26Z', inner: () => `<g transform="translate(0 3)">${P(star(5, 10, 4.5, 50, 34), '#2B6E99')}</g>${P(star(5, 10, 4.5, 50, 34), WHITE)}` }),
    mono: { d: ['M24 12H86L74 34L86 56H24Z', rrect(12, 6, 10, 88, 5)], cut: [star(5, 9, 4, 50, 34)], cutFill: true },
  },
  motion: {
    art: () => `${slab('M14 88L34 32L68 66Z', tone('#FF7FB0'), { inner: (t) => S('M22 66L34 78M28 50L50 72', t.deep, 5) })}`
      + `${P(rrect(60, 10, 7, 16, 3.5), '#FFD25E', ' transform="rotate(30 63 18)"')}${P(circle(82, 34, 5), '#4FAEE6')}${P(star(4, 9, 3, 80, 62), '#D4F36B')}${P(rrect(44, 8, 6, 14, 3), '#FF7A3D', ' transform="rotate(-25 47 15)"')}`,
    mono: { d: ['M14 88L34 32L68 66Z', circle(82, 34, 6), star(4, 10, 3.5, 80, 62), rrect(58, 8, 9, 18, 4.5)], cut: [] },
  },
  clock: {
    art: () => `${slab(rrect(42, 4, 16, 10, 3), tone('#4FAEE6'), { lip: 0 })}${slab(CLOCK_D, tone('#4FAEE6'), { hi: 'M20 46L32 30L36 34L24 50Z', inner: (t) => `${P(circle(50, 55, 26), WHITE)}${S('M50 55V39', INK, 6)}${S('M50 55L61 62', INK, 6)}${P(circle(50, 55, 4), '#F0525A')}` })}`,
    mono: { d: [CLOCK_D, rrect(41, 4, 18, 12, 4)], cut: ['M50 55V37', 'M50 55L62 63'] },
  },
  lock: {
    art: () => `${S('M32 46V34C32 12 68 12 68 34V46', '#8C8C84', 10)}${slab(rrect(18, 42, 64, 50, 12), tone('#FFC23D'), { hi: 'M22 46H34V56H22Z', inner: (t) => `${P(circle(50, 62, 6), t.deep)}${P(rrect(47, 62, 6, 14, 3), t.deep)}` })}`,
    mono: { d: [rrect(18, 42, 64, 50, 12)], strokes: ['M32 44V34C32 12 68 12 68 34V44'], cut: [circle(50, 62, 5), 'M50 64V74'], cutFill: false },
  },
  bell: {
    art: () => `${slab(BELL_D, tone('#FFC23D'), { hi: 'M30 30L40 18L44 22L34 34Z' })}${P(circle(50, 82, 8), GOLD.deep)}`,
    mono: { d: [BELL_D, circle(50, 84, 8)], cut: [] },
  },
  calendar: {
    art: () => slab(CAL_D, tone('#FFFFFF', { shade: '#EEEDE6', deep: '#B9B6AA' }), { inner: () => `${P('M0 0H100V38H0Z', '#FF7F66')}${P(rrect(26, 6, 10, 20, 5), INK)}${P(rrect(64, 6, 10, 20, 5), INK)}${S('M34 62L45 72L66 50', '#2FA89A', 9)}` }),
    mono: { d: [CAL_D], cut: ['M12 38H88', 'M34 62L45 72L66 50'], strokes: ['M31 6V20', 'M69 6V20'] },
  },
  sun: {
    art: () => { let r = ''; for (let i = 0; i < 8; i++) r += `<g transform="rotate(${i * 45} 50 50)">${S('M50 6V16', '#FFB020', 9)}</g>`; return r + slab(circle(50, 50, 25), tone('#FFC23D'), { hi: capsule(36, 38, 42, 32, 3.5) }); },
    mono: { d: [circle(50, 50, 22)], strokes: [0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const t = a * Math.PI / 180; return `M${f(50 + 32 * Math.cos(t))} ${f(50 + 32 * Math.sin(t))}L${f(50 + 42 * Math.cos(t))} ${f(50 + 42 * Math.sin(t))}`; }), cut: [] },
  },
  // ── navigation (mono-first; art used on the blueprint sheet) ──
  home: {
    art: () => slab('M12 46L50 12L88 46V86H62V62H38V86H12Z', tone('#D4F36B', { deep: '#7C9A20' }), { inner: () => P('M40 64H60V88H40Z', '#2B3A06') }),
    mono: { d: ['M12 46L50 12L88 46V84a4 4 0 0 1 -4 4H62V64H38V88H16a4 4 0 0 1 -4 -4Z'], cut: [] },
  },
  progress: {
    art: () => `${slab(rrect(10, 52, 22, 38, 7), tone('#FF9F82'))}${slab(rrect(39, 20, 22, 70, 7), tone('#FFD25E'))}${slab(rrect(68, 38, 22, 52, 7), tone('#9DD3F7'))}`,
    mono: { d: [rrect(10, 52, 22, 38, 7), rrect(39, 18, 22, 72, 7), rrect(68, 36, 22, 54, 7)], cut: [] },
  },
  shop: {
    art: () => `${S('M34 34V28C34 8 66 8 66 28V34', '#2B3A06', 8)}${slab('M14 32H86L80 90H20Z', tone('#F6B3CE', { deep: '#C46E93' }), { hi: 'M20 36H30V60H20Z', inner: () => `${P(circle(36, 46, 4), '#4B1530')}${P(circle(64, 46, 4), '#4B1530')}` })}`,
    mono: { d: ['M14 32H86L80 90H20Z'], strokes: ['M34 34V27C34 10 66 10 66 27V34'], cut: [circle(36, 46, 4), circle(64, 46, 4)], cutFill: true },
  },
  settings: {
    art: () => slab(GEAR_D, tone('#9DD3F7'), { r: 6, inner: (t) => `${P(circle(50, 50, 22), t.shade)}${P(circle(50, 50, 11), t.deep)}` }),
    mono: { d: [GEAR_D], cut: [circle(50, 50, 12)], cutFill: true, r: 6 },
  },
  user: {
    art: () => `${slab(circle(50, 30, 20), tone('#FFD25E'))}${slab('M14 90C14 68 30 56 50 56C70 56 86 68 86 90Z', tone('#FF9F82'))}`,
    mono: { d: [circle(50, 30, 20), 'M14 88C14 68 30 56 50 56C70 56 86 68 86 88Z'], cut: [] },
  },
  // ── focus mode ──
  screens: {
    art: () => slab(rrect(24, 6, 52, 88, 12), tone('#141416', { shade: '#0A0A0C', deep: '#000000', light: '#3A3A40' }), { inner: () => `${S(circle(50, 46, 15), '#2E2E33', 7)}${S('M50 31A15 15 0 0 1 65 46', '#9DD3F7', 7)}${P(rrect(40, 76, 20, 6, 3), '#3A3A40')}` }),
    mono: { d: [rrect(24, 6, 52, 88, 12)], cut: [circle(50, 46, 14), 'M42 79H58'], cutFill: false },
  },
  sound: {
    art: () => `${S('M22 56V46C22 24 78 24 78 46V56', '#141416', 9)}${slab(rrect(12, 50, 24, 38, 10), tone('#F6B3CE'))}${slab(rrect(64, 50, 24, 38, 10), tone('#F6B3CE'))}`,
    mono: { d: [rrect(12, 50, 24, 38, 10), rrect(64, 50, 24, 38, 10)], strokes: ['M22 54V46C22 22 78 22 78 46V54'], cut: [] },
  },
  medkit: {
    art: () => `${S('M38 28V20H62V28', '#2B3A06', 8)}${slab(rrect(10, 26, 80, 62, 14), tone('#D4F36B', { deep: '#7C9A20' }), { inner: () => `<g transform="translate(0 3)">${S('M50 42V72M35 57H65', '#7C9A20', 12)}</g>${S('M50 42V72M35 57H65', WHITE, 12)}` })}`,
    mono: { d: [rrect(10, 26, 80, 62, 14)], strokes: ['M38 28V18H62V28'], cut: ['M50 42V72M35 57H65'] },
  },
  brain: {
    art: () => slab('M50 14C44 8 30 8 26 18C14 18 8 30 12 40C4 48 8 62 18 64C18 76 30 84 40 80C44 88 56 88 60 80C70 84 82 76 82 64C92 62 96 48 88 40C92 30 86 18 74 18C70 8 56 8 50 14Z', tone('#F6B3CE'), { inner: (t) => S('M50 16V82M50 36C42 36 36 30 34 24M50 52C40 52 30 48 24 42M50 66C58 66 66 70 70 76M50 40C60 40 68 34 70 26', t.deep, 5) }),
    mono: { d: ['M50 14C44 8 30 8 26 18C14 18 8 30 12 40C4 48 8 62 18 64C18 76 30 84 40 80C44 88 56 88 60 80C70 84 82 76 82 64C92 62 96 48 88 40C92 30 86 18 74 18C70 8 56 8 50 14Z'], cut: ['M50 18V80', 'M50 38C42 38 36 32 34 26', 'M50 58C58 58 66 62 70 70'] },
  },
  game: {
    art: () => slab('M28 26H72C86 26 94 40 94 58C94 76 84 84 76 80L64 66H36L24 80C16 84 6 76 6 58C6 40 14 26 28 26Z', tone('#D4F36B', { deep: '#7C9A20' }), { inner: () => `${S('M30 40V56M22 48H38', '#2B3A06', 7)}${P(circle(66, 42, 5), '#F0525A')}${P(circle(76, 54, 5), '#4FAEE6')}` }),
    mono: { d: ['M28 26H72C86 26 94 40 94 58C94 76 84 84 76 80L64 66H36L24 80C16 84 6 76 6 58C6 40 14 26 28 26Z'], cut: ['M30 40V56M22 48H38', circle(66, 42, 4.5), circle(76, 54, 4.5)] },
  },
};
export const GAME_NAMES = Object.keys(GAME);

/* ══════════════════════════════════════════════════════════════════════════
   AVATARS — the 15 default profile pictures. Same Chunk language as the rest
   of the app: a full-bleed colour GROUND (side-lit like a slab — right half one
   shade darker + a top-left light catch) with one of the app's own embossed
   objects sitting on it as a medallion. No new drawings, so they can never
   drift from the icon set. ids a01..a15 mirror users.avatar_id.
   ════════════════════════════════════════════════════════════════════════ */
const avGround = (bg) => {
  const t = tone(bg);
  return `<rect width="100" height="100" fill="${t.base}"/>`
    + `<path d="${RIGHT}" fill="${t.shade}"/>`
    + `<path d="${capsule(15, 24, 31, 11, 6)}" fill="${t.light}"/>`;
};
const avObj = (name, s = 0.6, cx = 50, cy = 52) => `<g transform="${about(s, cx, cy)}">${GAME[name].art()}</g>`;

export const AVATARS = {
  a01: () => avGround('#9DD3F7') + avObj('flame'),   // sky · flame
  a02: () => avGround('#F6B3CE') + avObj('gem'),     // pink · gem
  a03: () => avGround('#141416') + avObj('bolt'),    // ink · bolt
  a04: () => avGround('#4FAEE6') + avObj('xp'),      // blue · star
  a05: () => avGround('#F6B3CE') + avObj('crown'),   // pink · crown
  a06: () => avGround('#D4F36B') + avObj('shield'),  // lime · shield
  a07: () => avGround('#2FA89A') + avObj('trophy'),  // teal · trophy
  a08: () => avGround('#9DD3F7') + avObj('sparkle'), // sky · sparkle
  a09: () => avGround('#FF9F82') + avObj('sun'),     // coral · sun
  a10: () => avGround('#D4F36B') + avObj('revive'),  // lime · heart
  a11: () => avGround('#FFD25E') + avObj('brain'),   // sun · brain
  a12: () => avGround('#F6B3CE') + avObj('game'),    // pink · controller
  a13: () => avGround('#9DD3F7') + avObj('medal'),   // sky · medal
  a14: () => avGround('#FF9F82') + avObj('home'),    // coral · house
  a15: () => avGround('#FFD25E') + avObj('box'),     // sun · loot box
};
export const AVATAR_IDS = Object.keys(AVATARS);
export function avatarArt(id) { return (AVATARS[id] || AVATARS.a01)(); }

/* ── mono renderer (UI icons, currentColor) ─────────────────────────────────
   solid  = filled silhouette, details cut out (mask).
   outline= the same silhouette stroked, details stroked.                    */
export function monoIcon(name, { solid = true, weight = 9 } = {}) {
  const m = GAME[name]?.mono;
  if (!m) return '';
  const r = m.r || 8;
  const strokes = (m.strokes || []).map((d) => S(d, 'currentColor', weight + 2)).join('');
  if (!solid) {
    const sil = m.d.map((d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${weight}" stroke-linejoin="round" stroke-linecap="round"/>`).join('');
    const cuts = m.cut.map((d) => S(d, 'currentColor', weight - 1)).join('');
    return sil + strokes + cuts;
  }
  const k = key();
  const sil = m.d.map((d) => `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="${r}" stroke-linejoin="round"/>`).join('');
  const st = (m.strokes || []).map((d) => S(d, '#fff', weight + 2)).join('');
  const cuts = m.cut.map((d) => (m.cutFill ? `<path d="${d}" fill="#000" stroke="#000" stroke-width="${weight - 2}" stroke-linejoin="round" stroke-linecap="round"/>` : S(d, '#000', weight))).join('');
  return `<mask id="${k}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140">${sil}${st}${cuts}</mask>`
    + `<rect x="-10" y="-10" width="120" height="120" fill="currentColor" mask="url(#${k})"/>`;
}

/* ══════════════════════════════════════════════════════════════════════════
   THE PHASE MARK — a "P" whose bowl is a moon caught mid-phase.
   ════════════════════════════════════════════════════════════════════════ */
export function phaseMark({ tile = true, ink = '#2B3A06' } = {}) {
  // Stem + a bowl that is a waxing crescent: the moon caught mid-phase IS the P.
  // Tile version draws the hollow in the tile colour (no mask → safe to inline
  // anywhere); bare version cuts it with a mask so it sits on any background.
  const t = tone('#D4F36B', { deep: '#9DBA2E', shade: '#C6E85A' });
  const spark = P(star(4, 7, 2.2, 47, 41), tile ? '#FFFFFF' : ink);
  if (tile) {
    return slab(rrect(4, 4, 92, 86, 26), t, { r: 2, lip: 6, noShade: true, hi: capsule(18, 22, 18, 32, 3.5) })
      + `<path d="${circle(54, 41, 22)}" fill="${ink}"/><path d="${circle(46, 41, 15)}" fill="${t.base}"/>${P(rrect(26, 20, 15, 62, 7.5), ink)}${spark}`;
  }
  const k = key();
  return `<mask id="${k}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/><path d="${circle(46, 41, 15)}" fill="#000"/></mask>`
    + `<path d="${circle(54, 41, 22)}" fill="${ink}" mask="url(#${k})"/>${P(rrect(26, 20, 15, 62, 7.5), ink)}${spark}`;
}

/* ── document wrappers ──────────────────────────────────────────────────── */
export const VB = { art: '-4 -4 108 108', emblem: '-6 -8 112 112', mono: '0 0 100 100' };
export function svgDoc(body, vb = VB.art, size) {
  const wh = size ? ` width="${size}" height="${size}"` : ' width="100%" height="100%"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${wh}>${body}</svg>`;
}
let N = 0;
export const uniq = (s, prefix) => s.replace(/§/g, prefix || `p${(N++).toString(36)}`);
