// Moonharrow Bay — the fish painter. Every species is drawn from canvas paths at
// render time: gradient bodies, scale arcs, translucent ribbon fins, glow spots,
// lantern lures, crystal spines, teeth and crown fins. No image assets anywhere.
// Fish face +x; flip with scale(-1,1) for leftward swimmers.

import { SeededBayRandom, clamp } from './seeded-rng-and-weather-engine.js';

function bodyPath(ctx, length, height, eel) {
  const L = length / 2, H = height / 2;
  ctx.beginPath();
  if (eel) {
    ctx.moveTo(-L, 0);
    ctx.bezierCurveTo(-L * 0.4, -H * 1.5, L * 0.3, -H * 1.2, L * 0.82, -H * 0.55);
    ctx.quadraticCurveTo(L * 1.05, 0, L * 0.82, H * 0.55);
    ctx.bezierCurveTo(L * 0.3, H * 1.2, -L * 0.4, H * 1.5, -L, 0);
  } else {
    ctx.moveTo(-L, 0);
    ctx.bezierCurveTo(-L * 0.55, -H * 1.25, L * 0.25, -H * 1.3, L * 0.78, -H * 0.62);
    ctx.quadraticCurveTo(L * 1.08, -H * 0.1, L * 1.02, H * 0.18);
    ctx.quadraticCurveTo(L * 0.8, H * 0.85, L * 0.2, H * 1.05);
    ctx.bezierCurveTo(-L * 0.4, H * 1.15, -L * 0.8, H * 0.55, -L, 0);
  }
  ctx.closePath();
}

function drawTailFin(ctx, species, length, height, wag) {
  const L = length / 2, H = height / 2;
  ctx.save();
  ctx.translate(-L * 0.92, 0);
  ctx.rotate(wag * 0.35);
  ctx.fillStyle = species.fin;
  ctx.globalAlpha = 0.88;
  ctx.beginPath();
  if (species.traits.forkTail) {
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-L * 0.55, -H * 1.5, -L * 0.72, -H * 1.75);
    ctx.quadraticCurveTo(-L * 0.42, -H * 0.3, -L * 0.5, 0);
    ctx.quadraticCurveTo(-L * 0.42, H * 0.3, -L * 0.72, H * 1.75);
    ctx.quadraticCurveTo(-L * 0.55, H * 1.5, 0, 0);
  } else if (species.traits.ribbonFins) {
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-L * 0.7, -H * 1.8, -L * 1.05, -H * 0.4, -L * 0.9, H * 0.6);
    ctx.bezierCurveTo(-L * 0.75, H * 1.7, -L * 0.3, H * 1.2, 0, H * 0.4);
    ctx.closePath();
  } else {
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-L * 0.6, -H * 1.45, -L * 0.66, -H * 1.2);
    ctx.quadraticCurveTo(-L * 0.4, 0, -L * 0.66, H * 1.2);
    ctx.quadraticCurveTo(-L * 0.6, H * 1.45, 0, 0);
  }
  ctx.fill();
  // fin rays
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1, height * 0.012);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-L * 0.35, i * H * 0.45, -L * 0.62, i * H * 0.62);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDorsalAndSideFins(ctx, species, length, height, wag, clock) {
  const L = length / 2, H = height / 2;
  ctx.save();
  ctx.fillStyle = species.fin;
  if (species.traits.crownFin) {
    // A regal crown of five translucent spines — the boss signature.
    ctx.globalAlpha = 0.92;
    for (let i = 0; i < 5; i++) {
      const x = L * (0.42 - i * 0.2);
      const spikeH = H * (1.15 - Math.abs(i - 1.6) * 0.22) * (1 + Math.sin(clock * 3 + i) * 0.05);
      ctx.beginPath();
      ctx.moveTo(x - L * 0.09, -H * 0.82);
      ctx.quadraticCurveTo(x, -H * 0.82 - spikeH, x + L * 0.1, -H * 0.8);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.arc(x, -H * 0.86 - spikeH, Math.max(2, height * 0.035), 0, Math.PI * 2);
      ctx.fillStyle = species.glow; ctx.fill(); ctx.fillStyle = species.fin;
    }
  } else if (species.traits.crystalSpines) {
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 6; i++) {
      const x = L * (0.5 - i * 0.19);
      const spikeH = H * (0.95 - i * 0.09);
      ctx.beginPath();
      ctx.moveTo(x - L * 0.07, -H * 0.8);
      ctx.lineTo(x + L * 0.03, -H * 0.8 - spikeH);
      ctx.lineTo(x + L * 0.09, -H * 0.78);
      ctx.closePath(); ctx.fill();
    }
  } else if (species.traits.dorsalFin) {
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(L * 0.18, -H * 1.05);
    ctx.quadraticCurveTo(-L * 0.05, -H * 2.0, -L * 0.34, -H * 1.0);
    ctx.quadraticCurveTo(-L * 0.05, -H * 0.82, L * 0.18, -H * 1.05);
    ctx.fill();
  } else if (!species.traits.eelBody && !species.traits.rayWings) {
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(L * 0.3, -H * 0.95);
    ctx.quadraticCurveTo(-L * 0.1, -H * 1.65, -L * 0.55, -H * 0.75);
    ctx.quadraticCurveTo(-L * 0.1, -H * 0.7, L * 0.3, -H * 0.95);
    ctx.fill();
  }
  // pectoral fin, flapping
  ctx.globalAlpha = 0.85;
  ctx.save();
  ctx.translate(L * 0.32, H * 0.35);
  ctx.rotate(0.5 + wag * 0.5);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * 0.42, H * 0.55, -L * 0.5, H * 1.05);
  ctx.quadraticCurveTo(-L * 0.12, H * 0.75, L * 0.08, H * 0.3);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawRayWings(ctx, species, length, height, wag) {
  const L = length / 2, H = height / 2;
  ctx.save();
  ctx.fillStyle = species.fin;
  ctx.globalAlpha = 0.55;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(L * 0.5, side * H * 0.3);
    ctx.bezierCurveTo(L * 0.1, side * H * (2.3 + wag * 0.5), -L * 0.7, side * H * 2.0, -L * 0.95, side * H * 0.5);
    ctx.bezierCurveTo(-L * 0.4, side * H * 0.9, L * 0.1, side * H * 0.7, L * 0.5, side * H * 0.3);
    ctx.fill();
  }
  ctx.restore();
}

