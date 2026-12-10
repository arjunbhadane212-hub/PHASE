// =============================================================================
// Phase Banners — the single source of banner art for the WHOLE app.
//
// One art set, keyed by the real shop_items `banner_*` keys, so the shop tile,
// the equipped profile banner and the box-opening reveal all render from the
// exact same component — what you buy is what you wear.
//
// REDESIGN v3 (Dec 2026): the previous passes were abstract line/dot patterns
// ("random vectors"). This set treats every banner as a DESIGNED SCENE in the
// app's own hand-drawn "Chunk" language: a composed background with real depth
// (graded skies, layered mountains / water / cities) and a dimensional,
// side-lit hero object reused straight from the app's art system
// (art/phaseArt.js — the same flame / bolt / sun / gem / planet you see on
// badges and the shop). Rarity escalates from a single quiet scene to animated
// five-colour showpieces. Flat, no glow, no diagonal gradients, no purple.
//
// Pure inline SVG, no image assets. Built per-instance (a `uid` makes every
// gradient / mask id unique) so many banners can share one screen safely.
// viewBox 0 0 375 160, scaled to fill + cropped.
// =============================================================================
import { useId, useMemo } from 'react';
import { GAME, MOTIF, tone, capsule, circle, mix, PAL, INK, WHITE, uniq } from '../../art/phaseArt';

// scene palette (UI v3 surfaces + a few deep night tones for skies/space)
const C = {
  sky: PAL.sky, lime: PAL.lime, sun: PAL.sun, coral: PAL.coral, pink: PAL.pink,
  skyInk: '#0B2E45', limeInk: '#2B3A06', sunInk: '#4A3500', coralInk: '#4D1A0B', pinkInk: '#4B1530',
  ink: INK, white: WHITE, paper: '#F5F4EF',
  night1: '#0A1A2E', night2: '#123152', nightDeep: '#060D18',
  sea1: '#0B2436', sea2: '#16486B',
};
const FIVE = [C.lime, C.sun, C.coral, C.pink, C.sky];

const P = (d, c, o) => `<path d="${d}" fill="${c}"${o != null ? ` fill-opacity="${o}"` : ''}/>`;
const S = (d, c, w, o) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o != null ? ` stroke-opacity="${o}"` : ''}/>`;

const svg = (defs, inner) =>
  `<svg viewBox="0 0 375 160" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block">${defs ? `<defs>${defs}</defs>` : ''}${inner}</svg>`;
