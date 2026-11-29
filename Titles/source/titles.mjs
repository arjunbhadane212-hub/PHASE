// Phase titles — the catalogue spec: every title's name, rarity, how you get it,
// its personal accent colour and what its drawing shows.
//
// The DRAWINGS live in the app: frontend/src/art/titleDrawings.js (full-colour
// "Chunk" art, one per title). `node Titles/source/build.mjs` reads both and
// builds ~/Desktop/Phase/Titles (cards, icons, gallery, README) plus
// frontend/src/data/titleArt.js (accents for the app).

export const RARITIES = ['common', 'rare', 'epic', 'legendary', 'mythic'];

export const TITLES = [

  /* ── COMMON ── */
  {key: "streak_rookie", name: "Rookie", tier: "common", source: "streak", days: 10, accent: "sun", concept: "A gold four-point spark with a cream core. Ten days — the streak exists now."},
  {key: "streak_contender", name: "Contender", tier: "common", source: "streak", days: 25, accent: "coral", concept: "A struck match, its red head just catching. You picked a fight with your habits."},
  {key: "streak_cooking", name: "Cooking", tier: "common", source: "streak", days: 50, accent: "coral", concept: "A red pot with its lid on and steam curling up. Fifty days and it smells good."},
  {key: "streak_burning", name: "Burning", tier: "common", source: "streak", days: 75, accent: "sun", concept: "A full flame — orange body, gold core, cream heart — throwing off embers."},
  {key: "streak_locked", name: "Locked", tier: "common", source: "streak", days: 100, accent: "lime", concept: "A gold padlock whose keyhole is a flame. One hundred days, locked in."},
  {key: "hours_timekeeper", name: "Timekeeper", tier: "common", source: "hours", hours: 25, accent: "sky", concept: "A gold pocket watch with its winding crown. 25 hours kept, not lost."},
  {key: "hours_chronos", name: "Chronos", tier: "common", source: "hours", hours: 50, accent: "lime", concept: "An hourglass with wooden caps and gold sand pouring through."},
  {key: "hours_temporal_drift", name: "Temporal Drift", tier: "common", source: "hours", hours: 100, accent: "pink", concept: "A clock flying sideways with speed lines behind it. Time starts to fly."},
  {key: "title_starter", name: "Cinderling", tier: "common", source: "shop", price: 400, accent: "coral", concept: "A small coal with a tiny flame on top that refuses to go out."},
  {key: "title_novice", name: "Emberkin", tier: "common", source: "shop", price: 400, accent: "sun", concept: "An ember crystal with sparks rising off it — family of the fire."},
  {key: "title_grinder", name: "Nightcrawler", tier: "common", source: "shop", price: 400, accent: "sky", concept: "A pale crescent moon and two gold stars. Does the work after dark."},
  {key: "title_routine", name: "Ironhide", tier: "common", source: "shop", price: 400, accent: "lime", concept: "A closed steel knight’s helm, visor slit and rivets. Bad days bounce off."},
  {key: "title_steady", name: "Stonewraith", tier: "common", source: "shop", price: 400, accent: "sky", concept: "A standing stone with angry glowing eyes and a crack down its face."},
  {key: "title_early_bird", name: "Ashborn", tier: "common", source: "shop", price: 400, accent: "coral", concept: "A flame climbing out of a mound of grey ash. Rebuilt from the bad week."},
  {key: "title_coldforged", name: "Coldforged", tier: "common", source: "shop", price: 400, accent: "sky", concept: "A steel forge hammer with a snowflake struck off it."},
  {key: "title_duskrunner", name: "Duskrunner", tier: "common", source: "shop", price: 400, accent: "coral", concept: "A sun dropping into the horizon with speed lines racing it."},
  {key: "title_ironvow", name: "Ironvow", tier: "common", source: "shop", price: 400, accent: "sun", concept: "An iron anvil and a gold spark. A promise hammered flat."},
  {key: "title_stillwater", name: "Stillwater", tier: "common", source: "shop", price: 400, accent: "lime", concept: "One water drop above a perfectly calm pool."},

  /* ── RARE ── */
  {key: "streak_aflame", name: "Aflame", tier: "rare", source: "streak", days: 150, accent: "coral", concept: "Two flames, one behind the other. The fire has caught on something else."},
  {key: "streak_agony", name: "Agony", tier: "rare", source: "streak", days: 200, accent: "pink", concept: "A heart broken clean in two, top to bottom. Day 200 hurts — you kept going."},
  {key: "streak_blaze", name: "Blaze", tier: "rare", source: "streak", days: 250, accent: "sun", concept: "A bonfire: three flames on crossed logs. People can see it from far off."},
  {key: "hours_timeless", name: "Timeless", tier: "rare", source: "hours", hours: 200, accent: "lime", concept: "A melting clock sliding off a ledge. Two hundred hours and time stopped mattering."},
  {key: "hours_era_weaver", name: "Era Weaver", tier: "rare", source: "hours", hours: 350, accent: "sun", concept: "A wooden spool wound with gold thread, one loose end weaving away."},
  {key: "title_consistent", name: "Soulrender", tier: "rare", source: "shop", price: 900, accent: "pink", concept: "A spirit flame torn into two halves drifting apart, one eye on each."},
  {key: "title_focused", name: "Hellraiser", tier: "rare", source: "shop", price: 900, accent: "coral", concept: "A red devil’s head: cream horns, angry eyes, a fanged grin."},
  {key: "title_ironclad", name: "Voidtouched", tier: "rare", source: "shop", price: 900, accent: "pink", concept: "A swirling night-blue portal with a pink spiral pulling inward."},
  {key: "title_momentum", name: "Bloodmoon", tier: "rare", source: "shop", price: 900, accent: "coral", concept: "A cratered crimson moon with one drop of blood falling from it."},
  {key: "title_nightwatch", name: "Nightwatch", tier: "rare", source: "shop", price: 900, accent: "sun", concept: "A wide-open eye under a heavy night-blue lid: gold iris, slit pupil."},
  {key: "title_razorline", name: "Razorline", tier: "rare", source: "shop", price: 900, accent: "lime", concept: "A steel razor blade with its slot, notches and bright edges."},
  {key: "title_relentless", name: "Stormbringer", tier: "rare", source: "shop", price: 900, accent: "sun", concept: "A dark storm cloud dropping a gold lightning bolt."},
  {key: "title_tidebreaker", name: "Tidebreaker", tier: "rare", source: "shop", price: 900, accent: "lime", concept: "A big curling wave with a white foam crest."},
  {key: "title_unbroken", name: "Grimwarden", tier: "rare", source: "shop", price: 900, accent: "pink", concept: "A stone watchtower with battlements, a wooden gate and a red pennant."},
  {key: "title_wolfblood", name: "Wolfblood", tier: "rare", source: "shop", price: 900, accent: "coral", concept: "A grey wolf’s head: pointed ears, pale muzzle, gold eyes."},
  {key: "title_phantom", name: "Phantom", tier: "rare", source: "box", box: "Delta", accent: "pink", concept: "A little ghost mid-float — gone before anyone could prove it."},
  {key: "title_savage", name: "Savage", tier: "rare", source: "box", box: "Delta", accent: "coral", concept: "Three red claw slashes ripped across. No manners, no mercy."},
  {key: "title_vandal", name: "Vandal", tier: "rare", source: "box", box: "Delta", accent: "lime", concept: "A lime spray can mid-tag with paint flecks flying."},

  /* ── EPIC ── */
  {key: "streak_interlocked", name: "Interlocked", tier: "epic", source: "streak", days: 300, accent: "lime", concept: "A gold ring and a steel ring locked through each other for good."},
  {key: "streak_incinerate", name: "Incinerate", tier: "epic", source: "streak", days: 350, accent: "coral", concept: "An iron furnace with fire roaring behind its grate. Excuses go in, ash comes out."},
  {key: "streak_infernal", name: "Infernal", tier: "epic", source: "streak", days: 400, accent: "sun", concept: "A gold trident standing in a pool of lava, a red flame roaring behind it. Four hundred days — you rule the fire now."},
  {key: "hours_void_walker", name: "Void Walker", tier: "epic", source: "hours", hours: 500, accent: "sky", concept: "A stone archway open onto starry void, footsteps walking in."},
  {key: "title_architect", name: "Starcrusher", tier: "epic", source: "shop", price: 1800, accent: "sky", concept: "A gold star cracked in two, chips flying off it."},
  {key: "title_blackvault", name: "Blackvault", tier: "epic", source: "shop", price: 1800, accent: "lime", concept: "A black steel vault door with a gold locking wheel."},
  {key: "title_disciplined", name: "Dreadsovereign", tier: "epic", source: "shop", price: 1800, accent: "lime", concept: "A bone skull with a menacing glare, wearing a black spiked crown."},
  {key: "title_machine", name: "Worldbreaker", tier: "epic", source: "shop", price: 1800, accent: "coral", concept: "A planet split by a glowing lava crack, chunks breaking away."},
  {key: "title_monk", name: "Oblivion", tier: "epic", source: "shop", price: 1800, accent: "sky", concept: "A black hole wrapped in a bright pink ring."},
  {key: "title_skyrender", name: "Skyrender", tier: "epic", source: "shop", price: 1800, accent: "sun", concept: "The sky torn in two by a jagged gold bolt."},
  {key: "title_suncaller", name: "Suncaller", tier: "epic", source: "shop", price: 1800, accent: "sun", concept: "A blazing sun with eight fat rays and a cream-hot face."},
  {key: "title_thornking", name: "Thornking", tier: "epic", source: "shop", price: 1800, accent: "lime", concept: "A crown of dark green thorns with a red rose and two leaves on the front."},
  {key: "title_untouchable", name: "Deathless", tier: "epic", source: "shop", price: 1800, accent: "sun", concept: "A gold ankh with a teal gem — the oldest sign for a life that does not end."},

  /* ── LEGENDARY ── */
  {key: "streak_ethereal", name: "Ethereal", tier: "legendary", source: "streak", days: 450, accent: "sky", concept: "A mint spirit-flame with a little face and sparkles. 450 days."},
  {key: "streak_unreal", name: "Unreal", tier: "legendary", source: "streak", days: 500, accent: "pink", concept: "A pink crystal floating in mid-air, a gold ring orbiting it and a shard drifting beside it."},
  {key: "hours_lord_of_time", name: "Lord of Time", tier: "legendary", source: "hours", hours: 750, accent: "lime", concept: "A lime clock wearing a gold crown. 750 hours — time works for you."},
  {key: "hours_chrono_archon", name: "Chrono-Archon", tier: "legendary", source: "hours", hours: 900, accent: "coral", concept: "An orrery clock inside a ring, a blue planet riding its track."},
  {key: "title_ascendant", name: "Doombringer", tier: "legendary", source: "shop", price: 3200, accent: "coral", concept: "A dark meteor diving in on a tail of fire."},
  {key: "title_immovable", name: "Godslayer", tier: "legendary", source: "shop", price: 3200, accent: "lime", concept: "A steel sword thrust up through a gold halo."},
  {key: "title_kingslayer", name: "Kingslayer", tier: "legendary", source: "shop", price: 3200, accent: "pink", concept: "A black-handled dagger driven down into a gold crown."},
  {key: "title_last_light", name: "Last Light", tier: "legendary", source: "shop", price: 3200, accent: "sky", concept: "The last candle: cream wax, a drip, one flame still burning."},
  {key: "title_paragon", name: "Eternalflame", tier: "legendary", source: "shop", price: 3200, accent: "coral", concept: "A flame resting on a gold infinity loop. It never goes out."},
  {key: "title_titanheart", name: "Titanheart", tier: "legendary", source: "shop", price: 3200, accent: "coral", concept: "A red heart in armour, a riveted steel band across it."},
  {key: "title_voidmonarch", name: "Void Monarch", tier: "legendary", source: "shop", price: 3200, accent: "sky", concept: "A gold crown hovering over a black void ring."},
  {key: "title_zenith", name: "Apocalypse", tier: "legendary", source: "shop", price: 3200, accent: "pink", concept: "A cartoon mushroom cloud: a fiery cap, a ring of smoke and a smoky base. The end of the world, as a title."},

  /* ── MYTHIC ── */
  {key: "streak_sovereign_overlord", name: "The Sovereign Overlord", tier: "mythic", source: "streak", days: 1000, accent: "lime", concept: "The grand crown: five points, rubies and sapphires, an ermine band and a laurel. 1,000 days."},
  {key: "hours_eternitys_edge", name: "Eternity’s Edge", tier: "mythic", source: "hours", hours: 1000, accent: "sky", concept: "A sky-blue infinity loop with a steel sword cut straight through it."},
  {key: "title_anomaly", name: "Anomaly", tier: "mythic", source: "box", box: "Phase", accent: "pink", concept: "A pink cube glitching out of place, a slice shifted sideways."},
  {key: "title_anti_hero", name: "Anti-Hero", tier: "mythic", source: "box", box: "Phase", accent: "coral", concept: "A red domino mask with its bandana tails flying."},
  {key: "title_cataclysm", name: "Cataclysm", tier: "mythic", source: "box", box: "Phase", accent: "lime", concept: "The blast itself: a twelve-point orange burst with a white-hot core."},
  {key: "title_enforcer", name: "Enforcer", tier: "mythic", source: "box", box: "Phase", accent: "sky", concept: "A sky badge-shield with a gold star and two rank chevrons."},
  {key: "title_executioner", name: "Executioner", tier: "mythic", source: "box", box: "Phase", accent: "coral", concept: "The executioner’s axe: a broad steel head on a wooden haft."},
  {key: "title_god_complex", name: "God-Complex", tier: "mythic", source: "box", box: "Phase", accent: "sun", concept: "The all-seeing eye in a gold pyramid, wearing its own halo."},
];
