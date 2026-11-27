// Turkey Run — bootstrap: canvas setup, the game loop, screen flow, and the
// ?shot= scenes the screenshots are taken from. The game runs on
// requestAnimationFrame with fixed 1/60 s steps, so play is identical on any
// machine that can hold 60 fps.
import { VIEW } from './config.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE, createWorld, resetWorld, step } from './world.js';
import { drawWorld } from './render.js';
import { bindInput, gobbleOnStart } from './input.js';
import { stageShot } from './shots.js';
import { isMuted, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;

const world = createWorld(seed);
let paused = false;
let lastStatus = '';

// The restart button's hit area on the end screens (in game coordinates).
const RESTART_BUTTON = { x: VIEW.width / 2 - 150, y: 470, w: 300, h: 62 };
const TITLE_BUTTON = { x: VIEW.width / 2 - 150, y: 596, w: 300, h: 62 };

function hitButton(px, py) {
  const button = world.screen === 'title' ? TITLE_BUTTON : RESTART_BUTTON;
  return px >= button.x && px <= button.x + button.w && py >= button.y && py <= button.y + button.h;
}

function startRun() {
  resetWorld(world, (Date.now() % 2147483647) || 1);
  gobbleOnStart();
}

function restartRun() {
  startRun();
}

bindInput(canvas, world, {
  onStart: startRun,
  onRestart: restartRun,
  onMute: () => setMuted(!isMuted()),
  onPause: () => {
    if (world.screen === SCREEN_PLAY) paused = !paused;
  },
  hitButton,
});

function announce() {
  let text = '';
  if (world.screen === SCREEN_TITLE) text = 'Turkey Run. Press Space or click Start to run from the farmer.';
  else if (world.screen === SCREEN_PLAY) text = `Running. Score ${world.score}, ${Math.floor(world.distance)} metres, ${world.lives} lives.`;
  else if (world.screen === SCREEN_CAUGHT) text = `Caught! Final score ${world.score}. Press R to run again.`;
  else if (world.screen === SCREEN_ESCAPED) text = `Escaped! Final score ${world.score}. Press R to run again.`;
  if (text !== lastStatus) {
    statusEl.textContent = text;
    lastStatus = text;
  }
}

// Screenshot mode: stage the scene once, draw one frame, stop. The page is
// only used by the screenshot script, never by a player.
if (shotName) {
  stageShot(shotName, world, seed);
  drawWorld(ctx, world);
  announce();
  document.title = `Turkey Run — shot ${shotName}`;
} else {
  const STEP = 1 / 60;
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (!paused) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        step(world, STEP, 0);
        accumulator -= STEP;
      }
    }
    drawWorld(ctx, world);
    announce();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
