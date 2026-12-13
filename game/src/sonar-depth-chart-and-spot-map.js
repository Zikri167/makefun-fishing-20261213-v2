// Moonharrow Bay — the sonar cross-section: four labeled depth zones, sweeping
// sonar rings, species name tags, kelp forests, the treasure wreck on the floor
// and the spot map that moves the skiff between the three fishing grounds.

import { SeededBayRandom, clamp, lerp } from './seeded-rng-and-weather-engine.js';
import { DEPTH_ZONES, speciesById } from './species-catalog-and-legendary-bosses.js';
import { VIEW_W, VIEW_H, paintPanel, paintChip, roundRectPath, paintGlowLure } from './storm-sea-and-aurora-scene-painter.js';
import { drawFish } from './bioluminescent-fish-painter.js';

export const FISHING_SPOTS = [
  { id: 'storm-reef', name: 'STORM REEF', icon: '⛈', blurb: 'Squall water, bold fish', mapX: 0.22, mapY: 0.62, bossId: 'vesskar' },
  { id: 'lantern-harbor', name: 'LANTERN HARBOR', icon: '🏮', blurb: 'Calm, rich, close to market', mapX: 0.52, mapY: 0.34, bossId: 'vesskar' },
  { id: 'aurora-ice', name: 'AURORA ICE', icon: '✦', blurb: 'Frost Crown territory', mapX: 0.82, mapY: 0.58, bossId: 'aurorath' },
];
export function spotById(id) { return FISHING_SPOTS.find((s) => s.id === id) || FISHING_SPOTS[0]; }

const CHART = { x: 24, y: 66, w: 884, h: 372 };
export function chartPoint(depthFrac, xFrac) {
  return { x: CHART.x + xFrac * CHART.w, y: CHART.y + depthFrac * CHART.h };
}

