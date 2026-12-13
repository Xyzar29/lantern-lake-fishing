'use strict';
/* species.js — the lake's cast of characters and everything priced in coins.
   Pure data plus the odds math: which fish can bite depends on the depth
   zone the bobber landed in, the bait on the hook, the spot you stand at
   and the hour of the day. No DOM in here, so the odds can be unit-tested
   under Node as well as in the browser. */
window.LL = window.LL || {};

/* Zones run left (near the dock) to right (far water). Cast power picks one. */
LL.ZONES = [
  { id: 'shallows', name: 'Reed Shallows', x0: 0.30, x1: 0.52 },
  { id: 'mid', name: 'Open Water', x0: 0.52, x1: 0.76 },
  { id: 'deep', name: 'Deep Drop-off', x0: 0.76, x1: 1.02 },
];

/* Three places to stand. Each tilts the odds toward its own water. */
LL.SPOTS = [
  { id: 'cove', name: 'Lantern Cove', dockX: 150, bias: { shallows: 1.5, mid: 1.0, deep: 0.7 },
    blurb: 'Warm shallows by the reeds. Carp and bluegill drift here.' },
  { id: 'point', name: 'Pine Point', dockX: 205, bias: { shallows: 0.9, mid: 1.35, deep: 1.0 },
    blurb: 'A pine-shaded point. Trout cruise the open water.' },
  { id: 'drop', name: 'The Drop', dockX: 258, bias: { shallows: 0.6, mid: 1.0, deep: 1.6 },
    blurb: 'The dock ends over deep water. Heavy things live below.' },
];

/* One cast moves the clock one step. Night is lantern light and moonfish. */
LL.TIMES = [
  { id: 'dawn', name: 'Dawn', sky: ['#2b4a73', '#e88a5f', '#ffd9a0'], sunY: 0.86, dark: 0.25 },
  { id: 'morning', name: 'Morning', sky: ['#3f7fb8', '#9fd0e8', '#eaf6ff'], sunY: 0.45, dark: 0 },
  { id: 'noon', name: 'Midday', sky: ['#2f7fc4', '#a8dcf2', '#ffffff'], sunY: 0.18, dark: 0 },
  { id: 'afternoon', name: 'Afternoon', sky: ['#3a6ea8', '#c9d9b8', '#ffe9b8'], sunY: 0.42, dark: 0.05 },
  { id: 'dusk', name: 'Dusk', sky: ['#27356b', '#e2603f', '#ffb35c'], sunY: 0.88, dark: 0.35 },
  { id: 'night', name: 'Lantern Night', sky: ['#0b1836', '#1d3358', '#3c5a7d'], sunY: 1.2, dark: 0.8 },
];

LL.BAITS = [
  { id: 'worm', name: 'Worm', key: '1', blurb: 'Honest and wriggly. Everything notices a worm.' },
  { id: 'spinner', name: 'Spinner', key: '2', blurb: 'Flash and vibration. Predators cannot resist.' },
  { id: 'glowjig', name: 'Glow Jig', key: '3', blurb: 'Glows in deep and dark water. Odd fish love it.' },
  { id: 'bread', name: 'Bread Crust', key: '4', blurb: 'Floats soft on top. Gentle mouths only.' },
];

/* fight styles: how the fish surges while you reel.
   dart  = quick short lunges      run   = long heavy pulls
   jump  = leaps, tension spikes   sulk  = sits deep, steady drag
   dash  = side-to-side zigzag     glow  = slow circles, then a rush   */
