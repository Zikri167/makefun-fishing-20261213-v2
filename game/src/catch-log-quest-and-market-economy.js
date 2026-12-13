// Moonharrow Bay — the night-market economy: fluctuating prices, catch log,
// harbor quest contracts, the collection aquarium and the tackle shop.
// Prices breathe with the weather and with how much of a species you land.

import { SPECIES_CATALOG, LEGENDARY_BOSSES, speciesById } from './species-catalog-and-legendary-bosses.js';
import { clamp } from './seeded-rng-and-weather-engine.js';

export const SHOP_UPGRADES = [
  { id: 'rod', name: 'Harrowglass Rod', icon: '🎣', blurb: '+reel power, heavier fish', baseCost: 60, maxLevel: 5 },
  { id: 'line', name: 'Moonthread Line', icon: '🧵', blurb: 'wider safe tension band', baseCost: 50, maxLevel: 5 },
  { id: 'lure', name: 'Glow Lure', icon: '✨', blurb: 'rare fish bite sooner', baseCost: 45, maxLevel: 5 },
  { id: 'sonar', name: 'Sonar Array', icon: '📡', blurb: 'reveals depth + species', baseCost: 55, maxLevel: 3 },
  { id: 'boat', name: 'Lantern Skiff', icon: '⛵', blurb: 'unlocks far spots, +quota time', baseCost: 80, maxLevel: 3 },
];

export const BAIT_RECIPES = [
  { id: 'crumb', name: 'Harbor Crumb', quality: 0, cost: 0, icon: '🍞' },
  { id: 'ember-mash', name: 'Ember Mash', quality: 0.35, cost: 12, icon: '🔥' },
  { id: 'moon-jelly', name: 'Moon Jelly', quality: 0.7, cost: 28, icon: '🌙' },
  { id: 'leviathan-lure', name: 'Leviathan Perfume', quality: 1.15, cost: 60, icon: '🐋' },
];

export class NightMarketEconomy {
  constructor(rng) {
    this.rng = rng;
    this.coins = 35;
    this.priceMultiplier = new Map();
    this.priceTrend = new Map();
    for (const species of [...SPECIES_CATALOG, ...LEGENDARY_BOSSES]) {
      this.priceMultiplier.set(species.id, rng.range(0.82, 1.3));
      this.priceTrend.set(species.id, rng.range(-0.08, 0.12));
    }
    this.catchLog = [];        // {speciesId, kg, value, combo, perfect}
    this.collection = new Map(); // speciesId -> best kg (the aquarium)
    this.upgradeLevels = { rod: 0, line: 0, lure: 0, sonar: 0, boat: 0 };
    this.baitStock = { crumb: 99, 'ember-mash': 2, 'moon-jelly': 1, 'leviathan-lure': 0 };
    this.activeBaitId = 'ember-mash';
    this.quests = this.rollQuestContracts();
    this.totalEarned = 0;
    this.bestCatch = null;
  }

  rollQuestContracts() {
    const pool = [
      { id: 'q-heavy', giver: 'Widow Marrow', text: 'Land any fish over 12 kg', target: 12, progress: 0, reward: 90, kind: 'heavy' },
      { id: 'q-abyss', giver: 'Cartographer Ilex', text: 'Catch 2 fish from the Moonless Abyss', target: 2, progress: 0, reward: 120, kind: 'abyss' },
      { id: 'q-combo', giver: 'The Lantern Twins', text: 'Reach a ×5 perfect-hook combo', target: 5, progress: 0, reward: 75, kind: 'combo' },
      { id: 'q-rare', giver: 'Chef Brine', text: 'Bring me a RARE or better fish', target: 1, progress: 0, reward: 65, kind: 'rare' },
      { id: 'q-sprat', giver: 'Old Tam', text: 'Six Cinder Sprats for the chowder', target: 6, progress: 0, reward: 40, kind: 'sprat' },
    ];
    return pool.slice(0, 3).map((q) => ({ ...q, done: false, claimed: false }));
  }

