// Moonharrow Bay — HUD and panels: the quota top bar, tension meter with safe
// band, cast power + accuracy ring, combo flame, catch card, the night-market
// boards (log / prices / shop / quests / aquarium) and the day summary trophy.

import { clamp, formatCoins, formatWeight, formatClock } from './seeded-rng-and-weather-engine.js';
import { RARITY_TIERS, speciesById } from './species-catalog-and-legendary-bosses.js';
import { SHOP_UPGRADES, BAIT_RECIPES } from './catch-log-quest-and-market-economy.js';
import { VIEW_W, VIEW_H, paintPanel, paintChip, outlinedText, roundRectPath } from './storm-sea-and-aurora-scene-painter.js';
import { drawFish } from './bioluminescent-fish-painter.js';
import { paintAquariumTank } from './harbor-night-market-painter.js';

export function paintTopQuotaBar(ctx, state) {
  const { coins, catchCount, dayWorth, quota, secondsLeft, weather, windLabel, combo, spotName, muted, paused } = state;
  ctx.save();
  const bar = ctx.createLinearGradient(0, 0, 0, 54);
  bar.addColorStop(0, 'rgba(6,16,38,0.96)');
  bar.addColorStop(1, 'rgba(10,26,56,0.92)');
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, VIEW_W, 54);
  ctx.fillStyle = '#ffd24d';
  ctx.fillRect(0, 53, VIEW_W, 2);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '900 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('🌙 MOONHARROW BAY', 16, 21);
  ctx.font = '800 12.5px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText('LEVIATHAN NIGHT MARKET', 18, 42);
  // coins + catch count, big and unmissable
  paintChip(ctx, 320, 9, `◉ ${coins} COINS`, { size: 17, fill: 'rgba(90,60,8,0.9)', stroke: '#ffd24d', color: '#ffe98a' });
  paintChip(ctx, 474, 9, `🎣 ${catchCount} CAUGHT`, { size: 17 });
  // quota progress
  const qx = 682, qw = 234;
  ctx.font = '900 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(`NIGHT QUOTA  ${formatCoins(dayWorth)} / ${formatCoins(quota)}`, qx, 15);
  roundRectPath(ctx, qx, 26, qw, 16, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  const frac = clamp(dayWorth / quota, 0, 1);
  if (frac > 0) {
    const fill = ctx.createLinearGradient(qx, 0, qx + qw, 0);
    fill.addColorStop(0, '#37e0c8');
    fill.addColorStop(1, frac >= 1 ? '#ffd24d' : '#5cffd9');
    roundRectPath(ctx, qx, 26, Math.max(16, qw * frac), 16, 8);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.4;
  roundRectPath(ctx, qx, 26, qw, 16, 8);
  ctx.stroke();
  // weather, wind, timer, combo
  ctx.textAlign = 'right';
  ctx.font = '900 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = weather.skyTint;
  ctx.fillText(`${weather.icon} ${weather.name}`, VIEW_W - 16, 15);
  ctx.font = '800 13.5px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#dceeff';
  ctx.fillText(`${windLabel}   ·   ⏳ ${formatClock(secondsLeft)}   ·   ${spotName}`, VIEW_W - 16, 38);
  if (combo >= 2) {
    const pulse = 1 + Math.sin(state.clock * 7) * 0.06;
    ctx.save();
    ctx.translate(644, 27);
    ctx.scale(pulse, pulse);
    outlinedText(ctx, `🔥×${combo}`, 0, 0, { size: 20, color: '#ffb36b' });
    ctx.restore();
  }
  if (paused) paintChip(ctx, VIEW_W / 2 - 52, 60, '⏸ PAUSED', { size: 16, stroke: '#ffffff' });
  if (muted) paintChip(ctx, 16, 60, '🔇 MUTED (M)', { size: 13 });
  ctx.restore();
}

export function paintControlsStrip(ctx, text) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,16,38,0.94)';
  ctx.fillRect(0, VIEW_H - 32, VIEW_W, 32);
  ctx.fillStyle = '#ffd24d';
  ctx.fillRect(0, VIEW_H - 32, VIEW_W, 2);
  ctx.font = '800 14.5px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW_W / 2, VIEW_H - 15);
  ctx.restore();
}

