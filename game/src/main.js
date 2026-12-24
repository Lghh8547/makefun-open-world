// main.js — game entry: input, state machine (title / playing / map / paused /
// complete), camera, the frame loop, screenshot staging (?shot=) and the
// self-test (?selftest=1) that plays the whole quest automatically.

import { WORLD_W, WORLD_H, PLAYER_START, SHELLS, landmarkById } from './world.js';
import { createPlayer, resetPlayer, updatePlayerOnFoot } from './player.js';
import { createCars, nearestCar, updateCar } from './vehicles.js';
import {
  createQuestState, nextParcel, tryDeliver, tryCollectShell,
  showToast, resetShells, PARCELS,
} from './quests.js';
import {
  VIEW_W, VIEW_H, drawWorld, drawHud, formatTime,
} from './render.js';
import { drawMinimap, drawFullMap } from './minimap.js';
import {
  ensureAudio, toggleMute, isMuted, playPickup, playDeliver,
  playClick, playHorn, playWin, startMusic,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SELFTEST = params.get('selftest') === '1';

const game = {
  state: 'title', // title | playing | map | paused | complete
  player: createPlayer(),
  cars: createCars(),
  quest: createQuestState(),
  camera: { x: 0, y: 0 },
  keys: { up: false, down: false, left: false, right: false, run: false },
  time: 0,
};

function resetGame() {
  resetPlayer(game.player);
  game.cars = createCars();
  game.quest = createQuestState();
  resetShells();
  game.state = 'playing';
  game.quest.startTime = performance.now();
  game.quest.elapsed = 0;
  showToast(game.quest, '歡迎來到雲海列島！從市集出發，沿金色路線送包裹吧。', 5);
}

function startRun() {
  ensureAudio();
  startMusic();
  resetGame();
  playClick();
}

// Camera follows the courier (or the car) and stays inside the world.
function updateCamera() {
  const focus = game.player.inCar || game.player;
  const tx = focus.x - VIEW_W / 2;
  const ty = focus.y - VIEW_H / 2;
  game.camera.x = Math.max(0, Math.min(WORLD_W - VIEW_W, tx));
  game.camera.y = Math.max(0, Math.min(WORLD_H - VIEW_H, ty));
}

function boardCar() {
  const car = nearestCar(game.cars, game.player.x, game.player.y, 90);
  if (!car) return;
  game.player.inCar = car;
  game.player.x = car.x;
  game.player.y = car.y;
  playHorn();
  showToast(game.quest, '開車出發！沿著道路更快，越野會比較慢。', 3);
}

function leaveCar() {
  const car = game.player.inCar;
  if (!car) return;
  game.player.inCar = null;
  game.player.x = car.x + Math.cos(car.angle + Math.PI / 2) * 40;
  game.player.y = car.y + Math.sin(car.angle + Math.PI / 2) * 40;
  game.player.angle = car.angle;
  playClick();
}

function step(dt) {
  game.time += dt;
  if (game.state !== 'playing') return;
  game.quest.elapsed += dt;
  const p = game.player;
  if (p.inCar) {
    updateCar(p.inCar, game.keys, dt);
    p.x = p.inCar.x;
    p.y = p.inCar.y;
    p.angle = p.inCar.angle;
  } else {
    updatePlayerOnFoot(p, game.keys, dt);
  }
  const delivered = tryDeliver(game.quest, p.x, p.y);
  if (delivered) {
    playDeliver();
    if (game.quest.complete) {
      playWin();
      game.state = 'complete';
    }
  }
  if (tryCollectShell(game.quest, p.x, p.y)) playPickup();
  updateCamera();
}

function draw() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (game.state === 'title') {
    drawTitle();
    return;
  }
  drawWorld(ctx, game, game.time);
  drawMinimap(ctx, game);
  drawHud(ctx, game, game.time);
  if (game.state === 'map') drawFullMap(ctx, game);
  if (game.state === 'paused') drawPaused();
  if (game.state === 'complete') drawComplete();
}

function drawTitle() {
  // Island backdrop behind the title: the camera sits over the market.
  game.camera.x = PLAYER_START.x - VIEW_W / 2;
  game.camera.y = PLAYER_START.y - VIEW_H / 2;
  drawWorld(ctx, game, game.time);
  ctx.fillStyle = 'rgba(10,16,26,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('雲海列島', VIEW_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Cloudsea Archipelago — 開放世界包裹任務', VIEW_W / 2, 300);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText('沿著金色路線，把 5 個包裹送到 5 座地標。步行或開車穿越整座島，', VIEW_W / 2, 360);
  ctx.fillText('順路撿 20 顆貝殼。M 看地圖，N 靜音，P 暫停。', VIEW_W / 2, 388);
  const pulse = 0.75 + 0.25 * Math.sin(game.time * 3);
  ctx.fillStyle = `rgba(255,211,77,${pulse})`;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('按 Enter 或點一下開始', VIEW_W / 2, 470);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '15px sans-serif';
  ctx.fillText('WASD / 方向鍵移動 · Shift 跑 · E 上車 · F 下車', VIEW_W / 2, 520);
  ctx.textAlign = 'left';
}

function drawPaused() {
  ctx.fillStyle = 'rgba(10,16,26,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('已暫停', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText('按 P 繼續　按 R 重新開始', VIEW_W / 2, VIEW_H / 2 + 30);
  ctx.textAlign = 'left';
}

