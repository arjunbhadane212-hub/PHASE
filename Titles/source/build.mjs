// Builds the Titles folder (and the app's title art) from titles.mjs.
//   node Titles/source/build.mjs
// PNG export of the cards is a separate step: Titles/source/export-png.sh
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TITLES, RARITIES } from './titles.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');                       // Titles/
const APP_ART = join(ROOT, '..', 'frontend', 'src', 'data', 'titleArt.js');

/* ── palette (docs/UI_DESIGN_SYSTEM.md §2.1) ── */
const ACCENT = {
  lime:  { surface: '#D4F36B', ink: '#2B3A06' },
  sun:   { surface: '#FFD25E', ink: '#4A3500' },
  coral: { surface: '#FF9F82', ink: '#4D1A0B' },
  sky:   { surface: '#9DD3F7', ink: '#0B2E45' },
  pink:  { surface: '#F6B3CE', ink: '#4B1530' },
};
const CARD = {
  common:    { bg: '#E3E3DF', ink: '#141416', label: 'Common' },
  rare:      { bg: '#9DD3F7', ink: '#0B2E45', label: 'Rare' },
  epic:      { bg: '#F6B3CE', ink: '#4B1530', label: 'Epic' },
  legendary: { bg: '#FFD25E', ink: '#4A3500', label: 'Legendary' },
  mythic:    { bg: '#141416', ink: '#FFFFFF', label: 'Mythic' },
};
const RARITY_ACCENT = { rare: 'sky', epic: 'pink', legendary: 'sun' };
const SPECTRUM = ['#D4F36B', '#FFD25E', '#FF9F82', '#9DD3F7', '#F6B3CE'];
const SPARKLE = 'M12 1.5c.6 5.6 4.9 9.9 10.5 10.5-5.6.6-9.9 4.9-10.5 10.5C11.4 16.9 7.1 12.6 1.5 12 7.1 11.4 11.4 7.1 12 1.5z';
const CROWN = 'M3 19h18l1.2-11.5-5.7 4.3L12 4.5l-4.5 7.3-5.7-4.3z';
const FONTS = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&family=Figtree:wght@600;700;800&display=swap";

/* ── checks: refuse a spec that would render badly ── */
const seen = new Set();
for (const t of TITLES) {
  if (seen.has(t.key)) throw new Error(`duplicate key ${t.key}`);
  seen.add(t.key);
  if (!ACCENT[t.accent]) throw new Error(`${t.key}: unknown accent ${t.accent}`);
  if (RARITY_ACCENT[t.tier] === t.accent) throw new Error(`${t.key}: accent ${t.accent} is its own rarity colour — the coin would vanish`);
  if (!RARITIES.includes(t.tier)) throw new Error(`${t.key}: bad tier`);
}
const ordered = [...TITLES].sort((a, b) => RARITIES.indexOf(a.tier) - RARITIES.indexOf(b.tier));
ordered.forEach((t, i) => { t.no = i + 1; });
const TOTAL = ordered.length;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = (t) => t.name.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const pad = (n) => String(n).padStart(2, '0');

function howToGet(t) {
  if (t.source === 'streak') return `Earned · ${t.days.toLocaleString('en-US')}-day streak`;
  if (t.source === 'hours') return `Earned · ${t.hours.toLocaleString('en-US')} hours of focus`;
  if (t.source === 'box') return `${t.box} Box pull`;
  return `Shop · ${t.price.toLocaleString('en-US')} gems`;
}

// Glyph as SVG markup: centred on (cx, cy), `size` px wide, in `color`.
function glyphSvg(t, cx, cy, size, color, sw = 3.4) {
  const k = (size / 48) * (t.scale ?? 1);
  const paths = t.glyph.map((d) => `<path d="${d}"/>`).join('');
  return `<g transform="translate(${cx - 24 * k} ${cy - 24 * k}) scale(${k})" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${paths}</g>`;
}