  priceFor(species, kg) {
    const mult = this.priceMultiplier.get(species.id) || 1;
    const sizeBonus = 1 + clamp((kg - species.minKg) / Math.max(1, species.maxKg - species.minKg), 0, 1) * 0.9;
    return Math.max(1, Math.round(species.basePrice * mult * sizeBonus));
  }
  trendArrow(speciesId) {
    const trend = this.priceTrend.get(speciesId) || 0;
    return trend > 0.03 ? '▲' : trend < -0.03 ? '▼' : '▬';
  }
  trendPercent(speciesId) {
    const trend = this.priceTrend.get(speciesId) || 0;
    return `${trend >= 0 ? '+' : ''}${Math.round(trend * 100)}%`;
  }

  // Market ticks: weather drift + mean reversion + a little seeded noise.
  tickMarket(weatherDrift) {
    for (const [id, mult] of this.priceMultiplier) {
      const trend = clamp((this.priceTrend.get(id) || 0) * 0.72 + this.rng.range(-0.07, 0.07) + weatherDrift * 0.35, -0.22, 0.26);
      this.priceTrend.set(id, trend);
      this.priceMultiplier.set(id, clamp(mult * (1 + trend * 0.4) + (1.02 - mult) * 0.05, 0.55, 1.9));
    }
  }

  recordCatch(species, kg, combo, perfect) {
    const value = this.priceFor(species, kg);
    const entry = { speciesId: species.id, kg, value, combo, perfect };
    this.catchLog.unshift(entry);
    this.coins += value;
    this.totalEarned += value;
    const previousBest = this.collection.get(species.id) || 0;
    if (kg > previousBest) this.collection.set(species.id, kg);
    if (!this.bestCatch || value > this.bestCatch.value) this.bestCatch = entry;
    // Flooding the market with one species pushes its price down.
    this.priceMultiplier.set(species.id, clamp((this.priceMultiplier.get(species.id) || 1) * 0.94, 0.55, 1.9));
    this.advanceQuests(species, kg, combo);
    return entry;
  }

  advanceQuests(species, kg, combo) {
    for (const quest of this.quests) {
      if (quest.done) continue;
      if (quest.kind === 'heavy') quest.progress = Math.max(quest.progress, Math.floor(kg));
      if (quest.kind === 'abyss' && species.zone === 'abyss') quest.progress += 1;
      if (quest.kind === 'combo') quest.progress = Math.max(quest.progress, combo);
      if (quest.kind === 'rare' && ['rare', 'epic', 'legendary'].includes(species.rarity)) quest.progress += 1;
      if (quest.kind === 'sprat' && species.id === 'cinder-sprat') quest.progress += 1;
      if (quest.progress >= quest.target) quest.done = true;
    }
  }
  claimFinishedQuests() {
    let paid = 0;
    for (const quest of this.quests) {
      if (quest.done && !quest.claimed) { quest.claimed = true; this.coins += quest.reward; this.totalEarned += quest.reward; paid += quest.reward; }
    }
    return paid;
  }

  upgradeCost(upgradeId) {
    const upgrade = SHOP_UPGRADES.find((u) => u.id === upgradeId);
    const level = this.upgradeLevels[upgradeId];
    if (level >= upgrade.maxLevel) return null;
    return Math.round(upgrade.baseCost * Math.pow(1.65, level));
  }
  buyUpgrade(upgradeId) {
    const cost = this.upgradeCost(upgradeId);
    if (cost === null || this.coins < cost) return false;
    this.coins -= cost;
    this.upgradeLevels[upgradeId] += 1;
    return true;
  }
  craftBait(recipeId) {
    const recipe = BAIT_RECIPES.find((r) => r.id === recipeId);
    if (!recipe || this.coins < recipe.cost) return false;
    this.coins -= recipe.cost;
    this.baitStock[recipeId] += 1;
    this.activeBaitId = recipeId;
    return true;
  }
  activeBait() { return BAIT_RECIPES.find((r) => r.id === this.activeBaitId) || BAIT_RECIPES[0]; }
  consumeActiveBait() {
    if (this.activeBaitId === 'crumb') return;
    this.baitStock[this.activeBaitId] = Math.max(0, this.baitStock[this.activeBaitId] - 1);
    if (this.baitStock[this.activeBaitId] <= 0) this.activeBaitId = 'crumb';
  }
  dayWorth() { return this.catchLog.reduce((sum, e) => sum + e.value, 0); }
  speciesName(id) { return speciesById(id).name; }
}
