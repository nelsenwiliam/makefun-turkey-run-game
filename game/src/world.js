// Turkey Run — the world: the turkey, the chasing farmer, obstacles, pickups,
// the Freedom Gate, and every rule that moves them. Pure logic, no drawing:
// render.js paints whatever this module's state holds.
import {
  ESCAPE_DISTANCE, FARMER, GRAVITY, GROUND_Y, JUMP_VELOCITY, MAX_SPEED,
  PLAYER, SCORE, SLIDE_TIME, SPAWN, START_SPEED, SPEED_RAMP, TURKEY_H,
  TURKEY_SLIDE_H, TURKEY_W, TURKEY_X,
} from './config.js';
import { mulberry32, range, weighted } from './rng.js';
import { sfx } from './audio.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1 << 0;
export const EVENT_PICKUP = 1 << 1;
export const EVENT_OVER = 1 << 2;
export const EVENT_ESCAPED = 1 << 3;

export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_CORN = 'corn';
export const KIND_PIE = 'pie';
export const KIND_FEATHER = 'feather';
export const KIND_GATE = 'gate';

// Obstacle shapes: width/height in px, and how to beat them.
export const OBSTACLES = {
  [KIND_OVEN]: { w: 120, h: 130, jump: true, label: 'oven' },
  [KIND_FENCE]: { w: 90, h: 92, jump: true, label: 'fence' },
  [KIND_HAY]: { w: 110, h: 78, jump: true, label: 'hay bale' },
  // The carving knife hangs from a hook and swings: slide under it.
  [KIND_KNIFE]: { w: 34, h: 190, slide: true, label: 'carving knife' },
};

const PICKUP_DEFS = {
  [KIND_CORN]: { w: 44, h: 56, points: SCORE.corn, sfx: 'corn' },
  [KIND_PIE]: { w: 58, h: 42, points: SCORE.pie, sfx: 'pie' },
  [KIND_FEATHER]: { w: 40, h: 52, points: SCORE.feather, sfx: 'feather' },
};

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createWorld(seed) {
  return {
    seed,
    rng: mulberry32(seed),
    screen: SCREEN_TITLE,
    time: 0,
    distance: 0, // metres run
    speed: START_SPEED,
    score: 0,
    bonus: 0, // points from pickups and the escape bonus (distance points derive from distance)
    best: 0,
    lives: PLAYER.maxLives,
    farmerGap: FARMER.startGap,
    turkey: {
      x: TURKEY_X, y: GROUND_Y - TURKEY_H, w: TURKEY_W, h: TURKEY_H,
      vy: 0, grounded: true, sliding: 0, stumble: 0, invulnerable: 0,
      flap: 0, // wing-flap animation phase
    },
    farmer: { x: TURKEY_X - FARMER.startGap, y: GROUND_Y - 150, w: 110, h: 150, stride: 0 },
    obstacles: [],
    pickups: [],
    gate: null,
    nextSpawnX: 900,
    distanceSincePickup: 0,
    shake: 0,
    message: '',
    messageTime: 0,
    runTime: 0,
  };
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed ?? world.seed);
  fresh.best = world.best;
  Object.keys(fresh).forEach((key) => { world[key] = fresh[key]; });
  world.screen = SCREEN_PLAY;
}

// Current scroll speed from distance: faster the further you get.
export function currentSpeed(world) {
  return Math.min(MAX_SPEED, START_SPEED + world.distance * SPEED_RAMP);
}

function turkeyBox(world) {
  const t = world.turkey;
  const h = t.sliding > 0 ? TURKEY_SLIDE_H : TURKEY_H;
  return { x: t.x + 14, y: t.y + (TURKEY_H - h), w: t.w - 28, h };
}