export function paintTensionMeter(ctx, x, y, w, fight, clock) {
  const band = fight.safeBand;
  const zone = fight.tensionZone();
  ctx.save();
  paintPanel(ctx, x, y, w, 168, { title: '🎣 LINE TENSION', titleSize: 16 });
  const mx = x + 18, mw = w - 36, my = y + 52, mh = 30;
  // zones: slack / safe / danger / critical
  const zones = [
    { from: 0, to: band.low, color: '#3a7bd5', label: 'SLACK' },
    { from: band.low, to: band.high, color: '#37e08a', label: 'SAFE' },
    { from: band.high, to: Math.min(1, band.high + 0.2), color: '#ffb36b', label: 'DANGER' },
    { from: Math.min(1, band.high + 0.2), to: 1, color: '#ff4d5e', label: 'SNAP!' },
  ];
  for (const z of zones) {
    ctx.fillStyle = z.color;
    ctx.globalAlpha = 0.92;
    ctx.fillRect(mx + z.from * mw, my, Math.max(2, (z.to - z.from) * mw), mh);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0a1830';
    ctx.font = '900 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if ((z.to - z.from) * mw > 44) ctx.fillText(z.label, mx + ((z.from + z.to) / 2) * mw, my + mh / 2);
  }
  roundRectPath(ctx, mx, my, mw, mh, 8);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  // needle
  const needleX = mx + clamp(fight.tension, 0, 1) * mw;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(needleX, my - 12);
  ctx.lineTo(needleX - 9, my - 26);
  ctx.lineTo(needleX + 9, my - 26);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(needleX - 2, my - 4, 4, mh + 8);
  const zoneText = { slack: '⚠ TOO SLACK — REEL!', low: 'REEL GENTLY…', safe: '✓ PERFECT TENSION', danger: '⚠ EASE OFF!', critical: '🔥 LINE ABOUT TO SNAP!' }[zone];
  outlinedText(ctx, zoneText, x + w / 2, y + 102, {
    size: 17,
    color: zone === 'safe' ? '#7dffb0' : zone === 'critical' ? '#ff8a96' : '#ffe98a',
  });
  // stamina + line integrity bars
  const barRow = (label, frac, color, rowY) => {
    ctx.font = '900 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#dceeff';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(label, mx, rowY);
    roundRectPath(ctx, mx + 92, rowY - 8, mw - 92, 15, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
    if (frac > 0.01) {
      roundRectPath(ctx, mx + 92, rowY - 8, Math.max(14, (mw - 92) * clamp(frac, 0, 1)), 15, 7);
      ctx.fillStyle = color; ctx.fill();
    }
  };
  barRow('FISH STAMINA', fight.stamina, '#ff9ad5', y + 128);
  barRow('LINE HEALTH', fight.lineIntegrity, fight.lineIntegrity < 0.35 ? '#ff4d5e' : '#7fd4ff', y + 150);
  ctx.restore();
}

export function paintCastPowerAndRing(ctx, x, y, castRing, windLabel) {
  ctx.save();
  paintPanel(ctx, x, y, 300, 118, { title: '🎯 CAST — RELEASE IN THE GOLD', titleSize: 15 });
  const mx = x + 18, mw = 264, my = y + 48;
  roundRectPath(ctx, mx, my, mw, 24, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fill();
  const sweetX = mx + 0.66 * mw, sweetW = 0.24 * mw;
  ctx.fillStyle = '#ffd24d';
  ctx.fillRect(sweetX, my, sweetW, 24);
  ctx.fillStyle = '#0a1830';
  ctx.font = '900 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('PERFECT', sweetX + sweetW / 2, my + 13);
  const powerW = Math.max(10, castRing.power * mw);
  const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  grad.addColorStop(0, '#37e0c8'); grad.addColorStop(0.7, '#ffd24d'); grad.addColorStop(1, '#ff6b8a');
  roundRectPath(ctx, mx, my, powerW, 24, 12);
  ctx.fillStyle = grad;
  ctx.globalAlpha = 0.88; ctx.fill(); ctx.globalAlpha = 1;
  roundRectPath(ctx, mx, my, mw, 24, 12);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  // shrinking accuracy ring beside the bar
  const ringR = 10 + castRing.ringPhase * 26;
  ctx.strokeStyle = castRing.ringPhase < 0.18 ? '#ffd24d' : '#7fd4ff';
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(x + 262, y + 92, ringR * 0.62, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x + 262, y + 92, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.font = '800 13.5px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#dceeff';
  ctx.textAlign = 'left';
  ctx.fillText(`Wind drift: ${windLabel}`, mx, y + 92);
  ctx.fillText('Ring closed = pinpoint landing', mx, y + 108 - 14);
  ctx.restore();
}

export function paintSurgeDodgePrompt(ctx, fight, clock) {
  if (!fight.surgeActive) return;
  const arrow = fight.surgeDirection < 0 ? '◀◀  DODGE LEFT  [←]' : '[→]  DODGE RIGHT  ▶▶';
  const pulse = 1 + Math.sin(clock * 14) * 0.05;
  ctx.save();
  ctx.translate(604, 186);
  ctx.scale(pulse, pulse);
  paintPanel(ctx, -230, -30, 460, 60, { fill: 'rgba(120,16,32,0.92)', stroke: '#ff8a96' });
  outlinedText(ctx, `⚠ SURGE!  ${arrow}`, 0, 0, { size: 27, color: '#ffe98a' });
  ctx.restore();
}

export function paintFishNamePlate(ctx, species, kg, x, y, extra = '') {
  const rarity = RARITY_TIERS[species.rarity];
  ctx.save();
  ctx.font = '900 25px "Trebuchet MS", Verdana, sans-serif';
  const title = `${species.name}  ·  ${formatWeight(kg)}`;
  const w = Math.max(ctx.measureText(title).width, 330) + 44;
  paintPanel(ctx, x - w / 2, y, w, extra ? 84 : 64, { stroke: rarity.color, fill: 'rgba(8,22,44,0.9)' });
  outlinedText(ctx, title, x, y + 24, { size: 25, color: '#ffffff' });
  ctx.font = '900 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = rarity.color;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`${'★'.repeat(rarity.stars)} ${rarity.label}${extra ? `   ·   ${extra}` : ''}`, x, y + 50);
  ctx.restore();
}

export function paintCatchCard(ctx, entry, clock, comboMultiplier) {
  const species = speciesById(entry.speciesId);
  const rarity = RARITY_TIERS[species.rarity];
  const w = 470, h = 252, x = VIEW_W / 2 - w / 2, y = 104;
  ctx.save();
  paintPanel(ctx, x, y, w, h, { stroke: rarity.color, lineWidth: 3, fill: 'rgba(8,24,48,0.94)' });
  outlinedText(ctx, entry.perfect ? '✦ PERFECT HOOK! ✦' : '🎣 CAUGHT!', VIEW_W / 2, y + 30, {
    size: 30, color: entry.perfect ? '#ffd24d' : '#7dffb0',
  });
  drawFish(ctx, species, VIEW_W / 2, y + 104, { length: 250, clock, mouthOpen: 0.35, seedKey: 9876 });
  outlinedText(ctx, `${species.name} — ${formatWeight(entry.kg)}`, VIEW_W / 2, y + 168, { size: 26 });
  ctx.font = '900 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = rarity.color;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`${'★'.repeat(rarity.stars)} ${rarity.label}   ·   SOLD FOR ${formatCoins(entry.value)}${entry.combo >= 2 ? `   ·   COMBO ×${entry.combo} (×${comboMultiplier.toFixed(2)})` : ''}`, VIEW_W / 2, y + 198);
  ctx.font = '800 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#dceeff';
  ctx.fillText('Stamped into the catch log · added to your aquarium · SPACE to cast again', VIEW_W / 2, y + 226);
  ctx.restore();
}

function panelRows(ctx, x, y, w, rows, rowH = 25) {
  ctx.save();
  ctx.textBaseline = 'middle';
  rows.forEach((row, i) => {
    const ry = y + i * rowH;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      roundRectPath(ctx, x, ry - rowH / 2 + 2, w, rowH - 3, 6);
      ctx.fill();
    }
    ctx.font = `${row.bold ? 900 : 800} ${row.size || 15}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.fillStyle = row.color || '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(row.left, x + 10, ry + 1);
    if (row.right) {
      ctx.textAlign = 'right';
      ctx.fillStyle = row.rightColor || row.color || '#ffe98a';
      ctx.fillText(row.right, x + w - 10, ry + 1);
    }
  });
  ctx.restore();
}

export function paintNightMarketBoards(ctx, economy, clock) {
  // Left: catch log + day worth
  paintPanel(ctx, 18, 64, 404, 384, { title: '📖 CATCH LOG — TONIGHT’S HAUL', titleSize: 17 });
  const logRows = economy.catchLog.slice(0, 9).map((entry) => {
    const species = speciesById(entry.speciesId);
    return {
      left: `${entry.perfect ? '✦ ' : ''}${species.name}`,
      right: `${formatWeight(entry.kg)}   ${formatCoins(entry.value)}`,
      color: RARITY_TIERS[species.rarity].color,
      size: 16,
    };
  });
  if (logRows.length === 0) logRows.push({ left: 'No fish yet — the bay is waiting…', color: '#9fd8ff' });
  panelRows(ctx, 30, 112, 380, logRows, 27);
  const worthY = 64 + 384 - 64;
  ctx.save();
  ctx.fillStyle = 'rgba(255,210,77,0.14)';
  roundRectPath(ctx, 30, worthY, 380, 50, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 2; ctx.stroke();
  outlinedText(ctx, `DAY WORTH  ${formatCoins(economy.dayWorth())}`, 220, worthY + 17, { size: 23, color: '#ffe98a' });
  ctx.font = '800 13.5px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#dceeff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`${economy.catchLog.length} fish landed · best: ${economy.bestCatch ? `${speciesById(economy.bestCatch.speciesId).name} ${formatCoins(economy.bestCatch.value)}` : '—'}`, 220, worthY + 39);
  ctx.restore();

  // Middle: market prices + shop
  paintPanel(ctx, 438, 64, 404, 384, { title: '🏮 NIGHT MARKET — LIVE PRICES', titleSize: 17 });
  const priced = [...economy.priceMultiplier.entries()]
    .map(([id, mult]) => ({ species: speciesById(id), mult }))
    .sort((a, b) => b.mult - a.mult)
    .slice(0, 6);
  panelRows(ctx, 450, 110, 380, priced.map(({ species, mult }) => ({
    left: species.name,
    right: `${economy.trendArrow(species.id)} ${economy.trendPercent(species.id)}   ${formatCoins(species.basePrice * mult)}`,
    color: '#ffffff',
    rightColor: economy.priceTrend.get(species.id) >= 0 ? '#7dffb0' : '#ff8a96',
    size: 15.5,
  })), 25);
  ctx.save();
  ctx.font = '900 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffd24d';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('🛠 TACKLE SHOP — click or press 1–5', 452, 282);
  ctx.restore();
  panelRows(ctx, 450, 310, 380, SHOP_UPGRADES.map((upgrade, i) => {
    const level = economy.upgradeLevels[upgrade.id];
    const cost = economy.upgradeCost(upgrade.id);
    return {
      left: `${i + 1}. ${upgrade.icon} ${upgrade.name} ${'●'.repeat(level)}${'○'.repeat(upgrade.maxLevel - level)}`,
      right: cost === null ? 'MAX' : formatCoins(cost),
      color: cost !== null && economy.coins >= cost ? '#ffffff' : '#8fa8c8',
      size: 15,
    };
  }), 25);

  // Right: quests + bait crafting + aquarium
  paintPanel(ctx, 858, 64, 404, 196, { title: '📜 HARBOR QUEST CONTRACTS', titleSize: 17 });
  panelRows(ctx, 870, 112, 380, economy.quests.map((quest) => ({
    left: `${quest.claimed ? '✔' : quest.done ? '★' : '•'} ${quest.text}`,
    right: quest.claimed ? 'PAID' : `${Math.min(quest.progress, quest.target)}/${quest.target} · ${formatCoins(quest.reward)}`,
    color: quest.done ? '#7dffb0' : '#ffffff',
    size: 14.5,
  })), 30);
  ctx.save();
  ctx.font = '800 13.5px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#9fd8ff';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(economy.quests.map((q) => q.giver).join('  ·  '), 880, 214);
  const bait = economy.activeBait();
  ctx.font = '900 15.5px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe98a';
  ctx.fillText(`🧪 BAIT: ${bait.icon} ${bait.name} (×${economy.baitStock[bait.id]}) — press C to craft`, 880, 240);
  ctx.restore();
  paintPanel(ctx, 858, 272, 404, 176, { title: `🐠 COLLECTION AQUARIUM — ${economy.collection.size}/14 SPECIES`, titleSize: 16 });
  paintAquariumTank(ctx, 872, 306, 376, 128, clock, economy.collection);
}

export function paintBaitCraftingStrip(ctx, economy) {
  ctx.save();
  paintPanel(ctx, VIEW_W / 2 - 340, 356, 680, 84, { title: '🧪 CRAFT BAIT — press 6 / 7 / 8 / 9', titleSize: 16 });
  BAIT_RECIPES.forEach((recipe, i) => {
    const x = VIEW_W / 2 - 322 + i * 166;
    const active = economy.activeBaitId === recipe.id;
    roundRectPath(ctx, x, 392, 156, 38, 10);
    ctx.fillStyle = active ? 'rgba(255,210,77,0.25)' : 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = active ? '#ffd24d' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '900 13.5px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${6 + i}. ${recipe.icon} ${recipe.name}`, x + 78, 404);
    ctx.font = '800 12.5px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#9fd8ff';
    ctx.fillText(`stock ×${economy.baitStock[recipe.id]} · ${recipe.cost ? formatCoins(recipe.cost) : 'free'}`, x + 78, 420);
  });
  ctx.restore();
}

export function paintDaySummaryPanel(ctx, summary, x, y, w) {
  const won = summary.dayWorth >= summary.quota;
  paintPanel(ctx, x, y, w, 368, { stroke: won ? '#ffd24d' : '#7fd4ff', lineWidth: 3, fill: 'rgba(8,24,48,0.94)' });
  outlinedText(ctx, won ? '🏆 QUOTA SMASHED!' : '🌙 NIGHT OVER', x + w / 2, y + 34, { size: 32, color: won ? '#ffd24d' : '#9fd8ff' });
  ctx.save();
  ctx.font = '800 15.5px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#dceeff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(won ? 'The market keeper stamps your ledger in gold.' : 'The lanterns dim — but the bay remembers every cast.', x + w / 2, y + 64);
  ctx.restore();
  const rows = [
    { left: '🎣 Fish landed', right: `${summary.catchCount}` },
    { left: '◉ Day worth', right: `${formatCoins(summary.dayWorth)} / ${formatCoins(summary.quota)}`, bold: true, color: '#ffe98a' },
    { left: '🐋 Best catch', right: summary.bestCatch ? `${speciesById(summary.bestCatch.speciesId).name.split(',')[0]} ${formatWeight(summary.bestCatch.kg)}` : '—' },
    { left: '🔥 Best perfect combo', right: `×${summary.bestCombo}` },
    { left: '🎯 Perfect hooks', right: `${summary.perfectHooks} / ${summary.totalHooks}` },
    { left: '🌀 Surges dodged', right: `${summary.surgesDodged}` },
    { left: '🐠 Species collected', right: `${summary.speciesCollected} / 14` },
    { left: '📜 Quests paid', right: `${summary.questsPaid}` },
  ];
  panelRows(ctx, x + 18, y + 102, w - 36, rows, 26);
  outlinedText(ctx, 'SPACE / CLICK — fish another night', x + w / 2, y + 340, { size: 18, color: '#7dffb0' });
}

export function paintTitleOverlay(ctx, clock) {
  ctx.save();
  outlinedText(ctx, 'MOONHARROW BAY', VIEW_W / 2, 128, { size: 64, color: '#ffffff' });
  outlinedText(ctx, '— LEVIATHAN NIGHT MARKET —', VIEW_W / 2, 172, { size: 25, color: '#ffd24d' });
  ctx.font = '800 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#dceeff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('One stormy night. One quota. Two legendary bosses under the moon-eaten moon.', VIEW_W / 2, 204);
  const pulse = 0.75 + Math.sin(clock * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  outlinedText(ctx, 'HOLD SPACE / MOUSE TO CHARGE YOUR CAST', VIEW_W / 2, 392, { size: 24, color: '#7dffb0' });
  ctx.globalAlpha = 1;
  ctx.restore();
}
