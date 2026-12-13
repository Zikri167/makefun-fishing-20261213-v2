// Moonharrow Bay — cast physics with wind drift and an accuracy ring, the
// perfect-hook timing window and combo ladder, and the multi-phase fight
// director: stamina, surge dodges (QTE), tension safe-band and line integrity.

import { clamp, lerp } from './seeded-rng-and-weather-engine.js';

export class CastAccuracyRing {
  constructor() {
    this.charging = false;
    this.power = 0;          // 0..1 while holding
    this.ringPhase = 0;      // shrinking accuracy ring 1 -> 0
    this.direction = 1;
  }
  beginCharge() { this.charging = true; this.power = 0; this.ringPhase = 1; this.direction = 1; }
  update(dt) {
    if (!this.charging) return;
    this.power += dt * 0.85 * this.direction;
    if (this.power >= 1) { this.power = 1; this.direction = -1; }
    if (this.power <= 0 && this.direction < 0) { this.power = 0; this.direction = 1; }
    this.ringPhase = Math.max(0, this.ringPhase - dt * 0.55);
  }
  // Release: power sets distance, ring closeness to the sweet band sets accuracy,
  // wind shoves the landing point sideways. Returns the full cast verdict.
  releaseCast(wind) {
    this.charging = false;
    const sweetCenter = 0.78;
    const accuracy = clamp(1 - Math.abs(this.power - sweetCenter) / sweetCenter, 0, 1);
    const ringBonus = this.ringPhase < 0.18 ? 0.18 : this.ringPhase < 0.4 ? 0.08 : 0;
    const distanceFrac = clamp(0.18 + this.power * 0.82, 0, 1);
    const windDrift = wind * 0.16 * (0.4 + this.power);
    const perfect = accuracy + ringBonus >= 0.93;
    return {
      power: this.power,
      accuracy: clamp(accuracy + ringBonus, 0, 1),
      distanceFrac,
      windDrift,
      perfect,
      depthFrac: clamp(0.12 + distanceFrac * 0.82, 0.08, 0.96),
    };
  }
}

export class PerfectHookCombo {
  constructor() {
    this.combo = 0;
    this.bestCombo = 0;
    this.biteWindowSeconds = 0;
    this.biteOpen = false;
    this.perfectHooks = 0;
    this.totalHooks = 0;
  }
  openBiteWindow(lureLevel = 0) {
    this.biteOpen = true;
    this.biteWindowSeconds = 0.85 + lureLevel * 0.12;
    this.windowTotal = this.biteWindowSeconds;
  }
  update(dt) {
    if (!this.biteOpen) return 'waiting';
    this.biteWindowSeconds -= dt;
    if (this.biteWindowSeconds <= 0) {
      this.biteOpen = false;
      this.combo = 0;
      return 'escaped';
    }
    return 'open';
  }
  // Strike verdict: the first slice of the window is PERFECT and feeds the combo.
  strike() {
    if (!this.biteOpen) return null;
    this.biteOpen = false;
    this.totalHooks += 1;
    const elapsed = this.windowTotal - this.biteWindowSeconds;
    const perfect = elapsed <= this.windowTotal * 0.38;
    if (perfect) {
      this.combo += 1;
      this.perfectHooks += 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
    } else {
      this.combo = Math.max(0, this.combo - 1);
    }
    return { perfect, combo: this.combo, comboMultiplier: this.comboMultiplier() };
  }
  comboMultiplier() { return 1 + Math.min(9, this.combo) * 0.12; }
  breakCombo() { this.combo = 0; }
}

export const FIGHT_PHASES = [
  { id: 'first-run', name: 'FIRST RUN', staminaAbove: 0.66 },
  { id: 'deep-circles', name: 'DEEP CIRCLES', staminaAbove: 0.33 },
  { id: 'last-leap', name: 'LAST LEAP', staminaAbove: 0 },
];