LL.SPECIES = [
  { id: 'bluegill', name: 'Bluegill', stars: 1, kg: [0.08, 0.45], cmPerKg: 42, coins: 14,
    zones: ['shallows'], times: ['dawn', 'morning', 'noon', 'afternoon'], baits: ['worm', 'bread'],
    fight: 'dart', stamina: 0.35, body: '#3f7fae', belly: '#f2c14e', fin: '#2c5d84', pattern: 'gill' },
  { id: 'perch', name: 'Striped Perch', stars: 1, kg: [0.15, 0.9], cmPerKg: 38, coins: 22,
    zones: ['shallows', 'mid'], times: ['dawn', 'morning', 'afternoon', 'dusk'], baits: ['worm', 'spinner'],
    fight: 'dart', stamina: 0.45, body: '#7fae4c', belly: '#f6e7b8', fin: '#e07840', pattern: 'stripes' },
  { id: 'carp', name: 'Mirror Carp', stars: 2, kg: [0.6, 3.4], cmPerKg: 30, coins: 34,
    zones: ['shallows', 'mid'], times: ['morning', 'noon', 'afternoon'], baits: ['bread', 'worm'],
    fight: 'sulk', stamina: 0.8, body: '#c98a3d', belly: '#f4dcb0', fin: '#a86a28', pattern: 'scales' },
  { id: 'bass', name: 'Largemouth Bass', stars: 2, kg: [0.4, 2.6], cmPerKg: 34, coins: 46,
    zones: ['shallows', 'mid'], times: ['dawn', 'dusk', 'morning'], baits: ['spinner', 'worm'],
    fight: 'jump', stamina: 0.75, body: '#4c7a3f', belly: '#eef0d0', fin: '#39592f', pattern: 'lateral' },
  { id: 'trout', name: 'Rainbow Trout', stars: 3, kg: [0.35, 2.8], cmPerKg: 36, coins: 68,
    zones: ['mid'], times: ['dawn', 'morning', 'dusk'], baits: ['spinner', 'worm'],
    fight: 'jump', stamina: 0.85, body: '#7d9bb3', belly: '#f6d9d4', fin: '#5d7d94', pattern: 'spots', stripe: '#e2708a' },
  { id: 'pike', name: 'Northern Pike', stars: 3, kg: [0.8, 4.6], cmPerKg: 26, coins: 84,
    zones: ['mid', 'deep'], times: ['morning', 'afternoon', 'dusk'], baits: ['spinner'],
    fight: 'dash', stamina: 0.95, body: '#5d7a44', belly: '#e8e4c4', fin: '#47602f', pattern: 'beans', long: true },
  { id: 'catfish', name: 'Whisker Catfish', stars: 3, kg: [1.2, 6.5], cmPerKg: 24, coins: 78,
    zones: ['deep', 'mid'], times: ['dusk', 'night', 'dawn'], baits: ['worm', 'bread'],
    fight: 'run', stamina: 1.25, body: '#4a5a6e', belly: '#cfd6da', fin: '#37465a', pattern: 'whiskers' },
  { id: 'eel', name: 'Silver Eel', stars: 3, kg: [0.3, 1.6], cmPerKg: 55, coins: 72,
    zones: ['deep'], times: ['night', 'dusk'], baits: ['worm', 'glowjig'],
    fight: 'dash', stamina: 0.7, body: '#8fa3ad', belly: '#e6ecec', fin: '#6d828c', pattern: 'eel', long: true },
  { id: 'moonfish', name: 'Moonfish', stars: 4, kg: [0.25, 1.1], cmPerKg: 40, coins: 150,
    zones: ['mid', 'deep'], times: ['night'], baits: ['glowjig'],
    fight: 'glow', stamina: 0.65, body: '#b9d6e8', belly: '#ffffff', fin: '#8fb8d4', pattern: 'moon', glow: '#bfe8ff' },
  { id: 'sturgeon', name: 'Old Sturgeon', stars: 4, kg: [3.0, 11.0], cmPerKg: 18, coins: 190,
    zones: ['deep'], times: ['dawn', 'dusk', 'night'], baits: ['worm', 'glowjig'],
    fight: 'run', stamina: 1.6, body: '#6e7a72', belly: '#d8dcd2', fin: '#525e56', pattern: 'plates', long: true },
  { id: 'koi', name: 'Golden Koi', stars: 5, kg: [0.5, 2.2], cmPerKg: 34, coins: 420,
    zones: ['shallows'], times: ['dawn', 'dusk'], baits: ['bread'],
    fight: 'glow', stamina: 0.9, body: '#f2a81d', belly: '#ffe9a8', fin: '#d98a10', pattern: 'koi', glow: '#ffd76a' },
  { id: 'lanternfish', name: 'Lanternfish', stars: 5, kg: [0.2, 0.8], cmPerKg: 44, coins: 360,
    zones: ['deep'], times: ['night'], baits: ['glowjig'],
    fight: 'glow', stamina: 0.55, body: '#2c3e5e', belly: '#9fd8e8', fin: '#1d2c46', pattern: 'lantern', glow: '#ffe28a' },
];

LL.speciesById = function speciesById(id) {
  return LL.SPECIES.find((s) => s.id === id) || LL.SPECIES[0];
};

