// Builds the Titles folder from the spec (titles.mjs) + the app's drawings
// (frontend/src/art/titleDrawings.js), so the folder and the app can never differ.
//   node Titles/source/build.mjs          → ~/Desktop/Phase/Titles (+ data/titleArt.js)
//   sh Titles/source/export-png.sh        → the card PNGs
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { TITLES, RARITIES } from './titles.mjs';

const HERE = path.dirname(url.fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..');
const SRC = path.join(REPO, 'frontend', 'src');
const OUT = process.env.TITLES_OUT || path.join(process.env.HOME, 'Desktop', 'Phase', 'Titles');
const APP_ART = path.join(SRC, 'data', 'titleArt.js');

/* ── load the app's art (plain ES modules, copied so node can import them) ── */
const tmp = path.join(HERE, '.art');
fs.rmSync(tmp, { recursive: true, force: true });
fs.mkdirSync(tmp, { recursive: true });
fs.copyFileSync(path.join(SRC, 'art', 'phaseArt.js'), path.join(tmp, 'phaseArt.mjs'));
fs.writeFileSync(path.join(tmp, 'titleDrawings.mjs'),
  fs.readFileSync(path.join(SRC, 'art', 'titleDrawings.js'), 'utf8').replace("from './phaseArt'", "from './phaseArt.mjs'"));
const A = await import(url.pathToFileURL(path.join(tmp, 'phaseArt.mjs')).href);
const D = await import(url.pathToFileURL(path.join(tmp, 'titleDrawings.mjs')).href);
fs.rmSync(tmp, { recursive: true, force: true });

let uid = 0;
const art = (key) => A.uniq(D.titleArt(key), `t${(uid++).toString(36)}`);   // unique mask ids per copy
const artSvg = (key, size) => A.uniq(A.svgDoc(D.titleArt(key), A.VB.art, size), `t${(uid++).toString(36)}`);

/* ── palette (docs/UI_DESIGN_SYSTEM.md §2.1) ── */
const ACCENT = { lime: '#D4F36B', sun: '#FFD25E', coral: '#FF9F82', sky: '#9DD3F7', pink: '#F6B3CE' };
const CARD = {
  common:    { bg: '#E3E3DF', ink: '#141416', disc: '#F1F1EE', label: 'Common' },
  rare:      { bg: '#9DD3F7', ink: '#0B2E45', disc: '#C8E7FB', label: 'Rare' },
  epic:      { bg: '#F6B3CE', ink: '#4B1530', disc: '#FAD3E2', label: 'Epic' },
  legendary: { bg: '#FFD25E', ink: '#4A3500', disc: '#FFE69F', label: 'Legendary' },
  mythic:    { bg: '#141416', ink: '#FFFFFF', disc: '#26262A', label: 'Mythic' },
};
const SPECTRUM = ['#D4F36B', '#FFD25E', '#FF9F82', '#9DD3F7', '#F6B3CE'];
const SPARKLE = 'M12 1.5c.6 5.6 4.9 9.9 10.5 10.5-5.6.6-9.9 4.9-10.5 10.5C11.4 16.9 7.1 12.6 1.5 12 7.1 11.4 11.4 7.1 12 1.5z';
const CROWN = 'M3 19h18l1.2-11.5-5.7 4.3L12 4.5l-4.5 7.3-5.7-4.3z';
const FONTS = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&family=Figtree:wght@600;700;800&display=swap';

/* ── checks ── */
const seen = new Set();
for (const t of TITLES) {
  if (seen.has(t.key)) throw new Error(`duplicate key ${t.key}`);
  seen.add(t.key);
  if (!ACCENT[t.accent]) throw new Error(`${t.key}: unknown accent ${t.accent}`);
  if (!D.TITLE_DRAW[t.key]) throw new Error(`${t.key}: no drawing in art/titleDrawings.js`);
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

/* ── name fitting (rough Bricolage Grotesque 800 widths, in em) ── */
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
  const W = 640, H = 400;
  const { lines, size } = nameLines(t.name, 290, 62);
  const lh = size;
  const blockH = lh * lines.length + 46;
  const y0 = 212 - blockH / 2 + size * 0.78;
  const nameText = lines.map((l, i) =>
    `<text x="304" y="${(y0 + i * lh).toFixed(1)}" font-family="'Bricolage Grotesque', 'Arial Black', sans-serif" font-weight="800" font-size="${size.toFixed(1)}" letter-spacing="-0.02em" fill="${c.ink}">${esc(l)}</text>`).join('');
  const howY = y0 + (lines.length - 1) * lh + 40;
  let mark = '';
  if (t.tier === 'epic') mark = `<g transform="translate(572 330) scale(1.5)" fill="${c.ink}"><path d="${SPARKLE}"/></g>`;
  else if (t.tier === 'legendary') mark = `<rect x="552" y="322" width="56" height="40" rx="20" fill="#141416"/><g transform="translate(565 327) scale(1.25)" fill="#FFD25E"><path d="${CROWN}"/></g>`;
  else if (t.tier === 'mythic') mark = SPECTRUM.map((col, i) => `<rect x="${540 + i * 14}" y="322" width="9" height="38" rx="4.5" fill="${col}"/>`).join('');
  const head = standalone
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><style>@import url('${FONTS.replace(/&/g, '&amp;')}');</style>`
    : `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t.name)} — ${c.label} title">`;
  return `${head}
<rect width="${W}" height="${H}" rx="36" fill="${c.bg}"/>
<text x="40" y="64" font-family="'Figtree', Arial, sans-serif" font-weight="800" font-size="22" fill="${c.ink}">${c.label} title</text>
<text x="600" y="64" text-anchor="end" font-family="'Figtree', Arial, sans-serif" font-weight="800" font-size="20" fill="${c.ink}" opacity="0.55">No. ${pad(t.no)} / ${TOTAL}</text>
<circle cx="162" cy="222" r="108" fill="${c.disc}"/>
<g transform="translate(66 126) scale(1.92)">${art(t.key)}</g>
${nameText}
<text x="304" y="${howY.toFixed(1)}" font-family="'Figtree', Arial, sans-serif" font-weight="700" font-size="21" fill="${c.ink}" opacity="0.72">${esc(howToGet(t))}</text>
<text x="40" y="364" font-family="'Bricolage Grotesque', 'Arial Black', sans-serif" font-weight="800" font-size="24" letter-spacing="-0.02em" fill="${c.ink}" opacity="0.5">Phase</text>
${mark}
</svg>`;
}

