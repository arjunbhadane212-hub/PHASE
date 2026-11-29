// Phase titles — the design spec. ONE source for every title's look.
//
// `node Titles/source/build.mjs` turns this file into:
//   - Titles/cards/<rarity>/NN-name.svg + .png   (a showcase card per title)
//   - Titles/icons/name.svg                      (the bare icon)
//   - Titles/index.html                          (every title, chips at real size)
//   - Titles/README.md                           (the catalogue)
//   - frontend/src/data/titleArt.js              (what the app draws)
//
// Icon house style: 48×48 grid, stroke only (currentColor), round caps and
// joins, drawn so it still reads at 16px inside a chip coin. `scale` shrinks a
// wide icon about the centre so it sits inside the round coin.
//
// Accent = the title's own colour (lime / sun / coral / sky / pink). It may not
// be the same colour as its rarity block (rare=sky, epic=pink, legendary=sun),
// or the coin would vanish into the card — build.mjs refuses that.

const ring = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;
const dot = (x, y) => `M${x} ${y}h.01`;

// The house flame (same shape as Burning), placed by its bottom-centre and
// scaled, so every fire title is the same family of flame.
const FLAME_REL = 'a5 5 0 0 0 5-5c0-2.76-1-4-2-6-2.14-4.29-.45-8.11 4-12 1 5 4 9.8 8 13 4 3.2 6 7 6 11a14 14 0 1 1-28 0c0-2.31.87-4.59 2-6a5 5 0 0 0 5 5z';
const flameAt = (cx, bottom, s) => {
  const nums = FLAME_REL.match(/[a-z]|-?\d*\.?\d+/gi);
  let out = `M${+(cx - 7 * s).toFixed(2)} ${+(bottom - 15 * s).toFixed(2)}`;
  let cmd = '', i = 0, idx = 0;
  for (const tok of nums) {
    if (/[a-z]/i.test(tok)) { cmd = tok; idx = 0; out += tok; continue; }
    const v = parseFloat(tok);
    const scaleIt = !(cmd === 'a' && (idx % 7 === 2 || idx % 7 === 3 || idx % 7 === 4));
    out += (out.endsWith(cmd) ? '' : ' ') + (scaleIt ? +(v * s).toFixed(2) : v);
    idx++; i++;
  }
  return out;
};

export const RARITIES = ['common', 'rare', 'epic', 'legendary', 'mythic'];

