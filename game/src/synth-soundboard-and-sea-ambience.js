// Moonharrow Bay — every sound is synthesized live with WebAudio: cast whoosh,
// lure splash, sonar pings, bite plip, reel clicks, line creak, surge alarm,
// catch chimes, market coins, gulls and rolling sea ambience. No audio files.

export class SynthSoundboard {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambienceNodes = null;
  }
  ensureContext() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    this.ctx = new AudioCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    return this.ctx;
  }
  tone(freqFrom, freqTo, seconds, type = 'sine', volume = 0.2, delay = 0) {
    if (this.muted || !this.ensureContext()) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t0); osc.stop(t0 + seconds + 0.02);
  }
  noiseBurst(seconds, filterFreq, volume = 0.2, delay = 0, sweepTo = null) {
    if (this.muted || !this.ensureContext()) return;
    const t0 = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource(); source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + seconds);
    const gain = this.ctx.createGain(); gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t0);
  }
  castWhoosh() { this.noiseBurst(0.45, 500, 0.16, 0, 2400); }
  lureSplash(big = false) { this.noiseBurst(big ? 0.7 : 0.35, big ? 700 : 1200, big ? 0.35 : 0.2, 0, 300); this.tone(320, 90, 0.25, 'sine', 0.12); }
  sonarPing(depthFrac = 0.5) { this.tone(1400 - depthFrac * 700, 900 - depthFrac * 500, 0.35, 'sine', 0.08); }
  bitePlip() { this.tone(880, 1320, 0.12, 'sine', 0.22); this.tone(1320, 1760, 0.14, 'sine', 0.18, 0.09); }
  perfectHookFanfare() { [660, 880, 1100, 1320].forEach((f, i) => this.tone(f, f, 0.16, 'triangle', 0.2, i * 0.07)); }
  reelClick() { this.noiseBurst(0.03, 3200, 0.05); }
  lineCreak(tension) { this.tone(90 + tension * 160, 70 + tension * 120, 0.18, 'sawtooth', 0.03 + tension * 0.05); }
  surgeAlarm() { this.tone(520, 780, 0.16, 'square', 0.1); this.tone(520, 780, 0.16, 'square', 0.1, 0.2); }
  lineSnap() { this.noiseBurst(0.12, 4000, 0.3, 0, 800); this.tone(900, 120, 0.3, 'sawtooth', 0.15); }
  catchChime(rarityStars = 1) {
    const base = 523 + rarityStars * 60;
    [1, 1.25, 1.5, 2].forEach((ratio, i) => this.tone(base * ratio, base * ratio, 0.28, 'triangle', 0.18, i * 0.09));
    if (rarityStars >= 5) [2.5, 3, 4].forEach((ratio, i) => this.tone(base * ratio, base * ratio, 0.4, 'sine', 0.16, 0.36 + i * 0.11));
  }
  coinClink() { this.tone(2093, 2093, 0.09, 'square', 0.06); this.tone(2637, 2637, 0.14, 'square', 0.06, 0.06); }
  questComplete() { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, f, 0.2, 'triangle', 0.16, i * 0.08)); }
  gullCry() { this.tone(1500, 900, 0.28, 'sawtooth', 0.035); this.tone(1400, 850, 0.24, 'sawtooth', 0.03, 0.32); }
  uiClick() { this.tone(700, 500, 0.05, 'triangle', 0.08); }
  startSeaAmbience() {
    if (this.muted || this.ambienceNodes || !this.ensureContext()) return;
    const length = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
    const source = this.ctx.createBufferSource(); source.buffer = buffer; source.loop = true;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 480;
    const gain = this.ctx.createGain(); gain.gain.value = 0.12;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 0.05;
    lfo.connect(lfoGain).connect(gain.gain);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(); lfo.start();
    this.ambienceNodes = { source, lfo, gain };
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
