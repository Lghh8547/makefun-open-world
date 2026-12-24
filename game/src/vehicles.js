// vehicles.js — the island's three parked cars. Press E near one to drive it
// (faster than walking, sticks to roads), F to step out. Cars stay where the
// player leaves them and can be re-boarded anywhere.

import { CAR_SPOTS, isLand, distToRoad } from './world.js';

export const CAR_MAX_SPEED = 560;
export const CAR_ACCEL = 620;
export const CAR_TURN = 2.6;

export function createCars() {
  return CAR_SPOTS.map((spot, i) => ({
    id: i,
    x: spot.x,
    y: spot.y,
    angle: spot.angle,
    color: spot.color,
    speed: 0,
    parked: true,
  }));
}

export function nearestCar(cars, x, y, maxDist) {
  let best = null, bestD = maxDist;
  for (const car of cars) {
    const d = Math.hypot(car.x - x, car.y - y);
    if (d < bestD) { bestD = d; best = car; }
  }
  return best;
}

// Arcade car physics: forward/back with W/S (or arrows), steer with A/D.
// Off-road driving is slower, so the roads are worth using.
export function updateCar(car, keys, dt) {
  let throttle = 0;
  if (keys.up) throttle += 1;
  if (keys.down) throttle -= 0.6;
  const offRoad = distToRoad(car.x, car.y) > 70;
  const top = offRoad ? CAR_MAX_SPEED * 0.55 : CAR_MAX_SPEED;

  car.speed += throttle * CAR_ACCEL * dt;
  car.speed -= car.speed * 1.4 * dt; // rolling drag
  if (car.speed > top) car.speed = top;
  if (car.speed < -CAR_MAX_SPEED * 0.35) car.speed = -CAR_MAX_SPEED * 0.35;
  if (Math.abs(car.speed) < 4 && throttle === 0) car.speed = 0;

  let steer = 0;
  if (keys.left) steer -= 1;
  if (keys.right) steer += 1;
  const dir = car.speed >= 0 ? 1 : -1;
  car.angle += steer * CAR_TURN * dt * Math.min(1, Math.abs(car.speed) / 140) * dir;

  const nx = car.x + Math.cos(car.angle) * car.speed * dt;
  const ny = car.y + Math.sin(car.angle) * car.speed * dt;
  if (isLand(nx, car.y)) car.x = nx; else car.speed *= 0.4;
  if (isLand(car.x, ny)) car.y = ny; else car.speed *= 0.4;
  car.parked = Math.abs(car.speed) < 2;
}