function paintKelpForest(ctx, clock) {
  const rng = new SeededBayRandom(24601);
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const kx = CHART.x + 16 + rng.range(0, CHART.w - 32);
    const kh = rng.range(70, 210);
    const baseY = CHART.y + CHART.h - 6;
    ctx.strokeStyle = ['rgba(46,158,106,0.75)', 'rgba(55,201,138,0.65)', 'rgba(31,122,77,0.8)'][i % 3];
    ctx.lineWidth = rng.range(4, 8);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(kx, baseY);
    ctx.bezierCurveTo(
      kx + Math.sin(clock * 1.1 + i * 1.7) * 18, baseY - kh * 0.4,
      kx - Math.sin(clock * 0.9 + i) * 16, baseY - kh * 0.75,
      kx + Math.sin(clock * 1.4 + i * 2.3) * 12, baseY - kh);
    ctx.stroke();
    ctx.fillStyle = 'rgba(92,255,157,0.5)';
    for (let leaf = 0; leaf < 4; leaf++) {
      const t = 0.3 + leaf * 0.2;
      const lx = kx + Math.sin(clock * 1.2 + i + leaf) * 13 * t;
      const ly = baseY - kh * t;
      ctx.beginPath(); ctx.ellipse(lx + (leaf % 2 ? 11 : -11), ly, 11, 4.4, leaf % 2 ? 0.6 : -0.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function paintTreasureWreck(ctx, clock) {
  const wx = CHART.x + CHART.w * 0.68, wy = CHART.y + CHART.h - 16;
  ctx.save();
  ctx.translate(wx, wy);
  ctx.rotate(-0.06);
  // broken hull
  ctx.fillStyle = '#3a2c22';
  ctx.beginPath();
  ctx.moveTo(-118, 0);
  ctx.quadraticCurveTo(-96, -44, -40, -50);
  ctx.lineTo(64, -46);
  ctx.quadraticCurveTo(112, -38, 124, -8);
  ctx.quadraticCurveTo(60, 8, -30, 6);
  ctx.quadraticCurveTo(-92, 6, -118, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,120,80,0.6)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-104 + i * 8, -8 - i * 10);
    ctx.quadraticCurveTo(0, -2 - i * 11, 108 - i * 6, -12 - i * 9);
    ctx.stroke();
  }
  // mast with torn sail
  ctx.strokeStyle = '#2c2018';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-18, -46); ctx.lineTo(-30, -148); ctx.stroke();
  ctx.fillStyle = 'rgba(232,220,196,0.82)';
  ctx.beginPath();
  ctx.moveTo(-30, -146);
  ctx.quadraticCurveTo(34, -118, 22, -74);
  ctx.quadraticCurveTo(-6, -92, -24, -82);
  ctx.closePath(); ctx.fill();
  // gold spilling from the hold
  const goldRng = new SeededBayRandom(13579);
  for (let i = 0; i < 42; i++) {
    const gx = goldRng.range(-70, 96);
    const gy = -goldRng.range(0, 16) - Math.max(0, 14 - Math.abs(gx - 14) * 0.16);
    ctx.fillStyle = goldRng.chance(0.75) ? '#ffd24d' : '#fff0a8';
    ctx.beginPath(); ctx.arc(gx, gy, goldRng.range(2.4, 4.6), 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#6e4a2e';
  ctx.fillRect(38, -34, 44, 28);
  ctx.fillStyle = '#ffd24d';
  ctx.beginPath(); ctx.ellipse(60, -34, 22, 8, 0, Math.PI, 0); ctx.fill();
  ctx.fillRect(56, -30, 8, 12);
  // gem glints
  for (let i = 0; i < 7; i++) {
    const gx = goldRng.range(-60, 90), gy = goldRng.range(-26, -4);
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(clock * 2.4 + i * 1.9));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = ['#ff9ad5', '#7fd4ff', '#7dffb0'][i % 3];
    ctx.beginPath();
    ctx.moveTo(gx, gy - 6); ctx.lineTo(gx + 4, gy); ctx.lineTo(gx, gy + 6); ctx.lineTo(gx - 4, gy);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function paintCoralAndRocks(ctx) {
  const rng = new SeededBayRandom(97531);
  ctx.save();
  for (let i = 0; i < 20; i++) {
    const cx = CHART.x + 20 + rng.range(0, CHART.w - 40);
    const cy = CHART.y + CHART.h - rng.range(2, 14);
    ctx.fillStyle = ['#ff8a9c', '#ff9a5c', '#c98cff', '#ff6b8a'][i % 4];
    ctx.globalAlpha = 0.9;
    for (let branch = 0; branch < 4; branch++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rng.range(-0.7, 0.7));
      roundRectPath(ctx, -3.4, -rng.range(16, 38), 6.8, 38, 3.4);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#24405e';
  for (let i = 0; i < 12; i++) {
    const rx = CHART.x + rng.range(0, CHART.w);
    const ry = CHART.y + CHART.h - rng.range(0, 10);
    ctx.beginPath();
    ctx.ellipse(rx, ry, rng.range(20, 58), rng.range(8, 20), 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.restore();
}

// fishSchools: [{speciesId, depthFrac, xFrac, length, flip, label}]
export function paintSonarDepthChart(ctx, state) {
  const { clock, fishSchools, lureDepthFrac, lureXFrac, weather, sonarLevel } = state;
  ctx.save();
  // deep water backdrop
  const water = ctx.createLinearGradient(0, CHART.y, 0, CHART.y + CHART.h);
  water.addColorStop(0, '#1d7f8c');
  water.addColorStop(0.3, '#155e7d');
  water.addColorStop(0.62, '#0d3d63');
  water.addColorStop(1, '#04142e');
  roundRectPath(ctx, CHART.x, CHART.y, CHART.w, CHART.h, 16);
  ctx.fillStyle = water;
  ctx.fill();
  ctx.save();
  roundRectPath(ctx, CHART.x, CHART.y, CHART.w, CHART.h, 16);
  ctx.clip();
  // god rays from the surface
  for (let i = 0; i < 6; i++) {
    const rayX = CHART.x + 70 + i * 150 + Math.sin(clock * 0.4 + i) * 16;
    const rayGrad = ctx.createLinearGradient(rayX, CHART.y, rayX + 90, CHART.y + CHART.h * 0.62);
    rayGrad.addColorStop(0, 'rgba(190,240,255,0.2)');
    rayGrad.addColorStop(1, 'rgba(190,240,255,0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(rayX, CHART.y);
    ctx.lineTo(rayX + 44, CHART.y);
    ctx.lineTo(rayX + 150, CHART.y + CHART.h * 0.62);
    ctx.lineTo(rayX + 40, CHART.y + CHART.h * 0.62);
    ctx.closePath(); ctx.fill();
  }
  // zone bands + labels
  DEPTH_ZONES.forEach((zone, i) => {
    const zy = CHART.y + zone.top * CHART.h;
    const zh = (zone.bottom - zone.top) * CHART.h;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.045)'; ctx.fillRect(CHART.x, zy, CHART.w, zh); }
    ctx.strokeStyle = 'rgba(160,225,255,0.4)';
    ctx.setLineDash([8, 7]);
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(CHART.x, zy); ctx.lineTo(CHART.x + CHART.w, zy); ctx.stroke();
    ctx.setLineDash([]);
    const awake = weather && weather.wakesZone === zone.id;
    ctx.font = '900 16px "Trebuchet MS", Verdana, sans-serif';
    const zoneLabel = `${zone.name}  ${zone.depthLabel}${awake ? '  ⚡ AWAKE' : ''}`;
    ctx.fillStyle = 'rgba(4,18,40,0.72)';
    roundRectPath(ctx, CHART.x + 8, zy + 5, ctx.measureText(zoneLabel).width + 16, 24, 8);
    ctx.fill();
    ctx.fillStyle = awake ? '#ffd24d' : 'rgba(220,242,255,0.95)';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(zoneLabel, CHART.x + 16, zy + 18);
  });
  // depth ruler on the right edge
  ctx.fillStyle = 'rgba(220,242,255,0.85)';
  ctx.font = '800 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'right';
  for (let d = 0; d <= 120; d += 20) {
    const y = CHART.y + (d / 120) * CHART.h;
    ctx.fillText(`${d}m`, CHART.x + CHART.w - 10, y + 8);
    ctx.fillRect(CHART.x + CHART.w - 34, y, 16, 2);
  }
  paintKelpForest(ctx, clock);
  paintCoralAndRocks(ctx);
  paintTreasureWreck(ctx, clock);
  // plankton snow
  const snowRng = new SeededBayRandom(112358);
  ctx.fillStyle = 'rgba(220,245,255,0.55)';
  for (let i = 0; i < 90; i++) {
    const px = CHART.x + snowRng.range(0, CHART.w);
    const py = CHART.y + ((snowRng.range(0, CHART.h) + clock * snowRng.range(4, 11)) % CHART.h);
    ctx.globalAlpha = snowRng.range(0.15, 0.6);
    ctx.beginPath(); ctx.arc(px, py, snowRng.range(0.8, 2.1), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // sonar sweep rings from the boat
  const boatX = CHART.x + CHART.w * 0.3;
  for (let ring = 0; ring < 3; ring++) {
    const phase = ((clock * 0.32 + ring / 3) % 1);
    ctx.strokeStyle = `rgba(92,255,217,${0.4 * (1 - phase)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(boatX, CHART.y + 8, phase * CHART.w * 0.62, phase * CHART.h * 1.02, 0, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.stroke();
  }
  // the schools themselves, with name tags when sonar is strong enough
  for (const school of fishSchools) {
    const p = chartPoint(school.depthFrac, school.xFrac);
    const species = speciesById(school.speciesId);
    drawFish(ctx, species, p.x, p.y + Math.sin(clock * 1.8 + school.xFrac * 9) * 4, {
      length: school.length, flip: school.flip, clock, seedKey: school.seedKey || 42,
      angle: school.flip ? 0.05 : -0.05,
    });
    if (school.label && sonarLevel >= 1) {
      ctx.font = '800 13.5px "Trebuchet MS", Verdana, sans-serif';
      const label = school.label;
      const tw = ctx.measureText(label).width + 16;
      const lx = clamp(p.x - tw / 2, CHART.x + 6, CHART.x + CHART.w - tw - 6);
      const ly = p.y - school.length * 0.34 - 22;
      roundRectPath(ctx, lx, ly, tw, 21, 10);
      ctx.fillStyle = 'rgba(6,20,42,0.82)';
      ctx.fill();
      ctx.strokeStyle = species.glow;
      ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, lx + tw / 2, ly + 11);
    }
  }
  // line + glowing lure descending to its depth
  const lure = chartPoint(lureDepthFrac, lureXFrac);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(boatX + 96, CHART.y + 2);
  ctx.quadraticCurveTo(lerp(boatX + 96, lure.x, 0.4), lerp(CHART.y, lure.y, 0.55), lure.x, lure.y);
  ctx.stroke();
  paintGlowLure(ctx, lure.x, lure.y, clock);
  // depth readout bubble on the lure
  const depthM = Math.round(lureDepthFrac * 120);
  paintChip(ctx, lure.x + 16, lure.y - 14, `▼ ${depthM} m`, { size: 14, stroke: 'rgba(92,255,217,0.9)' });
  ctx.restore();
  roundRectPath(ctx, CHART.x, CHART.y, CHART.w, CHART.h, 16);
  ctx.strokeStyle = 'rgba(127,212,255,0.65)';
  ctx.lineWidth = 2.4; ctx.stroke();
  // boat silhouette riding the top edge
  ctx.save();
  ctx.translate(boatX, CHART.y - 4 + Math.sin(clock * 1.6) * 2.4);
  ctx.fillStyle = '#0d1c38';
  ctx.beginPath();
  ctx.moveTo(-72, 0); ctx.quadraticCurveTo(-58, 20, -24, 24); ctx.lineTo(58, 24);
  ctx.quadraticCurveTo(86, 16, 94, -4); ctx.lineTo(66, -6); ctx.quadraticCurveTo(0, 6, -54, -6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0d1c38'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-16, -4); ctx.lineTo(-16, -44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(34, -18); ctx.quadraticCurveTo(70, -34, 98, -22); ctx.stroke();
  ctx.fillStyle = '#ffd24d';
  ctx.beginPath(); ctx.arc(88, -14, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();
}

export function paintSpotMapPanel(ctx, x, y, w, h, activeSpotId, clock) {
  paintPanel(ctx, x, y, w, h, { title: '🗺  FISHING GROUNDS  (A / D to sail)', titleSize: 16 });
  ctx.save();
  const mapX = x + 14, mapY = y + 38, mapW = w - 28, mapH = h - 96;
  const seaGrad = ctx.createLinearGradient(0, mapY, 0, mapY + mapH);
  seaGrad.addColorStop(0, '#155e7d');
  seaGrad.addColorStop(1, '#0a2c52');
  roundRectPath(ctx, mapX, mapY, mapW, mapH, 12);
  ctx.fillStyle = seaGrad; ctx.fill();
  ctx.save();
  roundRectPath(ctx, mapX, mapY, mapW, mapH, 12);
  ctx.clip();
  // coastline blobs
  ctx.fillStyle = '#2e7a5c';
  const coastRng = new SeededBayRandom(31415);
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.ellipse(mapX + coastRng.range(0, mapW), mapY + coastRng.range(-6, 26), coastRng.range(38, 86), coastRng.range(15, 30), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f4ead8';
  ctx.font = '900 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MOONHARROW BAY', mapX + mapW / 2, mapY + 17);
  // dotted sailing route
  ctx.strokeStyle = 'rgba(255,233,163,0.8)';
  ctx.setLineDash([5, 6]);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  FISHING_SPOTS.forEach((spot, i) => {
    const px = mapX + spot.mapX * mapW, py = mapY + spot.mapY * mapH;
    if (i === 0) ctx.moveTo(px, py); else ctx.quadraticCurveTo(px - 40, py - 34, px, py);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  for (const spot of FISHING_SPOTS) {
    const px = mapX + spot.mapX * mapW, py = mapY + spot.mapY * mapH;
    const active = spot.id === activeSpotId;
    if (active) {
      const pulse = 15 + Math.sin(clock * 4) * 3.4;
      ctx.strokeStyle = '#ffd24d';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px, py, pulse, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = active ? '#ffd24d' : '#ffffff';
    ctx.beginPath(); ctx.arc(px, py, active ? 10 : 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0d2b4d'; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(spot.icon, px, py + 1);
    ctx.font = `900 ${active ? 14.5 : 12.5}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.fillStyle = active ? '#ffd24d' : '#dceeff';
    ctx.fillText(spot.name, px, py + 27);
  }
  ctx.restore();
  roundRectPath(ctx, mapX, mapY, mapW, mapH, 12);
  ctx.strokeStyle = 'rgba(127,212,255,0.6)';
  ctx.lineWidth = 2; ctx.stroke();
  const active = spotById(activeSpotId);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`${active.icon} ${active.name} — ${active.blurb}`, x + w / 2, y + h - 24);
  ctx.restore();
}

export { VIEW_W, VIEW_H };
