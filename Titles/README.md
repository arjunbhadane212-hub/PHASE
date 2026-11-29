# Phase titles

Every title in Phase, 69 in all, each redesigned with its own icon (drawn
for its name) and its own colour. Open **index.html** in a browser to see them
all, with the in-app chip under each card.

## What's in this folder

| Path | What |
|---|---|
| `index.html` | The gallery: every card, the chip as it looks in the app, light/dark switch |
| `cards/<rarity>/NN-name.png` | Showcase card per title, 1280×800 (for sharing) |
| `cards/<rarity>/NN-name.svg` | The same card as a vector |
| `icons/name.svg` | The bare icon for each title |
| `source/titles.mjs` | **The design spec** — edit this, then rebuild |
| `source/build.mjs` | Builds everything here + `frontend/src/data/titleArt.js` |
| `source/export-png.sh` | Renders the PNGs with Chrome |

Rebuild after changing a title:

```bash
node Titles/source/build.mjs && sh Titles/source/export-png.sh
```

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

## Common · 18

| No. | Title | How you get it | Colour | Icon & meaning |
|---|---|---|---|---|
| 01 | **Rookie** | Earned · 10-day streak | sun | The first spark. Ten days in a row — the streak exists now. |
| 02 | **Contender** | Earned · 25-day streak | coral | A struck match. You stopped testing the water and picked a fight with your habits. |
| 03 | **Cooking** | Earned · 50-day streak | coral | Something is on the stove. Fifty days and it is starting to smell good. |
| 04 | **Burning** | Earned · 75-day streak | sun | A real flame now — no longer a spark you have to protect. |
| 05 | **Locked** | Earned · 100-day streak | lime | One hundred days. The habit is locked in — the keyhole is a flame. |
| 06 | **Timekeeper** | Earned · 25 hours of focus | sky | You started keeping time instead of losing it. 25 focused hours. |
| 07 | **Chronos** | Earned · 50 hours of focus | lime | The hourglass — time you poured into something on purpose. |
| 08 | **Temporal Drift** | Earned · 100 hours of focus | pink | A clock that is moving. A hundred hours in, the time starts to fly. |
| 09 | **Cinderling** | Shop · 400 gems | coral | A small ember that refuses to go out. |
| 10 | **Emberkin** | Shop · 400 gems | sun | Family of the fire — an ember with its sparks rising. |
| 11 | **Nightcrawler** | Shop · 400 gems | sky | Does the work after dark. A moon and one star for company. |
| 12 | **Ironhide** | Shop · 400 gems | lime | A closed iron helm. Bad days bounce off. |
| 13 | **Stonewraith** | Shop · 400 gems | sky | A standing stone with something watching from inside it. |
| 14 | **Ashborn** | Shop · 400 gems | coral | A flame climbing out of a pile of ash. Rebuilt from the bad week. |
| 15 | **Coldforged** | Shop · 400 gems | sky | A hammer struck in the frost. Made hard, kept cold. |
| 16 | **Duskrunner** | Shop · 400 gems | coral | Racing the sunset — the run happens before the light goes. |
| 17 | **Ironvow** | Shop · 400 gems | sun | An anvil. A promise you hammered out and cannot bend back. |
| 18 | **Stillwater** | Shop · 400 gems | lime | One drop, no ripples. Calm is a skill. |

## Rare · 18

| No. | Title | How you get it | Colour | Icon & meaning |
|---|---|---|---|---|
| 19 | **Aflame** | Earned · 150-day streak | coral | Two flames — the fire has caught on something else. |
| 20 | **Agony** | Earned · 200-day streak | pink | Day 200 hurts. A cracked heart that kept going anyway. |
| 21 | **Blaze** | Earned · 250-day streak | sun | Three flames. It is a bonfire now and people can see it from far off. |
| 22 | **Timeless** | Earned · 200 hours of focus | lime | The clock lost its hands. Two hundred hours and time stopped mattering. |
| 23 | **Era Weaver** | Earned · 350 hours of focus | sun | Threads of time crossing over and under. You are weaving eras now. |
| 24 | **Soulrender** | Shop · 900 gems | pink | A soul-flame torn straight down the middle. |
| 25 | **Hellraiser** | Shop · 900 gems | coral | A head with horns. Trouble, on purpose. |
| 26 | **Voidtouched** | Shop · 900 gems | pink | A spiral that pulls inward. Something out there touched you back. |
| 27 | **Bloodmoon** | Shop · 900 gems | coral | A moon half in shadow and one drop of blood beneath it. Bad omen — for them. |
| 28 | **Nightwatch** | Shop · 900 gems | sun | The eye that never closes. On duty while everyone sleeps. |
| 29 | **Razorline** | Shop · 900 gems | lime | A razor blade. Clean cuts, no wobble. |
| 30 | **Stormbringer** | Shop · 900 gems | sun | A storm cloud with the bolt already on its way down. |
| 31 | **Tidebreaker** | Shop · 900 gems | lime | The wave curls over and breaks. Nothing holds you back for long. |
| 32 | **Grimwarden** | Shop · 900 gems | pink | The tower and its gate. Nothing gets past the warden. |
| 33 | **Wolfblood** | Shop · 900 gems | coral | A wolf head, ears up. You hunt your goals in a pack of one. |
| 34 | **Phantom** | Delta Box pull | pink | A ghost — seen once, gone before anyone could prove it. |
| 35 | **Savage** | Delta Box pull | coral | Three claw marks. No manners, no mercy. |
| 36 | **Vandal** | Delta Box pull | lime | A spray can mid-tag. You leave your mark on everything. |