function paintBodyPattern(ctx, species, length, height, seedKey) {
  const L = length / 2, H = height / 2;
  const rng = new SeededBayRandom(seedKey);
  ctx.save();
  bodyPath(ctx, length, height, species.traits.eelBody);
  ctx.clip();
  // scale arcs in offset rows
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = Math.max(1, height * 0.014);
  const scaleR = height * 0.16;
  for (let row = -3; row <= 3; row++) {
    for (let col = -6; col <= 6; col++) {
      const cx = col * scaleR * 1.35 + (row % 2 ? scaleR * 0.65 : 0);
      const cy = row * scaleR * 0.95;
      ctx.beginPath(); ctx.arc(cx, cy, scaleR, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    }
  }
  if (species.traits.stripes) {
    ctx.fillStyle = 'rgba(10,20,40,0.28)';
    for (let i = 0; i < species.traits.stripes; i++) {
      const x = L * 0.45 - i * L * 0.34;
      ctx.beginPath();
      ctx.moveTo(x, -H * 1.3);
      ctx.quadraticCurveTo(x - L * 0.16, 0, x, H * 1.3);
      ctx.lineTo(x + L * 0.13, H * 1.3);
      ctx.quadraticCurveTo(x - L * 0.03, 0, x + L * 0.13, -H * 1.3);
      ctx.closePath(); ctx.fill();
    }
  }
  if (species.traits.patches) {
    ctx.fillStyle = species.fin;
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < species.traits.patches; i++) {
      ctx.beginPath();
      ctx.ellipse(rng.range(-L * 0.7, L * 0.6), rng.range(-H * 0.7, H * 0.7), rng.range(L * 0.1, L * 0.26), rng.range(H * 0.25, H * 0.55), rng.range(0, 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (species.traits.spots) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < species.traits.spots; i++) {
      ctx.beginPath();
      ctx.arc(rng.range(-L * 0.8, L * 0.7), rng.range(-H * 0.8, H * 0.8), rng.range(2, height * 0.05), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (species.traits.glowSpots) {
    for (let i = 0; i < species.traits.glowSpots; i++) {
      const gx = L * 0.7 - (i / species.traits.glowSpots) * L * 1.55;
      const gy = Math.sin(i * 1.7) * H * 0.55;
      const r = Math.max(2.2, height * 0.045);
      const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, r * 3.2);
      glow.addColorStop(0, species.glow);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(gx, gy, r * 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(gx, gy, r * 0.55, 0, Math.PI * 2); ctx.fill();
    }
  }
  // lateral line sheen
  ctx.strokeStyle = species.glow;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = Math.max(1.2, height * 0.02);
  ctx.beginPath();
  ctx.moveTo(-L * 0.9, 0);
  ctx.quadraticCurveTo(0, -H * 0.18, L * 0.75, -H * 0.05);
  ctx.stroke();
  ctx.restore();
}

function drawHeadDetails(ctx, species, length, height, clock, mouthOpen) {
  const L = length / 2, H = height / 2;
  // gill curve
  ctx.strokeStyle = 'rgba(8,18,36,0.45)';
  ctx.lineWidth = Math.max(1.4, height * 0.022);
  ctx.beginPath();
  ctx.moveTo(L * 0.52, -H * 0.85);
  ctx.quadraticCurveTo(L * 0.34, 0, L * 0.52, H * 0.85);
  ctx.stroke();
  // mouth (opens when hooked / biting)
  const mouthY = H * 0.22;
  ctx.fillStyle = '#2a0f1e';
  ctx.beginPath();
  ctx.moveTo(L * 1.0, mouthY - H * 0.12);
  ctx.quadraticCurveTo(L * (0.72 - mouthOpen * 0.1), mouthY + H * mouthOpen * 0.55, L * 0.98, mouthY + H * (0.14 + mouthOpen * 0.4));
  ctx.quadraticCurveTo(L * 1.06, mouthY + H * 0.1, L * 1.0, mouthY - H * 0.12);
  ctx.fill();
  if (species.traits.teeth) {
    ctx.fillStyle = '#ffffff';
    const teeth = 7;
    for (let i = 0; i < teeth; i++) {
      const tx = L * (0.99 - i * 0.045);
      const ty = mouthY - H * 0.1 + i * H * 0.012;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - L * 0.018, ty + H * (0.22 + mouthOpen * 0.1));
      ctx.lineTo(tx - L * 0.04, ty);
      ctx.closePath(); ctx.fill();
    }
  }
  if (species.traits.whiskers) {
    ctx.strokeStyle = species.glow;
    ctx.lineWidth = Math.max(1.4, height * 0.02);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.92, mouthY + side * H * 0.08);
      ctx.bezierCurveTo(L * 1.25, mouthY + side * H * 0.5, L * 1.05, mouthY + side * H * 1.15, L * 0.72, mouthY + side * H * 1.3);
      ctx.stroke();
    }
  }
  if (species.traits.lantern) {
    // the angler's own glowing lure on a stalk — it fishes back
    const sway = Math.sin(clock * 2.2) * H * 0.12;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = Math.max(1.4, height * 0.02);
    ctx.beginPath();
    ctx.moveTo(L * 0.45, -H * 0.95);
    ctx.quadraticCurveTo(L * 0.95, -H * 1.7, L * 1.18 + sway, -H * 1.25);
    ctx.stroke();
    const lx = L * 1.18 + sway, ly = -H * 1.2;
    const halo = ctx.createRadialGradient(lx, ly, 0, lx, ly, H * 0.85);
    halo.addColorStop(0, species.glow);
    halo.addColorStop(0.35, species.glow + '88');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(lx, ly, H * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(2.5, H * 0.13), 0, Math.PI * 2); ctx.fill();
  }
  // eye: white, iris, pupil, sparkle, angry brow for fighters
  const ex = L * 0.68, ey = -H * 0.32, er = Math.max(3, H * 0.21);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = species.glow;
  ctx.beginPath(); ctx.arc(ex + er * 0.15, ey, er * 0.68, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0a1428';
  ctx.beginPath(); ctx.arc(ex + er * 0.28, ey, er * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ex + er * 0.42, ey - er * 0.35, er * 0.18, 0, Math.PI * 2); ctx.fill();
  if (species.fight >= 0.85) {
    ctx.strokeStyle = 'rgba(8,18,36,0.75)';
    ctx.lineWidth = Math.max(2, height * 0.035);
    ctx.beginPath();
    ctx.moveTo(ex - er * 1.15, ey - er * 1.25);
    ctx.lineTo(ex + er * 1.05, ey - er * 0.55);
    ctx.stroke();
  }
}

// Main entry: draw one fish centered at (x,y). options: length, angle, flip,
// wagPhase, clock, mouthOpen 0..1, silhouette (sonar shadow), seedKey.
export function drawFish(ctx, species, x, y, options = {}) {
  const length = options.length || 120;
  const height = length * (species.traits.eelBody ? 0.2 : species.traits.rayWings ? 0.34 : 0.42);
  const clock = options.clock || 0;
  const wag = Math.sin(clock * 6 + (options.wagPhase || 0));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(options.angle || 0);
  if (options.flip) ctx.scale(-1, 1);
  if (options.silhouette) {
    ctx.fillStyle = 'rgba(6,24,48,0.85)';
    bodyPath(ctx, length, height, species.traits.eelBody);
    ctx.fill();
    ctx.restore();
    return;
  }
  // soft glow aura for epic / legendary fish
  if (species.rarity === 'epic' || species.rarity === 'legendary') {
    const aura = ctx.createRadialGradient(0, 0, length * 0.1, 0, 0, length * 0.72);
    aura.addColorStop(0, species.glow + '3d');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(0, 0, length * 0.72, 0, Math.PI * 2); ctx.fill();
  }
  if (species.traits.rayWings) drawRayWings(ctx, species, length, height, wag);
  drawTailFin(ctx, species, length, height, wag);
  drawDorsalAndSideFins(ctx, species, length, height, wag, clock);
  const gradient = ctx.createLinearGradient(0, -height * 0.7, 0, height * 0.7);
  gradient.addColorStop(0, species.body[0]);
  gradient.addColorStop(0.52, species.body[1]);
  gradient.addColorStop(1, species.body[2]);
  bodyPath(ctx, length, height, species.traits.eelBody);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = 'rgba(6,18,38,0.55)';
  ctx.lineWidth = Math.max(1.2, height * 0.018);
  ctx.stroke();
  paintBodyPattern(ctx, species, length, height, options.seedKey || 12345);
  drawHeadDetails(ctx, species, length, height, clock, clamp(options.mouthOpen || 0, 0, 1));
  ctx.restore();
}

export function fishMouthPoint(species, x, y, length, angle, flip) {
  const localX = length * 0.5 * (flip ? -1 : 1);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return { x: x + localX * cos, y: y + localX * sin + length * 0.045 };
}