const fill = (c) => `<rect width="375" height="160" fill="${c}"/>`;
const vGrad = (u, stops) => `<linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}%" stop-color="${c}"/>`).join('')}</linearGradient>`;
const sky = (u) => `<rect width="375" height="160" fill="url(#${u}s)"/>`;

// place a 100-grid Chunk drawing centred at (cx,cy), scaled.
const place = (cx, cy, s, markup) => `<g transform="translate(${cx} ${cy}) scale(${s}) translate(-50 -50)">${markup}</g>`;
const G = (name) => (GAME[name] ? GAME[name].art() : '');
const motif = (name, c) => (MOTIF[name] ? MOTIF[name](c) : '');

// a dimensional, side-lit ball (sun / moon / planet / orb) — plain layered paths
const ball = (cx, cy, r, c, { lip = 3, hi = true } = {}) => {
  const t = tone(c);
  return P(circle(cx, cy + lip, r), t.deep)
    + P(circle(cx, cy, r), t.base)
    + P(`M${cx} ${cy - r} A${r} ${r} 0 0 1 ${cx} ${cy + r} L${cx} ${cy} Z`, t.shade)
    + (hi ? P(capsule(cx - r * 0.5, cy - r * 0.34, cx - r * 0.16, cy - r * 0.6, r * 0.16), t.light) : '');
};
// a dimensional rounded slab (bars / monolith / chips)
const rr = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}a${r} ${r} 0 0 1 ${r} ${r}V${y + h - r}a${r} ${r} 0 0 1 ${-r} ${r}H${x + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${y + r}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const chunk = (x, y, w, h, r, c, { lip = 4 } = {}) => {
  const t = tone(c);
  return P(rr(x, y + lip, w, h, r), t.deep)
    + P(rr(x, y, w, h, r), t.base)
    + P(`M${x + w * 0.54} ${y}H${x + w - r}a${r} ${r} 0 0 1 ${r} ${r}V${y + h - r}a${r} ${r} 0 0 1 ${-r} ${r}H${x + w * 0.54}Z`, t.shade)
    + P(capsule(x + r + 3, y + 5, x + w * 0.42, y + 5, 2.6), t.light);
};

// deterministic star field
const rng = (s) => { let x = s % 2147483647; if (x <= 0) x += 2147483646; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
const stars = (seed, n, maxY = 160, base = C.white, accent = C.sky, accentChance = 0.22) => {
  const r = rng(seed); let o = '';
  for (let i = 0; i < n; i++) { const x = (r() * 375).toFixed(0), y = (r() * maxY).toFixed(0), rad = (r() * 1.2 + 0.5).toFixed(1); o += `<circle cx="${x}" cy="${y}" r="${rad}" fill="${r() < accentChance ? accent : base}" fill-opacity="${(r() * 0.55 + 0.4).toFixed(2)}"/>`; }
  return o;
};

// one mountain: base + right-face shade + optional snow cap
const peak = (px, py, bw, baseY, base, shade, snow) => {
  let s = P(`M${px - bw} ${baseY} L${px} ${py} L${px + bw} ${baseY} Z`, base)
    + P(`M${px} ${py} L${px + bw} ${baseY} L${px} ${baseY} Z`, shade);
  if (snow) { const h = baseY - py; s += P(`M${px} ${py} L${px + bw * 0.26} ${py + h * 0.26} L${px + bw * 0.1} ${py + h * 0.2} L${px} ${py + h * 0.3} L${px - bw * 0.12} ${py + h * 0.2} L${px - bw * 0.28} ${py + h * 0.26} Z`, snow); }
  return s;
};
// a rolling hill band with a rounded crest
const hill = (cx, w, h, baseY, color) => P(`M${cx - w} 165 L${cx - w} ${baseY} Q${cx} ${baseY - h} ${cx + w} ${baseY} L${cx + w} 165 Z`, color);

// ── COMMON — one clean scene, one hero ─────────────────────────────────────
function grid(u) {
  // tech arena: night sky + a SOLID checkerboard floor receding to a glowing
  // horizon + a hovering gem. Filled tiles, not thin lines.
  const hz = 84;
  const farX = (i) => 187 + i * 9, nearX = (i) => 187 + i * 62;
  const xAt = (i, y) => { const t = (y - hz) / (162 - hz); return (farX(i) + (nearX(i) - farX(i)) * t).toFixed(1); };
  const ys = [hz, 90, 98, 110, 126, 146, 162];
  let floor = '';
  for (let r = 0; r < ys.length - 1; r++) for (let i = -5; i < 5; i++) {
    const y0 = ys[r], y1 = ys[r + 1];
    floor += P(`M${xAt(i, y0)} ${y0} L${xAt(i + 1, y0)} ${y0} L${xAt(i + 1, y1)} ${y1} L${xAt(i, y1)} ${y1} Z`,
      (i + r) & 1 ? mix(C.skyInk, C.sky, 0.24) : C.skyInk);
  }
  return svg(vGrad(u, [[0, C.night2], [100, C.night1]]),
    sky(u) + stars(2, 16, hz - 8, C.white, C.sky, 0.3) + floor
    + P(`M0 ${hz - 3} H375 V${hz} H0 Z`, C.sky) + place(187, 50, 0.6, G('gem')));
}
function circuit(u) {
  // motherboard: lime board + THICK solid ink traces + dimensional chips + a bolt
  const ink = C.limeInk, T = (d) => S(d, ink, 6);
  const traces = T('M-5 42 H66 L92 68 H150') + T('M380 58 H302 L278 94 H150')
    + T('M38 150 V116 L66 90') + T('M332 150 V118 L302 94') + T('M150 116 H228 L248 136 H322');
  const node = (x, y) => P(circle(x, y, 5.5), C.sky) + P(circle(x, y, 2.4), ink);
  const nodes = [[66, 42], [150, 68], [302, 58], [66, 90], [150, 116], [322, 136]].map(([x, y]) => node(x, y)).join('');
  const chips = chunk(32, 28, 30, 22, 4, mix(C.limeInk, C.lime, 0.22)) + chunk(300, 26, 36, 24, 4, C.sky)
    + chunk(300, 116, 32, 26, 4, mix(C.limeInk, C.lime, 0.22));
  const cpu = chunk(155, 56, 64, 56, 10, mix(C.limeInk, C.lime, 0.05));
  return svg(null, fill(C.lime) + traces + nodes + chips + cpu + place(187, 82, 0.6, G('bolt')));
}
function pulse(u) {
  // sonar bullseye: SOLID filled concentric coral rings + a dimensional lime orb
  const cx = 150, cy = 82;
  const rings = [152, 122, 95, 69, 44].map((r, i) =>
    P(circle(cx, cy, r), i & 1 ? C.coral : mix(C.coral, C.coralInk, 0.18))).join('');
  const sat = P(circle(cx + 92, cy - 6, 6), C.sun) + P(circle(cx - 69, cy + 12, 5), C.sky);
  return svg(null, fill(C.coral) + rings + sat + ball(cx, cy, 24, C.lime));
}
function chevron(u) {
  // bold SOLID ascending chevron bands on sun + a dimensional bolt at the apex
  const band = (yb, col) => P(`M-5 ${yb} L187 ${yb - 42} L380 ${yb} L380 ${yb + 18} L187 ${yb - 24} L-5 ${yb + 18} Z`, col);
  let c = ''; for (let i = 0; i < 5; i++) c += band(176 - i * 26, i & 1 ? C.sun : mix(C.sun, C.sunInk, 0.18));
  return svg(null, fill(C.sun) + c + place(187, 52, 0.52, G('bolt')));
}
function skyline(u) {
  const back = mix(C.skyInk, C.sky, 0.45), front = C.skyInk;
  const row = (hs, baseW, y0, col, lights) => { let o = ''; let x = -6; hs.forEach((h) => { const w = baseW + (h % 3) * 4; o += P(`M${x} 160 L${x} ${160 - h} L${x + w} ${160 - h} L${x + w} 160 Z`, col); if (lights) for (let r2 = 0; r2 < 2; r2++) for (let cc = 0; cc < 2; cc++) o += P(`M${x + 6 + cc * 10} ${160 - h + 10 + r2 * 14} h5 v6 h-5 Z`, C.sun, 0.7); x += w + 3; }); return o; };
  return svg(vGrad(u, [[0, mix(C.sky, C.white, 0.25)], [100, C.sky]]), sky(u) + ball(292, 52, 24, C.sun)
    + row([54, 40, 66, 48, 72, 58, 44, 60, 50, 68, 46], 30, 0, back)
    + row([86, 64, 104, 78, 120, 92, 70, 110, 82, 96, 74], 34, 0, front, true));
}

// ── RARE — a scene with weather / time of day ──────────────────────────────
function current(u) {
  // moonlit sea: night sky + stars + dimensional moon + SOLID layered wave bands
  const mX = 292, mY = 48;
  const band = (y, amp, col) => { let d = `M-5 ${y}`; for (let x = 0; x <= 380; x += 38) d += ` Q${x + 19} ${(y - amp).toFixed(0)} ${x + 38} ${y}`; return P(d + ` L380 162 L-5 162 Z`, col); };
  let refl = ''; for (let i = 0; i < 4; i++) refl += P(rr(mX - (6 + i * 3), 100 + i * 13, 12 + i * 6, 4, 2), mix(C.sky, C.white, 0.4), 0.55);
  return svg(vGrad(u, [[0, C.night2], [55, C.sea1], [100, C.nightDeep]]),
    sky(u) + stars(5, 20, 82, C.white, C.sky, 0.14) + ball(mX, mY, 20, mix(C.sky, C.white, 0.35))
    + band(94, 7, mix(C.sea2, C.sky, 0.35)) + band(114, 8, C.sea2) + band(134, 9, C.sea1) + refl + band(152, 8, C.nightDeep));
}
function topo(u) {
  const t = tone(C.lime);
  let layers = ''; const cxs = 150;
  for (let i = 6; i >= 1; i--) { const rx = i * 30, ry = i * 15; layers += P(`M${cxs - rx} 150 A${rx} ${ry} 0 0 1 ${cxs + rx} 150 Z`, i % 2 ? t.shade : mix(t.base, C.sun, 0.12)); }
  return svg(null, fill(C.lime) + layers + place(150, 86, 0.42, motif('flag', C.coral)));
}
function fracture(u) {
  // storm: dark sky + cloud banks + a dimensional bolt + rain
  const cloud = (cx, cy, s, col) => `<g transform="translate(${cx} ${cy}) scale(${s})">${P('M-34 14 a16 16 0 0 1 6 -31 a22 22 0 0 1 42 -2 a16 16 0 0 1 20 10 a14 14 0 0 1 -8 24 Z', col)}</g>`;
  let rain = ''; for (let i = 0; i < 16; i++) { const x = 20 + i * 22, y = 110 + (i % 3) * 10; rain += S(`M${x} ${y} l-5 14`, C.sky, 1.6, 0.4); }
  return svg(vGrad(u, [[0, C.night1], [100, C.night2]]), sky(u) + cloud(96, 48, 1.1, mix(C.night2, C.sky, 0.2)) + cloud(270, 40, 1.25, mix(C.night2, C.sky, 0.3)) + rain + place(187, 92, 0.78, G('bolt')));
}
function frequency(u) {
  // a soundstage of chunky equalizer bars on pink; one lime bar leads.
  const h = [40, 70, 100, 62, 118, 150, 110, 58, 92, 128, 74, 100];
  const bw = 375 / h.length;
  const bars = h.map((v, i) => chunk(i * bw + 4, 158 - v, bw - 8, v, 4, i === 5 ? C.lime : '#C46E93')).join('');
  return svg(null, fill(C.pink) + bars);
}
function ember(u) {
  let em = ''; const r = rng(9); for (let i = 0; i < 26; i++) { const x = 140 + r() * 100 - 50 + (r() - 0.5) * 60, y = 40 + r() * 90, rad = r() * 2.4 + 1; em += P(circle(x, y, rad), C.sun, 0.5 + r() * 0.5); }
  return svg(vGrad(u, [[0, mix(C.coral, C.sun, 0.3)], [70, C.coral], [100, '#7a2f18']]), sky(u) + P('M-5 160 L-5 128 Q90 116 187 126 Q290 136 380 124 L380 160 Z', C.coralInk) + em + place(187, 96, 0.7, G('flame')));
}
function summit(u) {
  const back = mix(C.skyInk, C.sky, 0.5), front = C.skyInk, shadeB = mix(back, C.ink, 0.12), shadeF = mix(front, C.ink, 0.18);
  return svg(vGrad(u, [[0, mix(C.sky, C.white, 0.2)], [100, C.sky]]), sky(u) + ball(300, 44, 20, C.sun)
    + peak(90, 70, 86, 160, back, shadeB, C.white) + peak(250, 84, 80, 160, back, shadeB, C.white)
    + peak(170, 44, 96, 160, front, shadeF, C.white) + place(170, 44, 0.3, motif('flag', C.lime)));
}
function tidal(u) {
  // a big curling wave with foam
  const body = 'M-5 160 L-5 110 C60 60 120 150 190 110 C250 78 300 120 380 92 L380 160 Z';
  const crest = 'M-5 110 C60 60 120 150 190 110 C250 78 300 120 380 92';
  let foam = ''; const r = rng(3); for (let i = 0; i < 22; i++) { const x = r() * 375, y = 70 + r() * 70; foam += P(circle(x, y, r() * 2 + 1), C.white, 0.5); }
  return svg(vGrad(u, [[0, mix(C.sky, C.white, 0.3)], [100, C.sky]]), sky(u) + P(body, C.sea2) + P('M-5 160 L-5 128 C70 100 140 170 210 128 C270 100 320 134 380 116 L380 160 Z', C.skyInk) + S(crest, C.white, 3) + foam);
}

// ── EPIC — richer composition, a stronger hero ─────────────────────────────
function halftone(u) {
  // pop-art planet: a big sun ball shaded by a halftone dot field
  let dots = ''; for (let cx = 0; cx < 10; cx++) for (let cy = 0; cy < 10; cy++) { const x = 60 + cx * 10, y = 36 + cy * 10, dx = x - 110, dy = y - 86, d2 = Math.hypot(dx, dy); if (d2 > 52) continue; const t = Math.min(1, (dx + 52) / 104); dots += P(circle(x, y, 0.6 + (1 - t) * 3.2), C.sunInk, 0.8); }
  return svg(null, fill(C.sun) + ball(110, 86, 52, C.sun) + dots + place(286, 60, 0.5, G('sparkle')));
}
function strata(u) {
  // canyon gorge: layered walls + sun in the gap + river
  const wall = (side) => { let o = ''; for (let i = 0; i < 8; i++) { const w = 150 - i * 6, col = i % 2 ? mix(C.coralInk, C.coral, 0.15) : mix(C.coralInk, C.coral, 0.05); const x0 = side < 0 ? -5 : 375 - w + 5; o += P(`M${x0} ${40 + i * 15} h${w} v15 h${-w} Z`, col); } return o; };
  return svg(vGrad(u, [[0, C.coral], [100, mix(C.coral, C.sun, 0.5)]]), sky(u) + ball(187, 70, 22, C.sun) + wall(-1) + wall(1) + S('M130 158 Q187 150 245 158', C.sky, 4));
}
function bloc(u) {
  // De Stijl colour-blocking with one dimensional hero
  return svg(null, fill(C.ink)
    + P('M0 0H150V160H0Z', C.sky) + P('M150 0H270V86H150Z', C.lime) + P('M150 86H270V160H150Z', C.coral) + P('M270 0H375V160H270Z', C.pink)
    + S('M150 0V160', C.ink, 5) + S('M270 0V160', C.ink, 5) + S('M150 86H270', C.ink, 5)
    + place(75, 80, 0.62, G('gem')) + P(`M300 112 h40 v40 h-40 Z`, C.ink) + place(210, 44, 0.3, G('bolt')));
}
function broadcast(u) {
  // a dimensional beacon on a night ridge broadcasting clean upward signal arcs + a live ping
  const lx = 187, ly = 50;
  const hills = P('M-5 162 L-5 126 Q100 104 200 122 Q290 136 380 116 L380 162 Z', C.sea1)
    + P('M-5 162 L-5 144 Q120 126 240 140 Q320 148 380 138 L380 162 Z', C.nightDeep);
  const arc = (r, w, col, o) => `<path d="M${lx - r} ${ly} A${r} ${r} 0 0 1 ${lx + r} ${ly}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-opacity="${o}"/>`;
  const signal = arc(28, 6, C.lime, 0.9) + arc(46, 5, C.sun, 0.6) + arc(64, 4, C.sun, 0.4);
  const ping = `<path d="M${lx - 20} ${ly} A20 20 0 0 1 ${lx + 20} ${ly}" fill="none" stroke="${C.lime}" stroke-width="3" stroke-linecap="round"><animate attributeName="d" values="M${lx - 20} ${ly} A20 20 0 0 1 ${lx + 20} ${ly};M${lx - 150} ${ly} A150 150 0 0 1 ${lx + 150} ${ly}" dur="3s" repeatCount="indefinite"/><animate attributeName="stroke-opacity" values="0.85;0" dur="3s" repeatCount="indefinite"/></path>`;
  const tower = chunk(179, 52, 16, 76, 4, C.sun) + ball(lx, ly - 1, 8, mix(C.sun, C.white, 0.35));
  return svg(vGrad(u, [[0, C.night1], [100, C.night2]]), sky(u) + stars(13, 26, 90, C.white, C.sky, 0.14) + signal + ping + hills + tower);
}