function drawComplete() {
  ctx.fillStyle = 'rgba(10,16,26,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = VIEW_W / 2, cy = VIEW_H / 2;
  ctx.fillStyle = 'rgba(16,24,36,0.92)';
  ctx.beginPath();
  ctx.roundRect(cx - 300, cy - 170, 600, 340, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText('任務完成！', cx, cy - 110);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText('5 個包裹全部送達，雲海列島謝謝你！', cx, cy - 66);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '18px sans-serif';
  ctx.fillText(`完成時間　${formatTime(game.quest.completeTime)}`, cx, cy - 20);
  ctx.fillText(`包裹　5 / 5　　貝殼　${game.quest.shells} / 20`, cx, cy + 14);
  ctx.fillText(`地標　燈塔 · 市集 · 神社 · 港口 · 風車農場　全部造訪`, cx, cy + 48);
  ctx.fillStyle = '#9fe8a8';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('按 R 再跑一次', cx, cy + 96);
  ctx.textAlign = 'left';
}

// ---- input ----
const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'run', ShiftRight: 'run',
};

window.addEventListener('keydown', (e) => {
  if (e.code === 'Tab') { e.preventDefault(); toggleMap(); return; }
  const dir = KEYMAP[e.code];
  if (dir) {
    game.keys[dir] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    return;
  }
  if (e.repeat) return;
  switch (e.code) {
    case 'Enter':
      if (game.state === 'title') startRun();
      else if (game.state === 'complete') resetGame();
      break;
    case 'KeyE':
      if (game.state === 'playing' && !game.player.inCar) boardCar();
      break;
    case 'KeyF':
      if (game.state === 'playing' && game.player.inCar) leaveCar();
      break;
    case 'KeyM':
      if (game.state === 'playing' || game.state === 'map') toggleMap();
      break;
    case 'KeyN':
      ensureAudio();
      showToast(game.quest, toggleMute() ? '已靜音 (N 恢復)' : '聲音已開啟', 2);
      break;
    case 'KeyP':
      if (game.state === 'playing') game.state = 'paused';
      else if (game.state === 'paused') game.state = 'playing';
      break;
    case 'KeyR':
      if (game.state !== 'title') resetGame();
      break;
    default:
      break;
  }
});

window.addEventListener('keyup', (e) => {
  const dir = KEYMAP[e.code];
  if (dir) game.keys[dir] = false;
});

canvas.addEventListener('pointerdown', () => {
  if (game.state === 'title') startRun();
});

function toggleMap() {
  if (game.state === 'playing') game.state = 'map';
  else if (game.state === 'map') game.state = 'playing';
}

// ---- screenshot staging: deterministic poses for ?shot= ----
function applyShot() {
  if (!SHOT) return;
  startRun();
  if (SHOT === 'map') {
    game.quest.toast = '';
    game.quest.toastUntil = 0;
    game.state = 'map';
  } else if (SHOT === 'drive') {
    const car = game.cars[0];
    game.player.inCar = car;
    car.x = 2050; car.y = 1500; car.angle = 0.65; car.speed = 420;
    game.player.x = car.x; game.player.y = car.y; game.player.angle = car.angle;
    game.quest.delivered = 1;
    game.quest.deliveredIds = ['harbor'];
    showToast(game.quest, '包裹 1 已送達 朝陽港口！下一站：風車農場', 30);
    updateCamera();
  } else if (SHOT === 'quest') {
    for (const parcel of PARCELS) {
      game.quest.delivered += 1;
      game.quest.deliveredIds.push(parcel.to);
    }
    game.quest.complete = true;
    game.quest.completeTime = 612;
    game.quest.elapsed = 612;
    game.quest.shells = 14;
    game.state = 'complete';
    game.player.x = 1600; game.player.y = 1330;
    updateCamera();
  } else if (SHOT === 'explore') {
    game.player.x = 1530; game.player.y = 1140;
    game.player.angle = -0.4;
    updateCamera();
  }
}

// ---- self-test: play the whole quest automatically ----
function runSelfTest() {
  const log = [];
  try {
    startRun();
    for (const parcel of PARCELS) {
      const lm = landmarkById(parcel.to);
      game.player.x = lm.x;
      game.player.y = lm.y;
      const got = tryDeliver(game.quest, game.player.x, game.player.y);
      if (!got) throw new Error(`delivery ${parcel.id} to ${parcel.to} failed`);
      log.push(`parcel ${parcel.id} -> ${parcel.to}`);
    }
    if (!game.quest.complete) throw new Error('quest not complete after 5 deliveries');
    // Drive a car briefly to prove vehicles work.
    const car = game.cars[0];
    game.player.inCar = car;
    car.speed = 300;
    updateCar(car, { up: true, down: false, left: false, right: false, run: false }, 0.5);
    if (Math.hypot(car.x - CAR_SPOTS_X0, car.y - CAR_SPOTS_Y0) < 1) throw new Error('car did not move');
    // Collect a real shell: teleport onto the first one and pick it up.
    const firstShell = SHELLS.find((s) => !s.taken);
    const shellBefore = game.quest.shells;
    const picked = firstShell ? tryCollectShell(game.quest, firstShell.x, firstShell.y) : false;
    if (!picked || game.quest.shells !== shellBefore + 1) throw new Error('shell pickup failed');
    const msg = `SELFTEST PASS parcels=5/5 complete=true shells=${game.quest.shells} carMoved=true shellPickup=true ${log.join(' ')}`;
    console.log(msg);
    document.title = 'SELFTEST PASS';
    window.__selftest = 'PASS';
  } catch (err) {
    const msg = `SELFTEST FAIL ${err.message}`;
    console.error(msg);
    document.title = 'SELFTEST FAIL';
    window.__selftest = 'FAIL';
  }
}

const CAR_SPOTS_X0 = 1700;
const CAR_SPOTS_Y0 = 1300;

// ---- frame loop ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  draw();
  requestAnimationFrame(frame);
}

applyShot();
if (SELFTEST) {
  runSelfTest();
  draw();
} else {
  requestAnimationFrame(frame);
}
