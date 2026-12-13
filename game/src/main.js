// Moonharrow Bay — bootstrap. Sizes the canvas to the window while keeping the
// 1280×480 logical stage, reads ?seed= and ?shot= staging params, and runs the
// requestAnimationFrame loop with a clamped timestep.

import { MoonharrowBayGame } from './game-state-machine-and-input.js';
import { VIEW_W, VIEW_H } from './storm-sea-and-aurora-scene-painter.js';

const canvas = document.getElementById('bay');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const game = new MoonharrowBayGame(canvas, {
  seed: Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 20261213,
  shot: params.get('shot'),
});
window.__moonharrow = game;

function fitCanvasToWindow() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvasToWindow);
fitCanvasToWindow();

let lastTimestamp = performance.now();
let statusTimer = 0;
function frameLoop(timestamp) {
  const dt = Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000));
  lastTimestamp = timestamp;
  game.update(dt);
  game.render();
  statusTimer -= dt;
  if (statusTimer <= 0) {
    statusTimer = 0.6;
    status.textContent = `Moonharrow Bay: ${game.phase}, ${game.economy.catchLog.length} fish caught, ${game.economy.coins} coins, quota progress ${game.economy.dayWorth()} of ${game.quota}.`;
  }
  requestAnimationFrame(frameLoop);
}
requestAnimationFrame(frameLoop);
