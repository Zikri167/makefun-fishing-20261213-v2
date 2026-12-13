// Moonharrow Bay — deterministic seeded randomness and the living weather engine.
// Every roll in the bay (fish, prices, gusts, spray) flows from one mulberry32 stream,
// so a seed always replays the same night: same storms, same leviathan, same market.

export class SeededBayRandom {
  constructor(seed) { this.state = (seed >>> 0) || 0x9e3779b9; }
  nextFloat() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(low, high) { return low + this.nextFloat() * (high - low); }
  integer(low, high) { return Math.floor(this.range(low, high + 1)); }
  pick(list) { return list[Math.floor(this.nextFloat() * list.length)]; }
  chance(probability) { return this.nextFloat() < probability; }
  weightedPick(entries) {
    let total = 0;
    for (const entry of entries) total += entry.weight;
    let roll = this.nextFloat() * total;
    for (const entry of entries) { roll -= entry.weight; if (roll <= 0) return entry.value; }
    return entries[entries.length - 1].value;
  }
  fork(label) {
    let hash = this.state;
    for (const ch of label) hash = (Math.imul(hash ^ ch.charCodeAt(0), 0x01000193)) >>> 0;
    return new SeededBayRandom(hash);
  }
}

// Five weathers roll across the bay; each one bends the cast, wakes a depth zone,
// and re-prices the night market. Wind is a signed force the cast physics reads.
export const BAY_WEATHERS = [
  { id: 'ember-dusk', name: 'EMBER DUSK', icon: '☀', windBase: 0.12, biteBonus: 0.05, wakesZone: 'shallows', priceDrift: 0.04, rain: 0, skyTint: '#ff9a5c' },
  { id: 'lantern-calm', name: 'LANTERN CALM', icon: '☾', windBase: -0.05, biteBonus: 0.1, wakesZone: 'midwater', priceDrift: 0.0, rain: 0, skyTint: '#7fd4ff' },
  { id: 'squall', name: 'HARROW SQUALL', icon: '⛈', windBase: 0.55, biteBonus: 0.18, wakesZone: 'deep', priceDrift: 0.12, rain: 1, skyTint: '#c86bff' },
  { id: 'moonmist', name: 'MOONMIST', icon: '≋', windBase: -0.22, biteBonus: 0.14, wakesZone: 'abyss', priceDrift: 0.08, rain: 0.15, skyTint: '#9fffe0' },
  { id: 'aurora-frost', name: 'AURORA FROST', icon: '✦', windBase: 0.3, biteBonus: 0.22, wakesZone: 'abyss', priceDrift: 0.16, rain: 0, skyTint: '#6bffb8' },
];

export class WeatherAndWindEngine {
  constructor(rng) {
    this.rng = rng;
    this.index = 2; // the night opens inside the Harrow Squall
    this.wind = 0.55;
    this.gustPhase = rng.range(0, Math.PI * 2);
    this.secondsUntilShift = 42;
  }
  get current() { return BAY_WEATHERS[this.index]; }
  forceWeather(id) {
    const found = BAY_WEATHERS.findIndex((w) => w.id === id);
    if (found >= 0) { this.index = found; this.wind = this.current.windBase; }
  }
  update(dt, clock) {
    this.secondsUntilShift -= dt;
    if (this.secondsUntilShift <= 0) {
      this.index = (this.index + this.rng.integer(1, BAY_WEATHERS.length - 1)) % BAY_WEATHERS.length;
      this.secondsUntilShift = this.rng.range(34, 58);
    }
    const gust = Math.sin(clock * 0.7 + this.gustPhase) * 0.22 + Math.sin(clock * 1.9) * 0.08;
    this.wind += ((this.current.windBase + gust) - this.wind) * Math.min(1, dt * 0.8);
  }
  windLabel() {
    const strength = Math.abs(this.wind);
    const arrow = this.wind >= 0 ? '→' : '←';
    const word = strength < 0.15 ? 'still air' : strength < 0.4 ? 'breeze' : strength < 0.7 ? 'strong wind' : 'gale';
    return `${arrow} ${word} ${strength.toFixed(2)}`;
  }
  castDriftPixels(flightSeconds) { return this.wind * 190 * flightSeconds; }
}

export function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}
export function formatCoins(amount) { return `${Math.round(amount)}◉`; }
export function formatWeight(kg) { return `${kg.toFixed(1)} kg`; }
export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
