# CLAUDE.md — Phase App
> Read this file at the start of every session, every time. This is the single source of truth for the Phase codebase. Do not make assumptions about brand, design, or logic that conflict with anything written here.

---

## What Phase Is

Phase is a gamified habit-tracking app. The entire product is built around one thesis: **discipline as a public social identity**. Phase is the first app that makes discipline something users flex publicly — not just track privately.

**Tagline:** "Move with us — Discipline in your pocket."
**One-line pitch:** Duolingo meets life RPG.

Every feature decision filters through this lens. If a feature doesn't reinforce discipline as a social identity, it doesn't ship.

---

## Tech Stack

- **Frontend:** React (CRACO / Create React App — Emergent.sh generated)
- **Styling:** Tailwind CSS
- **Platform:** Web app (mobile-responsive)
- **Repo:** GitHub (connected via GitHub CLI)
- **Deployment target:** Vercel
- **Landing page stack (separate):** React / TypeScript / Tailwind / shadcn/ui / Framer Motion

---

## UI v3 — CURRENT DESIGN SYSTEM (Nov 2026). Supersedes "Color System v2", "Typography v2" and "Visual Style Direction" below.

Approved by Sachin after a full localhost lab pass (lab copy: `~/PHASE UI LAB`). **Full spec — colours, type scale, spacing, radii, components, motion, screen layouts: `docs/UI_DESIGN_SYSTEM.md`. Read it before any UI work.** Applied to every screen at once — there is no per-screen rollout any more.

**Palette — colourful flat blocks, NO purple anywhere.**
```
Paper (light bg)      #F5F4EF   — light mode is the DEFAULT
Ink                   #141416   — text, primary buttons, active pills/nav disc
Lime  #D4F36B / ink #2B3A06     — brand, done/success, gains
Sun   #FFD25E / ink #4A3500     — category block (Morning, XP, Titles, Legendary)
Coral #FF9F82 / ink #4D1A0B     — category block (Afternoon, Level, Animations)
Sky   #9DD3F7 / ink #0B2E45     — category block (Night, Focus, Banners, Rare)
Pink  #F6B3CE / ink #4B1530     — category block (Effects, Epic, deal, FAB)
Red   #B91C1C                   — destructive only
```
- Pastels are SURFACES with their dark ink on top — never text on paper.
- Cards: white (`--gm-card`) on paper, separated by tone, radius 24–28px, no shadows, no glow, no glass (see memory "no neon glow").
- Dark mode = same blocks on #0E0E10 / #1A1A1D. Nav follows the theme (white pill on light, charcoal on dark).
- Rank ladder (`data/levels.js`) and league tiers (`data/leaderboardTiers.js`) were RECOLOURED onto this palette — no purple. Mythic = ink/inverse, not purple.

**Type** — Bricolage Grotesque (display: `.font-display`, weight 800) + Figtree (everything else, weights 500–900). Nothing thin; Tailwind `fontSize` scale is enlarged in `tailwind.config.js`. Labels are sentence case, not mono/uppercase. Archivo / JetBrains Mono / General Sans / Satoshi are retired.

**Icons** — the hand-drawn "Chunk" set (see "Icon System" below) via `components/icons` and `components/art`; Phosphor Bold only for plain affordances, ALWAYS deep-imported per icon (`@phosphor-icons/react/dist/csr/Name`). Never import icons into the first-load bundle (App.js, contexts, ErrorBoundary).

**Motion** — `framer-motion` + shared tokens in `src/lib/motion.js` (ease-out-quint, ~0.5s). Nothing teleports:
- Dashboard pages glide 14px in nav order (no exit wait). Top-level routes use the CSS `.route-fade` (keeps framer out of the first-load bundle — keep it that way).
- Active nav / tab pills slide via `layoutId`. Tiles grow INTO the section they open (shared `layoutId`), e.g. Shop Browse tiles → section hero, box card → box detail.
- Lists stagger in; bars and rings fill from zero; panels slide in and out.
- Sign-in / sign-up / Google return play the success screen (`components/auth/AuthSplashHost` + `showAuthSplash()`).
- The full-screen "Game/Focus Mode" wipe plays ONLY on a real `switchMode()` (event `phase:mode-switched`).
- `MotionConfig reducedMotion="user"` wraps the dashboard.