## Epic · 13

| No. | Title | How you get it | Colour | Icon & meaning |
|---|---|---|---|---|
| 37 | **Interlocked** | Earned · 300-day streak | lime | Two rings that cannot be pulled apart. You and the habit, permanently. |
| 38 | **Incinerate** | Earned · 350-day streak | coral | A flame inside a ring of fire. Excuses go in, ash comes out. |
| 39 | **Infernal** | Earned · 400-day streak | sun | The trident. Four hundred days — you rule the fire now. |
| 40 | **Void Walker** | Earned · 500 hours of focus | sky | An open doorway into the dark, and footsteps leading in. |
| 41 | **Starcrusher** | Shop · 1,800 gems | sky | A star with a crack straight through it. You broke something that big. |
| 42 | **Blackvault** | Shop · 1,800 gems | lime | A vault door, locked. What you have in there is nobody else’s business. |
| 43 | **Dreadsovereign** | Shop · 1,800 gems | lime | A crowned skull. Fear is just another thing you rule. |
| 44 | **Worldbreaker** | Shop · 1,800 gems | coral | A planet with a fault line through it. Big enough to break worlds. |
| 45 | **Oblivion** | Shop · 1,800 gems | sky | A circle dissolving into nothing, dot by dot. |
| 46 | **Skyrender** | Shop · 1,800 gems | sun | The sky torn in two, a jagged gap down the middle. |
| 47 | **Suncaller** | Shop · 1,800 gems | sun | You call and the sun comes up. Eight rays, a diamond core. |
| 48 | **Thornking** | Shop · 1,800 gems | lime | A crown grown from thorns. It hurt to earn and it hurts to wear. |
| 49 | **Deathless** | Shop · 1,800 gems | sun | The ankh — the oldest symbol for a life that does not end. |

## Legendary · 12

| No. | Title | How you get it | Colour | Icon & meaning |
|---|---|---|---|---|
| 50 | **Ethereal** | Earned · 450-day streak | sky | The fire burned so long it turned into a spirit. 450 days. |
| 51 | **Unreal** | Earned · 500-day streak | pink | The impossible triangle. Five hundred days should not exist — and yet. |
| 52 | **Lord of Time** | Earned · 750 hours of focus | lime | A crowned clock. 750 hours — time works for you now. |
| 53 | **Chrono-Archon** | Earned · 900 hours of focus | coral | An astronomical clock — a dial inside a dial, a planet on its track. You command the whole system. |
| 54 | **Doombringer** | Shop · 3,200 gems | coral | A meteor on its way in. When you show up, things end. |
| 55 | **Godslayer** | Shop · 3,200 gems | lime | A sword raised through a halo. |
| 56 | **Kingslayer** | Shop · 3,200 gems | pink | A dagger driven down into a crown. |
| 57 | **Last Light** | Shop · 3,200 gems | sky | The one candle still burning when the rest went out. |
| 58 | **Eternalflame** | Shop · 3,200 gems | coral | A flame resting inside an infinity loop. It never goes out. |
| 59 | **Titanheart** | Shop · 3,200 gems | coral | A heart in armour plate. Too big to break. |
| 60 | **Void Monarch** | Shop · 3,200 gems | sky | A crown floating over an empty ring. King of the nothing. |
| 61 | **Apocalypse** | Shop · 3,200 gems | pink | An eclipse over a wall of fire. The end of the world, worn as a title. |

## Mythic · 8

| No. | Title | How you get it | Colour | Icon & meaning |
|---|---|---|---|---|
| 62 | **The Sovereign Overlord** | Earned · 1,000-day streak | lime | A thousand days. The top of the streak ladder: the full crown, jewels on every point. |
| 63 | **Eternity’s Edge** | Earned · 1,000 hours of focus | sky | A thousand focused hours. Infinity, cut clean by one blade. |
| 64 | **Anomaly** | Phase Box pull | pink | A shape that glitched out of place. The pull nobody believes. |
| 65 | **Anti-Hero** | Phase Box pull | coral | The mask. Saves the day — on their own terms. |
| 66 | **Cataclysm** | Phase Box pull | lime | The impact itself — a twelve-point blast frozen at its peak. |
| 67 | **Enforcer** | Phase Box pull | sky | A shield with rank chevrons. The rules are whatever you say they are. |
| 68 | **Executioner** | Phase Box pull | coral | The axe. One swing, no appeal. |
| 69 | **God-Complex** | Phase Box pull | sun | The all-seeing eye with its own halo. Humble is not on the menu. |