/* ── rough text width for Bricolage Grotesque 800 (em units) ── */
function textEm(s) {
  let w = 0;
  for (const ch of s) {
    if ('iljI.,\'’-:!|'.includes(ch)) w += 0.3;
    else if ('ftr'.includes(ch)) w += 0.42;
    else if (ch === ' ') w += 0.26;
    else if ('mwMW'.includes(ch)) w += 0.88;
    else if (ch >= 'A' && ch <= 'Z') w += 0.66;
    else w += 0.56;
  }
  return w;
}
function nameLines(name, maxW, maxSize) {
  const one = Math.min(maxSize, maxW / textEm(name));
  if (one >= 44 || !/[ -]/.test(name)) return { lines: [name], size: one };
  // break at the space/hyphen closest to the middle
  let best = null;
  for (let i = 1; i < name.length - 1; i++) {
    const c = name[i];
    if (c !== ' ' && c !== '-') continue;
    const a = c === '-' ? name.slice(0, i + 1) : name.slice(0, i);
    const b = name.slice(i + 1);
    const wide = Math.max(textEm(a), textEm(b));
    if (!best || wide < best.wide) best = { lines: [a, b], wide };
  }
  const two = Math.min(maxSize, maxW / best.wide);
  return two > one ? { lines: best.lines, size: two } : { lines: [name], size: one };
}

/* ── the showcase card (640×400) ── */
function cardSvg(t, { standalone = true } = {}) {
  const c = CARD[t.tier];
  const a = ACCENT[t.accent];
  const W = 640, H = 400;
  const { lines, size } = nameLines(t.name, 290, 62);
  const lh = size * 1.0;
  const blockH = lh * lines.length + 46;
  const y0 = 212 - blockH / 2 + size * 0.78;
  const nameText = lines.map((l, i) =>
    `<text x="304" y="${(y0 + i * lh).toFixed(1)}" font-family="'Bricolage Grotesque', 'Arial Black', sans-serif" font-weight="800" font-size="${size.toFixed(1)}" letter-spacing="-0.02em" fill="${c.ink}">${esc(l)}</text>`).join('');
  const howY = y0 + (lines.length - 1) * lh + 40;

  let mark = '';
  if (t.tier === 'epic') {
    mark = `<g transform="translate(572 330) scale(1.5)" fill="${c.ink}"><path d="${SPARKLE}"/></g>`;
  } else if (t.tier === 'legendary') {
    mark = `<rect x="552" y="322" width="56" height="40" rx="20" fill="#141416"/><g transform="translate(565 327) scale(1.25)" fill="#FFD25E"><path d="${CROWN}"/></g>`;
  } else if (t.tier === 'mythic') {
    mark = SPECTRUM.map((col, i) => `<rect x="${540 + i * 14}" y="322" width="9" height="38" rx="4.5" fill="${col}"/>`).join('');
  } else if (t.tier === 'rare') {
    mark = `<circle cx="588" cy="342" r="16" fill="#FFFFFF"/>`;
  }

  const head = standalone
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><style>@import url('${FONTS}');</style>`
    : `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t.name)} — ${c.label} title">`;

  return `${head}
<rect width="${W}" height="${H}" rx="36" fill="${c.bg}"/>
<text x="40" y="64" font-family="'Figtree', Arial, sans-serif" font-weight="800" font-size="22" fill="${c.ink}">${c.label} title</text>
<text x="600" y="64" text-anchor="end" font-family="'Figtree', Arial, sans-serif" font-weight="800" font-size="20" fill="${c.ink}" opacity="0.55">No. ${pad(t.no)} / ${TOTAL}</text>
<circle cx="162" cy="222" r="104" fill="${a.surface}"/>
${glyphSvg(t, 162, 222, 124, a.ink, 3.2)}
${nameText}
<text x="304" y="${howY.toFixed(1)}" font-family="'Figtree', Arial, sans-serif" font-weight="700" font-size="21" fill="${c.ink}" opacity="0.72">${esc(howToGet(t))}</text>
<text x="40" y="356" font-family="'Bricolage Grotesque', 'Arial Black', sans-serif" font-weight="800" font-size="24" letter-spacing="-0.02em" fill="${c.ink}" opacity="0.5">Phase</text>
${mark}
</svg>`;
}