// ── LEGENDARY — full scenes, dual-tone, motion ─────────────────────────────
function afterglow(u) {
  // sunset dunes
  return svg(vGrad(u, [[0, C.coral], [50, C.sun], [100, C.lime]]), sky(u)
    + ball(187, 104, 30, C.sunInk, { hi: false, lip: 0 })
    + hill(90, 180, 42, 120, mix(C.sunInk, C.coral, 0.2)) + hill(300, 200, 54, 112, C.sunInk)
    + P('M170 158 h34 v3 h-34 Z', mix(C.sun, C.white, 0.3)));
}
function aurora(u) {
  const band = (d, id) => `<path d="${d}" fill="url(#${id})"/>`;
  const defs = vGrad(u, [[0, C.nightDeep], [100, C.night1]])
    + `<linearGradient id="${u}l" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="${C.lime}" stop-opacity="0"/><stop offset="100%" stop-color="${C.lime}" stop-opacity="0.85"/></linearGradient>`
    + `<linearGradient id="${u}c" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="${C.sky}" stop-opacity="0"/><stop offset="100%" stop-color="${C.sky}" stop-opacity="0.8"/></linearGradient>`;
  const curtains = `<g>${band(`M20 150 C50 70 60 56 84 12 L120 12 C104 64 96 86 92 150 Z`, u + 'l')}${band('M150 150 C176 56 184 66 206 16 L246 16 C226 70 220 92 214 150 Z', u + 'c')}${band('M268 150 C292 70 300 60 320 20 L356 20 C342 78 334 96 330 150 Z', u + 'l')}<animateTransform attributeName="transform" type="translate" values="0 0;12 0;0 0" dur="6s" repeatCount="indefinite"/></g>`;
  return svg(defs, sky(u) + stars(7, 30, 90, C.white, C.sky, 0.1) + curtains
    + peak(70, 96, 80, 160, C.nightDeep, '#040a12', null) + peak(240, 86, 96, 160, '#081424', '#04080f', null));
}
function nebula(u) {
  // a ringed planet in deep space, with a small moon.
  const ring = (i) => `<ellipse cx="236" cy="78" rx="${44 + i * 20}" ry="${14 + i * 7}" fill="none" stroke="${i === 2 ? C.pink : C.lime}" stroke-opacity="${(0.9 - i * 0.16).toFixed(2)}" stroke-width="${(3 - i * 0.4).toFixed(1)}" transform="rotate(-20 236 78)"/>`;
  // back halves behind the planet, front halves over it → the ring wraps the globe
  const backRings = [1, 2, 3].map(ring).join('');
  return svg(vGrad(u, [[0, '#0A1428'], [100, C.nightDeep]]), sky(u) + stars(11, 64, 160, C.white, C.sun, 0.28)
    + backRings + ball(236, 78, 30, C.sky)
    + `<clipPath id="${u}cp"><rect x="0" y="78" width="375" height="90"/></clipPath><g clip-path="url(#${u}cp)">${backRings}</g>`
    + ball(96, 50, 10, C.coral));
}
function meridian(u) {
  let shaft = ''; [70, 120, 165, 210, 260, 305].forEach((x, i) => { shaft += chunk(x, 24 + (i % 2) * 8, 7, 54 - (i % 2) * 12, 3.5, C.lime); });
  return svg(vGrad(u, [[0, mix(C.sky, C.white, 0.25)], [100, C.sky]]), sky(u) + shaft + ball(187, 96, 38, C.sun)
    + S('M0 96 H375', C.skyInk, 3) + S('M30 112 H345', C.skyInk, 2, 0.3) + hill(187, 240, 30, 128, C.lime));
}
function monolith(u) {
  let st = stars(41, 28, 70, C.white, C.sky, 0.1);
  const shadow = P('M187 150 L225 150 L300 160 L150 160 Z', '#040a12');
  return svg(vGrad(u, [[0, C.night1], [60, C.nightDeep], [100, '#02060d']]), sky(u) + st + S('M0 150 H375', C.sky, 1.4, 0.4) + shadow + chunk(169, 28, 38, 122, 3, C.lime, { lip: 0 }));
}
function solstice(u) {
  let rays = ''; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; rays += S(`M187 150 L${(187 + Math.cos(a) * 320).toFixed(0)} ${(150 + Math.sin(a) * 320).toFixed(0)}`, C.sunInk, i % 2 ? 3 : 1.4, i % 2 ? 0.28 : 0.12); }
  return svg(null, fill(C.sun) + rays + hill(90, 160, 36, 150, C.coral) + hill(300, 170, 44, 142, mix(C.coral, C.sunInk, 0.3)) + place(187, 96, 0.92, G('sun')));
}