**Organisation**
- Every non-root screen/modal has the one-tap `components/BackButton` (top-left). In the shops Back steps section → shop home → app home.
- Shop (v3 Drops): "Today" is the shop home (drop + Browse tiles + how it works); every other section opens on its own.
- Focus Shop owns ALL Focus customisation: "Your setup" (timer screen + sound, equipped inline) + shelves. Nothing to equip in Settings.
- Focus Home leads with the "Today's focus" dashboard (minutes, ring, Up next + Start).

## (Superseded by UI v3 above) Color System v2 — CRITICAL, READ FIRST (supersedes all earlier color rules in this file and in design_guidelines.json)

Phase's UI is being rebuilt screen-by-screen from a new design reference ("Phase Game Mode Guide"). This section is the current and only source of truth for color and type. Ignore any earlier text in this file, or in design_guidelines.json, that says blue is the only brand color or that purple must always be removed on sight — that rule is retired as of this update.

### Core Hex Values (v2)
```
Background (page):        #0E1012
Card fill (default):      #1F2123   — flat solid fill. NO backdrop-blur, NO translucent
                                       glass, NO glass-card class on new/touched components.
Streak hero card fill:    #77D6E4   — solid cyan, home streak hero widget ONLY
Streak hero card text:    #09181C   — near-black, ONLY on top of the cyan hero card
Success / completed:      #D0F662   — lime-green solid fill for completed/success states
                                       (e.g. a checked-off habit row). REPLACES blue here.
Progress indicator blue:  #3B82F6 (base) / #60A5FA (highlight)
                                     — reserved for progress rings and progress bars ONLY.
                                       Do not use this blue for general accents anymore.
Purple accent (restored): #A59BCC   — outlined pill buttons and secondary chip accents
                                       (e.g. an "Add" pill, a filter chip). Intentional,
                                       NOT the old "bug purple" — do not convert to blue.
Text — primary:           #F4F5F2
Text — muted:             #9BA09C
Destructive red:          #B91C1C   (unchanged — delete/abandon actions only)
```

