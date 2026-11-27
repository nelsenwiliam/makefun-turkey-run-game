// Turkey Run — tuning constants. One place for every number that shapes the run,
// so the world, the renderer and the screenshot autopilot all agree.
export const VIEW = { width: 1280, height: 720 };

export const GROUND_Y = 620; // y of the farmyard ground line
export const GRAVITY = 2600; // px / s^2
export const JUMP_VELOCITY = -1250; // px / s
export const SLIDE_TIME = 0.55; // seconds a slide lasts

// The turkey runs at a fixed x; the world scrolls past it.
export const TURKEY_X = 300;
export const TURKEY_W = 96;
export const TURKEY_H = 104;
export const TURKEY_SLIDE_H = 58;

export const ESCAPE_DISTANCE = 1500; // metres to the Freedom Gate
export const START_SPEED = 420; // px / s
export const MAX_SPEED = 880; // px / s
export const SPEED_RAMP = 0.22; // extra px/s per metre run

export const PLAYER = {
  maxLives: 3,
  stumbleTime: 0.9, // seconds the turkey is dazed after a hit
  invulnerableTime: 1.6, // seconds of mercy after a hit
};

export const FARMER = {
  // How far behind the turkey the farmer starts, and how much closer he gets
  // on every stumble. At gap 0 he grabs the turkey: caught.
  startGap: 210,
  catchGap: 26,
  stepPerHit: 62,
  recoverPerMetre: 0.55, // gap regained per metre run cleanly
};

export const SPAWN = {
  minGapPx: 380, // closest two obstacles may spawn
  maxGapPx: 720,
  firstObstacleAt: 60, // metres before the first obstacle appears
};

export const SCORE = {
  corn: 50,
  pie: 100,
  feather: 250,
  perMetre: 2,
};

export const SHOT = {
  // Seconds of simulated play behind each screenshot scene.
  titleSeconds: 6,
  playSeconds: 30,
  endSeconds: 900,
};
