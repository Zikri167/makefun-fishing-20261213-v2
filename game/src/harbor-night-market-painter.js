// Moonharrow Bay — the harbor night market backdrop: crooked stalls with striped
// awnings, paper lanterns on sagging strings, crates of glittering fish, a stone
// quay with puddle reflections and the moon-eaten moon over the rooftops.

import { SeededBayRandom, lerp } from './seeded-rng-and-weather-engine.js';
import { VIEW_W, VIEW_H, roundRectPath } from './storm-sea-and-aurora-scene-painter.js';
import { drawFish } from './bioluminescent-fish-painter.js';
import { speciesById } from './species-catalog-and-legendary-bosses.js';

function paintLanternString(ctx, x0, y0, x1, y1, sag, count, clock, seed) {
  const rng = new SeededBayRandom(seed);
  ctx.save();
  ctx.strokeStyle = 'rgba(20,16,40,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1);
  ctx.stroke();
  const colors = ['#ffd24d', '#ff8a6b', '#ff9ad5', '#7dffd4', '#8ac5ff'];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
    const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + sag) + t * t * y1;
    const sway = Math.sin(clock * 1.8 + i * 1.3 + seed) * 3;
    const color = colors[Math.floor(rng.nextFloat() * colors.length)];
    const halo = ctx.createRadialGradient(x + sway, y + 13, 2, x + sway, y + 13, 30);
    halo.addColorStop(0, color + 'aa');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(x + sway, y + 13, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,16,40,0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sway, y + 5); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(x + sway, y + 14, 8.5, 10.5, sway * 0.02, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,20,0.55)';
    ctx.lineWidth = 1.2;
    for (const rib of [-0.55, 0, 0.55]) {
      ctx.beginPath();
      ctx.ellipse(x + sway + rib * 8, y + 14, 3.4, 10.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x + sway - 2.4, y + 10, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function paintMarketStall(ctx, x, groundY, w, awningA, awningB, sign, clock, seed) {
  const rng = new SeededBayRandom(seed);
  const postH = 128;
  ctx.save();
  // warm interior glow
  const glow = ctx.createRadialGradient(x + w / 2, groundY - 62, 8, x + w / 2, groundY - 62, w * 0.75);
  glow.addColorStop(0, 'rgba(255,190,100,0.5)');
  glow.addColorStop(1, 'rgba(255,160,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 30, groundY - postH - 40, w + 60, postH + 70);
  ctx.fillStyle = '#2c1e3e';
  ctx.fillRect(x + 8, groundY - postH + 26, w - 16, postH - 26);
  // shelves with jars and bottles
  for (let shelf = 0; shelf < 2; shelf++) {
    const sy = groundY - 96 + shelf * 34;
    ctx.fillStyle = '#5a3a26';
    ctx.fillRect(x + 16, sy + 16, w - 32, 5);
    for (let i = 0; i < 6; i++) {
      const jx = x + 24 + i * ((w - 48) / 5);
      ctx.fillStyle = ['#7fd4ff', '#ffd24d', '#ff9ad5', '#7dffb0', '#ffb36b'][Math.floor(rng.nextFloat() * 5)];
      ctx.globalAlpha = 0.9;
      roundRectPath(ctx, jx - 7, sy - rng.range(2, 8), 14, 20, 4);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(jx - 4, sy - 4, 3, 12);
    }
  }
  // counter with fish on ice
  ctx.fillStyle = '#6e4a2e';
  ctx.fillRect(x, groundY - 42, w, 42);
  ctx.fillStyle = '#8a6544';
  ctx.fillRect(x - 4, groundY - 48, w + 8, 9);
  ctx.fillStyle = '#dff4ff';
  ctx.beginPath(); ctx.ellipse(x + w / 2, groundY - 47, w * 0.46, 8, 0, 0, Math.PI * 2); ctx.fill();
  const displayFish = ['cinder-sprat', 'lantern-mullet', 'paper-koi', 'copper-jack'];
  for (let i = 0; i < 4; i++) {
    drawFish(ctx, speciesById(displayFish[(seed + i) % displayFish.length]),
      x + w * (0.18 + i * 0.21), groundY - 54, { length: 54, angle: -0.06 + i * 0.04, clock, seedKey: seed * 7 + i });
  }
  // posts + striped awning with scalloped edge
  ctx.fillStyle = '#3a2618';
  ctx.fillRect(x + 2, groundY - postH, 7, postH);
  ctx.fillRect(x + w - 9, groundY - postH, 7, postH);
  const awnY = groundY - postH - 16;
  for (let stripe = 0; stripe < 8; stripe++) {
    ctx.fillStyle = stripe % 2 ? awningA : awningB;
    const sx = x - 12 + stripe * ((w + 24) / 8);
    ctx.beginPath();
    ctx.moveTo(sx, awnY + 30);
    ctx.lineTo(sx + (w + 24) / 16, awnY);
    ctx.lineTo(sx + (w + 24) / 8, awnY + 30);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.arc(sx + (w + 24) / 16, awnY + 31, (w + 24) / 16, 0, Math.PI);
    ctx.fill();
  }
  // hanging sign
  ctx.save();
  ctx.translate(x + w / 2, awnY + 44);
  ctx.rotate(Math.sin(clock * 1.4 + seed) * 0.03);
  ctx.fillStyle = '#f4ead8';
  roundRectPath(ctx, -w * 0.34, -13, w * 0.68, 27, 7);
  ctx.fill();
  ctx.strokeStyle = '#8a6544'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#26324a';
  ctx.font = '900 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(sign, 0, 1);
  ctx.restore();
  ctx.restore();
}

export function paintHarborNightMarket(ctx, clock) {
  const sky = ctx.createLinearGradient(0, 0, 0, 360);
  sky.addColorStop(0, '#0a1233');
  sky.addColorStop(0.6, '#1c2a5e');
  sky.addColorStop(1, '#3a3a7e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const starRng = new SeededBayRandom(60606);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 110; i++) {
    ctx.globalAlpha = starRng.range(0.25, 0.95);
    ctx.beginPath(); ctx.arc(starRng.range(0, VIEW_W), starRng.range(56, 210), starRng.range(0.7, 1.9), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // rooftops silhouette with lit windows and chimneys
  const roofRng = new SeededBayRandom(11223);
  let rx = -30;
  while (rx < VIEW_W + 30) {
    const rw = roofRng.range(110, 210);
    const rh = roofRng.range(120, 205);
    ctx.fillStyle = '#141c42';
    ctx.fillRect(rx, 330 - rh, rw, rh);
    ctx.beginPath();
    ctx.moveTo(rx - 8, 330 - rh);
    ctx.lineTo(rx + rw / 2, 330 - rh - roofRng.range(26, 52));
    ctx.lineTo(rx + rw + 8, 330 - rh);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(rx + rw * 0.68, 330 - rh - 34, 15, 36);
    for (let wy = 0; wy < 3; wy++) {
      for (let wx = 0; wx < 3; wx++) {
        if (roofRng.chance(0.45)) continue;
        ctx.fillStyle = roofRng.chance(0.8) ? '#ffd98a' : '#9fe8ff';
        ctx.globalAlpha = roofRng.range(0.65, 1);
        ctx.fillRect(rx + 16 + wx * (rw - 44) / 2, 330 - rh + 20 + wy * 42, 17, 23);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#0a1233'; ctx.lineWidth = 2;
        ctx.strokeRect(rx + 16 + wx * (rw - 44) / 2, 330 - rh + 20 + wy * 42, 17, 23);
      }
    }
    rx += rw + roofRng.range(2, 18);
  }
  // stalls row (panels will sit in front; edges stay visible and alive)
  paintMarketStall(ctx, 18, 402, 252, '#d94f6e', '#f4ead8', 'FRESH CATCH', clock, 11);
  paintMarketStall(ctx, 514, 402, 252, '#2e8f86', '#f4ead8', 'TACKLE & BAIT', clock, 23);
  paintMarketStall(ctx, 1010, 402, 252, '#7a4fd0', '#ffd98a', 'QUEST BOARD', clock, 37);
  // stone quay with puddle reflections
  const quay = ctx.createLinearGradient(0, 402, 0, VIEW_H);
  quay.addColorStop(0, '#2c3358');
  quay.addColorStop(1, '#161c3a');
  ctx.fillStyle = quay;
  ctx.fillRect(0, 402, VIEW_W, VIEW_H - 402);
  ctx.strokeStyle = 'rgba(140,170,230,0.22)';
  ctx.lineWidth = 2;
  for (let x = 0; x < VIEW_W; x += 86) { ctx.beginPath(); ctx.moveTo(x, 402); ctx.lineTo(x - 26, VIEW_H); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, 428); ctx.lineTo(VIEW_W, 428); ctx.stroke();
  const puddleRng = new SeededBayRandom(9988);
  for (let i = 0; i < 22; i++) {
    const px = puddleRng.range(20, VIEW_W - 20), py = puddleRng.range(410, 446);
    ctx.globalAlpha = puddleRng.range(0.14, 0.4);
    ctx.fillStyle = ['#ffd24d', '#ff9ad5', '#7fd4ff', '#7dffd4'][i % 4];
    ctx.beginPath(); ctx.ellipse(px, py, puddleRng.range(16, 52), puddleRng.range(2.4, 5), 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // crates and barrels in the gaps
  for (const [cx, cy] of [[300, 386], [452, 392], [800, 388], [950, 394]]) {
    ctx.fillStyle = '#6e4a2e';
    ctx.fillRect(cx, cy - 30, 44, 32);
    ctx.strokeStyle = '#3a2618'; ctx.lineWidth = 2.4; ctx.strokeRect(cx, cy - 30, 44, 32);
    ctx.beginPath(); ctx.moveTo(cx, cy - 30); ctx.lineTo(cx + 44, cy + 2); ctx.moveTo(cx + 44, cy - 30); ctx.lineTo(cx, cy + 2); ctx.stroke();
    ctx.fillStyle = '#8a6544';
    ctx.beginPath(); ctx.ellipse(cx + 62, cy - 13, 14, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a2f1a'; ctx.stroke();
  }
  paintLanternString(ctx, -10, 92, 430, 78, 52, 9, clock, 101);
  paintLanternString(ctx, 420, 76, 870, 92, 58, 9, clock, 202);
  paintLanternString(ctx, 860, 90, 1290, 74, 52, 9, clock, 303);
  paintLanternString(ctx, 120, 150, 1160, 138, 66, 13, clock, 404);
}

export function paintAquariumTank(ctx, x, y, w, h, clock, collection) {
  ctx.save();
  const water = ctx.createLinearGradient(0, y, 0, y + h);
  water.addColorStop(0, '#155e7d');
  water.addColorStop(1, '#071f42');
  roundRectPath(ctx, x, y, w, h, 12);
  ctx.fillStyle = water; ctx.fill();
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 12);
  ctx.clip();
  // gravel, kelp, treasure chest, bubbles
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + h + 6, w * 0.55, 22, 0, 0, Math.PI * 2); ctx.fill();
  const rng = new SeededBayRandom(777001);
  for (let i = 0; i < 7; i++) {
    const kx = x + 18 + rng.range(0, w - 36);
    ctx.strokeStyle = i % 2 ? '#2e9e6a' : '#37c98a';
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(kx, y + h - 8);
    ctx.bezierCurveTo(kx + Math.sin(clock * 1.6 + i) * 12, y + h * 0.66, kx - Math.sin(clock * 1.3 + i) * 12, y + h * 0.4, kx + Math.sin(clock + i) * 8, y + h * 0.2);
    ctx.stroke();
  }
  ctx.fillStyle = '#6e4a2e';
  ctx.fillRect(x + w - 62, y + h - 34, 46, 26);
  ctx.fillStyle = '#ffd24d';
  ctx.beginPath(); ctx.ellipse(x + w - 39, y + h - 34, 23, 8, 0, Math.PI, 0); ctx.fill();
  ctx.fillRect(x + w - 43, y + h - 30, 8, 11);
  for (let i = 0; i < 16; i++) {
    const bx = x + rng.range(10, w - 10);
    const by = y + h - ((clock * rng.range(14, 30) + rng.range(0, h)) % h);
    ctx.strokeStyle = 'rgba(200,240,255,0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(bx, by, rng.range(1.6, 4.2), 0, Math.PI * 2); ctx.stroke();
  }
  // the collected fish themselves, swimming their laps
  const entries = [...collection.entries()].slice(0, 6);
  entries.forEach(([speciesId], i) => {
    const lap = (clock * (0.05 + i * 0.011) + i * 0.37) % 2;
    const goingRight = lap < 1;
    const fx = x + 44 + (goingRight ? lap : 2 - lap) * (w - 88);
    const fy = y + 34 + (i % 3) * ((h - 70) / 2) + Math.sin(clock * 2 + i * 2) * 5;
    drawFish(ctx, speciesById(speciesId), fx, fy, {
      length: 62 - (i % 3) * 8, flip: !goingRight, clock, seedKey: 5000 + i * 17,
    });
  });
  if (entries.length === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '700 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Catch fish to fill the tank', x + w / 2, y + h / 2);
  }
  // glass sheen
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.beginPath();
  ctx.moveTo(x + 16, y + h);
  ctx.lineTo(x + w * 0.34, y);
  ctx.lineTo(x + w * 0.52, y);
  ctx.lineTo(x + w * 0.3, y + h);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  roundRectPath(ctx, x, y, w, h, 12);
  ctx.strokeStyle = 'rgba(160,225,255,0.85)';
  ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

export { lerp };