### What changed from the old rule, explicitly
- Purple is allowed again, scoped to pill-button outlines/text and small secondary chip accents. Do not "fix" it back to blue.
- Lime-green (#D0F662) is the new success/completed signal color. Blue is now reserved for progress rings/bars specifically, not general accents.
- Cards are flat solid fills (#1F2123 by default), not glassmorphic. As you touch a component in a screen task, remove its backdrop-blur/glass treatment. Do not add glass-card to anything new.
- The cyan hero card (#77D6E4 fill + #09181C text) is a new, specific pattern for hero/streak widgets — not a general card style.

### Unchanged
The 10-rank color ladder (Rookie through Apex, defined in `frontend/src/data/levels.js`), Elite rank red (#EF4444) vs. destructive red (#B91C1C) distinction, and the league/leaderboard tier palette exception are all UNCHANGED by this update. Do not touch those.

### Typography v2 (supersedes Satoshi as the display font)
```
Archivo       — Display: numbers, headlines, section titles, the brand mark.
                Weights 800–900 ONLY. Never body copy, never metadata.
General Sans  — UI text: habit names, button labels, row titles.
                Weight 700 for emphasis, weight 500 for plain body copy.
JetBrains Mono — Data & labels: timestamps, XP counters, eyebrow/section labels.
                Always uppercase + letter-spacing when used as a label.
```
Exact type scale:
- Hero number (e.g. a big streak count): 44–52px, weight 900, Archivo, line-height 0.88, letter-spacing -0.02em
- Section title (e.g. "Today"): 19–20px, weight 800, Archivo, letter-spacing -0.01em
- Row/list title (e.g. a habit name): 13–14px, weight 700, General Sans
- Eyebrow/label (e.g. "DAY STREAK"): 10–11px, weight 700, JetBrains Mono, uppercase, letter-spacing 0.08em

Satoshi is retired as the display font. Anywhere you touch code that uses `font-['Satoshi']`, replace it with the Archivo treatment above. Do not go hunting for other Satoshi usages outside the files a given task names.

### Rollout status — IMPORTANT
This is being rolled out ONE SCREEN AT A TIME. Only the screen(s) named in the current task should change. Every other screen still uses the OLD v1 palette (purple #8B5CF6, Satoshi, glassmorphism) until its own turn comes later in this project — that is expected and correct, not a bug or inconsistency to fix. Never repaint a screen that wasn't explicitly named in the current task, even if it looks inconsistent next to a screen you just finished.

---

## (Superseded by UI v3) Visual Style Direction

Phase is NOT a generic productivity SaaS app. Every interactive element must feel like it belongs to a gamified RPG.

- **Glassmorphism + glow effects** on modals, dropdowns, cards, and buttons
- Dark backgrounds with glowing accents — not flat dark-mode utility design
- Soft icy-blue ambient radial glows (not harsh gradients)
- **Diagonal linear gradients are banned** — they read as generic AI-generated UI
- Custom outline icon set, consistent 2px line weight, no emoji in UI elements
- Edge-lit borders that fade from both sides (not solid borders)

---

## App Architecture — Two Modes

### Game Mode
The default, competitive experience.
- XP system active
- 10 ranks (Rookie → Apex)
- Friends-first leaderboards (default — global leaderboard is secondary)
- Public profile with cosmetics, titles, rank badges
- Loot boxes
- Roast notifications: **loud, competitive, trash-talk tone**
- Full shop access (for Pro users)

### Focus Mode
The deep-work, distraction-free experience. Completely separate emotional tone.
- **No XP. No levels. No leaderboards. No shop.**
- Replaces habit checkbox with a "Begin" button
- Tapping "Begin" triggers a **full-screen timer takeover:**
  - Full-screen in the user's equipped **Timer Screen** (aura from `data/focusAuras.js`, chosen in Focus Shop → Your setup)
  - Large countdown display
  - Circular draining progress ring
  - Session duration: 5–60 minutes per habit, default 15 minutes
- Platform behavior: Live Activity (iOS), Foreground Service (Android), persistent top bar (browser)
- **Streak Shield (500 gems):** buyable from the Focus Home tile AND Focus Shop → Essentials (UI v3) — never inside the timer
- **OVERRIDE (Sachin, Step 6): Focus Mode keeps a shop screen.** XP doublers remain banned in Focus. Since UI v3 the Focus Shop is the ONE place for all Focus customisation: "Your setup" (timer screen + session sound, equipped inline) + shelves (Timer screens · Sounds · Upgrades/grace · Essentials: Revive + Shield). Nothing Focus-related is equipped in Settings. Do not revert.
- Roast notifications: **quiet, personal, disappointed tone** (never trash-talk in Focus Mode)

### Focus Mode Abandonment Penalty
If user abandons a Focus Mode session early:
1. Confirmation modal fires first (prevents accidental taps)
2. If confirmed: habit fails + 30 gems deducted + streak shield consumed (if available) + consistency score drops visibly + roast notification fires within 5 seconds
3. No OS-level app locking (iOS restriction) — psychological guilt via persistent Live Activity is the mechanism

---

## Daily Habit System

- Habits are organized across **Morning / Afternoon / Night** slots
- Each habit is assigned a Difficulty at creation
- Difficulty determines XP + Gem reward (shown inline in the difficulty dropdown)

### Reward Values
```
Easy:    +10 XP (placeholder — NOT confirmed)   +5 gems (placeholder — NOT confirmed)
Medium:  +25 XP (CONFIRMED from live screenshot) +10 gems (CONFIRMED)
Hard:    +50 XP (placeholder — NOT confirmed)   +20 gems (placeholder — NOT confirmed)
```
⚠️ Only Medium values are confirmed. Easy and Hard are placeholders until Arjun provides real numbers.

---

## Economy System

**Core loop:** Complete habits → earn Gems → buy Loot Boxes → unlock cosmetics/titles/profile effects.

**Hard rule:** Gems are NEVER purchased with real money. The gem economy is completely separate from the subscription revenue model. Do not add any real-money gem purchase flow.

### Shop Categories
Boosts, Colors, Anims, Banners, Effects, Battles

### Profile Effects (all 3,000 gems each)
- Flame Ring
- Frost Ring
- Lightning Arc
- Galaxy Spiral

### Loot Box Tiers — Starter → Delta → Phase
```
Starter Box:  Basic cosmetics, small XP boosts, high drop probability
Delta Box:    Exclusive titles (Enforcer, Vandal, Phantom, Savage), animated badges, exclusive colors, medium drop probability
Phase Box:    Premium titles (God-Complex, Anti-Hero, Anomaly, Executioner, Cataclysm), VERY low drop probability, box-only (NOT directly purchasable with gems)
```

**Reward direction rule (locked):**
- Lower-tier items may appear as the "floor" reward inside a higher-tier box (cushions bad pulls)
- Higher-tier exclusive items NEVER appear in lower-tier boxes (protects rarity prestige)
- The Phase Box is deliberately the free marketing engine — people screenshot Phase-tier pulls and post them

**Dead naming systems — do NOT reference:**
- ~~Common / Rare / Ultra-rare~~ → DEAD
- ~~Common / Rare / Legendary with 80/15/5 weights~~ → DEAD
- Current names are: **Starter / Delta / Phase**

---

## Public Profile

The public profile is the **core flex screen and the primary organic growth driver.** Users screenshot it and post it publicly — this drives organic installs. It must always be free.

### Layout Spec (Redesign)

**Header:**
- Avatar: 96px circle, 4px ring colored by rank tier with matching glow
- Name: bold white, 24px
- Username: muted grey, 14px
- Two badge pills side by side: Rank badge (solid fill per rank color + glow) + Streak badge (solid fill/glow per streak tier)

**Streak Hero Widget (full-width card, NOT in stat grid):**
- Large flame icon + massive streak number + "DAY STREAK" label
- Glow/color tiers:
  - 0 days → dead grey, no glow
  - 1–6 days → orange
  - 7–29 days → amber
  - 30–99 days → gold, pulse animation
  - 100+ days → white-hot core + gold glow, animated loop (the "screenshot it" tier)

**Secondary Stat Grid (smaller, quieter):**
- Total XP, Longest Streak, Habits Done
- Icons per UI v3 (Phosphor, bold) — colour comes from the block they sit on, never purple

**Footer:** "Member since [date]" — small, muted, low visual priority

---

## Monetization — Free vs Pro

**Pricing:**
```
Free:           $0 forever
Phase Pro:      $6.99/month
Phase Pro Annual: $49.99/year (~$4.17/mo — primary push, "Save 40%")
```

### Free Tier Includes
- Unlimited habit creation (all time slots)
- Full Focus Mode (timer, Begin button, abandonment penalties)
- XP and streak tracking
- Ranks 1–5 (Rookie → Achiever)
- Public profile — always free, always shareable (this is the growth engine, never gate it)
- Consistency score on home screen
- Basic roast notifications (2/day max, toggleable)
- Gems earned — but shop is locked

### Locked Behind Pro
- Ranks 6–10 (Expert → Apex)
- Loot boxes and opening animation
- Full cosmetic shop
- Streak Shield purchase
- Title and banner equipping
- Detailed analytics (weekly/monthly charts, heatmap)
- Full leaderboard standings
- Profile effects

### Hard Rules — Never Violate
- No hard paywall on install
- No ads ever
- No real-money gem purchases
- No pay-to-win mechanics (Pro is cosmetic/social status only)
- No XP doublers in Focus Mode
- Public profile is always free

### Conversion Trigger Points
| Trigger | What User Sees |
|---|---|
| Rank 5 completion | "You've reached Achiever. Apex awaits — unlock Pro to keep climbing." |
| First loot box earned | Box visible but locked — "Open with Pro" |
| Leaderboard tap | Blurred list — "See where you really rank" |
| Profile effect browse | Preview animation then gate |

---

## Roast Notifications

- Max **2 per day**, toggleable in Settings. Ambient roasts only fire for a user with nothing done yet today, from 13:00 local (check_roast).
- **Never repeat consecutively** (no same roast twice in a row)
- **Game Mode tone:** loud, competitive, trash-talk
- **Focus Mode tone:** quiet, personal, disappointed
- Fire within 5 seconds of a Focus Mode abandonment

---

## Roadmap — What's Built vs What Comes Later

```
v1 Launch (current):  Habits, XP, streak, basic shop, public profile, loot boxes
Update 1:             Titles + loot items
Update 2:             Friends + leaderboards
Update 3:             Battles + challenges
Update 4:             Seasonal drops
```

**Rule:** Never ship Update 1–4 features early just because they're ready. Each update is a marketing moment. Sequencing is intentional.

**Status exception — Weekly League (leaderboard) is BUILT** (Arjun-approved, July 2026). Backend + UI are live: `get_leaderboard()` / `get_period_result()` RPCs, `pg_cron` weekly reset (Mon 00:00 UTC), League nav item in Game Mode. See `supabase/migrations/README_leaderboard.md`. Notes:
- It is **Game Mode only** — Focus Mode earns no league XP and is never grouped.
- It uses its **own** 10-tier ladder (Bronze→Prime) in `users.leaderboard_tier`, separate from the XP-level ladder in `users.rank`. Tier 9 "Apex" here is a name collision with rank 10 "Apex" — unrelated systems.
- Tier badges (Nov 2026): `components/TierEmblem.js` → Chunk `<LeagueEmblem>` — hex crest (Bronze/Silver/Gold) → octagon gem (Platinum/Nova/Eclipse) → flame crest (Zenith/Vertex/Apex) → black seal + gold laurel (Prime). Tier colours in `data/leaderboardTiers.js` were recoloured onto the UI v3 palette — **no purple** (Eclipse is pink, Prime is ink + gold). The old purple-tier exception is retired.
- Standings are Pro-gated (`users.is_pro`); free users see the blurred upsell.

---

## Title System (REBUILT — Oct 2026)

There is exactly **one** title system and it lives in Supabase. **56 titles**,
each with its **own glyph and its own accent colour** (`data/titleGlyphs.js`).

**Two axes, never collapse them:**
- `shop_items.source_system` (`shop` / `streak` / `hours` / `box`) → how you GET it.
- `shop_items.rarity_tier` (`common` → `mythic`) → how much PRESENTATION the chip gets.

**Title chips — UI v3 (Nov 2026), `components/profile/TitlePlate.js`.** One pill
geometry for every tier (same height, same type size — Arjun: "size should be
same, design should be different"). Each title's own full-colour drawing sits at
the front like a sticker; chip colour = the app's rarity colour; each step up
ADDS one thing:
```
common     grey pill (--gm-track) · drawing · name
rare       sky pill
epic       pink pill · trailing sparkle
legendary  sun pill · dark crown cap · drawing flips every 7s
mythic     inverse pill (ink on light / white on dark) · five-colour Phase
           palette signature · drawing flips every 7s
```
**Title art = `frontend/src/art/titleDrawings.js`** — one hand-built "Chunk"
drawing per title (same language as `art/phaseArt.js`: fat rounded silhouette,
darker lip, right-half shade, light pill, flat colour, no glow). Rendered via
`<TitleArt>` (`components/art`) in the chip, shop, profile, box opening.
Arjun's bar: "Duolingo-level" — thin outline glyphs were rejected (2026-11-29).
A new title needs a drawing there AND a row in `Titles/source/titles.mjs`.
`node Titles/source/build.mjs` (+ `sh Titles/source/export-png.sh`) rebuilds the
catalogue folder at `~/Desktop/Phase/Titles` and `data/titleArt.js` (accents only;
never hand-edit). Preview every chip at `/dev/titles`. The coin flip (`.tp-coin`
in index.css) is off under reduced motion.

**Acquisition:** 24 shop titles are buyable (`box_only=false` + `price_gems`:
common 400 / rare 900 / epic 1800 / legendary 3200 / mythic 6000). The 32 earned
and box titles stay `box_only=true` so `purchase_shop_item` keeps rejecting them
— **you cannot buy past the streak ladder.** The shop's Titles tab still shows
all 56, with earned/box ones locked and labelled with their unlock condition.

**Titles are permanent.** A broken streak never revokes one.

**Hours are LIVE as of 2026-10-07.** The source is `focus_sessions` — a real row
per Focus Mode session, written by `start_focus_session` / `complete_focus_session`
/ `close_focus_session`. Until then the timer was purely client-side and nothing
was recorded, which is why hours titles could render but never unlock.

**Duration is measured server-side** from `started_at`/`ended_at`; the client
never reports how long it ran. Two guards, both deliberate:
- `credited = least(elapsed, planned_minutes)` — leaving a tab open for 8 hours
  on a 25-minute session credits 25 minutes, not 8 hours.
- **Abandoned sessions credit ZERO.** Partial credit would make
  start-abandon-repeat a faster route to an hours title than sitting the sessions.

A stale `active` row (closed tab, crash, reload) is swept to `abandoned` by the
next `start_focus_session`, so an orphan can never bank away-from-keyboard time.
`complete_focus_session` is idempotent — a double-tap cannot double-credit.

⚠️ **Hours only accrue in Focus Mode**, because Game Mode has no timer and habit
completions have no duration (an instant is not a duration). A Game Mode player
who wants hours titles has to switch modes. That is the honest mapping, not an
oversight — do not synthesise hours from habit counts.

---

## Inventory (UNIFIED — Oct 2026)

`components/Inventory.js` is **the** inventory. It owns every equippable
category (Titles, Animations, Banners, Profile Effects) and is rendered by BOTH
SettingsPage and the MyProfilePage panel.

Before this there were two divergent copies, and Settings had **no Effects
section at all** — so buying a Profile Effect wrote a real `user_inventory` row
that one of the two screens simply never rendered. That was the "I bought it and
it never showed up" bug: the purchase always worked, there was just no shelf.
**Never add a category to one surface only** — add a row to `SECTIONS` and it
appears on both.

---

## Profile Colours — RETIRED (Oct 2026)

The profile is **black**. `color_main` (13) and `color_banner` (5) are
`is_active = false`; every user's `selected_main_color` / `selected_banner_color`
is reset to the `#1F2937` sentinel. Rows are kept, not deleted, so ownership
history survives if colours ever return.

Also removed: the rank-coloured ambient blooms, the streak amber glow, the
avatar colour fill, and the dead `--user-accent`/`--user-banner` CSS injection
(which defaulted to the retired brand blue and was consumed by nothing).

**The only colour on the profile now comes from title chips.** That is
deliberate — it makes an equipped title the thing your eye lands on.

⚠️ **`shop_items` reads must filter `.eq('is_active', true)`** or retired
categories reappear in the shop.

> **NOTE — colour/type rules live in the "UI v3" section at the top and in
> `docs/UI_DESIGN_SYSTEM.md`.** Every older palette note (blue-only, cyan
> `#95DEE6` / lime `#DBF67F` / purple `#A59BCC` v2) is retired.

---

## Active Bugs — Fix These, Don't Make Them Worse

### Critical (Blocks Launch)
- **Public profile is broken.** This is the #1 priority fix. Blocks all marketing, social proof, and launch. Fix this before anything else social-facing.

### Colour bugs — fix on sight
Any purple, any leftover v2 cyan `#95DEE6` / lime `#DBF67F`, or any thin font
(Archivo / JetBrains Mono / General Sans / Satoshi) is a bug. Replace it with the
UI v3 token for that role (see `docs/UI_DESIGN_SYSTEM.md`) — NOT with blue.

### Deployment Bug
- Vercel deployment fails: SHA mismatch / lockfile conflict between package.json and package-lock.json. Root cause is CRACO/Create React App dependency desync. Fix: sync lockfile or migrate build system to Vite.

### Not a Bug (Do Not Re-flag)
- "1e+24" gem display: this was Arjun testing the admin panel (which can grant/remove gems). There is no gem economy bug. Do not flag this again.

---

## Home Screen Layout (Locked)

- **Pill badge rank style:** "🏆 Level 4 — Achiever" pill + segmented XP bar underneath
- NOT the big-number / dot-row style
- Focus Mode home leads with the "Today's focus" dashboard (UI v3); the Shield tile lives there

---

## Icon System — "Chunk" art set (Nov 2026)

- **One hand-drawn family for every logo, badge and icon.** Source of truth:
  `frontend/src/art/phaseArt.js` (pure SVG string builders, 100 grid). Blueprint +
  every icon as SVG: `~/Desktop/Phase/Icons` (`index.html`, regenerate with
  `node ~/Desktop/Phase/Icons/source/build.mjs`). Preview in-app at `/dev/icons`.
- Style rules: fat rounded silhouette · darker lip under it · right half one shade
  darker + one light pill top-left · embossed white symbols · flat only (no glow,
  gradient, outline). Never drop a stock icon in for a game concept.
- Components (`components/art`): `<LevelEmblem level/>` (15 ranks, frame grows:
  coin → shield → winged → crowned → prestige), `<LeagueEmblem tier/>` (hex crest →
  octagon gem → flame crest → Prime seal), `<GameArt name/>` (full-colour objects),
  `<PhaseLogo/>`, `monoIcon(name)`.
- **Import UI icons ONLY from `components/icons`.** Concept names (Gem, Flame, Zap,
  Crown, Shield, Trophy, Lock, Clock, Bell, Home, Settings, User, Brain, Gamepad2…)
  are Chunk mono glyphs (solid default, `variant="outline"` for stroke; nav passes
  outline/solid). Plain affordances (chevrons, X, check, arrows, eye, spinner) stay
  Phosphor Bold — deep-import per icon, never the Phosphor root.
- Keep `components/art` and `src/art` out of the first-load bundle (App.js,
  contexts, ErrorBoundary). `PhaseMark.js` is static JSX for that reason — keep it
  in sync with `phaseMark()` and `public/icon.svg`.
- Locked ranks/leagues show their REAL badge greyed (the prize stays visible);
  only unrevealed prestige ranks use the locked coin.

## Shop, quests, rewards, push (Nov 2026) — see docs/RETENTION_AND_SHOP.md

- Shop v3 **"Drops"** (2026-11-19): a numbered daily drop at 00:00 UTC
  (titles 4 · banners 3 · animations 3 · effects 3, each slot rolls a rarity
  40/32/18/10, 3-drop cooldown, ≥1 epic guaranteed, featured + 30% deal) and
  the weekly **Sanctum** (Mon 00:00 UTC, 1 mythic + 1 legendary — the ONLY
  place mythics are sold; DB name `shop_vault`). Enforced in
  `purchase_shop_item`. Full sheet: `docs/SHOP_CATALOG.md`. UI lives in
  `components/shop/` (preview `/dev/shop`). New items need art in
  titleGlyphs / PhaseBanners / motionVariants or they render a fallback.
  Boxes and Essentials always stocked. Earned titles are never sold.
- **Daily quests** (`get_daily_quests` / `claim_daily_quest`) replace the old
  placeholder quest cards. Never reintroduce placeholder/fake data in the UI.
- Level-up pays `25*level+25` gems **once ever** per level; streak milestones
  pay once ever (`user_rewards`). Never pay rewards on re-completion.
- Every money/XP RPC takes `FOR UPDATE` on the user row and writes relative
  deltas. Day boundaries use `resolve_local_date()` (users.timezone).
- Phone push: Web Push via Edge Function `push-dispatch` + pg_cron every 15
  min; copy in `push_copy` (never repeat the last 12 lines; max 2/day;
  08:00–22:00 local).

---

## What Claude Code Should Never Do

1. **Add purple anywhere.** Every purple element is a bug. Replace it with the UI v3 palette (`docs/UI_DESIGN_SYSTEM.md`), never preserve.
2. **Add real-money gem purchases.** Gems are earned through habits only.
3. **Add XP or leaderboards to Focus Mode.** Focus Mode is gamification-free by design.
4. **Gate the public profile behind Pro.** It is always free — it is the growth engine.
5. **Ship Update 1–4 features** (titles, friends, leaderboards, battles, seasonal drops) unless explicitly instructed. These are not v1.
6. **Use diagonal linear gradients.** They look like generic AI-generated UI.
7. **Use emoji as UI icons.** Use the Phosphor set via `components/icons`.
8. **Change the loot box naming system.** Names are locked: Starter / Delta / Phase.
9. **Confuse Elite rank red (#E5484D since UI v3) with destructive red (#B91C1C).** Different intent, different shade.
10. **Ask me to re-litigate locked decisions.** If it says LOCKED in this file, it is locked.

---

## Session Discipline Rules

- **Always read this file before touching any code.**
- **Always work on one scoped task per session.** Never try to build an entire system in one prompt.
- **If you are about to touch a file that contains purple or old v2 colours/fonts,** convert it to UI v3 as part of the task — don't leave it.
- **If a bug takes more than 3 attempts to fix,** stop and report back with what you found instead of looping.
- **Commit after every completed task** so changes are never lost mid-session.
- **Do not scan the entire codebase unless explicitly asked.** Target specific files to avoid burning session tokens.

---

*Last updated: July 2026. Source of truth: Notion — 📱 PHASE Master Knowledge Base + memory from planning sessions with Claude.*