function spawnObstacle(world, x) {
  const kind = weighted(world.rng, [
    [26, KIND_OVEN],
    [24, KIND_KNIFE],
    [26, KIND_FENCE],
    [24, KIND_HAY],
  ]);
  const def = OBSTACLES[kind];
  const obstacle = {
    kind, x, w: def.w, h: def.h,
    y: kind === KIND_KNIFE ? GROUND_Y - 300 : GROUND_Y - def.h,
    swing: world.rng() * Math.PI * 2, // knife swing phase
    passed: false,
  };
  world.obstacles.push(obstacle);
  return obstacle;
}

function spawnPickup(world, x, y) {
  const kind = weighted(world.rng, [
    [62, KIND_CORN],
    [28, KIND_PIE],
    [10, KIND_FEATHER],
  ]);
  const def = PICKUP_DEFS[kind];
  world.pickups.push({ kind, x, y, w: def.w, h: def.h, bob: world.rng() * Math.PI * 2 });
}

function spawnAhead(world) {
  // Keep spawning until the field ahead of the screen is populated.
  while (world.nextSpawnX < 1500) {
    const x = world.nextSpawnX;
    const roll = world.rng();
    if (world.distance > SPAWN.firstObstacleAt && roll < 0.62) {
      spawnObstacle(world, x);
      // A pickup sometimes floats just past an obstacle, as a reward for clearing it.
      if (world.rng() < 0.55) {
        const kind = world.rng() < 0.5 ? KIND_CORN : KIND_PIE;
        const def = PICKUP_DEFS[kind];
        spawnPickup(world, x + 190, GROUND_Y - 190 - world.rng() * 60);
      }
    } else if (roll < 0.85) {
      spawnPickup(world, x, GROUND_Y - 150 - world.rng() * 130);
      if (world.rng() < 0.4) spawnPickup(world, x + 70, GROUND_Y - 150 - world.rng() * 130);
    }
    world.nextSpawnX = x + range(world.rng, SPAWN.minGapPx, SPAWN.maxGapPx);
  }
  // The Freedom Gate waits at the end of the run.
  if (world.distance > ESCAPE_DISTANCE - 40 && world.gate === null) {
    world.gate = { x: 1350, y: GROUND_Y - 260, w: 60, h: 260 };
  }
}

export function jump(world) {
  const t = world.turkey;
  if (world.screen !== SCREEN_PLAY || !t.grounded || t.stumble > 0) return false;
  t.vy = JUMP_VELOCITY;
  t.grounded = false;
  t.sliding = 0;
  sfx.jump();
  return true;
}

export function slide(world) {
  const t = world.turkey;
  if (world.screen !== SCREEN_PLAY || !t.grounded || t.stumble > 0) return false;
  t.sliding = SLIDE_TIME;
  sfx.slide();
  return true;
}

function stumble(world, obstacle) {
  const t = world.turkey;
  world.lives -= 1;
  world.farmerGap = Math.max(FARMER.catchGap, world.farmerGap - FARMER.stepPerHit);
  t.stumble = PLAYER.stumbleTime;
  t.invulnerable = PLAYER.invulnerableTime;
  world.shake = 0.35;
  world.message = world.lives > 0 ? 'OUCH! The farmer is closer!' : '';
  world.messageTime = 1.4;
  sfx.hit();
  if (world.lives <= 0 || world.farmerGap <= FARMER.catchGap) {
    world.screen = SCREEN_CAUGHT;
    world.best = Math.max(world.best, world.score);
    sfx.caught();
    return EVENT_OVER;
  }
  return EVENT_HIT;
}