// ── MYTHIC — animated five-colour showpieces ───────────────────────────────
function eclipse(u) {
  const defs = vGrad(u, [[0, '#0A1428'], [100, C.nightDeep]])
    + `<radialGradient id="${u}c" cx="50%" cy="50%" r="50%"><stop offset="54%" stop-color="${C.sun}" stop-opacity="0"/><stop offset="66%" stop-color="${C.sun}" stop-opacity="0.95"/><stop offset="80%" stop-color="${C.lime}" stop-opacity="0.5"/><stop offset="100%" stop-color="${C.lime}" stop-opacity="0"/></radialGradient>`;
  return svg(defs, sky(u) + stars(23, 54, 160, C.white, C.sky, 0.3)
    + `<circle cx="187" cy="74" r="104" fill="url(#${u}c)"><animate attributeName="r" values="98;112;98" dur="4s" repeatCount="indefinite"/></circle>`
    + P(circle(187, 74, 44), C.nightDeep) + `<circle cx="187" cy="74" r="44" fill="none" stroke="${C.sun}" stroke-width="2"/>`
    + peak(90, 120, 90, 160, '#060f1c', '#040a12', null) + peak(260, 110, 100, 160, '#081424', '#04080f', null));
}
function warpgate(u) {
  let rings = ''; for (let i = 8; i >= 1; i--) rings += `<circle cx="0" cy="0" r="${i * 20}" fill="none" stroke="${FIVE[i % 5]}" stroke-opacity="${(0.3 + (9 - i) * 0.07).toFixed(2)}" stroke-width="${(1 + (9 - i) * 0.28).toFixed(1)}"/>`;
  return svg(vGrad(u, [[0, '#0A1428'], [100, C.nightDeep]]), sky(u) + stars(31, 40, 160, C.white, C.sky, 0.3)
    + `<g transform="translate(187 80)"><g>${rings}<animateTransform attributeName="transform" type="scale" values="1;1.07;1" dur="5s" repeatCount="indefinite"/></g></g>`
    + ball(187, 80, 9, C.white, { hi: false, lip: 0 }));
}
function singularity(u) {
  let disk = ''; for (let i = 1; i <= 7; i++) disk += `<ellipse cx="0" cy="0" rx="${i * 22}" ry="${i * 7.5}" fill="none" stroke="${FIVE[i % 5]}" stroke-opacity="${(0.9 - i * 0.07).toFixed(2)}" stroke-width="${i === 2 ? 3 : 1.6}"/>`;
  return svg(vGrad(u, [[0, '#0A1428'], [100, C.nightDeep]]), sky(u) + stars(43, 50, 160, C.white, C.sky, 0.25)
    + `<g transform="translate(187 80) rotate(-16)">${disk}<animateTransform attributeName="transform" type="rotate" values="0 0 0;360 0 0" dur="26s" repeatCount="indefinite" additive="sum"/></g>`
    + ball(187, 80, 20, C.ink, { hi: false, lip: 0 }) + `<circle cx="187" cy="80" r="20" fill="none" stroke="${C.white}" stroke-width="2"/>`);
}