/* ── the in-app chip, same rules as components/profile/TitlePlate.js ── */
const CHIP = {
  common: { bg: 'var(--track)', name: 'var(--ink)' }, rare: { bg: '#9DD3F7', name: '#0B2E45' },
  epic: { bg: '#F6B3CE', name: '#4B1530' }, legendary: { bg: '#FFD25E', name: '#4A3500' }, mythic: { bg: 'var(--ink)', name: 'var(--bg)' },
};
function chipHtml(t, k = 1) {
  const s = CHIP[t.tier];
  const px = (n) => +(n * k).toFixed(2);
  const spin = t.tier === 'legendary' || t.tier === 'mythic' ? ' class="coin"' : '';
  const lead = `<span${spin} style="display:inline-flex;margin-left:${px(3)}px;flex:none">${artSvg(t.key, px(27))}</span>`;
  let tail = '';
  if (t.tier === 'epic') tail = `<svg viewBox="0 0 24 24" width="${px(11)}" height="${px(11)}" style="flex:none;margin-right:${px(11)}px;fill:#4B1530"><path d="${SPARKLE}"/></svg>`;
  if (t.tier === 'legendary') tail = `<span style="height:${px(24)}px;padding:0 ${px(7)}px;margin-right:${px(4)}px;border-radius:999px;background:#141416;display:grid;place-items:center;flex:none"><svg viewBox="0 0 24 24" width="${px(13)}" height="${px(13)}" style="fill:#FFD25E"><path d="${CROWN}"/></svg></span>`;
  if (t.tier === 'mythic') tail = `<span style="display:inline-flex;gap:${px(2)}px;margin-right:${px(11)}px;flex:none">${SPECTRUM.map((c) => `<span style="width:${px(4)}px;height:${px(14)}px;border-radius:999px;background:${c}"></span>`).join('')}</span>`;
  return `<span class="chip" style="height:${px(32)}px;background:${s.bg};color:${s.name};font-size:${px(14.5)}px">${lead}<span style="padding:0 ${tail ? px(8) : px(13)}px 0 ${px(5)}px">${esc(t.name)}</span>${tail}</span>`;
}

/* ── write the folder ── */
for (const d of ['cards', 'icons']) fs.rmSync(path.join(OUT, d), { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'icons'), { recursive: true });
for (const r of RARITIES) fs.mkdirSync(path.join(OUT, 'cards', `${RARITIES.indexOf(r) + 1}-${r}`), { recursive: true });
const cardRel = (t) => path.join('cards', `${RARITIES.indexOf(t.tier) + 1}-${t.tier}`, `${pad(t.no)}-${slug(t)}`);

const exportDir = path.join(HERE, '.export');
fs.rmSync(exportDir, { recursive: true, force: true });
fs.mkdirSync(exportDir, { recursive: true });
const jobs = [];
for (const t of ordered) {
  fs.writeFileSync(path.join(OUT, `${cardRel(t)}.svg`), cardSvg(t) + '\n');
  fs.writeFileSync(path.join(OUT, 'icons', `${slug(t)}.svg`), artSvg(t.key, 512) + "\n");
  const html = path.join(exportDir, `${pad(t.no)}.html`);
  fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${FONTS}"><style>html,body{margin:0;background:transparent}svg{display:block}</style>${cardSvg(t, { standalone: false }).replace('<svg ', '<svg width="640" height="400" ')}`);
  jobs.push(`${html}\t${path.join(exportDir, `${pad(t.no)}.png`)}\t${path.join(OUT, `${cardRel(t)}.png`)}`);
}
fs.writeFileSync(path.join(exportDir, 'jobs.tsv'), jobs.join('\n') + '\n');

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
const ladder = ['streak_rookie', 'title_razorline', 'title_blackvault', 'title_kingslayer', 'streak_sovereign_overlord']
  .map((k) => chipHtml(TITLES.find((t) => t.key === k), 1.3)).join('');