/* Odds that each species is the one nibbling, given the current setup.
   Zone is a hard gate; bait, hour and spot are strong tilts, so reading
   the water genuinely changes what you catch. */
LL.biteTable = function biteTable({ zone, bait, time, spot, lantern }) {
  const rows = [];
  for (const sp of LL.SPECIES) {
    if (!sp.zones.includes(zone)) continue;
    let weight = 10 / (sp.stars * sp.stars);
    weight *= sp.baits.includes(bait) ? 3.2 : 0.35;
    weight *= sp.times.includes(time) ? 2.6 : 0.3;
    if (spot && spot.bias[zone]) weight *= spot.bias[zone];
    if (lantern && time === 'night' && sp.glow) weight *= 2.4;
    rows.push({ species: sp, weight });
  }
  return rows;
};

/* Roll one hooked fish: species from the table, size skewed small with a
   long tail, coins scaled by size and rarity. */
LL.rollFish = function rollFish(rng, setup) {
  const table = LL.biteTable(setup);
  const sp = rng.weighted(table).species;
  const t = Math.pow(rng.next(), 1.6); // most fish modest, a few are monsters
  const kg = sp.kg[0] + t * (sp.kg[1] - sp.kg[0]);
  const cm = Math.round(kg * sp.cmPerKg + rng.range(-2, 2));
  const coins = Math.max(4, Math.round(sp.coins * (0.55 + kg / sp.kg[1])));
  return { species: sp, kg: Math.round(kg * 100) / 100, cm, coins };
};

/* Shop: three gear lines, three tiers each. Effects are read by game.js. */
LL.GEAR = [
  { id: 'rod', name: 'Rod', icon: 'rod', tiers: [
    { name: 'Willow Rod', price: 0, cast: 1.0, blurb: 'Bends like a green branch.' },
    { name: 'Split-Cane Rod', price: 180, cast: 1.22, blurb: 'Casts farther, lands softer.' },
    { name: 'Carbon Lantern Rod', price: 520, cast: 1.45, blurb: 'Feather-light. Reaches the drop-off easily.' },
  ] },
  { id: 'line', name: 'Line', icon: 'line', tiers: [
    { name: 'Hemp Line', price: 0, tensionCap: 1.0, blurb: 'Honest string. Snaps if you bully it.' },
    { name: 'Braided Line', price: 150, tensionCap: 1.3, blurb: 'Forgives a heavy hand.' },
    { name: 'Moonwire Line', price: 460, tensionCap: 1.65, blurb: 'Nearly unbreakable, sings when taut.' },
  ] },
  { id: 'lantern', name: 'Lantern', icon: 'lantern', tiers: [
    { name: 'Candle Jar', price: 0, nightBonus: 1.0, blurb: 'A brave little flame.' },
    { name: 'Oil Lantern', price: 140, nightBonus: 1.5, blurb: 'Glow-fish gather in its light.' },
    { name: 'Star Lantern', price: 430, nightBonus: 2.2, blurb: 'The lake thinks it is a small moon.' },
  ] },
];

/* Small goals that pay out once and teach the systems as you chase them. */
LL.QUESTS = [
  { id: 'first-five', name: 'First Five', desc: 'Catch 5 fish', reward: 60,
    test: (s) => s.catches >= 5 },
  { id: 'big-trout', name: 'Trout Season', desc: 'Catch a trout of 2 kg or more', reward: 160,
    test: (s, fish) => !!fish && fish.species.id === 'trout' && fish.kg >= 2 },
  { id: 'night-owl', name: 'Night Owl', desc: 'Catch 3 fish after dark', reward: 140,
    test: (s) => s.nightCatches >= 3 },
  { id: 'collector', name: 'Lake Naturalist', desc: 'Log 8 different species', reward: 220,
    test: (s) => Object.keys(s.log).length >= 8 },
  { id: 'heavy', name: 'Heavy Water', desc: 'Land a fish of 5 kg or more', reward: 260,
    test: (s, fish) => !!fish && fish.kg >= 5 },
  { id: 'golden', name: 'Golden Hour', desc: 'Catch the Golden Koi', reward: 500,
    test: (s, fish) => !!fish && fish.species.id === 'koi' },
];

LL.DAY_GOAL_COINS = 900; // earn this before the lantern burns out to win the day
