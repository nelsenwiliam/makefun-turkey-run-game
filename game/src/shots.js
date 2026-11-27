// Screenshot scenes for Turkey Run. Each scene plays the real rules forward
// from a fresh world at a fixed step, steered by a small autopilot that looks
// ahead for the nearest threat and reacts the way a careful player would —
// so every screenshot is a genuine render of the game, and the same seed
// always gives the same frame.
//
//   ?shot=start — title screen, turkey idling in the farmyard
//   ?shot=play  — mid-run, HUD up, farmer closing in, obstacles ahead
//   ?shot=end   — the run's end: caught by the farmer (or escaped)
import { SHOT } from './config.js';
import { EVENT_OVER, SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, createWorld, jump, resetWorld, slide, step } from './world.js';

const STEP = 1 / 60;
const LOOKAHEAD = 0.55; // seconds the autopilot scans ahead for danger

// The autopilot's one decision per step: jump the low obstacle, slide under
// the swinging knife, and grab a low pickup when the way is clear.
function autopilot(world) {
  const t = world.turkey;
  if (!t.grounded || t.stumble > 0) return;
  const boxX = t.x + t.w;
  for (const o of world.obstacles) {
    const gap = o.x - boxX;
    if (gap < 0 || gap > world.speed * LOOKAHEAD) continue;
    if (o.kind === 'knife') {
      // Slide under the blade once it is close: the slide must still be
      // going when the turkey has fully passed the swinging blade.
      if (gap < world.speed * 0.25) slide(world);
    } else if (t.sliding <= 0) {
      // Jump so the turkey is high while it crosses the obstacle: with the
      // stronger jump the safe window is wide, 0.35 s ahead is comfortable.
      if (gap < world.speed * 0.35) jump(world);
    }
    return;
  }
}

// Run the world forward for `seconds`. With `dodge` true the autopilot steers;
// with it false the turkey never jumps or slides, so it stumbles into the
// obstacles until the farmer catches it — the honest way to stage the end.
function simulate(world, seconds, dodge = true) {
  let events = 0;
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (dodge) autopilot(world);
    events = step(world, STEP, 0);
    if (events & EVENT_OVER) break;
    if (world.screen === SCREEN_ESCAPED) break;
  }
  return events;
}

// Stage the named scene on `world` and return the screen to draw over it.
export function stageShot(name, world, seed = 7) {
  const fresh = createWorld(seed);
  fresh.best = world.best;
  Object.keys(fresh).forEach((key) => { world[key] = fresh[key]; });
  if (name === 'play') {
    resetWorld(world, seed);
    simulate(world, SHOT.playSeconds);
    return { screen: SCREEN_PLAY, best: world.best };
  }
  if (name === 'end') {
    resetWorld(world, seed);
    // No dodging at all: the turkey runs straight into the obstacles and the
    // farmer catches it after three stumbles, exactly as a careless player is.
    simulate(world, SHOT.endSeconds, false);
    return { screen: world.screen === SCREEN_ESCAPED ? SCREEN_ESCAPED : SCREEN_CAUGHT, best: world.best };
  }
  // Title: idle a few seconds so the farm, the turkey and the farmer settle.
  simulate(world, SHOT.titleSeconds);
  world.screen = 'title';
  return { screen: 'title', best: 0 };
}