function defaultArt(u) {
  return svg(vGrad(u, [[0, mix(C.sky, C.white, 0.2)], [100, C.sky]]), sky(u) + `<text x="340" y="150" fill="${C.skyInk}" fill-opacity="0.18" font-size="12" font-weight="800" letter-spacing="3" text-anchor="end" font-family="inherit">PHASE</text>`);
}

// Art keyed by the real shop_items banner keys (+ old internal aliases).
const ART = {
  banner_grid: grid,
  banner_circuit: circuit,
  banner_pulse: pulse,
  banner_deep_ocean: current,
  banner_midnight: topo,
  banner_void_fracture: fracture,
  banner_enchanted_forest: frequency,
  banner_sunset_blaze: ember,
  banner_crimson_tide: afterglow,
  banner_northern_lights: aurora,
  banner_galaxy: nebula,
  banner_void_walker: eclipse,
  banner_meridian: meridian,
  banner_warpgate: warpgate,
  banner_chevron: chevron,
  banner_skyline: skyline,
  banner_summit: summit,
  banner_tidal: tidal,
  banner_monolith: monolith,
  banner_solstice: solstice,
  banner_singularity: singularity,
  banner_halftone: halftone,
  banner_strata: strata,
  banner_bloc: bloc,
  banner_signal: broadcast,
  // legacy internal-name aliases (kept so old callers still resolve)
  starter_circuit: circuit,
  starter_grid: grid,
  delta_pulse: pulse,
  delta_void: fracture,
  phase_apex: aurora,
  phase_fracture: afterglow,
  default: defaultArt,
};

