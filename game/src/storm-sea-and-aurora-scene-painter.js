// Moonharrow Bay — scene painters for the three fishing grounds: the ember-storm
// reef at dusk, the lantern harbor, and the aurora ice. Layered gradients, wave
// texture, foam, rain, spray, parallax headlands and a lantern skiff with a
// bending rod. Everything is canvas paths; nothing is loaded from disk or web.

import { SeededBayRandom, clamp, lerp } from './seeded-rng-and-weather-engine.js';

export const VIEW_W = 1280;
export const VIEW_H = 480;

export function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function paintPanel(ctx, x, y, w, h, options = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  roundRectPath(ctx, x, y, w, h, options.radius ?? 14);
  ctx.fillStyle = options.fill || 'rgba(8,22,44,0.88)';
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = options.stroke || 'rgba(127,212,255,0.55)';
  ctx.lineWidth = options.lineWidth || 2;
  ctx.stroke();
  if (options.title) {
    ctx.fillStyle = options.titleColor || '#ffd24d';
    ctx.font = `800 ${options.titleSize || 17}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(options.title, x + 14, y + 19);
  }
  ctx.restore();
}

export function paintChip(ctx, x, y, text, options = {}) {
  const size = options.size || 15;
  ctx.save();
  ctx.font = `800 ${size}px "Trebuchet MS", Verdana, sans-serif`;
  const w = ctx.measureText(text).width + 22;
  roundRectPath(ctx, x, y, w, size + 13, (size + 13) / 2);
  ctx.fillStyle = options.fill || 'rgba(8,22,44,0.85)';
  ctx.fill();
  ctx.strokeStyle = options.stroke || 'rgba(255,210,77,0.8)';
  ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = options.color || '#ffffff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + (size + 13) / 2 + 1);
  ctx.restore();
  return w;
}

export function outlinedText(ctx, text, x, y, options = {}) {
  ctx.save();
  ctx.font = `${options.weight || 900} ${options.size || 28}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = options.align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = options.outline || 'rgba(4,14,32,0.9)';
  ctx.lineWidth = (options.size || 28) * 0.16;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = options.color || '#ffffff';
  ctx.fillText(text, x, y);
  ctx.restore();
}

function paintStars(ctx, clock, count, seed, maxY) {
  const rng = new SeededBayRandom(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rng.range(0, VIEW_W), y = rng.range(58, maxY);
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(clock * rng.range(0.6, 1.8) + i));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = rng.chance(0.2) ? '#ffe9a3' : '#ffffff';
    const r = rng.range(0.8, 2.2);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function paintMoon(ctx, x, y, r, bite = 0.35) {
  ctx.save();
  const halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3.4);
  halo.addColorStop(0, 'rgba(255,240,190,0.5)');
  halo.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(x, y, r * 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3c9';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(220,190,130,0.5)';
  for (const [cx, cy, cr] of [[-0.3, -0.2, 0.16], [0.25, 0.3, 0.12], [0.1, -0.45, 0.09]]) {
    ctx.beginPath(); ctx.arc(x + cx * r, y + cy * r, cr * r, 0, Math.PI * 2); ctx.fill();
  }
  if (bite > 0) { // the Moon-Eater took a bite, long ago
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(x + r * (1.05 - bite), y - r * 0.35, r * 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

function paintHeadland(ctx, baseY, color, seed, heightScale, lighthouse) {
  const rng = new SeededBayRandom(seed);
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-20, baseY);
  let x = -20;
  while (x < VIEW_W + 20) {
    const peak = baseY - rng.range(18, 74) * heightScale;
    const nextX = x + rng.range(90, 190);
    ctx.quadraticCurveTo(x + (nextX - x) / 2, peak, nextX, baseY - rng.range(2, 20) * heightScale);
    x = nextX;
  }
  ctx.lineTo(VIEW_W + 20, baseY + 30);
  ctx.lineTo(-20, baseY + 30);
  ctx.closePath(); ctx.fill();
  if (lighthouse) {
    const lx = 1152, ly = baseY - 96;
    ctx.fillStyle = '#f4ead8';
    ctx.beginPath();
    ctx.moveTo(lx - 13, baseY); ctx.lineTo(lx - 8, ly); ctx.lineTo(lx + 8, ly); ctx.lineTo(lx + 13, baseY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d94f4f';
    ctx.fillRect(lx - 11, ly + 26, 22, 15);
    ctx.fillRect(lx - 12.5, ly + 56, 25, 15);
    ctx.fillStyle = '#26324a';
    ctx.fillRect(lx - 10, ly - 12, 20, 13);
    const beam = ctx.createLinearGradient(lx, ly - 6, lx - 430, ly + 60);
    beam.addColorStop(0, 'rgba(255,236,160,0.5)');
    beam.addColorStop(1, 'rgba(255,236,160,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx - 6, ly - 10);
    ctx.lineTo(lx - 440, ly + 26);
    ctx.lineTo(lx - 440, ly + 108);
    ctx.lineTo(lx - 6, ly + 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath(); ctx.arc(lx, ly - 5, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function waveSurfaceY(x, baseY, clock, amp, wavelength, speed) {
  return baseY
    + Math.sin(x / wavelength + clock * speed) * amp
    + Math.sin(x / (wavelength * 0.43) - clock * speed * 1.7) * amp * 0.42
    + Math.sin(x / (wavelength * 0.19) + clock * speed * 2.6) * amp * 0.18;
}

export function paintLayeredWaves(ctx, options) {
  const { horizonY, clock, palette, amp = 9, layers = 5 } = options;
  for (let layer = 0; layer < layers; layer++) {
    const t = layer / Math.max(1, layers - 1);
    const baseY = horizonY + t * (VIEW_H - horizonY) * 0.92;
    const layerAmp = amp * (0.55 + t * 1.15);
    const wavelength = 150 - t * 62;
    const speed = 1.15 + t * 0.8;
    const gradient = ctx.createLinearGradient(0, baseY - layerAmp, 0, VIEW_H);
    gradient.addColorStop(0, palette[layer % palette.length]);
    gradient.addColorStop(1, palette[Math.min(palette.length - 1, layer + 1)]);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(-10, VIEW_H + 10);
    for (let x = -10; x <= VIEW_W + 10; x += 14) {
      ctx.lineTo(x, waveSurfaceY(x + layer * 67, baseY, clock, layerAmp, wavelength, speed));
    }
    ctx.lineTo(VIEW_W + 10, VIEW_H + 10);
    ctx.closePath(); ctx.fill();
    // foam crest strokes
    ctx.strokeStyle = `rgba(230,250,255,${0.16 + t * 0.3})`;
    ctx.lineWidth = 1.6 + t * 2.2;
    ctx.beginPath();
    for (let x = -10; x <= VIEW_W + 10; x += 14) {
      const y = waveSurfaceY(x + layer * 67, baseY, clock, layerAmp, wavelength, speed);
      if (x === -10) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // sparkle flecks on the crest
    const rng = new SeededBayRandom(9000 + layer * 131);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 26; i++) {
      const x = (rng.range(0, VIEW_W) + clock * (14 + layer * 9)) % VIEW_W;
      const y = waveSurfaceY(x + layer * 67, baseY, clock, layerAmp, wavelength, speed) + rng.range(1, 7);
      ctx.globalAlpha = rng.range(0.15, 0.6);
      ctx.beginPath(); ctx.ellipse(x, y, rng.range(3, 10), 1.4, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

export function paintSprayBurst(ctx, x, y, radius, clock, seed, count = 46) {
  const rng = new SeededBayRandom(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const angle = rng.range(-Math.PI * 0.95, -Math.PI * 0.05);
    const speed = rng.range(0.35, 1) * radius;
    const phase = (clock * rng.range(0.7, 1.3) + rng.nextFloat()) % 1;
    const px = x + Math.cos(angle) * speed * phase;
    const py = y + Math.sin(angle) * speed * phase + phase * phase * radius * 0.85;
    ctx.globalAlpha = (1 - phase) * 0.9;
    ctx.fillStyle = rng.chance(0.3) ? '#bdf3ff' : '#ffffff';
    ctx.beginPath(); ctx.arc(px, py, rng.range(1.6, 4.6) * (1 - phase * 0.5), 0, Math.PI * 2); ctx.fill();
  }
  // foam ring
  ctx.globalAlpha = 0.75;
  ctx.strokeStyle = '#e8fbff';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y + 4, radius * 0.72, radius * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 0.4;
  ctx.beginPath(); ctx.ellipse(x, y + 6, radius * 1.05, radius * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

export function paintRainStreaks(ctx, clock, intensity, wind) {
  if (intensity <= 0.02) return;
  const rng = new SeededBayRandom(4242);
  ctx.save();
  ctx.strokeStyle = 'rgba(190,225,255,0.4)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  const drops = Math.floor(150 * intensity);
  for (let i = 0; i < drops; i++) {
    const x = (rng.range(0, VIEW_W + 200) + clock * wind * 260) % (VIEW_W + 200) - 100;
    const y = (rng.range(0, VIEW_H) + clock * rng.range(480, 720)) % VIEW_H;
    ctx.moveTo(x, y);
    ctx.lineTo(x - wind * 26 - 6, y + 17);
  }
  ctx.stroke();
  ctx.restore();
}

export function paintStormDuskScene(ctx, clock, weather) {
  const sky = ctx.createLinearGradient(0, 0, 0, 330);
  sky.addColorStop(0, '#1b1440');
  sky.addColorStop(0.38, '#4b2066');
  sky.addColorStop(0.66, '#a83a6e');
  sky.addColorStop(0.86, '#ff7a4d');
  sky.addColorStop(1, '#ffb36b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  paintStars(ctx, clock, 90, 777, 190);
  paintMoon(ctx, 1085, 118, 34, 0.42);
  // ember sun sinking into the sea
  const sunX = 640, sunY = 316;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 240);
  sunGlow.addColorStop(0, 'rgba(255,214,120,0.95)');
  sunGlow.addColorStop(0.25, 'rgba(255,140,80,0.55)');
  sunGlow.addColorStop(1, 'rgba(255,110,80,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(sunX, sunY, 44, 0, Math.PI * 2); ctx.fill();
  // storm clouds, layered and torn
  const rng = new SeededBayRandom(31337);
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = ['rgba(24,16,54,0.85)', 'rgba(52,26,84,0.8)', 'rgba(96,42,96,0.65)'][layer];
    for (let i = 0; i < 9; i++) {
      const cx = ((rng.range(0, VIEW_W) + clock * (6 + layer * 7)) % (VIEW_W + 320)) - 160;
      const cy = 66 + layer * 38 + rng.range(-12, 16);
      const rx = rng.range(90, 210), ry = rng.range(17, 32);
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + rx * 0.4, cy + ry * 0.5, rx * 0.6, ry * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  paintHeadland(ctx, 322, 'rgba(38,24,72,0.9)', 555, 1, false);
  paintHeadland(ctx, 330, 'rgba(20,16,52,0.96)', 999, 0.72, true);
  paintLayeredWaves(ctx, {
    horizonY: 322, clock, amp: 10, layers: 5,
    palette: ['#7a3a6e', '#4d2a6e', '#2c2a6e', '#1a2a63', '#101f4d', '#0a1738'],
  });
  // sun glitter path
  const glitter = new SeededBayRandom(2024);
  ctx.save();
  for (let i = 0; i < 70; i++) {
    const t = glitter.nextFloat();
    const y = 326 + t * 128;
    const spread = 26 + t * 150;
    const x = sunX + glitter.range(-spread, spread) + Math.sin(clock * 2 + i) * 6;
    ctx.globalAlpha = glitter.range(0.2, 0.75) * (1 - t * 0.5);
    ctx.fillStyle = glitter.chance(0.5) ? '#ffd98a' : '#ff9a5c';
    ctx.beginPath(); ctx.ellipse(x, y, glitter.range(5, 20), 1.8, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (weather) paintRainStreaks(ctx, clock, weather.rain, 0.55);
}

export function paintAuroraIceScene(ctx, clock) {
  const sky = ctx.createLinearGradient(0, 0, 0, 340);
  sky.addColorStop(0, '#04102e');
  sky.addColorStop(0.55, '#0a2a52');
  sky.addColorStop(1, '#14506e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  paintStars(ctx, clock, 220, 1717, 300);
  paintMoon(ctx, 150, 108, 27, 0.18);
  // aurora ribbons: stacked translucent sine curtains with ray texture
  for (let ribbon = 0; ribbon < 3; ribbon++) {
    const baseY = 92 + ribbon * 44;
    const hue = ['rgba(80,255,170,', 'rgba(80,220,255,', 'rgba(190,120,255,'][ribbon];
    ctx.beginPath();
    for (let x = -10; x <= VIEW_W + 10; x += 16) {
      const y = baseY + Math.sin(x / 210 + clock * 0.35 + ribbon * 1.7) * 30 + Math.sin(x / 74 - clock * 0.6) * 9;
      if (x === -10) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = VIEW_W + 10; x >= -10; x -= 16) {
      const y = baseY + 74 + Math.sin(x / 210 + clock * 0.35 + ribbon * 1.7) * 30 + Math.sin(x / 74 - clock * 0.6) * 9;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, baseY - 34, 0, baseY + 110);
    grad.addColorStop(0, hue + '0)');
    grad.addColorStop(0.35, hue + '0.4)');
    grad.addColorStop(1, hue + '0)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = hue + '0.16)';
    ctx.lineWidth = 3;
    for (let x = 0; x < VIEW_W; x += 22) {
      const sway = Math.sin(clock * 0.8 + x / 90) * 12;
      ctx.beginPath(); ctx.moveTo(x + sway, baseY - 40); ctx.lineTo(x - sway, baseY + 116); ctx.stroke();
    }
    ctx.restore();
  }
  paintHeadland(ctx, 330, 'rgba(16,42,78,0.95)', 2468, 1.15, false);
  // snow caps
  const snowRng = new SeededBayRandom(1357);
  ctx.fillStyle = 'rgba(232,248,255,0.85)';
  for (let i = 0; i < 16; i++) {
    const x = snowRng.range(0, VIEW_W), y = 330 - snowRng.range(38, 78);
    ctx.beginPath(); ctx.ellipse(x, y, snowRng.range(22, 54), snowRng.range(5, 10), 0, 0, Math.PI * 2); ctx.fill();
  }
  paintLayeredWaves(ctx, {
    horizonY: 330, clock, amp: 5, layers: 4,
    palette: ['#14506e', '#0e3d63', '#0a2c52', '#071f42', '#051633'],
  });
  // ice floes drifting with crystal edges
  const floeRng = new SeededBayRandom(8642);
  for (let i = 0; i < 13; i++) {
    const fx = ((floeRng.range(0, VIEW_W) + clock * floeRng.range(3, 9)) % (VIEW_W + 160)) - 80;
    const fy = 344 + floeRng.range(0, 104);
    const fw = floeRng.range(46, 130) * (0.6 + (fy - 344) / 160);
    const bob = Math.sin(clock * 1.3 + i * 2.1) * 2.4;
    ctx.fillStyle = 'rgba(190,235,255,0.92)';
    ctx.beginPath();
    ctx.moveTo(fx - fw / 2, fy + bob);
    ctx.lineTo(fx - fw * 0.28, fy - fw * 0.14 + bob);
    ctx.lineTo(fx + fw * 0.12, fy - fw * 0.2 + bob);
    ctx.lineTo(fx + fw / 2, fy - fw * 0.05 + bob);
    ctx.lineTo(fx + fw * 0.34, fy + fw * 0.1 + bob);
    ctx.lineTo(fx - fw * 0.3, fy + fw * 0.12 + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.moveTo(fx - fw * 0.28, fy - fw * 0.14 + bob);
    ctx.lineTo(fx + fw * 0.12, fy - fw * 0.2 + bob);
    ctx.lineTo(fx + fw * 0.3, fy - fw * 0.06 + bob);
    ctx.lineTo(fx - fw * 0.1, fy - fw * 0.02 + bob);
    ctx.closePath(); ctx.fill();
  }
}

// The lantern skiff + angler. Returns the rod tip so callers can draw the line.
export function paintLanternBoatAndAngler(ctx, x, y, options = {}) {
  const clock = options.clock || 0;
  const rodBend = clamp(options.rodBend ?? 0.25, 0, 1);
  const rodAngle = options.rodAngle ?? -0.62;
  const bob = Math.sin(clock * 1.6) * 3.2;
  const tilt = Math.sin(clock * 1.25) * 0.022 + rodBend * 0.02;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(tilt);
  // lantern glow halo
  const halo = ctx.createRadialGradient(58, -86, 4, 58, -86, 120);
  halo.addColorStop(0, 'rgba(255,205,110,0.55)');
  halo.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(58, -86, 120, 0, Math.PI * 2); ctx.fill();
  // hull with plank lines and painted stripe
  ctx.fillStyle = '#5a3a26';
  ctx.beginPath();
  ctx.moveTo(-118, -6);
  ctx.quadraticCurveTo(-104, 34, -52, 44);
  ctx.lineTo(72, 44);
  ctx.quadraticCurveTo(116, 30, 128, -14);
  ctx.lineTo(104, -16);
  ctx.quadraticCurveTo(60, 2, -30, 0);
  ctx.lineTo(-96, -14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,16,8,0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-108 + i * 6, 6 + i * 12);
    ctx.quadraticCurveTo(0, 20 + i * 11, 112 - i * 10, -2 + i * 13);
    ctx.stroke();
  }
  ctx.fillStyle = '#d94f6e';
  ctx.beginPath();
  ctx.moveTo(-116, -8); ctx.quadraticCurveTo(0, 8, 126, -16); ctx.lineTo(122, -4);
  ctx.quadraticCurveTo(0, 18, -110, 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4ead8';
  ctx.font = '900 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MOONHARROW', 2, 34);
  // mast, sail furled, lantern string
  ctx.strokeStyle = '#3a2618';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-34, -8); ctx.lineTo(-34, -128); ctx.stroke();
  ctx.fillStyle = '#e8dcc4';
  ctx.beginPath();
  ctx.moveTo(-34, -124); ctx.quadraticCurveTo(6, -96, -30, -66); ctx.quadraticCurveTo(-44, -96, -34, -124);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-34, -126);
  ctx.quadraticCurveTo(28, -104, 96, -58);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const lx = lerp(-34, 96, t), ly = lerp(-126, -58, t) + Math.sin(t * Math.PI) * 15 + 7;
    ctx.fillStyle = ['#ffd24d', '#ff8a6b', '#7dffd4', '#ff9ad5'][i % 4];
    ctx.beginPath(); ctx.ellipse(lx, ly, 5.5, 7.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(lx - 1.5, ly - 2, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  // crates, barrel, coiled rope, catch bucket
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(-96, -34, 34, 28);
  ctx.strokeStyle = '#4a2f1a'; ctx.lineWidth = 2; ctx.strokeRect(-96, -34, 34, 28);
  ctx.beginPath(); ctx.moveTo(-96, -34); ctx.lineTo(-62, -6); ctx.moveTo(-62, -34); ctx.lineTo(-96, -6); ctx.stroke();
  ctx.fillStyle = '#8a6544';
  ctx.beginPath(); ctx.ellipse(-48, -22, 13, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a3a26'; ctx.stroke();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(88, -12, 15 - i * 3.4, 6 - i * 1.2, 0, 0, Math.PI * 2); ctx.stroke(); }
  // angler: oilskin coat, hat, scarf, arms to the rod
  const ax = 26, ay = -8;
  ctx.fillStyle = '#173a5e';
  ctx.beginPath(); // legs
  ctx.moveTo(ax - 12, ay); ctx.lineTo(ax - 6, ay - 40); ctx.lineTo(ax + 4, ay - 40); ctx.lineTo(ax + 14, ay);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2b33d'; // oilskin coat
  ctx.beginPath();
  ctx.moveTo(ax - 17, ay - 36);
  ctx.quadraticCurveTo(ax - 19, ay - 82, ax - 4, ay - 92);
  ctx.quadraticCurveTo(ax + 16, ay - 92, ax + 18, ay - 70);
  ctx.quadraticCurveTo(ax + 19, ay - 46, ax + 15, ay - 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d98a2b';
  ctx.fillRect(ax - 17, ay - 44, 34, 7);
  ctx.fillStyle = '#f2c49b'; // face
  ctx.beginPath(); ctx.arc(ax + 3, ay - 102, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#26324a'; // beard
  ctx.beginPath(); ctx.arc(ax + 8, ay - 95, 8, 0.15 * Math.PI, 0.95 * Math.PI); ctx.fill();
  ctx.fillStyle = '#d94f6e'; // scarf
  ctx.beginPath(); ctx.ellipse(ax + 1, ay - 90, 13, 6, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(ax - 8, ay - 88);
  ctx.quadraticCurveTo(ax - 30 - Math.sin(clock * 3) * 4, ay - 74, ax - 34, ay - 56);
  ctx.lineTo(ax - 22, ay - 54);
  ctx.quadraticCurveTo(ax - 16, ay - 72, ax - 2, ay - 82);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#173a5e'; // sou'wester hat
  ctx.beginPath(); ctx.ellipse(ax + 3, ay - 112, 21, 6, -0.12, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 3, ay - 113, 12, Math.PI, 0); ctx.fill();
  // rod: grip at hands, bending toward the fish
  const gripX = ax + 16, gripY = ay - 66;
  const rodLength = 215;
  const tipAngle = rodAngle + rodBend * 0.55;
  const midX = gripX + Math.cos(rodAngle) * rodLength * 0.55;
  const midY = gripY + Math.sin(rodAngle) * rodLength * 0.55;
  const tipX = gripX + Math.cos(tipAngle) * rodLength;
  const tipY = gripY + Math.sin(tipAngle) * rodLength + rodBend * 34;
  ctx.strokeStyle = '#f2c49b'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax + 12, ay - 78); ctx.lineTo(gripX + 8, gripY + 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 10, ay - 68); ctx.lineTo(gripX - 4, gripY + 12); ctx.stroke();
  ctx.strokeStyle = '#2b1c10'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(gripX - 16, gripY + 14); ctx.lineTo(gripX + 14, gripY - 6); ctx.stroke();
  ctx.strokeStyle = '#e8dcc4'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(gripX, gripY);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,210,77,0.9)'; ctx.lineWidth = 1.6;
  for (let i = 1; i <= 4; i++) {
    const t = i / 4.6;
    const gx = (1 - t) * (1 - t) * gripX + 2 * (1 - t) * t * midX + t * t * tipX;
    const gy = (1 - t) * (1 - t) * gripY + 2 * (1 - t) * t * midY + t * t * tipY;
    ctx.beginPath(); ctx.arc(gx, gy + 3, 3.2, 0, Math.PI * 2); ctx.stroke();
  }
  // reel
  ctx.fillStyle = '#c9d4e8';
  ctx.beginPath(); ctx.arc(gripX - 2, gripY + 13, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#26324a'; ctx.lineWidth = 2; ctx.stroke();
  // bow lantern on a post
  ctx.strokeStyle = '#3a2618'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(104, -14); ctx.lineTo(104, -72); ctx.stroke();
  ctx.fillStyle = '#ffd24d';
  roundRectPath(ctx, 94, -92, 20, 24, 5); ctx.fill();
  ctx.strokeStyle = '#26324a'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(104, -80, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // rod tip in world space (approx: ignore tiny tilt for line anchoring)
  return { x: x + tipX, y: y + bob + tipY, gripX: x + gripX, gripY: y + bob + gripY };
}

export function paintFishingLine(ctx, from, to, options = {}) {
  const sag = options.sag ?? 26;
  const tension = clamp(options.tension ?? 0.4, 0, 1);
  ctx.save();
  ctx.strokeStyle = options.color || `rgba(255,255,255,${0.55 + tension * 0.45})`;
  ctx.lineWidth = options.width || 2;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2 + sag * (1 - tension * 0.92);
  ctx.quadraticCurveTo(midX, midY, to.x, to.y);
  ctx.stroke();
  if (options.glow) {
    ctx.strokeStyle = 'rgba(92,255,217,0.35)';
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.restore();
}

export function paintGlowLure(ctx, x, y, clock, color = '#ffd24d') {
  ctx.save();
  const halo = ctx.createRadialGradient(x, y, 1, x, y, 30);
  halo.addColorStop(0, color);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, 7, 4.6, Math.sin(clock * 4) * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = '#dfe9ff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 3, y + 7, 4.4, Math.PI * 0.1, Math.PI * 1.25); ctx.stroke();
  ctx.restore();
}
