// Moonharrow Bay — the game state machine and input: aim, charge, cast with
// wind drift, sink the lure through depth zones, read the bite, strike for a
// perfect-hook combo, fight multi-phase bosses with surge dodges, then sell
// into the night market. Keyboard + mouse, pause, mute, seeded and offline.

import { SeededBayRandom, WeatherAndWindEngine, clamp, lerp, formatCoins, formatWeight } from './seeded-rng-and-weather-engine.js';
import { drawSpeciesForLure, rollCatchWeightKg, speciesById, RARITY_TIERS, isLegendary } from './species-catalog-and-legendary-bosses.js';
import { NightMarketEconomy } from './catch-log-quest-and-market-economy.js';
import { SynthSoundboard } from './synth-soundboard-and-sea-ambience.js';
import { drawFish, fishMouthPoint } from './bioluminescent-fish-painter.js';
import {
  VIEW_W, VIEW_H, paintStormDuskScene, paintAuroraIceScene, paintLanternBoatAndAngler,
  paintFishingLine, paintGlowLure, paintSprayBurst, paintPanel, paintChip, outlinedText, roundRectPath,
} from './storm-sea-and-aurora-scene-painter.js';
import { paintHarborNightMarket } from './harbor-night-market-painter.js';
import { paintSonarDepthChart, paintSpotMapPanel, FISHING_SPOTS, spotById } from './sonar-depth-chart-and-spot-map.js';
import {
  CastAccuracyRing, PerfectHookCombo, MultiPhaseFightDirector, lureDepthZoneId, fishCuriosityStep,
} from './cast-accuracy-and-hook-combo-director.js';
import {
  paintTopQuotaBar, paintControlsStrip, paintTensionMeter, paintCastPowerAndRing,
  paintSurgeDodgePrompt, paintFishNamePlate, paintCatchCard, paintNightMarketBoards,
  paintBaitCraftingStrip, paintDaySummaryPanel, paintTitleOverlay,
} from './hud-tension-combo-and-contracts.js';

const BOAT_X = 238;
const WATER_Y = 348;
const CONTROLS = {
  sea: 'SPACE / MOUSE hold-release: cast & reel   ·   W/S: lure depth   ·   ←/→: dodge surge   ·   V: sonar   B: market   A/D: sail   P: pause   M: mute',
  sonar: 'V / ESC: back to the boat   ·   A/D: sail to a new ground   ·   W/S: raise / sink the lure   ·   sonar rings reveal species + depth',
  market: 'B / ESC: back to fishing   ·   1–5: buy upgrade   ·   C: craft bait (6–9)   ·   prices drift with weather — sell into the ▲',
};