/* ── the bare icon ── */
function iconSvg(t) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96">${glyphSvg(t, 24, 24, 48, '#141416', 3.6)}</svg>\n`;
}

/* ── the in-app chip, same rules as components/profile/TitlePlate.js ── */
const CHIP = {
  common:    { bg: 'var(--track)', name: 'var(--ink)', glyph: 'var(--ink)', coin: null },
  rare:      { bg: '#9DD3F7', name: '#0B2E45', glyph: '#0B2E45', coin: '#FFFFFF' },
  epic:      { bg: '#F6B3CE', name: '#4B1530', glyph: '#F6B3CE', coin: '#4B1530' },
  legendary: { bg: '#FFD25E', name: '#4A3500', glyph: 'accent', coin: '#141416' },
  mythic:    { bg: 'var(--ink)', name: 'var(--bg)', glyph: 'accentInk', coin: 'accent' },
};
function chipHtml(t, k = 1) {
  const s = CHIP[t.tier];
  const a = ACCENT[t.accent];
  const px = (n) => +(n * k).toFixed(2);
  const r = (v) => (v === 'accent' ? a.surface : v === 'accentInk' ? a.ink : v);
  const h = px(32), coin = px(24), gsz = px(16);
  const gl = `<svg viewBox="0 0 48 48" width="${gsz}" height="${gsz}">${glyphSvg(t, 24, 24, 48, r(s.glyph), t.tier === 'common' ? 3.6 : 4)}</svg>`;
  const spin = t.tier === 'legendary' || t.tier === 'mythic' ? ' class="coin"' : '';
  const lead = s.coin
    ? `<span${spin} style="width:${coin}px;height:${coin}px;margin-left:${px(4)}px;border-radius:999px;background:${r(s.coin)};display:grid;place-items:center;flex:none">${gl}</span>`
    : `<span style="display:inline-flex;padding-left:${px(11)}px;flex:none">${gl}</span>`;
  let tail = '';
  if (t.tier === 'epic') tail = `<svg viewBox="0 0 24 24" width="${px(11)}" height="${px(11)}" style="flex:none;margin-right:${px(11)}px;fill:#4B1530"><path d="${SPARKLE}"/></svg>`;
  if (t.tier === 'legendary') tail = `<span style="height:${coin}px;padding:0 ${px(7)}px;margin-right:${px(4)}px;border-radius:999px;background:#141416;display:grid;place-items:center;flex:none"><svg viewBox="0 0 24 24" width="${px(13)}" height="${px(13)}" style="fill:#FFD25E"><path d="${CROWN}"/></svg></span>`;
  if (t.tier === 'mythic') tail = `<span style="display:inline-flex;gap:${px(2)}px;margin-right:${px(11)}px;flex:none">${SPECTRUM.map((c) => `<span style="width:${px(4)}px;height:${px(14)}px;border-radius:999px;background:${c}"></span>`).join('')}</span>`;
  const nameR = tail ? px(8) : px(13);
  return `<span class="chip" style="height:${h}px;background:${s.bg};color:${s.name};font-size:${px(14.5)}px">${lead}<span style="padding:0 ${nameR}px 0 ${px(s.coin ? 8 : 7)}px">${esc(t.name)}</span>${tail}</span>`;
}

/* ── write everything ── */
for (const d of ['cards', 'icons']) rmSync(join(ROOT, d), { recursive: true, force: true });
for (const r of RARITIES) mkdirSync(join(ROOT, 'cards', `${RARITIES.indexOf(r) + 1}-${r}`), { recursive: true });
mkdirSync(join(ROOT, 'icons'), { recursive: true });