export const TITLES = [
  /* ═══════════════════════════════ COMMON ═══════════════════════════════ */

  // ── streak ladder: the fire is lit one stage at a time ──
  {
    key: 'streak_rookie', name: 'Rookie', tier: 'common', source: 'streak', days: 10, accent: 'sun',
    concept: 'The first spark. Ten days in a row — the streak exists now.',
    glyph: ['M24 8l3.6 12.4L40 24l-12.4 3.6L24 40l-3.6-12.4L8 24l12.4-3.6z'],
    scale: 0.92,
  },
  {
    key: 'streak_contender', name: 'Contender', tier: 'common', source: 'streak', days: 25, accent: 'coral',
    concept: 'A struck match. You stopped testing the water and picked a fight with your habits.',
    glyph: [
      'M13 39l15-19',
      'M31 19c-3.4 0-5-2.3-5-4.6 0-3.8 5-5 5-10.4 0 5.4 5 6.6 5 10.4 0 2.3-1.6 4.6-5 4.6z',
    ],
  },
  {
    key: 'streak_cooking', name: 'Cooking', tier: 'common', source: 'streak', days: 50, accent: 'coral',
    concept: 'Something is on the stove. Fifty days and it is starting to smell good.',
    glyph: [
      'M10 24h28v5a10 10 0 0 1-10 10h-8a10 10 0 0 1-10-10z',
      'M6 26h4', 'M38 26h4',
      'M19 18c0-2.5 2.5-3 2.5-6', 'M27 18c0-2.5 2.5-3 2.5-6',
    ],
  },
  {
    key: 'streak_burning', name: 'Burning', tier: 'common', source: 'streak', days: 75, accent: 'sun',
    concept: 'A real flame now — no longer a spark you have to protect.',
    glyph: ['M17 29a5 5 0 0 0 5-5c0-2.76-1-4-2-6-2.14-4.29-.45-8.11 4-12 1 5 4 9.8 8 13 4 3.2 6 7 6 11a14 14 0 1 1-28 0c0-2.31.87-4.59 2-6a5 5 0 0 0 5 5z'],
    scale: 0.9,
  },
  {
    key: 'streak_locked', name: 'Locked', tier: 'common', source: 'streak', days: 100, accent: 'lime',
    concept: 'One hundred days. The habit is locked in — the keyhole is a flame.',
    glyph: [
      'M12 22h24a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V24a2 2 0 0 1 2-2z',
      'M16 22v-6a8 8 0 0 1 16 0v6',
      'M24 36c-1.8 0-2.8-1.2-2.8-2.6 0-2 2.8-2.8 2.8-5.4 0 2.6 2.8 3.4 2.8 5.4 0 1.4-1 2.6-2.8 2.6z',
    ],
  },

  // ── hours ladder: clocks, then time itself bends ──
  {
    key: 'hours_timekeeper', name: 'Timekeeper', tier: 'common', source: 'hours', hours: 25, accent: 'sky',
    concept: 'You started keeping time instead of losing it. 25 focused hours.',
    glyph: [ring(24, 24, 16), 'M24 14v10l7 4', 'M24 8v2'],
  },
  {
    key: 'hours_chronos', name: 'Chronos', tier: 'common', source: 'hours', hours: 50, accent: 'lime',
    concept: 'The hourglass — time you poured into something on purpose.',
    glyph: [
      'M12 42h24', 'M12 6h24',
      'M33 42v-8.3a4 4 0 0 0-1.2-2.8L24 24l-7.8 6.9a4 4 0 0 0-1.2 2.8V42',
      'M15 6v8.3a4 4 0 0 0 1.2 2.8L24 24l7.8-6.9a4 4 0 0 0 1.2-2.8V6',
    ],
    scale: 0.9,
  },
  {
    key: 'hours_temporal_drift', name: 'Temporal Drift', tier: 'common', source: 'hours', hours: 100, accent: 'pink',
    concept: 'A clock that is moving. A hundred hours in, the time starts to fly.',
    glyph: [ring(28, 24, 13), 'M28 17v7l4.5 3', 'M5 18h7', 'M3 24h7', 'M5 30h7'],
  },

  // ── shop commons: dark-fantasy names, simple marks ──
  {
    key: 'title_starter', name: 'Cinderling', tier: 'common', source: 'shop', price: 400, accent: 'coral',
    concept: 'A small ember that refuses to go out.',
    glyph: [
      'M24 41c-5.5 0-9-3.6-9-8.2 0-6.2 9-8.8 9-18.3 0 9.5 9 12.1 9 18.3 0 4.6-3.5 8.2-9 8.2z',
      dot(35, 13), dot(13, 18), dot(31, 6),
    ],
  },
  {
    key: 'title_novice', name: 'Emberkin', tier: 'common', source: 'shop', price: 400, accent: 'sun',
    concept: 'Family of the fire — an ember with its sparks rising.',
    glyph: ['M24 23l8 8-8 8-8-8z', 'M24 7v8', 'M13 12l4 5', 'M35 12l-4 5'],
  },
  {
    key: 'title_grinder', name: 'Nightcrawler', tier: 'common', source: 'shop', price: 400, accent: 'sky',
    concept: 'Does the work after dark. A moon and one star for company.',
    glyph: ['M37.6 26.5A14.4 14.4 0 1 1 21.9 10.8a11.2 11.2 0 0 0 15.7 15.7z', 'M36 7v8', 'M32 11h8'],
  },
  {
    key: 'title_routine', name: 'Ironhide', tier: 'common', source: 'shop', price: 400, accent: 'lime',
    concept: 'A closed iron helm. Bad days bounce off.',
    glyph: ['M11 41V22a13 13 0 0 1 26 0v19z', 'M16 26h16', 'M24 26v15', dot(16, 35), dot(32, 35)],
  },
  {
    key: 'title_steady', name: 'Stonewraith', tier: 'common', source: 'shop', price: 400, accent: 'sky',
    concept: 'A standing stone with something watching from inside it.',
    glyph: ['M14 40V19a10 10 0 0 1 20 0v21', 'M9 40h30', 'M18 21l4 2', 'M30 21l-4 2', 'M25 28l-2 4 2 4'],
  },
  {
    key: 'title_early_bird', name: 'Ashborn', tier: 'common', source: 'shop', price: 400, accent: 'coral',
    concept: 'A flame climbing out of a pile of ash. Rebuilt from the bad week.',
    glyph: [
      'M10 40a14 7 0 0 1 28 0',
      'M24 31c-4 0-6.5-2.6-6.5-5.8 0-4.6 6.5-6.3 6.5-13.2 0 6.9 6.5 8.6 6.5 13.2 0 3.2-2.5 5.8-6.5 5.8z',
      dot(12, 30), dot(36, 30),
    ],
  },
  {
    key: 'title_coldforged', name: 'Coldforged', tier: 'common', source: 'shop', price: 400, accent: 'sky',
    concept: 'A hammer struck in the frost. Made hard, kept cold.',
    glyph: ['M10 14h18v8H10z', 'M19 22v19', 'M36 7v12', 'M30.8 10l10.4 6', 'M41.2 10l-10.4 6'],
  },
  {
    key: 'title_duskrunner', name: 'Duskrunner', tier: 'common', source: 'shop', price: 400, accent: 'coral',
    concept: 'Racing the sunset — the run happens before the light goes.',
    glyph: ['M14 34h28', 'M18 34a10 10 0 0 1 20 0', 'M28 18v-4', 'M6 26h8', 'M4 34h5'],
  },
  {
    key: 'title_ironvow', name: 'Ironvow', tier: 'common', source: 'shop', price: 400, accent: 'sun',
    concept: 'An anvil. A promise you hammered out and cannot bend back.',
    glyph: ['M8 14h32a8 8 0 0 1-8 8h-4v6H20v-6h-6a6 6 0 0 1-6-6z', 'M14 38a6 6 0 0 1 6-6h8a6 6 0 0 1 6 6z'],
  },
  {
    key: 'title_stillwater', name: 'Stillwater', tier: 'common', source: 'shop', price: 400, accent: 'lime',
    concept: 'One drop, no ripples. Calm is a skill.',
    glyph: ['M24 6l8 8a11.3 11.3 0 1 1-16 0z', 'M8 41h32'],
  },

  /* ════════════════════════════════ RARE ════════════════════════════════ */

  {
    key: 'streak_aflame', name: 'Aflame', tier: 'rare', source: 'streak', days: 150, accent: 'coral',
    concept: 'Two flames — the fire has caught on something else.',
    glyph: [flameAt(19, 43, 0.66), flameAt(36, 43, 0.44)],
  },
  {
    key: 'streak_agony', name: 'Agony', tier: 'rare', source: 'streak', days: 200, accent: 'pink',
    concept: 'Day 200 hurts. A cracked heart that kept going anyway.',
    glyph: [
      'M40.5 10.6a10 10 0 0 0-14.1 0L24 13l-2.4-2.4a10 10 0 0 0-14.1 14.1L24 41.2l16.5-16.5a10 10 0 0 0 0-14.1z',
      'M24 13l-3 6 5 4-4 6 3 4',
    ],
  },
  {
    key: 'streak_blaze', name: 'Blaze', tier: 'rare', source: 'streak', days: 250, accent: 'sun',
    concept: 'Three flames. It is a bonfire now and people can see it from far off.',
    glyph: [flameAt(24, 43, 0.66), flameAt(9, 43, 0.38), flameAt(39, 43, 0.38)],
    scale: 0.94,
  },
  {
    key: 'hours_timeless', name: 'Timeless', tier: 'rare', source: 'hours', hours: 200, accent: 'lime',
    concept: 'The clock lost its hands. Two hundred hours and time stopped mattering.',
    glyph: [ring(24, 24, 16), ring(24, 24, 2.5), 'M24 8v3', 'M24 37v3', 'M8 24h3', 'M37 24h3'],
  },
  {
    key: 'hours_era_weaver', name: 'Era Weaver', tier: 'rare', source: 'hours', hours: 350, accent: 'sun',
    concept: 'Threads of time crossing over and under. You are weaving eras now.',
    glyph: ['M6 16c9 0 9 16 18 16s9-16 18-16', 'M6 32c9 0 9-16 18-16s9 16 18 16', 'M6 24h4', 'M38 24h4'],
  },
  {
    key: 'title_consistent', name: 'Soulrender', tier: 'rare', source: 'shop', price: 900, accent: 'pink',
    concept: 'A soul-flame torn straight down the middle.',
    glyph: ['M24 6c-8 10-12 16-12 22a12 12 0 0 0 24 0c0-6-4-12-12-22z', 'M25 17l-4 8 6 4-4 10'],
  },
  {
    key: 'title_focused', name: 'Hellraiser', tier: 'rare', source: 'shop', price: 900, accent: 'coral',
    concept: 'A head with horns. Trouble, on purpose.',
    glyph: [ring(24, 29, 11), 'M15.5 22c-4.5-3-6-8.5-3.5-14.5 1.8 4.5 4.8 7 8.6 8', 'M32.5 22c4.5-3 6-8.5 3.5-14.5-1.8 4.5-4.8 7-8.6 8', 'M19 29l3 1.5', 'M29 29l-3 1.5'],
  },
  {
    key: 'title_ironclad', name: 'Voidtouched', tier: 'rare', source: 'shop', price: 900, accent: 'pink',
    concept: 'A spiral that pulls inward. Something out there touched you back.',
    glyph: ['M24 24a3 3 0 0 1 6 0a6 6 0 0 1-12 0a9 9 0 0 1 18 0a12 12 0 0 1-24 0a15 15 0 0 1 30 0'],
    scale: 0.92,
  },
  {
    key: 'title_momentum', name: 'Bloodmoon', tier: 'rare', source: 'shop', price: 900, accent: 'coral',
    concept: 'A moon half in shadow and one drop of blood beneath it. Bad omen — for them.',
    glyph: [ring(24, 19, 13), 'M24 6a17 17 0 0 1 0 26', 'M24 36c-2 3-3 4.2-3 5.5a3 3 0 0 0 6 0c0-1.3-1-2.5-3-5.5z'],
  },
  {
    key: 'title_nightwatch', name: 'Nightwatch', tier: 'rare', source: 'shop', price: 900, accent: 'sun',
    concept: 'The eye that never closes. On duty while everyone sleeps.',
    glyph: ['M4 24s7-13 20-13 20 13 20 13-7 13-20 13S4 24 4 24z', ring(24, 24, 6), dot(24, 24)],
    scale: 0.88,
  },
  {
    key: 'title_razorline', name: 'Razorline', tier: 'rare', source: 'shop', price: 900, accent: 'lime',
    concept: 'A razor blade. Clean cuts, no wobble.',
    glyph: ['M10 14h28a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V16a2 2 0 0 1 2-2z', 'M18 24h12', 'M8 24h3', 'M37 24h3'],
    scale: 0.92,
  },
  {
    key: 'title_relentless', name: 'Stormbringer', tier: 'rare', source: 'shop', price: 900, accent: 'sun',
    concept: 'A storm cloud with the bolt already on its way down.',
    glyph: ['M38 32A9 9 0 0 0 35 15h-2a14 14 0 1 0-21 15', 'M26 22l-7 11h10l-7 11'],
  },
  {
    key: 'title_tidebreaker', name: 'Tidebreaker', tier: 'rare', source: 'shop', price: 900, accent: 'lime',
    concept: 'The wave curls over and breaks. Nothing holds you back for long.',
    glyph: ['M6 38h36', 'M8 38c2-13 10-22 21-22 6.5 0 10 4 10 8.5-3.5-2.8-9.5-1-9.5 3.7 0 3.3 2.2 5.6 5.5 7.3'],
  },
  {
    key: 'title_unbroken', name: 'Grimwarden', tier: 'rare', source: 'shop', price: 900, accent: 'pink',
    concept: 'The tower and its gate. Nothing gets past the warden.',
    glyph: ['M12 41V10h5v5h5v-5h4v5h5v-5h5v31', 'M20 41v-8a4 4 0 0 1 8 0v8', 'M8 41h32'],
  },
  {
    key: 'title_wolfblood', name: 'Wolfblood', tier: 'rare', source: 'shop', price: 900, accent: 'coral',
    concept: 'A wolf head, ears up. You hunt your goals in a pack of one.',
    glyph: ['M11 7l8 10h10l8-10v18L24 41 11 25z', 'M18 25l4 2', 'M30 25l-4 2', 'M22 34h4'],
  },
  {
    key: 'title_phantom', name: 'Phantom', tier: 'rare', source: 'box', box: 'Delta', accent: 'pink',
    concept: 'A ghost — seen once, gone before anyone could prove it.',
    glyph: [dot(19, 20), dot(29, 20), 'M24 5a15 15 0 0 0-15 15v22l5.5-5 4.75 5L24 37l4.75 5 4.75-5 5.5 5V20A15 15 0 0 0 24 5z'],
    scale: 0.92,
  },
  {
    key: 'title_savage', name: 'Savage', tier: 'rare', source: 'box', box: 'Delta', accent: 'coral',
    concept: 'Three claw marks. No manners, no mercy.',
    glyph: ['M13 8c-2 11 0 21 6 31', 'M22 6c-2 12 0 23 6 34', 'M31 8c-2 11 0 21 6 31'],
  },
  {
    key: 'title_vandal', name: 'Vandal', tier: 'rare', source: 'box', box: 'Delta', accent: 'lime',
    concept: 'A spray can mid-tag. You leave your mark on everything.',
    glyph: ['M14 18h14v22a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2z', 'M18 18v-5h6v5', 'M14 26h14', dot(33, 11), dot(38, 8), dot(38, 14), dot(42, 11)],
  },

  /* ════════════════════════════════ EPIC ════════════════════════════════ */

  {
    key: 'streak_interlocked', name: 'Interlocked', tier: 'epic', source: 'streak', days: 300, accent: 'lime',
    concept: 'Two rings that cannot be pulled apart. You and the habit, permanently.',
    glyph: [ring(18, 24, 11), ring(30, 24, 11)],
  },
  {
    key: 'streak_incinerate', name: 'Incinerate', tier: 'epic', source: 'streak', days: 350, accent: 'coral',
    concept: 'A flame inside a ring of fire. Excuses go in, ash comes out.',
    glyph: [
      ring(24, 24, 17),
      'M24 35c-4.4 0-7-2.8-7-6.4 0-5 7-6.9 7-14.6 0 7.7 7 9.6 7 14.6 0 3.6-2.6 6.4-7 6.4z',
    ],
  },
  {
    key: 'streak_infernal', name: 'Infernal', tier: 'epic', source: 'streak', days: 400, accent: 'sun',
    concept: 'The trident. Four hundred days — you rule the fire now.',
    glyph: ['M24 42V10', 'M12 9v7a6 6 0 0 0 6 6h12a6 6 0 0 0 6-6V9', 'M20 14l4-6 4 6', 'M18 34h12'],
  },
  {
    key: 'hours_void_walker', name: 'Void Walker', tier: 'epic', source: 'hours', hours: 500, accent: 'sky',
    concept: 'An open doorway into the dark, and footsteps leading in.',
    glyph: ['M18 42V20a10 10 0 0 1 20 0v22', 'M23 42V22a5 5 0 0 1 10 0v20', 'M14 42h28', dot(6, 41), dot(10, 36), dot(6, 31)],
  },
  {
    key: 'title_architect', name: 'Starcrusher', tier: 'epic', source: 'shop', price: 1800, accent: 'sky',
    concept: 'A star with a crack straight through it. You broke something that big.',
    glyph: [
      'M24 5l5.9 11.9 13.1 1.9-9.5 9.3 2.2 13.1L24 35l-11.7 6.2 2.2-13.1L5 18.8l13.1-1.9z',
      'M25 13l-4 9 6 4-4 9',
    ],
  },
  {
    key: 'title_blackvault', name: 'Blackvault', tier: 'epic', source: 'shop', price: 1800, accent: 'lime',
    concept: 'A vault door, locked. What you have in there is nobody else’s business.',
    glyph: [
      'M11 8h26a3 3 0 0 1 3 3v26a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3z',
      ring(24, 24, 8), 'M24 16v-3', 'M24 35v-3', 'M16 24h-3', 'M35 24h-3', dot(24, 24),
    ],
    scale: 0.86,
  },
  {
    key: 'title_disciplined', name: 'Dreadsovereign', tier: 'epic', source: 'shop', price: 1800, accent: 'lime',
    concept: 'A crowned skull. Fear is just another thing you rule.',
    glyph: ['M31 41v-5a4 4 0 0 0 4-4v-4a11 11 0 0 0-22 0v4a4 4 0 0 0 4 4v5z', 'M17 27l5 2', 'M31 27l-5 2', 'M22 36v5', 'M26 36v5', 'M13 17l2-10 4.5 4L24 5l4.5 6L33 7l2 10'],
  },
  {
    key: 'title_machine', name: 'Worldbreaker', tier: 'epic', source: 'shop', price: 1800, accent: 'coral',
    concept: 'A planet with a fault line through it. Big enough to break worlds.',
    glyph: [ring(24, 24, 16), 'M8 24h7', 'M33 24h7', 'M26 8l-5 9 7 6-6 9 3 8'],
  },
  {
    key: 'title_monk', name: 'Oblivion', tier: 'epic', source: 'shop', price: 1800, accent: 'sky',
    concept: 'A circle dissolving into nothing, dot by dot.',
    glyph: ['M34 14A14 14 0 1 0 34 34', dot(40, 18), dot(42, 24), dot(40, 30), dot(36, 24)],
  },
  {
    key: 'title_skyrender', name: 'Skyrender', tier: 'epic', source: 'shop', price: 1800, accent: 'sun',
    concept: 'The sky torn in two, a jagged gap down the middle.',
    glyph: ['M20 8A16 16 0 0 0 20 40l3-6-4-5 4-5-4-5 4-5z', 'M28 8a16 16 0 0 1 0 32l3-6-4-5 4-5-4-5 4-5z'],
  },
  {
    key: 'title_suncaller', name: 'Suncaller', tier: 'epic', source: 'shop', price: 1800, accent: 'sun',
    concept: 'You call and the sun comes up. Eight rays, a diamond core.',
    glyph: [
      'M24 16l8 8-8 8-8-8z', 'M24 5v5', 'M24 38v5', 'M5 24h5', 'M38 24h5',
      'M10.6 10.6l3.5 3.5', 'M33.9 33.9l3.5 3.5', 'M37.4 10.6l-3.5 3.5', 'M14.1 33.9l-3.5 3.5',
    ],
  },
  {
    key: 'title_thornking', name: 'Thornking', tier: 'epic', source: 'shop', price: 1800, accent: 'lime',
    concept: 'A crown grown from thorns. It hurt to earn and it hurts to wear.',
    glyph: ['M8 38h32', 'M8 38l3-20 7 8 6-15 6 15 7-8 3 20', 'M10 27l-4-1', 'M38 27l4-1', 'M21 17l-3.5-1.5', 'M27 17l3.5-1.5', 'M15 32l-4 1', 'M33 32l4 1'],
  },
  {
    key: 'title_untouchable', name: 'Deathless', tier: 'epic', source: 'shop', price: 1800, accent: 'sun',
    concept: 'The ankh — the oldest symbol for a life that does not end.',
    glyph: ['M24 21c-5-3.5-8-8-8-11.5a8 8 0 0 1 16 0c0 3.5-3 8-8 11.5z', 'M24 21v21', 'M13 26h22'],
  },

  /* ═════════════════════════════ LEGENDARY ══════════════════════════════ */

  {
    key: 'streak_ethereal', name: 'Ethereal', tier: 'legendary', source: 'streak', days: 450, accent: 'sky',
    concept: 'The fire burned so long it turned into a spirit. 450 days.',
    glyph: [
      'M24 41c0-7 11-8.5 11-17.5a11 11 0 0 0-22 0c0 5.5 4.5 8 8 8a5.5 5.5 0 0 0 0-11',
      dot(13, 39), dot(36, 39),
    ],
  },
  {
    key: 'streak_unreal', name: 'Unreal', tier: 'legendary', source: 'streak', days: 500, accent: 'pink',
    concept: 'The impossible triangle. Five hundred days should not exist — and yet.',
    glyph: [
      'M24 6L42 38H6z',
      'M24 16l9.4 16.5H14.6z',
      'M24 6v10', 'M42 38l-8.6-5.5', 'M6 38l8.6-5.5',
    ],
  },
  {
    key: 'hours_lord_of_time', name: 'Lord of Time', tier: 'legendary', source: 'hours', hours: 750, accent: 'lime',
    concept: 'A crowned clock. 750 hours — time works for you now.',
    glyph: [ring(24, 29, 12), 'M24 22v7l5 3', 'M12 13l5 4 7-9 7 9 5-4'],
  },
  {
    key: 'hours_chrono_archon', name: 'Chrono-Archon', tier: 'legendary', source: 'hours', hours: 900, accent: 'coral',
    concept: 'An astronomical clock — a dial inside a dial, a planet on its track. You command the whole system.',
    glyph: [ring(24, 24, 17), ring(24, 24, 9), 'M24 19v5l3.5 2', 'M24 7v4', 'M24 37v4', 'M7 24h4', 'M37 24h4', ring(35.3, 11.7, 3)],
  },
  {
    key: 'title_ascendant', name: 'Doombringer', tier: 'legendary', source: 'shop', price: 3200, accent: 'coral',
    concept: 'A meteor on its way in. When you show up, things end.',
    glyph: [ring(31, 31, 9), 'M24.6 24.6L8 8', 'M37.4 24.6L23 10.2', 'M24.6 37.4L10.2 23'],
  },
  {
    key: 'title_immovable', name: 'Godslayer', tier: 'legendary', source: 'shop', price: 3200, accent: 'lime',
    concept: 'A sword raised through a halo.',
    glyph: ['M12 16a12 4 0 1 0 24 0a12 4 0 1 0-24 0', 'M21 30V12l3-6 3 6v18', 'M15 30h18', 'M24 30v8', ring(24, 41, 2)],
  },
  {
    key: 'title_kingslayer', name: 'Kingslayer', tier: 'legendary', source: 'shop', price: 3200, accent: 'pink',
    concept: 'A dagger driven down into a crown.',
    glyph: ['M8 40l2-15 7 6 6-10 6 10 7-6 2 15z', 'M41 7l-4 4', 'M33 8l7 7', 'M36.5 11.5L21 27'],
  },
  {
    key: 'title_last_light', name: 'Last Light', tier: 'legendary', source: 'shop', price: 3200, accent: 'sky',
    concept: 'The one candle still burning when the rest went out.',
    glyph: [
      'M20 41V25h8v16', 'M13 41h22',
      'M24 21c-3.2 0-5-2.1-5-4.6 0-3.6 5-5 5-10.4 0 5.4 5 6.8 5 10.4 0 2.5-1.8 4.6-5 4.6z',
    ],
  },
  {
    key: 'title_paragon', name: 'Eternalflame', tier: 'legendary', source: 'shop', price: 3200, accent: 'coral',
    concept: 'A flame resting inside an infinity loop. It never goes out.',
    glyph: [
      'M24 31c-5 0-8-3.3-8-7.6 0-6 8-8.3 8-17.4 0 9.1 8 11.4 8 17.4 0 4.3-3 7.6-8 7.6z',
      'M24 37c-3-3.5-6-5-9-5a4 4 0 0 0 0 8c3 0 6-1.5 9-3zm0 0c3 3.5 6 5 9 5a4 4 0 0 0 0-8c-3 0-6 1.5-9 3z',
    ],
  },
  {
    key: 'title_titanheart', name: 'Titanheart', tier: 'legendary', source: 'shop', price: 3200, accent: 'coral',
    concept: 'A heart in armour plate. Too big to break.',
    glyph: [
      'M40.5 10.6a10 10 0 0 0-14.1 0L24 13l-2.4-2.4a10 10 0 0 0-14.1 14.1L24 41.2l16.5-16.5a10 10 0 0 0 0-14.1z',
      'M8 22h32', 'M24 13v28',
    ],
  },
  {
    key: 'title_voidmonarch', name: 'Void Monarch', tier: 'legendary', source: 'shop', price: 3200, accent: 'sky',
    concept: 'A crown floating over an empty ring. King of the nothing.',
    glyph: ['M12 20l2-12 6 5 4-7 4 7 6-5 2 12z', ring(24, 32, 9), dot(24, 32)],
  },
  {
    key: 'title_zenith', name: 'Apocalypse', tier: 'legendary', source: 'shop', price: 3200, accent: 'pink',
    concept: 'An eclipse over a wall of fire. The end of the world, worn as a title.',
    glyph: [ring(24, 13, 8), 'M29 7a8 8 0 0 1 0 12', 'M6 42c0-5.5 3.5-6.5 3.5-11 2 2.5 4 4.5 4 7.5 0-5.5 4-8.5 4-13 3 3.5 6.5 7 6.5 12.5 0-2.8 2-4.6 4-7 0 4.5 4 5.5 4 11 1.5-2 4-3.5 4-6 2 3 4 4 4 6z'],
  },

  /* ═══════════════════════════════ MYTHIC ═══════════════════════════════ */

  {
    key: 'streak_sovereign_overlord', name: 'The Sovereign Overlord', tier: 'mythic', source: 'streak', days: 1000, accent: 'lime',
    concept: 'A thousand days. The top of the streak ladder: the full crown, jewels on every point.',
    glyph: ['M6 14l5 20h26l5-20-10 8-8-13-8 13z', 'M24 23l3 3-3 3-3-3z', 'M9 40h30', dot(6, 8), dot(24, 3.5), dot(42, 8)],
  },
  {
    key: 'hours_eternitys_edge', name: 'Eternity’s Edge', tier: 'mythic', source: 'hours', hours: 1000, accent: 'sky',
    concept: 'A thousand focused hours. Infinity, cut clean by one blade.',
    glyph: [
      'M24 24c-4-5.3-8-8-12-8a8 8 0 1 0 0 16c4 0 8-2.7 12-8zm0 0c4 5.3 8 8 12 8a8 8 0 0 0 0-16c-4 0-8 2.7-12 8z',
      'M24 4v8', 'M24 36v8',
    ],
    scale: 0.92,
  },
  {
    key: 'title_anomaly', name: 'Anomaly', tier: 'mythic', source: 'box', box: 'Phase', accent: 'pink',
    concept: 'A shape that glitched out of place. The pull nobody believes.',
    glyph: ['M10 10h18v18H10z', 'M20 20h18v18H20z', 'M5 34h8', 'M35 14h8', 'M30 5v6'],
  },
  {
    key: 'title_anti_hero', name: 'Anti-Hero', tier: 'mythic', source: 'box', box: 'Phase', accent: 'coral',
    concept: 'The mask. Saves the day — on their own terms.',
    glyph: [
      'M6 20c0-4 7-6 18-6s18 2 18 6c0 7-4 11-9 11-4.5 0-6-4-9-4s-4.5 4-9 4c-5 0-9-4-9-11z',
      'M13 21.5l6 1.5', 'M35 21.5l-6 1.5',
    ],
  },
  {
    key: 'title_cataclysm', name: 'Cataclysm', tier: 'mythic', source: 'box', box: 'Phase', accent: 'lime',
    concept: 'The impact itself — a twelve-point blast frozen at its peak.',
    glyph: ['M24 4l4.4 11.3 11.2-4.9-4.9 11.2L46 24l-11.3 2.4 4.9 11.2-11.2-4.9L24 44l-4.4-11.3-11.2 4.9 4.9-11.2L2 24l11.3-2.4-4.9-11.2 11.2 4.9z', ring(24, 24, 4)],
    scale: 0.86,
  },
  {
    key: 'title_enforcer', name: 'Enforcer', tier: 'mythic', source: 'box', box: 'Phase', accent: 'sky',
    concept: 'A shield with rank chevrons. The rules are whatever you say they are.',
    glyph: ['M24 43s15-7.5 15-19V11L24 5 9 11v13c0 11.5 15 19 15 19z', 'M17 19l7 5 7-5', 'M17 27l7 5 7-5'],
  },
  {
    key: 'title_executioner', name: 'Executioner', tier: 'mythic', source: 'box', box: 'Phase', accent: 'coral',
    concept: 'The axe. One swing, no appeal.',
    glyph: ['M28 22L10 40a3 3 0 0 1-4-4l18-18', 'M30 24L18 12l8-8 12 12h5a15 15 0 0 1-13 13z'],
    scale: 0.92,
  },
  {
    key: 'title_god_complex', name: 'God-Complex', tier: 'mythic', source: 'box', box: 'Phase', accent: 'sun',
    concept: 'The all-seeing eye with its own halo. Humble is not on the menu.',
    glyph: [
      'M14 8a10 3 0 1 0 20 0a10 3 0 1 0-20 0',
      'M24 15L42 42H6z',
      'M16 33c4.5-4.5 11.5-4.5 16 0-4.5 4.5-11.5 4.5-16 0z', dot(24, 33),
    ],
  },
];
