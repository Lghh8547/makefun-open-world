// player.js — the courier on foot: movement, running, island bounds and
// landmark collision. The player walks the island and boards parked cars.

import { isLand, LANDMARKS, PLAYER_START } from './world.js';

export const WALK_SPEED = 230;
export const RUN_SPEED = 360;

export function createPlayer() {
  return {
    x: PLAYER_START.x,
    y: PLAYER_START.y,
    angle: -Math.PI / 2, // facing up (north) at spawn
    moving: false,
    running: false,
    inCar: null, // car object when driving, else null
    stepPhase: 0,
  };
}

export function resetPlayer(player) {
  const fresh = createPlayer();
  Object.assign(player, fresh);
}

// Push a point out of landmark building circles so the courier cannot walk
// through a lighthouse, shrine hall, market stalls or farmhouse.
export function collideLandmarks(x, y, radius) {
  for (const lm of LANDMARKS) {
    const dx = x - lm.x, dy = y - lm.y;
    const d = Math.hypot(dx, dy);
    const min = 62 + radius;
    if (d < min && d > 0.01) {
      x = lm.x + (dx / d) * min;
      y = lm.y + (dy / d) * min;
    }
  }
  return { x, y };
}

// Move the player on foot from the held keys. Returns true while moving.
export function updatePlayerOnFoot(player, keys, dt) {
  let mx = 0, my = 0;
  if (keys.up) my -= 1;
  if (keys.down) my += 1;
  if (keys.left) mx -= 1;
  if (keys.right) mx += 1;
  player.moving = mx !== 0 || my !== 0;
  if (!player.moving) return false;

  const len = Math.hypot(mx, my);
  mx /= len; my /= len;
  player.running = !!keys.run;
  const speed = player.running ? RUN_SPEED : WALK_SPEED;
  let nx = player.x + mx * speed * dt;
  let ny = player.y + my * speed * dt;

  // Stay on the island: slide along the shore instead of stopping dead.
  if (isLand(nx, player.y)) player.x = nx;
  if (isLand(player.x, ny)) player.y = ny;

  const fixed = collideLandmarks(player.x, player.y, 14);
  player.x = fixed.x; player.y = fixed.y;

  player.angle = Math.atan2(my, mx);
  player.stepPhase += dt * (player.running ? 13 : 9);
  return true;
}