// One fixed step of the simulation. `move` is -1, 0 or 1 (unused: the turkey
// always runs forward; kept for the autopilot's signature). Returns event bits.
export function step(world, dt, move = 0) {
  void move;
  world.time += dt;
  if (world.screen !== SCREEN_PLAY) {
    // The title screen idles: the turkey bobs and the farmer looms behind.
    world.turkey.flap += dt * 2;
    world.farmer.stride += dt * 6;
    return EVENT_NONE;
  }
  world.runTime += dt;
  const t = world.turkey;
  const speed = currentSpeed(world);
  world.speed = speed;
  const dx = speed * dt;
  world.distance += (dx / 50); // 50 px = 1 metre
  // Score is 2 points per metre run, plus whatever the pickups paid.
  world.score = Math.floor(world.distance) * SCORE.perMetre + world.bonus;

  // Gravity and landing.
  t.vy += GRAVITY * dt;
  t.y += t.vy * dt;
  if (t.y >= GROUND_Y - TURKEY_H) {
    t.y = GROUND_Y - TURKEY_H;
    t.vy = 0;
    t.grounded = true;
  }
  if (t.sliding > 0) t.sliding -= dt;
  if (t.stumble > 0) t.stumble -= dt;
  if (t.invulnerable > 0) t.invulnerable -= dt;
  if (world.shake > 0) world.shake -= dt;
  if (world.messageTime > 0) world.messageTime -= dt;
  t.flap += dt * (6 + speed / 200);

  // The farmer gains when you stumble, loses ground while you run clean.
  world.farmerGap = Math.min(
    FARMER.startGap,
    world.farmerGap + (dx / 50) * FARMER.recoverPerMetre,
  );
  world.farmer.x = TURKEY_X - world.farmerGap - 40;
  world.farmer.stride += dt * (4 + speed / 120);

  spawnAhead(world);

  const box = turkeyBox(world);
  let events = EVENT_NONE;

  // Move the world left; drop what scrolled off.
  for (const list of [world.obstacles, world.pickups]) {
    for (const item of list) item.x -= dx;
  }
  if (world.gate) world.gate.x -= dx;
  world.obstacles = world.obstacles.filter((o) => o.x + o.w > -80);
  world.pickups = world.pickups.filter((p) => p.x + p.w > -80);
  world.nextSpawnX -= dx;

  // Knife blades swing; their hitbox follows the blade tip.
  for (const o of world.obstacles) {
    if (o.kind === KIND_KNIFE) o.swing += dt * 3.2;
  }

  // Pickups.
  for (const p of world.pickups) {
    if (p.taken) continue;
    const bobY = p.y + Math.sin(world.time * 3 + p.bob) * 6;
    if (overlaps(box, { x: p.x, y: bobY, w: p.w, h: p.h })) {
      p.taken = true;
      const def = PICKUP_DEFS[p.kind];
      world.bonus += def.points;
      world.score = Math.floor(world.distance) * SCORE.perMetre + world.bonus;
      sfx[def.sfx]();
      events |= EVENT_PICKUP;
    }
  }
  world.pickups = world.pickups.filter((p) => !p.taken);

  // Obstacle collisions.
  if (t.invulnerable <= 0 && t.stumble <= 0) {
    for (const o of world.obstacles) {
      if (o.passed) continue;
      let hitbox = { x: o.x, y: o.y, w: o.w, h: o.h };
      if (o.kind === KIND_KNIFE) {
        // Only the swinging blade hurts: a narrow box at the blade's tip.
        const swingX = Math.sin(o.swing) * 46;
        hitbox = { x: o.x + swingX - 8, y: o.y + 120, w: 50, h: 70 };
      }
      if (overlaps(box, hitbox)) {
        o.passed = true;
        events |= stumble(world, o);
        break;
      }
      if (o.x + o.w < box.x) o.passed = true;
    }
  } else {
    for (const o of world.obstacles) {
      if (o.x + o.w < box.x) o.passed = true;
    }
  }

  // The Freedom Gate: run through it and the turkey is free.
  if (world.gate && overlaps(box, world.gate)) {
    world.screen = SCREEN_ESCAPED;
    world.bonus += 500; // escape bonus
    world.score = Math.floor(world.distance) * SCORE.perMetre + world.bonus;
    world.best = Math.max(world.best, world.score);
    sfx.escaped();
    return events | EVENT_ESCAPED;
  }
  if (world.screen === SCREEN_CAUGHT) return events | EVENT_OVER;
  return events;
}