const cardPath = (t) => join('cards', `${RARITIES.indexOf(t.tier) + 1}-${t.tier}`, `${pad(t.no)}-${slug(t)}`);
for (const t of ordered) {
  writeFileSync(join(ROOT, `${cardPath(t)}.svg`), cardSvg(t) + '\n');
  writeFileSync(join(ROOT, 'icons', `${slug(t)}.svg`), iconSvg(t));
}

// Per-card HTML wrappers for the PNG export (fonts load in a real page).
const exportDir = join(HERE, '.export');
rmSync(exportDir, { recursive: true, force: true });
mkdirSync(exportDir, { recursive: true });
const jobs = [];
for (const t of ordered) {
  const f = join(exportDir, `${pad(t.no)}.html`);
  writeFileSync(f, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${FONTS}"><style>html,body{margin:0;background:transparent}svg{display:block}</style>${cardSvg(t, { standalone: false }).replace('<svg ', '<svg width="640" height="400" ')}`);
  jobs.push(`${f}\t${join(ROOT, `${cardPath(t)}.png`)}`);
}
writeFileSync(join(exportDir, 'jobs.tsv'), jobs.join('\n') + '\n');

/* ── gallery ── */
const sections = RARITIES.map((r) => {
  const list = ordered.filter((t) => t.tier === r);
  return `<section id="${r}">
  <h2>${CARD[r].label} <span>${list.length}</span></h2>
  <div class="grid">
${list.map((t) => `    <figure>
      ${cardSvg(t, { standalone: false })}
      <figcaption>${chipHtml(t)}<p>${esc(t.concept)}</p></figcaption>
    </figure>`).join('\n')}
  </div>
</section>`;
}).join('\n');

const ladder = ['streak_rookie', 'title_razorline', 'title_blackvault', 'title_kingslayer', 'title_anomaly']
  .map((k) => chipHtml(TITLES.find((t) => t.key === k), 1.25)).join('');

writeFileSync(join(ROOT, 'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Phase Titles</title>
<link rel="stylesheet" href="${FONTS}">
<style>
:root{--bg:#F5F4EF;--card:#FFFFFF;--track:#E3E3DF;--ink:#141416;--muted:#86868B}
:root.dark{--bg:#0E0E10;--card:#1A1A1D;--track:#2A2A2F;--ink:#F3F3F0;--muted:#8E8E93}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font-family:Figtree,system-ui,sans-serif;font-weight:600;transition:background .5s,color .5s}
main{max-width:1180px;margin:0 auto;padding:28px 16px 80px}
header{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap}
h1{font:800 52px/1 'Bricolage Grotesque',sans-serif;letter-spacing:-.03em;margin:0 0 8px}
h2{font:800 30px/1 'Bricolage Grotesque',sans-serif;letter-spacing:-.03em;margin:48px 0 16px}
h2 span{color:var(--muted)}
.lead{max-width:640px;color:var(--muted);font-size:17px;line-height:1.5;margin:0}
button{height:44px;padding:0 18px;border:0;border-radius:999px;background:var(--card);color:var(--ink);font:800 15px Figtree,sans-serif;cursor:pointer}
.ladder{margin-top:28px;background:var(--card);border-radius:28px;padding:24px;display:flex;flex-wrap:wrap;gap:12px;align-items:center}
nav{display:flex;gap:8px;flex-wrap:wrap;margin-top:20px}
nav a{height:36px;padding:0 14px;border-radius:999px;background:var(--card);color:var(--ink);font-weight:800;font-size:14px;display:inline-flex;align-items:center;text-decoration:none}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:20px}
figure{margin:0;background:var(--card);border-radius:28px;padding:10px 10px 16px}
figure svg{display:block;width:100%;height:auto}
figcaption{padding:14px 8px 0}
figcaption p{margin:10px 0 0;font-size:14px;line-height:1.45;color:var(--muted)}
.chip{display:inline-flex;align-items:center;border-radius:999px;font-family:'Bricolage Grotesque',sans-serif;font-weight:800;letter-spacing:-.015em;line-height:1;white-space:nowrap;vertical-align:middle;overflow:hidden}
.coin{animation:coin 7s cubic-bezier(.22,1,.36,1) infinite}
@keyframes coin{0%,82%{transform:rotateY(0)}100%{transform:rotateY(360deg)}}
@media (prefers-reduced-motion:reduce){.coin{animation:none}}
</style></head>
<body><main>
<header>
  <div>
    <h1>Phase titles</h1>
    <p class="lead">All ${TOTAL} titles. Each one has its own icon and colour; the rarity decides the chip. Every step up the ladder adds one thing you can see. Under each card is the chip exactly as it looks in the app.</p>
  </div>
  <button onclick="document.documentElement.classList.toggle('dark')">Light / dark</button>
</header>
<div class="ladder">${ladder}</div>
<nav>${RARITIES.map((r) => `<a href="#${r}">${CARD[r].label} · ${ordered.filter((t) => t.tier === r).length}</a>`).join('')}</nav>
${sections}
</main></body></html>
`);

/* ── catalogue ── */
const rows = RARITIES.map((r) => {
  const list = ordered.filter((t) => t.tier === r);
  return `## ${CARD[r].label} · ${list.length}

| No. | Title | How you get it | Colour | Icon & meaning |
|---|---|---|---|---|
${list.map((t) => `| ${pad(t.no)} | **${t.name}** | ${howToGet(t)} | ${t.accent} | ${t.concept} |`).join('\n')}
`;
}).join('\n');

writeFileSync(join(ROOT, 'README.md'), `# Phase titles

Every title in Phase, ${TOTAL} in all, each redesigned with its own icon (drawn
for its name) and its own colour. Open **index.html** in a browser to see them
all, with the in-app chip under each card.

## What's in this folder

| Path | What |
|---|---|
| \`index.html\` | The gallery: every card, the chip as it looks in the app, light/dark switch |
| \`cards/<rarity>/NN-name.png\` | Showcase card per title, 1280×800 (for sharing) |
| \`cards/<rarity>/NN-name.svg\` | The same card as a vector |
| \`icons/name.svg\` | The bare icon for each title |
| \`source/titles.mjs\` | **The design spec** — edit this, then rebuild |
| \`source/build.mjs\` | Builds everything here + \`frontend/src/data/titleArt.js\` |
| \`source/export-png.sh\` | Renders the PNGs with Chrome |

Rebuild after changing a title:

\`\`\`bash
node Titles/source/build.mjs && sh Titles/source/export-png.sh
\`\`\`

## How a chip shows rarity

Every chip is the same size. The rarity sets its colour, and each step up adds
one more piece:

| Rarity | Chip |
|---|---|
| Common | Grey pill · icon · name |
| Rare | Sky pill · icon in a white coin |
| Epic | Pink pill · dark coin · a sparkle after the name |
| Legendary | Sun pill · dark coin with the icon in the title's own colour · black crown cap · the coin flips every 7 s |
| Mythic | The chip inverts (ink on light, white on dark) · coin in the title's own colour · all five Phase colours as a signature · the coin flips every 7 s |

Flat only: no glow, shimmer or gradients. The coin flip is off for people with
reduced motion turned on.

## The titles

${rows}`);

/* ── the app's art (generated — do not hand-edit) ── */
const art = Object.fromEntries(TITLES.map((t) => [t.key, { glyph: t.glyph, accent: t.accent, ...(t.scale ? { scale: t.scale } : {}) }]));
writeFileSync(APP_ART, `// GENERATED by Titles/source/build.mjs from Titles/source/titles.mjs — do not edit by hand.
// Every live title's icon (48×48 stroke paths), personal accent and optional
// scale. data/titleGlyphs.js reads this first and falls back to its own table
// for retired titles.
export const TITLE_ART = ${JSON.stringify(art, null, 2)};
`);

console.log(`built ${TOTAL} titles → ${ROOT}`);
