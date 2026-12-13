// Moonharrow Bay — the species catalog: fourteen original fish across four depth
// zones, plus two named legendary bosses that only surface for a perfect night.
// Every entry carries its own palette, silhouette traits and market appetite, so
// the fish painter, the sonar chart and the price board all read one source.

export const DEPTH_ZONES = [
  { id: 'shallows', name: 'LANTERN SHALLOWS', depthLabel: '0–10 m', top: 0.0, bottom: 0.26, tint: '#1d7f8c' },
  { id: 'midwater', name: 'KELP MIDWATER', depthLabel: '10–30 m', top: 0.26, bottom: 0.52, tint: '#155e7d' },
  { id: 'deep', name: 'WRECK DEEP', depthLabel: '30–70 m', top: 0.52, bottom: 0.78, tint: '#0d3d63' },
  { id: 'abyss', name: 'MOONLESS ABYSS', depthLabel: '70–120 m', top: 0.78, bottom: 1.0, tint: '#071f42' },
];

export const RARITY_TIERS = {
  common: { label: 'COMMON', color: '#b8e6ff', stars: 1 },
  uncommon: { label: 'UNCOMMON', color: '#7dffb0', stars: 2 },
  rare: { label: 'RARE', color: '#6bc5ff', stars: 3 },
  epic: { label: 'EPIC', color: '#d98cff', stars: 4 },
  legendary: { label: 'LEGENDARY', color: '#ffd24d', stars: 5 },
};

// body: [back, flank, belly] gradient stops. traits drive fins, glow, teeth, crown.
export const SPECIES_CATALOG = [
  { id: 'cinder-sprat', name: 'Cinder Sprat', zone: 'shallows', rarity: 'common', minKg: 0.2, maxKg: 0.9, basePrice: 4, fight: 0.25, body: ['#ff8a4d', '#ffb36b', '#ffe3b3'], fin: '#ff6b35', glow: '#ffd24d', traits: { stripes: 3 } },
  { id: 'lantern-mullet', name: 'Lantern Mullet', zone: 'shallows', rarity: 'common', minKg: 0.6, maxKg: 2.4, basePrice: 7, fight: 0.35, body: ['#2e8f86', '#57c4a8', '#d8ffe9'], fin: '#ffd98a', glow: '#ffe9a3', traits: { lantern: true, spots: 8 } },
  { id: 'paper-koi', name: 'Paper Koi', zone: 'shallows', rarity: 'uncommon', minKg: 1.2, maxKg: 4.5, basePrice: 14, fight: 0.45, body: ['#f4f0e6', '#ffffff', '#ffe9ec'], fin: '#ff7d9c', glow: '#ffb3c7', traits: { patches: 5, whiskers: true } },
  { id: 'kelp-dancer', name: 'Kelp Dancer', zone: 'midwater', rarity: 'uncommon', minKg: 1.8, maxKg: 6.0, basePrice: 18, fight: 0.55, body: ['#1f7a4d', '#3fae6a', '#c9ffd9'], fin: '#8affc1', glow: '#5cff9d', traits: { ribbonFins: true, stripes: 5 } },
  { id: 'copper-jack', name: 'Copper Jack', zone: 'midwater', rarity: 'uncommon', minKg: 2.5, maxKg: 8.0, basePrice: 22, fight: 0.65, body: ['#8a4b1f', '#c97b3f', '#ffd9a8'], fin: '#ffb36b', glow: '#ffcf87', traits: { stripes: 4, forkTail: true } },
  { id: 'violet-ray', name: 'Violet Veil Ray', zone: 'midwater', rarity: 'rare', minKg: 4.0, maxKg: 12.0, basePrice: 38, fight: 0.7, body: ['#4b2a8f', '#7a4fd0', '#d9c2ff'], fin: '#b98cff', glow: '#cfa6ff', traits: { rayWings: true, spots: 14 } },
  { id: 'wreck-grouper', name: 'Wreck Grouper', zone: 'deep', rarity: 'rare', minKg: 6.0, maxKg: 18.0, basePrice: 46, fight: 0.85, body: ['#5a3d2b', '#8a6544', '#e8d3ae'], fin: '#c99a5c', glow: '#ffd98a', traits: { patches: 7, bigMouth: true } },
  { id: 'glass-eel', name: 'Glass Eel', zone: 'deep', rarity: 'rare', minKg: 1.5, maxKg: 5.0, basePrice: 42, fight: 0.8, body: ['#9fd8e8', '#c9f2ff', '#ffffff'], fin: '#7fd4ff', glow: '#aef4ff', traits: { eelBody: true, glowSpots: 16 } },
  { id: 'ember-shark', name: 'Ember Shark', zone: 'deep', rarity: 'epic', minKg: 14.0, maxKg: 38.0, basePrice: 85, fight: 1.15, body: ['#3a3f52', '#5c6478', '#cfd6e8'], fin: '#ff7a4d', glow: '#ff9a5c', traits: { teeth: true, dorsalFin: true, stripes: 3 } },
  { id: 'abyss-angler', name: 'Abyss Angler', zone: 'abyss', rarity: 'epic', minKg: 5.0, maxKg: 16.0, basePrice: 95, fight: 1.05, body: ['#1c1440', '#33236e', '#6b4fae'], fin: '#4de8ff', glow: '#4de8ff', traits: { lantern: true, teeth: true, glowSpots: 12 } },
  { id: 'starfall-tuna', name: 'Starfall Tuna', zone: 'abyss', rarity: 'epic', minKg: 18.0, maxKg: 46.0, basePrice: 120, fight: 1.3, body: ['#123a6e', '#1f6fb8', '#bfe9ff'], fin: '#ffd24d', glow: '#ffe98a', traits: { forkTail: true, glowSpots: 20, stripes: 2 } },
  { id: 'crystal-whale', name: 'Crystal Calf', zone: 'abyss', rarity: 'epic', minKg: 30.0, maxKg: 70.0, basePrice: 160, fight: 1.45, body: ['#7fd4e8', '#b8f0ff', '#ffffff'], fin: '#ffffff', glow: '#aef4ff', traits: { crystalSpines: true, rayWings: true } },
];