// Display metadata — human name/rarity without a DB round-trip. The DB remains
// the source of truth for price/ownership.
export const BANNER_META = [
  { key: 'banner_grid', name: 'Grid', rarity: 'common' },
  { key: 'banner_circuit', name: 'Circuit', rarity: 'common' },
  { key: 'banner_pulse', name: 'Pulse', rarity: 'common' },
  { key: 'banner_deep_ocean', name: 'Current', rarity: 'rare' },
  { key: 'banner_midnight', name: 'Topography', rarity: 'rare' },
  { key: 'banner_void_fracture', name: 'Fracture', rarity: 'rare' },
  { key: 'banner_enchanted_forest', name: 'Frequency', rarity: 'rare' },
  { key: 'banner_sunset_blaze', name: 'Ember Rise', rarity: 'rare' },
  { key: 'banner_crimson_tide', name: 'Afterglow', rarity: 'legendary' },
  { key: 'banner_northern_lights', name: 'Aurora', rarity: 'legendary' },
  { key: 'banner_galaxy', name: 'Nebula', rarity: 'legendary' },
  { key: 'banner_meridian', name: 'Meridian', rarity: 'legendary' },
  { key: 'banner_void_walker', name: 'Eclipse', rarity: 'mythic' },
  { key: 'banner_warpgate', name: 'Warpgate', rarity: 'mythic' },
  { key: 'banner_chevron', name: 'Chevron', rarity: 'common' },
  { key: 'banner_skyline', name: 'Skyline', rarity: 'common' },
  { key: 'banner_summit', name: 'Summit', rarity: 'rare' },
  { key: 'banner_tidal', name: 'Tidal', rarity: 'rare' },
  { key: 'banner_monolith', name: 'Monolith', rarity: 'legendary' },
  { key: 'banner_solstice', name: 'Solstice', rarity: 'legendary' },
  { key: 'banner_singularity', name: 'Singularity', rarity: 'mythic' },
  { key: 'banner_halftone', name: 'Halftone', rarity: 'epic' },
  { key: 'banner_strata', name: 'Strata', rarity: 'epic' },
  { key: 'banner_bloc', name: 'Bloc', rarity: 'epic' },
  { key: 'banner_signal', name: 'Broadcast', rarity: 'epic' },
];

// Render helper — resolve by key, fall back to the neutral default. Every
// gradient/mask id (incl. the § ids inside reused Chunk art) is made unique to
// this instance so multiple banners on one screen never collide.
export function PhaseBanner({ bannerKey }) {
  const raw = useId();
  const uid = 'b' + raw.replace(/:/g, '');
  const gen = Object.prototype.hasOwnProperty.call(ART, bannerKey) ? ART[bannerKey] : ART.default;
  const html = useMemo(() => uniq(gen(uid), uid), [gen, uid]);
  return <div style={{ width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: html }} />;
}