export class MoonharrowBayGame {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.seed = options.seed ?? 20261213;
    this.shot = options.shot || null;
    this.rng = new SeededBayRandom(this.seed);
    this.weather = new WeatherAndWindEngine(this.rng.fork('weather'));
    this.economy = new NightMarketEconomy(this.rng.fork('market'));
    this.sound = new SynthSoundboard();
    this.castRing = new CastAccuracyRing();
    this.hookCombo = new PerfectHookCombo();
    this.phase = 'title'; // title|aim|charging|cast-fly|waiting|bite|fight|caught|summary
    this.view = 'sea';    // sea|sonar|market
    this.spotId = 'storm-reef';
    this.clock = 0;
    this.paused = false;
    this.quota = 320;
    this.secondsLeft = 180;
    this.night = 1;
    this.mouse = { x: VIEW_W * 0.7, y: 220, down: false };
    this.reeling = false;
    this.lure = { x: 860, y: WATER_Y + 40, depthFrac: 0.55, xFrac: 0.62 };
    this.castFlight = null;
    this.biteTimer = 0;
    this.hookedSpecies = null;
    this.hookedKg = 0;
    this.fight = null;
    this.lastCatch = null;
    this.toast = '';
    this.toastSeconds = 0;
    this.craftingOpen = false;
    this.surgesDodgedTotal = 0;
    this.questsPaidTotal = 0;
    this.marketTickTimer = 9;
    this.ambientFish = this.spawnAmbientSchools();
    this.bindInput();
    if (this.shot) this.stageScreenshot(this.shot);
  }

  spawnAmbientSchools() {
    const rng = this.rng.fork('schools');
    const plan = [
      ['lantern-mullet', 0.14, 0.52, 86], ['cinder-sprat', 0.1, 0.78, 62],
      ['paper-koi', 0.2, 0.34, 96], ['kelp-dancer', 0.38, 0.66, 118],
      ['copper-jack', 0.44, 0.28, 124], ['violet-ray', 0.48, 0.84, 150],
      ['glass-eel', 0.64, 0.44, 150], ['wreck-grouper', 0.68, 0.74, 158],
      ['abyss-angler', 0.86, 0.3, 132], ['starfall-tuna', 0.82, 0.6, 172],
      ['ember-shark', 0.6, 0.88, 178], ['crystal-whale', 0.9, 0.8, 186],
    ];
    return plan.map(([speciesId, depthFrac, xFrac, length], i) => ({
      speciesId, species: speciesById(speciesId), depthFrac, xFrac, length,
      flip: i % 3 === 0, seedKey: 4000 + i * 37,
      x: 120 + xFrac * 1040, y: WATER_Y + depthFrac * 86,
      vx: (i % 3 === 0 ? -1 : 1) * rng.range(14, 34),
      wagPhase: rng.range(0, 6), spooked: 0,
      label: `${speciesById(speciesId).name} · ${Math.round(depthFrac * 120)}m`,
    }));
  }

  // ---- screenshot staging: real game state, posed through the same renderers ----
  stageScreenshot(shot) {
    this.clock = 12.34;
    const seedCatchLog = (rows) => {
      for (const [speciesId, kg, value, perfect] of rows) {
        this.economy.catchLog.push({ speciesId, kg, value, combo: perfect ? 4 : 1, perfect });
        this.economy.collection.set(speciesId, kg);
      }
      this.economy.bestCatch = this.economy.catchLog.reduce((a, b) => (b.value > a.value ? b : a));
    };
    if (shot === 'fight') {
      this.spotId = 'storm-reef';
      this.weather.forceWeather('squall');
      this.economy.coins = 486;
      seedCatchLog([
        ['starfall-tuna', 31.4, 168, true], ['ember-shark', 24.8, 121, false],
        ['violet-ray', 9.6, 54, true], ['copper-jack', 6.2, 31, false],
        ['lantern-mullet', 2.1, 12, false], ['paper-koi', 3.8, 24, true],
      ]);
      this.hookCombo.combo = 7;
      this.hookCombo.bestCombo = 7;
      this.secondsLeft = 94;
      this.hookedSpecies = speciesById('vesskar');
      this.hookedKg = 84.2;
      this.fight = new MultiPhaseFightDirector(this.hookedSpecies, this.hookedKg, { rod: 2, line: 2 });
      this.fight.stamina = 0.46;
      this.fight.tension = 0.63;
      this.fight.distance = 0.58;
      this.fight.lineIntegrity = 0.82;
      this.fight.surgeActive = true;
      this.fight.surgeDirection = 1;
      this.fight.surgeSecondsLeft = 0.9;
      this.phase = 'fight';
    } else if (shot === 'sonar') {
      this.spotId = 'storm-reef';
      this.weather.forceWeather('moonmist');
      this.economy.coins = 342;
      this.economy.upgradeLevels.sonar = 2;
      seedCatchLog([['glass-eel', 3.9, 58, true], ['kelp-dancer', 4.4, 27, false], ['lantern-mullet', 1.8, 11, false]]);
      this.hookCombo.combo = 3;
      this.secondsLeft = 121;
      this.lure.depthFrac = 0.68;
      this.lure.xFrac = 0.58;
      this.phase = 'waiting';
      this.view = 'sonar';
    } else if (shot === 'market') {
      this.spotId = 'lantern-harbor';
      this.weather.forceWeather('lantern-calm');
      this.economy.coins = 486;
      this.economy.upgradeLevels = { rod: 2, line: 2, lure: 1, sonar: 2, boat: 1 };
      seedCatchLog([
        ['starfall-tuna', 31.4, 168, true], ['abyss-angler', 11.2, 132, true],
        ['ember-shark', 24.8, 121, false], ['glass-eel', 3.9, 58, true],
        ['violet-ray', 9.6, 54, false], ['wreck-grouper', 13.5, 71, false],
        ['copper-jack', 6.2, 31, false], ['paper-koi', 3.8, 24, true],
        ['lantern-mullet', 2.1, 12, false],
      ]);
      this.economy.quests[0].progress = 12; this.economy.quests[0].done = true;
      this.economy.quests[1].progress = 1;
      this.economy.quests[2].progress = 4;
      this.hookCombo.combo = 4;
      this.secondsLeft = 68;
      this.phase = 'aim';
      this.view = 'market';
      this.craftingOpen = false;
    } else if (shot === 'aurora') {
      this.spotId = 'aurora-ice';
      this.weather.forceWeather('aurora-frost');
      this.economy.coins = 812;
      seedCatchLog([
        ['aurorath', 71.6, 512, true], ['crystal-whale', 52.3, 214, true],
        ['starfall-tuna', 38.9, 196, false], ['abyss-angler', 14.7, 158, true],
        ['ember-shark', 29.4, 140, false], ['glass-eel', 4.6, 66, false],
        ['violet-ray', 10.8, 61, true], ['copper-jack', 7.1, 35, false],
      ]);
      this.hookCombo.combo = 9;
      this.hookCombo.bestCombo = 9;
      this.hookCombo.perfectHooks = 8;
      this.hookCombo.totalHooks = 10;
      this.surgesDodgedTotal = 11;
      this.questsPaidTotal = 3;
      this.secondsLeft = 0;
      this.hookedSpecies = speciesById('aurorath');
      this.hookedKg = 71.6;
      this.phase = 'summary';
    }
  }

  // ---- input ----
  bindInput() {
    const toGameCoords = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) / rect.width * VIEW_W,
        y: (event.clientY - rect.top) / rect.height * VIEW_H,
      };
    };
    this.canvas.addEventListener('pointermove', (event) => { Object.assign(this.mouse, toGameCoords(event)); });
    this.canvas.addEventListener('pointerdown', (event) => {
      Object.assign(this.mouse, toGameCoords(event));
      this.mouse.down = true;
      this.pressAction();
    });
    window.addEventListener('pointerup', () => { this.mouse.down = false; this.releaseAction(); });
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      const key = event.key.toLowerCase();
      if (key === ' ' || key === 'arrowup' || key === 'arrowdown' || key === 'tab') event.preventDefault();
      this.handleKey(key, event);
    });
    window.addEventListener('keyup', (event) => {
      if (event.key === ' ') this.releaseAction();
    });
  }

  handleKey(key) {
    this.sound.ensureContext();
    if (key === 'm') { this.sound.toggleMute(); return; }
    if (key === 'p') { this.paused = !this.paused; return; }
    if (key === 'v' || key === 'tab') { this.view = this.view === 'sonar' ? 'sea' : 'sonar'; this.sound.sonarPing(this.lure.depthFrac); return; }
    if (key === 'b' || key === 'l') { this.view = this.view === 'market' ? 'sea' : 'market'; this.sound.coinClink(); return; }
    if (key === 'escape') { this.view = 'sea'; this.craftingOpen = false; return; }
    if (key === 'a' || key === 'd') { this.sailToSpot(key === 'd' ? 1 : -1); return; }
    if (key === 'arrowleft') { this.tryDodge(-1); return; }
    if (key === 'arrowright') { this.tryDodge(1); return; }
    if (key === 'w' || key === 'arrowup') { this.adjustLureDepth(-0.09); return; }
    if (key === 's' || key === 'arrowdown') { this.adjustLureDepth(0.09); return; }
    if (key === 'c' && this.view === 'market') { this.craftingOpen = !this.craftingOpen; return; }
    if (this.view === 'market' && ['1', '2', '3', '4', '5'].includes(key)) {
      const upgrade = ['rod', 'line', 'lure', 'sonar', 'boat'][Number(key) - 1];
      if (this.economy.buyUpgrade(upgrade)) { this.sound.coinClink(); this.showToast('Upgrade fitted to the skiff!'); }
      else this.showToast('Not enough coins for that upgrade.');
      return;
    }
    if (this.view === 'market' && ['6', '7', '8', '9'].includes(key)) {
      const recipe = ['crumb', 'ember-mash', 'moon-jelly', 'leviathan-lure'][Number(key) - 6];
      if (this.economy.craftBait(recipe)) { this.sound.questComplete(); this.showToast('Bait crafted and loaded.'); }
      else this.showToast('Not enough coins to craft that bait.');
      return;
    }
    if (key === ' ' || key === 'enter') this.pressAction();
  }

  sailToSpot(direction) {
    const index = FISHING_SPOTS.findIndex((s) => s.id === this.spotId);
    const next = FISHING_SPOTS[(index + direction + FISHING_SPOTS.length) % FISHING_SPOTS.length];
    this.spotId = next.id;
    this.ambientFish = this.spawnAmbientSchools();
    this.sound.lureSplash(false);
    this.showToast(`⛵ Sailed to ${next.name} — ${next.blurb}`);
  }

  adjustLureDepth(delta) {
    this.lure.depthFrac = clamp(this.lure.depthFrac + delta, 0.06, 0.97);
    if (this.view === 'sonar') this.sound.sonarPing(this.lure.depthFrac);
  }

  tryDodge(direction) {
    if (this.phase !== 'fight' || !this.fight) return;
    const verdict = this.fight.dodge(direction);
    if (verdict === 'dodged') {
      this.surgesDodgedTotal += 1;
      this.sound.perfectHookFanfare();
      this.showToast('🌀 SURGE DODGED! The line sings but holds.');
    } else if (verdict === 'wrong-way') {
      this.sound.lineCreak(0.9);
      this.showToast('Wrong way — the line screams!');
    }
  }

  pressAction() {
    this.sound.ensureContext();
    this.sound.startSeaAmbience();
    if (this.view === 'market') { this.handleMarketClick(); return; }
    if (this.view === 'sonar') { this.handleSonarClick(); return; }
    if (this.paused) return;
    if (this.phase === 'title' || this.phase === 'aim') {
      this.phase = 'charging';
      this.castRing.beginCharge();
    } else if (this.phase === 'bite') {
      this.strikeHook();
    } else if (this.phase === 'fight') {
      this.reeling = true;
    } else if (this.phase === 'caught') {
      this.phase = 'aim';
    } else if (this.phase === 'summary') {
      this.startNewNight();
    }
  }

  releaseAction() {
    if (this.phase === 'charging') this.throwCast();
    this.reeling = false;
  }

  handleMarketClick() {
    const { x, y } = this.mouse;
    if (x >= 438 && x <= 842 && y >= 298 && y <= 428) {
      const row = Math.floor((y - 298) / 25);
      const upgrade = ['rod', 'line', 'lure', 'sonar', 'boat'][clamp(row, 0, 4)];
      if (this.economy.buyUpgrade(upgrade)) { this.sound.coinClink(); this.showToast('Upgrade fitted to the skiff!'); }
    }
  }

  handleSonarClick() {
    const { x, y } = this.mouse;
    if (x >= 932 && y >= 66 && y <= 306) {
      const frac = (x - 946) / 304;
      const nearest = FISHING_SPOTS.reduce((best, spot) =>
        Math.abs(spot.mapX - frac) < Math.abs(best.mapX - frac) ? spot : best);
      if (nearest.id !== this.spotId) {
        this.spotId = nearest.id;
        this.ambientFish = this.spawnAmbientSchools();
        this.showToast(`⛵ Sailed to ${nearest.name}`);
        this.sound.lureSplash(false);
      }
    }
  }

  throwCast() {
    const verdict = this.castRing.releaseCast(this.weather.wind);
    this.economy.consumeActiveBait();
    const targetX = clamp(430 + verdict.distanceFrac * 700 + verdict.windDrift * 420, 470, 1210);
    this.castFlight = {
      t: 0, duration: 0.85, fromX: BOAT_X + 150, fromY: 196,
      toX: targetX, toY: WATER_Y + 26, verdict,
    };
    this.lure.depthFrac = verdict.depthFrac;
    this.lure.xFrac = clamp((targetX - 120) / 1040, 0.05, 0.97);
    this.phase = 'cast-fly';
    this.sound.castWhoosh();
    if (verdict.perfect) this.showToast('🎯 PINPOINT CAST! The lure lands in the gold.');
  }

  landLure() {
    const { verdict } = this.castFlight;
    this.lure.x = this.castFlight.toX;
    this.lure.y = WATER_Y + 26 + this.lure.depthFrac * 74;
    this.castFlight = null;
    this.phase = 'waiting';
    const bait = this.economy.activeBait();
    const lureLevel = this.economy.upgradeLevels.lure;
    const baseWait = this.rng.range(2.6, 5.6);
    this.biteTimer = baseWait * (1 - Math.min(0.45, bait.quality * 0.3 + lureLevel * 0.06 + this.weather.current.biteBonus))
      * (verdict.perfect ? 0.62 : 1);
    this.sound.lureSplash(verdict.power > 0.8);
    this.showToast(`Lure sinking to ${Math.round(this.lure.depthFrac * 120)} m — W/S to hunt the zone…`);
  }

  triggerBite() {
    const bait = this.economy.activeBait();
    this.hookedSpecies = drawSpeciesForLure(this.rng, lureDepthZoneId(this.lure.depthFrac), {
      weatherWakesZone: this.weather.current.wakesZone,
      baitQuality: bait.quality,
      combo: this.hookCombo.combo,
      spotId: this.spotId,
    });
    this.hookedKg = rollCatchWeightKg(this.rng, this.hookedSpecies, this.economy.upgradeLevels.rod);
    this.hookCombo.openBiteWindow(this.economy.upgradeLevels.lure);
    this.phase = 'bite';
    this.sound.bitePlip();
  }

  strikeHook() {
    const verdict = this.hookCombo.strike();
    if (!verdict) return;
    this.fight = new MultiPhaseFightDirector(this.hookedSpecies, this.hookedKg, this.economy.upgradeLevels);
    if (verdict.perfect) {
      this.fight.stamina = 0.9;
      this.sound.perfectHookFanfare();
      this.showToast(`✦ PERFECT HOOK! Combo ×${verdict.combo} — ${this.hookedSpecies.name} on the line!`);
    } else {
      this.showToast(`Hooked! ${this.hookedSpecies.name} — hold to reel, release in the red!`);
    }
    this.phase = 'fight';
  }

  resolveFight(outcome) {
    if (outcome === 'caught') {
      const multiplier = this.hookCombo.comboMultiplier();
      const entry = this.economy.recordCatch(this.hookedSpecies, this.hookedKg, this.hookCombo.combo, this.hookCombo.combo > 0);
      const comboBonus = Math.round(entry.value * multiplier) - entry.value;
      entry.value += comboBonus;
      this.economy.coins += comboBonus;
      this.economy.totalEarned += comboBonus;
      this.lastCatch = entry;
      this.sound.catchChime(RARITY_TIERS[this.hookedSpecies.rarity].stars);
      this.sound.lureSplash(true);
      const questPaid = this.economy.claimFinishedQuests();
      if (questPaid > 0) {
        this.questsPaidTotal += 1;
        this.sound.questComplete();
        this.showToast(`📜 Quest contract paid ${formatCoins(questPaid)}!`);
      }
      this.phase = 'caught';
    } else {
      this.hookCombo.breakCombo();
      this.sound.lineSnap();
      this.showToast(outcome === 'snapped'
        ? `💥 LINE SNAPPED! The ${this.hookedSpecies.name} keeps the moon.`
        : `The ${this.hookedSpecies.name} slipped the slack line…`);
      this.phase = 'aim';
    }
    this.fight = null;
    this.reeling = false;
  }

  startNewNight() {
    this.night += 1;
    this.quota += 90;
    this.secondsLeft = 180 + this.economy.upgradeLevels.boat * 20;
    this.economy.catchLog = [];
    this.economy.bestCatch = null;
    this.hookCombo.combo = 0;
    this.phase = 'aim';
    this.view = 'sea';
    this.showToast(`🌙 Night ${this.night} — quota ${formatCoins(this.quota)}. The bosses remember you.`);
  }

  showToast(text) { this.toast = text; this.toastSeconds = 3.4; }

  // ---- simulation ----
  update(dt) {
    if (this.shot || this.paused) return;
    this.clock += dt;
    this.toastSeconds = Math.max(0, this.toastSeconds - dt);
    this.weather.update(dt, this.clock);
    this.marketTickTimer -= dt;
    if (this.marketTickTimer <= 0) {
      this.marketTickTimer = 9;
      this.economy.tickMarket(this.weather.current.priceDrift);
    }
    if (this.phase !== 'summary' && this.phase !== 'title') {
      this.secondsLeft -= dt;
      if (this.secondsLeft <= 0 && this.phase !== 'fight') {
        this.secondsLeft = 0;
        this.phase = 'summary';
        this.view = 'sea';
      }
    }
    for (const fish of this.ambientFish) {
      fish.wagPhase += dt * 5;
      if (this.phase === 'waiting' || this.phase === 'bite') {
        fishCuriosityStep(fish, this.lure, dt, this.economy.activeBait().quality);
      } else {
        fish.x += fish.vx * dt;
        if (fish.x > 1260) { fish.x = 1260; fish.vx = -Math.abs(fish.vx); fish.flip = true; }
        if (fish.x < 330) { fish.x = 330; fish.vx = Math.abs(fish.vx); fish.flip = false; }
      }
      fish.y = WATER_Y + 16 + fish.depthFrac * 80 + Math.sin(fish.wagPhase * 0.7) * 3;
    }
    if (this.phase === 'charging') this.castRing.update(dt);
    if (this.phase === 'cast-fly' && this.castFlight) {
      this.castFlight.t += dt / this.castFlight.duration;
      if (this.castFlight.t >= 1) this.landLure();
    }
    if (this.phase === 'waiting') {
      this.lure.y = WATER_Y + 26 + this.lure.depthFrac * 74 + Math.sin(this.clock * 2.2) * 3;
      this.biteTimer -= dt;
      if (this.biteTimer <= 0) this.triggerBite();
    }
    if (this.phase === 'bite') {
      if (this.hookCombo.update(dt) === 'escaped') {
        this.showToast('Too slow — it spat the lure and vanished.');
        this.phase = 'aim';
      }
    }
    if (this.phase === 'fight' && this.fight) {
      const events = this.fight.update(dt, this.reeling || this.mouse.down, this.rng);
      if (this.reeling && Math.random() < dt * 9) this.sound.reelClick();
      if (events.includes('surge-warning')) this.sound.surgeAlarm();
      if (events.includes('surge-hit')) { this.sound.lineCreak(1); this.showToast('💢 Surge hit! Dodge with ← / → next time.'); }
      if (events.includes('line-critical') && Math.random() < dt * 3) this.sound.lineCreak(this.fight.tension);
      if (this.fight.outcome) this.resolveFight(this.fight.outcome);
    }
  }

  // ---- rendering ----
  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    if (this.view === 'market') {
      paintHarborNightMarket(ctx, this.clock);
      paintNightMarketBoards(ctx, this.economy, this.clock);
      if (this.craftingOpen) paintBaitCraftingStrip(ctx, this.economy);
    } else if (this.view === 'sonar') {
      const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      sky.addColorStop(0, '#0a1e42');
      sky.addColorStop(1, '#04142e');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      paintSonarDepthChart(ctx, {
        clock: this.clock,
        fishSchools: this.ambientFish,
        lureDepthFrac: this.lure.depthFrac,
        lureXFrac: this.lure.xFrac,
        weather: this.weather.current,
        sonarLevel: Math.max(1, this.economy.upgradeLevels.sonar),
      });
      paintSpotMapPanel(ctx, 932, 66, 332, 248, this.spotId, this.clock);
      paintPanel(ctx, 932, 326, 332, 122, { title: '🧪 BAIT & WEATHER', titleSize: 16 });
      const bait = this.economy.activeBait();
      ctx.font = '800 15.5px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(`${bait.icon} ${bait.name} loaded (×${this.economy.baitStock[bait.id]})`, 950, 366);
      ctx.fillStyle = '#9fd8ff';
      ctx.fillText(`${this.weather.current.icon} ${this.weather.current.name} wakes the`, 950, 392);
      ctx.fillText(`${this.weather.current.wakesZone.toUpperCase()} zone · ${this.weather.windLabel()}`, 950, 414);
      ctx.fillStyle = '#ffe98a';
      ctx.fillText(`Lure at ${Math.round(this.lure.depthFrac * 120)} m — W/S to move`, 950, 436 - 8);
    } else {
      this.renderSeaScene(ctx);
    }
    paintTopQuotaBar(ctx, {
      coins: this.economy.coins,
      catchCount: this.economy.catchLog.length,
      dayWorth: this.economy.dayWorth(),
      quota: this.quota,
      secondsLeft: this.secondsLeft,
      weather: this.weather.current,
      windLabel: this.weather.windLabel(),
      combo: this.hookCombo.combo,
      spotName: spotById(this.spotId).name,
      muted: this.sound.muted,
      paused: this.paused,
      clock: this.clock,
    });
    if (this.toastSeconds > 0 && this.toast && !this.shot) {
      ctx.font = '900 17px "Trebuchet MS", Verdana, sans-serif';
      const w = ctx.measureText(this.toast).width + 40;
      paintPanel(ctx, VIEW_W / 2 - w / 2, 62, w, 38, { fill: 'rgba(8,22,44,0.92)', stroke: '#ffd24d' });
      outlinedText(ctx, this.toast, VIEW_W / 2, 81, { size: 17, color: '#ffe98a' });
    }
    paintControlsStrip(ctx, CONTROLS[this.view]);
    ctx.restore();
  }

  renderSeaScene(ctx) {
    const aurora = this.spotId === 'aurora-ice' || this.phase === 'summary';
    if (aurora) paintAuroraIceScene(ctx, this.clock);
    else paintStormDuskScene(ctx, this.clock, this.weather.current);

    // ambient fish shadows under the surface
    for (const fish of this.ambientFish.slice(0, 7)) {
      drawFish(ctx, fish.species, fish.x, fish.y, {
        length: fish.length * 0.82, flip: fish.flip, clock: this.clock,
        seedKey: fish.seedKey, silhouette: this.phase !== 'waiting',
      });
    }

    const fighting = this.phase === 'fight' && this.fight;
    const rodBend = fighting ? this.fight.rodBend() : this.phase === 'charging' ? 0.15 + this.castRing.power * 0.4 : 0.22;
    const rodAngle = fighting ? -0.5 : this.phase === 'charging' ? -0.95 + this.castRing.power * 0.3 : -0.62;
    const boat = paintLanternBoatAndAngler(ctx, BOAT_X, WATER_Y + 6, { clock: this.clock, rodBend, rodAngle });

    if (this.phase === 'title') {
      // title hero: Vesskar breaches behind the name
      const hero = speciesById('vesskar');
      drawFish(ctx, hero, 880, 252, { length: 430, angle: -0.42, clock: this.clock, mouthOpen: 0.7, seedKey: 424242 });
      paintSprayBurst(ctx, 790, 356, 130, this.clock, 5150, 60);
      paintFishingLine(ctx, { x: boat.x, y: boat.y }, { x: 1062, y: 196 }, { tension: 0.85, glow: true });
      paintTitleOverlay(ctx, this.clock);
      return;
    }

    if (this.phase === 'charging') {
      paintCastPowerAndRing(ctx, 452, 74, this.castRing, this.weather.windLabel());
      // aim arc preview bent by wind
      ctx.save();
      ctx.strokeStyle = 'rgba(255,233,163,0.75)';
      ctx.setLineDash([7, 8]);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      const power = this.castRing.power;
      const landX = clamp(430 + (0.18 + power * 0.82) * 700 + this.weather.wind * 0.16 * (0.4 + power) * 420, 470, 1210);
      ctx.moveTo(boat.x, boat.y);
      ctx.quadraticCurveTo((boat.x + landX) / 2, 92 - power * 40, landX, WATER_Y + 26);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#ffd24d';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(landX, WATER_Y + 30, 34, 9, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    if (this.phase === 'cast-fly' && this.castFlight) {
      const f = this.castFlight;
      const t = clamp(f.t, 0, 1);
      const lx = lerp(f.fromX, f.toX, t);
      const ly = lerp(f.fromY, f.toY, t) - Math.sin(t * Math.PI) * 150;
      paintFishingLine(ctx, { x: boat.x, y: boat.y }, { x: lx, y: ly }, { tension: 0.25, sag: 40 });
      paintGlowLure(ctx, lx, ly, this.clock);
    }

    if (this.phase === 'waiting' || this.phase === 'bite') {
      paintFishingLine(ctx, { x: boat.x, y: boat.y }, { x: this.lure.x, y: this.lure.y }, { tension: 0.3, sag: 34 });
      paintGlowLure(ctx, this.lure.x, this.lure.y, this.clock);
      // bobber + ripples at the surface
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const r = 12 + ((this.clock * 22 + i * 13) % 40);
        ctx.globalAlpha = 0.7 - r / 80;
        ctx.beginPath(); ctx.ellipse(this.lure.x, WATER_Y + 24, r, r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ff4d5e';
      ctx.beginPath(); ctx.arc(this.lure.x, WATER_Y + 18 + Math.sin(this.clock * 3) * 2.4, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(this.lure.x, WATER_Y + 15 + Math.sin(this.clock * 3) * 2.4, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      paintChip(ctx, this.lure.x - 62, WATER_Y - 16, `▼ ${Math.round(this.lure.depthFrac * 120)} m · ${lureDepthZoneId(this.lure.depthFrac).toUpperCase()}`, { size: 13.5 });
      if (this.phase === 'bite') {
        const pulse = 1 + Math.sin(this.clock * 16) * 0.14;
        ctx.save();
        ctx.translate(this.lure.x, WATER_Y - 62);
        ctx.scale(pulse, pulse);
        outlinedText(ctx, '!', 0, 0, { size: 74, color: '#ffd24d' });
        ctx.restore();
        outlinedText(ctx, 'STRIKE! SPACE / CLICK — fast = PERFECT', VIEW_W / 2, 96, { size: 27, color: '#ffe98a' });
        paintSprayBurst(ctx, this.lure.x, WATER_Y + 26, 54, this.clock, 777, 30);
      } else {
        paintChip(ctx, 452, 74, `🧪 ${this.economy.activeBait().name} · waiting for a bite…  (V = sonar view)`, { size: 15 });
      }
    }

    if (fighting) this.renderFight(ctx, boat);
    if (this.phase === 'caught' && this.lastCatch) {
      paintCatchCard(ctx, this.lastCatch, this.clock, this.hookCombo.comboMultiplier());
    }
    if (this.phase === 'summary') this.renderSummary(ctx, boat);
    if (this.phase === 'aim') {
      paintChip(ctx, 452, 74, `⛵ ${spotById(this.spotId).name} · hold SPACE / MOUSE to charge the cast`, { size: 15.5 });
      const bait = this.economy.activeBait();
      paintChip(ctx, 452, 112, `🧪 Bait: ${bait.icon} ${bait.name} ×${this.economy.baitStock[bait.id]}   ·   B = night market`, { size: 14 });
    }
  }

  renderFight(ctx, boat) {
    const fight = this.fight;
    const species = this.hookedSpecies;
    const legendary = isLegendary(species);
    // fish position: far + deep when fresh, close + leaping when tired / surging
    const leap = fight.surgeActive ? 1 : fight.phase.id === 'last-leap' ? 0.72 : 0.34;
    const fishX = lerp(505, 878, fight.distance);
    const fishY = lerp(222, WATER_Y + 44, fight.distance) - leap * 46 + Math.sin(this.clock * 3.1) * 7;
    const fishLength = legendary ? 402 : 190 + Math.min(190, this.hookedKg * 4.4);
    const angle = -0.46 + Math.sin(this.clock * 2.2) * 0.1 + (fight.surgeActive ? -0.14 : 0);
    paintSprayBurst(ctx, fishX - 60, WATER_Y + 34, legendary ? 150 : 92, this.clock, 24680, 64);
    drawFish(ctx, species, fishX, fishY, {
      length: fishLength, angle, clock: this.clock, mouthOpen: 0.85, seedKey: 13579,
    });
    const mouth = fishMouthPoint(species, fishX, fishY, fishLength, angle, false);
    paintFishingLine(ctx, { x: boat.x, y: boat.y }, mouth, { tension: fight.tension, glow: legendary, width: 2.6 });
    paintGlowLure(ctx, mouth.x, mouth.y, this.clock, '#5cffd9');
    paintFishNamePlate(ctx, species, this.hookedKg, 664, 62,
      `${fight.phase.name} · COMBO ×${this.hookCombo.combo}`);
    if (legendary && species.epithet) {
      ctx.font = 'italic 800 14.5px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = 'rgba(255,233,163,0.95)';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`“${species.epithet}”`, 640, 368);
    }
    paintTensionMeter(ctx, 952, 196, 312, fight, this.clock);
    paintSurgeDodgePrompt(ctx, fight, this.clock);
    // distance-to-boat progress
    paintPanel(ctx, 452, 388, 300, 56, { title: '🐋 DISTANCE TO BOAT', titleSize: 14 });
    ctx.save();
    const mx = 470, mw = 264;
    roundRectPath(ctx, mx, 420, mw, 14, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
    roundRectPath(ctx, mx, 420, Math.max(14, mw * fight.progressFrac()), 14, 7);
    ctx.fillStyle = '#37e0c8'; ctx.fill();
    ctx.font = '900 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(fight.distance * 46)} m`, mx + mw, 406);
    ctx.restore();
  }

  renderSummary(ctx, boat) {
    // Aurorath breaches beside the trophy panel — the night's legend, on the line
    const boss = speciesById('aurorath');
    drawFish(ctx, boss, 428, 290, { length: 368, angle: -0.34, clock: this.clock, mouthOpen: 0.65, seedKey: 86420 });
    paintSprayBurst(ctx, 330, 362, 128, this.clock, 11223, 58);
    paintFishingLine(ctx, { x: boat.x, y: boat.y }, { x: 592, y: 224 }, { tension: 0.8, glow: true });
    paintFishNamePlate(ctx, boss, this.hookedKg || 71.6, 428, 60, 'LANDED UNDER THE AURORA');
    paintDaySummaryPanel(ctx, {
      dayWorth: this.economy.dayWorth(),
      quota: this.quota,
      catchCount: this.economy.catchLog.length,
      bestCatch: this.economy.bestCatch,
      bestCombo: this.hookCombo.bestCombo,
      perfectHooks: this.hookCombo.perfectHooks,
      totalHooks: this.hookCombo.totalHooks,
      surgesDodged: this.surgesDodgedTotal,
      speciesCollected: this.economy.collection.size,
      questsPaid: this.questsPaidTotal,
    }, 806, 66, 448);
  }
}
