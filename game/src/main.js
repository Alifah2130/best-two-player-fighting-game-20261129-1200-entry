// Ember Clash — bootstrap: build the game, run a fixed-step loop, and
// stage a screenshot scene when the page is opened with ?shot=<name>.
import { Game } from './game.js';
import { stageShot } from './shots.js';

const game = new Game();
window.__emberClash = game;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let staged = false;
if (shot) {
  // Let one frame render first so the renderer and lights are warm.
  requestAnimationFrame(() => {
    staged = stageShot(game, shot);
    if (!staged) console.warn(`unknown shot: ${shot}`);
  });
}

const STEP = 1 / 60;
let last = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (game.frozen) {
    game.step(0);
    return;
  }
  accumulator += elapsed;
  let guard = 0;
  while (accumulator >= STEP && guard < 5) {
    game.step(STEP);
    accumulator -= STEP;
    guard += 1;
  }
  if (guard >= 5) accumulator = 0;
}

requestAnimationFrame(frame);