fs.writeFileSync(path.join(OUT, 'index.html'), `<!doctype html>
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
.lead{max-width:660px;color:var(--muted);font-size:17px;line-height:1.5;margin:0}
button{height:44px;padding:0 18px;border:0;border-radius:999px;background:var(--card);color:var(--ink);font:800 15px Figtree,sans-serif;cursor:pointer}
.ladder{margin-top:28px;background:var(--card);border-radius:28px;padding:24px;display:flex;flex-wrap:wrap;gap:12px;align-items:center}
nav{display:flex;gap:8px;flex-wrap:wrap;margin-top:20px}
nav a{height:36px;padding:0 14px;border-radius:999px;background:var(--card);color:var(--ink);font-weight:800;font-size:14px;display:inline-flex;align-items:center;text-decoration:none}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:20px}
figure{margin:0;background:var(--card);border-radius:28px;padding:10px 10px 16px}
figure>svg{display:block;width:100%;height:auto}
figcaption{padding:14px 8px 0}
figcaption p{margin:10px 0 0;font-size:14px;line-height:1.45;color:var(--muted)}
.chip{display:inline-flex;align-items:center;border-radius:999px;font-family:'Bricolage Grotesque',sans-serif;font-weight:800;letter-spacing:-.015em;line-height:1;white-space:nowrap;vertical-align:middle;overflow:hidden}
.chip svg{display:block}
.coin{animation:coin 7s cubic-bezier(.22,1,.36,1) infinite}
@keyframes coin{0%,82%{transform:rotateY(0)}100%{transform:rotateY(360deg)}}
@media (prefers-reduced-motion:reduce){.coin{animation:none}}
</style></head>
<body><main>
<header>
  <div>
    <h1>Phase titles</h1>
    <p class="lead">All ${TOTAL} titles, each drawn as its own full-colour object in the Phase "Chunk" style — the same art the app shows. The rarity decides the chip; every step up the ladder adds one thing you can see. Under each card is the chip exactly as it looks in the app.</p>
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

| No. | Title | How you get it | Colour | The drawing |
|---|---|---|---|---|
${list.map((t) => `| ${pad(t.no)} | **${t.name}** | ${howToGet(t)} | ${t.accent} | ${t.concept} |`).join('\n')}
`;
}).join('\n');
fs.writeFileSync(path.join(OUT, 'README.md'), `# Phase titles

Every title in Phase — ${TOTAL} in all — drawn as its own full-colour object in
the Phase **Chunk** style (the same family as the rank and league emblems in
\`../Icons\`): fat rounded shapes, a darker lip underneath like a pressed
sticker, light from the top-left, flat colour only. Open **index.html** to see
them all, with the in-app chip under each card.

## What's in this folder

| Path | What |
|---|---|
| \`index.html\` | The gallery: every card, the chip as it looks in the app, light/dark switch |
| \`cards/<rarity>/NN-name.png\` | Showcase card per title, 1280×800 (for sharing) |
| \`cards/<rarity>/NN-name.svg\` | The same card as a vector |
| \`icons/name.svg\` | The full-colour drawing on its own, 512 px |

## Where it comes from (so it never drifts from the app)

| File (in \`~/PHASE REPO\`) | What |
|---|---|
| \`frontend/src/art/titleDrawings.js\` | **Every drawing.** The app renders straight from this. |
| \`Titles/source/titles.mjs\` | Name, rarity, how you get it, colour, what the drawing shows |
| \`Titles/source/build.mjs\` | Builds this folder + \`frontend/src/data/titleArt.js\` |
| \`Titles/source/export-png.sh\` | Renders the PNG cards with Chrome |

Rebuild after changing a drawing or a title:

\`\`\`bash
cd ~/PHASE\\ REPO && ~/.local/node22/bin/node Titles/source/build.mjs && sh Titles/source/export-png.sh
\`\`\`

## How a chip shows rarity

Every chip is the same size, with the title's drawing at the front. The rarity
sets the colour, and each step up adds one more piece:

| Rarity | Chip |
|---|---|
| Common | Grey pill · drawing · name |
| Rare | Sky pill |
| Epic | Pink pill · a sparkle after the name |
| Legendary | Sun pill · black crown cap · the drawing flips every 7 s |
| Mythic | The chip inverts (ink on light, white on dark) · all five Phase colours as a signature · the drawing flips every 7 s |

## The titles

${rows}`);

/* ── the app's accents (generated — do not hand-edit) ── */
const accents = Object.fromEntries(TITLES.map((t) => [t.key, { accent: t.accent }]));
fs.writeFileSync(APP_ART, `// GENERATED by Titles/source/build.mjs from Titles/source/titles.mjs — do not edit by hand.
// Each live title's personal accent colour (used by the box-opening card and the
// profile's Titles header). The drawings themselves live in art/titleDrawings.js.
export const TITLE_ART = ${JSON.stringify(accents, null, 2)};
`);

console.log(`built ${TOTAL} titles → ${OUT}`);