export class MultiPhaseFightDirector {
  constructor(species, kg, upgrades = {}) {
    this.species = species;
    this.kg = kg;
    this.rodPower = upgrades.rod || 0;
    this.lineLevel = upgrades.line || 0;
    this.stamina = 1;
    this.distance = 0.72 + Math.min(0.24, species.fight * 0.12); // 1 = far, 0 = at the boat
    this.tension = 0.42;
    this.lineIntegrity = 1;
    this.surgeTimer = 2.2;
    this.surgeActive = false;
    this.surgeSecondsLeft = 0;
    this.surgeDirection = 1; // -1 dodge left, +1 dodge right
    this.surgesDodged = 0;
    this.surgesTaken = 0;
    this.elapsed = 0;
    this.fishHeading = 1;
    this.headingTimer = 1.4;
    this.outcome = null; // 'caught' | 'snapped' | 'slack-escaped'
    this.slackSeconds = 0;
  }
  get phase() {
    return FIGHT_PHASES.find((p) => this.stamina > p.staminaAbove) || FIGHT_PHASES[2];
  }
  get safeBand() {
    const half = 0.17 + this.lineLevel * 0.022;
    return { low: 0.5 - half, high: 0.5 + half };
  }
  tensionZone() {
    const band = this.safeBand;
    if (this.tension < band.low - 0.18) return 'slack';
    if (this.tension < band.low) return 'low';
    if (this.tension <= band.high) return 'safe';
    if (this.tension <= band.high + 0.2) return 'danger';
    return 'critical';
  }
  // reeling: player holding. Returns event strings for sound / UI flashes.
  update(dt, reeling, rng) {
    if (this.outcome) return [];
    const events = [];
    this.elapsed += dt;
    const fight = this.species.fight;
    this.headingTimer -= dt;
    if (this.headingTimer <= 0) {
      this.fishHeading = rng.chance(0.5) ? -1 : 1;
      this.headingTimer = rng.range(0.9, 2.1) / Math.max(0.6, fight);
    }
    // surge scheduling: bosses surge often, harder in the last phase
    this.surgeTimer -= dt;
    if (!this.surgeActive && this.surgeTimer <= 0) {
      this.surgeActive = true;
      this.surgeSecondsLeft = 1.15;
      this.surgeDirection = rng.chance(0.5) ? -1 : 1;
      events.push('surge-warning');
    }
    if (this.surgeActive) {
      this.surgeSecondsLeft -= dt;
      this.tension += dt * 0.34 * fight;
      this.distance = clamp(this.distance + dt * 0.055 * fight, 0, 1);
      if (this.surgeSecondsLeft <= 0) {
        this.surgeActive = false;
        this.surgesTaken += 1;
        this.lineIntegrity -= 0.16 * fight;
        this.surgeTimer = rng.range(2.4, 4.2) / Math.max(0.7, fight);
        events.push('surge-hit');
      }
    }
    if (reeling) {
      const pull = (0.052 + this.rodPower * 0.011) / Math.max(0.55, fight);
      this.distance = clamp(this.distance - pull * dt * (this.tensionZone() === 'safe' ? 1.35 : 0.8), 0, 1);
      this.tension += dt * (0.3 + fight * 0.16);
      this.stamina -= dt * (0.028 + this.rodPower * 0.006) * (this.tensionZone() === 'safe' ? 1.5 : 0.75);
    } else {
      this.tension -= dt * 0.42;
      this.distance = clamp(this.distance + dt * 0.02 * fight, 0, 1);
      this.stamina -= dt * 0.006;
    }
    // the fish fights back toward its zone when stamina is high
    this.tension += Math.sin(this.elapsed * 2.3) * dt * 0.05 * fight;
    this.tension = clamp(this.tension, 0, 1.15);
    this.stamina = clamp(this.stamina, 0, 1);
    const zone = this.tensionZone();
    if (zone === 'critical') {
      this.lineIntegrity -= dt * 0.3 * fight;
      events.push('line-critical');
    } else if (zone === 'danger') {
      this.lineIntegrity -= dt * 0.07;
    } else if (zone === 'safe') {
      this.lineIntegrity = clamp(this.lineIntegrity + dt * 0.02, 0, 1);
    }
    if (zone === 'slack') {
      this.slackSeconds += dt;
      if (this.slackSeconds > 2.6) { this.outcome = 'slack-escaped'; events.push('escaped'); }
    } else {
      this.slackSeconds = Math.max(0, this.slackSeconds - dt * 2);
    }
    if (this.lineIntegrity <= 0) { this.outcome = 'snapped'; events.push('snapped'); }
    if (this.distance <= 0.02 && this.stamina <= 0.62) { this.outcome = 'caught'; events.push('caught'); }
    if (this.stamina <= 0) { this.outcome = 'caught'; events.push('caught'); }
    return events;
  }
  // QTE dodge: press the arrow matching the surge direction in time.
  dodge(direction) {
    if (!this.surgeActive) return 'none';
    if (direction === this.surgeDirection) {
      this.surgeActive = false;
      this.surgesDodged += 1;
      this.tension = clamp(this.tension - 0.24, 0.08, 1);
      this.stamina = clamp(this.stamina - 0.07, 0, 1);
      this.surgeTimer = 3.2;
      return 'dodged';
    }
    this.lineIntegrity -= 0.08;
    return 'wrong-way';
  }
  progressFrac() { return clamp(1 - this.distance, 0, 1); }
  rodBend() { return clamp(0.18 + this.tension * 0.78, 0, 1); }
}

export function lureDepthZoneId(depthFrac) {
  if (depthFrac < 0.26) return 'shallows';
  if (depthFrac < 0.52) return 'midwater';
  if (depthFrac < 0.78) return 'deep';
  return 'abyss';
}

// Fish AI while waiting: curious fish approach the lure, shy ones veer off,
// and a crafted bait smells further. Returns approach speed multiplier.
export function fishCuriosityStep(fish, lure, dt, baitQuality) {
  const dx = lure.x - fish.x, dy = lure.y - fish.y;
  const dist = Math.hypot(dx, dy);
  const smellRadius = 150 + baitQuality * 190;
  if (dist > smellRadius) {
    fish.x += fish.vx * dt;
    fish.y += Math.sin(fish.wagPhase) * 9 * dt;
    return 'cruising';
  }
  const boldness = fish.species.fight;
  if (dist < 46 && boldness < 0.4 && fish.spooked <= 0) {
    fish.spooked = 1.6;
    return 'spooked';
  }
  if (fish.spooked > 0) {
    fish.spooked -= dt;
    fish.x -= Math.sign(dx || 1) * 130 * dt;
    return 'fleeing';
  }
  const speed = (34 + baitQuality * 46 + boldness * 26) * dt;
  fish.x += (dx / Math.max(1, dist)) * speed;
  fish.y += (dy / Math.max(1, dist)) * speed * 0.7;
  fish.flip = dx < 0;
  return dist < 30 ? 'nibbling' : 'approaching';
}

export { clamp, lerp };