export const LEGENDARY_BOSSES = [
  {
    id: 'vesskar', name: 'VESSKAR, THE MOON-EATER', shortName: 'Vesskar', zone: 'abyss', rarity: 'legendary',
    minKg: 68.0, maxKg: 96.0, basePrice: 420, fight: 1.9,
    body: ['#0d2b4d', '#17507e', '#7fd4c9'], fin: '#37e0c8', glow: '#5cffd9',
    traits: { teeth: true, crownFin: true, glowSpots: 26, whiskers: true, dorsalFin: true },
    epithet: 'It swallowed the harbor moon in 1897. The lanterns still burn for its return.',
  },
  {
    id: 'aurorath', name: 'AURORATH, THE FROST CROWN', shortName: 'Aurorath', zone: 'abyss', rarity: 'legendary',
    minKg: 54.0, maxKg: 82.0, basePrice: 380, fight: 1.75,
    body: ['#274b8f', '#4d8fd0', '#e8fbff'], fin: '#8affd1', glow: '#6bffb8',
    traits: { crystalSpines: true, crownFin: true, glowSpots: 22, rayWings: true },
    epithet: 'Born under the first aurora, crowned in ice that never melts.',
  },
];

export function speciesById(id) {
  return SPECIES_CATALOG.find((s) => s.id === id) || LEGENDARY_BOSSES.find((s) => s.id === id) || SPECIES_CATALOG[0];
}
export function zoneById(id) { return DEPTH_ZONES.find((z) => z.id === id) || DEPTH_ZONES[0]; }

// Weighted draw for a lure resting in a zone: weather wakes one zone, crafted bait
// and spot bonuses tilt the table, and a long combo invites the bosses up.
export function drawSpeciesForLure(rng, zoneId, options = {}) {
  const { weatherWakesZone = null, baitQuality = 0, combo = 0, spotId = 'storm-reef' } = options;
  const entries = [];
  for (const species of SPECIES_CATALOG) {
    let weight = species.zone === zoneId ? 10 : 1.2;
    if (species.zone === weatherWakesZone) weight *= 1.9;
    if (species.rarity === 'epic') weight *= 0.32 + baitQuality * 0.5;
    if (species.rarity === 'rare') weight *= 0.7 + baitQuality * 0.4;
    entries.push({ value: species, weight });
  }
  const boss = spotId === 'aurora-ice' ? LEGENDARY_BOSSES[1] : LEGENDARY_BOSSES[0];
  const bossWeight = (zoneId === 'abyss' ? 0.16 : 0.02) * (1 + combo * 0.55 + baitQuality * 1.6);
  entries.push({ value: boss, weight: bossWeight });
  return rng.weightedPick(entries);
}

export function rollCatchWeightKg(rng, species, rodPower = 0) {
  const t = Math.pow(rng.nextFloat(), 1.35 - Math.min(0.35, rodPower * 0.08));
  return species.minKg + (species.maxKg - species.minKg) * t;
}
export function isLegendary(species) { return species.rarity === 'legendary'; }
