import { BEST_KEY, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createGame, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const game = createGame(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; }
  catch { return 0; }
}

function runShot(name) {
  stageShot(name, game);
  const mouse = { x: VIEW.width / 2, y: VIEW.height / 2 };
  let painted = 0;
  function paint() {
    renderer.draw(game, mouse, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, VIEW);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function finish() {
    if (game.run.mode === MODE_WON) {
      const t = Math.floor(game.run.time);
      if (best === 0 || t < best) {
        best = t;
        try { window.localStorage.setItem(BEST_KEY, String(best)); } catch {}
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const { run } = game;
    if (actions & ACTION_CONFIRM && (run.mode === MODE_TITLE || run.mode === MODE_WON || run.mode === MODE_LOST)) {
      game.reset();
      run.mode = MODE_PLAY;
      input.takeClicks();
    } else if (actions & ACTION_PAUSE && run.mode === MODE_PLAY) run.mode = MODE_PAUSED;
    else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && run.mode === MODE_PAUSED) run.mode = MODE_PLAY;
    while (accumulator >= STEP) {
      const clicks = input.takeClicks();
      const before = run.mode;
      const mv = input.move();
      game.step(STEP, { move: mv, jump: input.jump(), slot: input.takeSlot(), dig: clicks.dig, place: clicks.place, mouse: input.mouse });
      if (before === MODE_PLAY && run.mode !== MODE_PLAY && run.mode !== MODE_PAUSED) finish();
      accumulator -= STEP;
    }
    renderer.draw(game, input.mouse, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
