// render.js — everything drawn on the canvas: the island terrain, roads and
// route, landmarks, cars, the courier, shells, the day tint and the HUD.
// All art is drawn in code; there are no image assets.

import {
  WORLD_W, WORLD_H, ISLAND_CX, ISLAND_CY, ISLAND_RX, ISLAND_RY,
  LANDMARKS, ROADS, ROUTE_POINTS, TREES, ROCKS, FLOWERS, SHELLS,
  islandRadiusAt, isBeach, mulberry32,
} from './world.js';
import { nextParcel, isDelivered } from './quests.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Grass texture dots, fixed by seed so the terrain never shimmers.
const GRASS_DOTS = (() => {
  const rand = mulberry32(97);
  const dots = [];
  for (let i = 0; i < 900; i++) {
    dots.push({ x: rand() * WORLD_W, y: rand() * WORLD_H, r: 1 + rand() * 2.2, g: 120 + Math.floor(rand() * 40) });
  }
  return dots;
})();

function islandPath(ctx) {
  ctx.beginPath();
  const steps = 72;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = islandRadiusAt(a);
    const x = ISLAND_CX + Math.cos(a) * ISLAND_RX * r;
    const y = ISLAND_CY + Math.sin(a) * ISLAND_RY * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawTerrain(ctx, cam) {
  // Sea.
  ctx.fillStyle = '#2f7fb8';
  ctx.fillRect(cam.x, cam.y, VIEW_W, VIEW_H);
  // Gentle waves.
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const wy = cam.y + ((i * 173 + 60) % (VIEW_H + 120)) - 60;
    const wx = cam.x + ((i * 311) % 200) - 100;
    ctx.beginPath();
    ctx.arc(wx, wy, 26 + (i % 3) * 10, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  // Sand ring, then grass.
  ctx.save();
  islandPath(ctx);
  ctx.fillStyle = '#ecd9a0';
  ctx.fill();
  ctx.save();
  islandPath(ctx);
  ctx.scale(1, 1);
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(ISLAND_CX, ISLAND_CY, ISLAND_RX * 0.88, ISLAND_RY * 0.88, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#7cbf5e';
  ctx.fill();
  // Grass speckles.
  for (const d of GRASS_DOTS) {
    if (d.x < cam.x - 10 || d.x > cam.x + VIEW_W + 10 || d.y < cam.y - 10 || d.y > cam.y + VIEW_H + 10) continue;
    ctx.fillStyle = `rgba(60,${d.g},40,0.35)`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Flowers.
  for (const f of FLOWERS) {
    if (f.x < cam.x - 10 || f.x > cam.x + VIEW_W + 10 || f.y < cam.y - 10 || f.y > cam.y + VIEW_H + 10) continue;
    ctx.fillStyle = ['#ff8fb0', '#ffd34d', '#ffffff'][Math.floor(f.r * 3) % 3];
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // Roads.
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    road.points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 34;
    ctx.stroke();
    ctx.strokeStyle = '#e8d3a0';
    ctx.lineWidth = 26;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120,90,40,0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 18]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Quest route: dashed white-gold line through the next stops.
  ctx.beginPath();
  ROUTE_POINTS.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 6;
  ctx.setLineDash([16, 14]);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,190,60,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);

  // Rocks.
  for (const r of ROCKS) {
    ctx.fillStyle = '#9a9a92';
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 9 * r.s, 7 * r.s, r.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Trees.
  for (const t of TREES) {
    ctx.fillStyle = '#5d8a3c';
    ctx.beginPath();
    ctx.arc(t.x, t.y - 8 * t.s, 13 * t.s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6fae4a';
    ctx.beginPath();
    ctx.arc(t.x - 4 * t.s, t.y - 12 * t.s, 8 * t.s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a5a34';
    ctx.fillRect(t.x - 2 * t.s, t.y - 2 * t.s, 4 * t.s, 8 * t.s);
  }
  // Shells.
  for (const s of SHELLS) {
    if (s.taken) continue;
    const bob = Math.sin(Date.now() / 500 + s.id) * 2;
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(s.x, s.y + bob, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8a0b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y + bob, 4, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
}

function drawLandmark(ctx, lm, quest, time) {
  const done = isDelivered(quest, lm.id);
  const pulse = 1 + 0.08 * Math.sin(time * 3 + lm.x);
  // Ground pad.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.ellipse(lm.x, lm.y + 34, 58, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Next-stop beacon.
  const next = nextParcel(quest);
  if (next && next.to === lm.id && !quest.complete) {
    ctx.save();
    ctx.translate(lm.x, lm.y - 95);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(12, 8); ctx.lineTo(-12, 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,211,77,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(lm.x, lm.y, 78 + 6 * Math.sin(time * 3), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(lm.x, lm.y);
  if (lm.icon === 'lighthouse') {
    ctx.fillStyle = '#f2e6c9';
    ctx.fillRect(-14, -70, 28, 70);
    ctx.fillStyle = '#c94f5e';
    ctx.fillRect(-14, -70, 28, 12);
    ctx.fillRect(-14, -42, 28, 10);
    ctx.fillRect(-14, -16, 28, 10);
    ctx.fillStyle = '#3a3a4a';
    ctx.fillRect(-10, -88, 20, 18);
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(0, -79, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,226,122,0.25)';
    ctx.beginPath();
    ctx.moveTo(0, -79); ctx.lineTo(90, -110); ctx.lineTo(90, -48); ctx.closePath();
    ctx.fill();
  } else if (lm.icon === 'market') {
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(-46, -8, 92, 14);
    ctx.fillStyle = '#e07b39';
    ctx.beginPath();
    ctx.moveTo(-52, -8); ctx.lineTo(52, -8); ctx.lineTo(40, -38); ctx.lineTo(-40, -38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(-30, 6, 14, 14); ctx.fillRect(-6, 6, 14, 14); ctx.fillRect(18, 6, 14, 14);
    ctx.fillStyle = '#d94f3d';
    ctx.beginPath(); ctx.arc(-23, 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7cbf5e';
    ctx.beginPath(); ctx.arc(1, 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8b93c';
    ctx.beginPath(); ctx.arc(25, 4, 5, 0, Math.PI * 2); ctx.fill();
  } else if (lm.icon === 'harbor') {
    ctx.fillStyle = '#8a6a44';
    ctx.fillRect(-60, 0, 120, 12);
    for (let i = -2; i <= 2; i++) ctx.fillRect(i * 24 - 3, 12, 6, 14);
    ctx.fillStyle = '#3f8fbf';
    ctx.fillRect(-16, -34, 32, 34);
    ctx.fillStyle = '#f2e6c9';
    ctx.beginPath();
    ctx.moveTo(-22, -34); ctx.lineTo(22, -34); ctx.lineTo(0, -58);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(58, 26, 22, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d94f3d';
    ctx.fillRect(48, 12, 20, 10);
  } else if (lm.icon === 'farm') {
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.moveTo(-26, 10); ctx.lineTo(-26, -34); ctx.lineTo(0, -56); ctx.lineTo(26, -34); ctx.lineTo(26, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a34a3a';
    ctx.beginPath();
    ctx.moveTo(-30, -32); ctx.lineTo(0, -60); ctx.lineTo(30, -32); ctx.lineTo(30, -26); ctx.lineTo(-30, -26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f2e6c9';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(38, -70); ctx.lineTo(38, 10);
    ctx.stroke();
    const a = time * 0.9;
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 6;
    for (let i = 0; i < 4; i++) {
      const ang = a + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(38, -70);
      ctx.lineTo(38 + Math.cos(ang) * 26, -70 + Math.sin(ang) * 26);
      ctx.stroke();
    }
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(38, -70, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (lm.icon === 'shrine') {
    ctx.fillStyle = '#8a2f3a';
    ctx.fillRect(-34, -30, 68, 34);
    ctx.fillStyle = '#c94f5e';
    ctx.beginPath();
    ctx.moveTo(-44, -30); ctx.lineTo(44, -30); ctx.lineTo(30, -52); ctx.lineTo(-30, -52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2f2f3a';
    ctx.fillRect(-8, -14, 16, 18);
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(-44, -52, 5, 0, Math.PI * 2);
    ctx.arc(44, -52, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c94f5e';
    ctx.fillRect(-58, 6, 10, 10); ctx.fillRect(48, 6, 10, 10);
  }
  ctx.restore();
  // Name label + delivered check.
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  const label = `${lm.name}${done ? ' ✓' : ''}`;
  const w = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(20,30,40,0.72)';
  ctx.beginPath();
  ctx.roundRect(lm.x - w / 2, lm.y + 44, w, 24, 6);
  ctx.fill();
  ctx.fillStyle = done ? '#9fe8a8' : '#ffffff';
  ctx.fillText(label, lm.x, lm.y + 61);
}

function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(2, 4, 30, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = car.color;
  ctx.beginPath();
  ctx.roundRect(-28, -15, 56, 30, 9);
  ctx.fill();
  ctx.fillStyle = '#bfe3f2';
  ctx.beginPath();
  ctx.roundRect(-6, -12, 20, 24, 5);
  ctx.fill();
  ctx.fillStyle = '#2f2f3a';
  ctx.beginPath();
  ctx.roundRect(18, -14, 8, 7, 2);
  ctx.roundRect(18, 7, 8, 7, 2);
  ctx.roundRect(-26, -14, 8, 7, 2);
  ctx.roundRect(-26, 7, 8, 7, 2);
  ctx.fill();
  ctx.fillStyle = '#ffe27a';
  ctx.fillRect(26, -10, 3, 6);
  ctx.fillRect(26, 4, 3, 6);
  ctx.restore();
}

function drawPlayer(ctx, player, time) {
  const bob = player.moving ? Math.sin(player.stepPhase) * 2.5 : 0;
  ctx.save();
  ctx.translate(player.x, player.y + bob * 0.3);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Shadow of the walk bob.
  ctx.fillStyle = '#3f7fd9';
  ctx.beginPath();
  ctx.arc(0, 6, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f2f3a';
  ctx.beginPath();
  ctx.arc(0, -17, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath();
  ctx.arc(0, -14, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Direction tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(player.x + Math.cos(player.angle) * 12, player.y + Math.sin(player.angle) * 12);
  ctx.lineTo(player.x + Math.cos(player.angle) * 22, player.y + Math.sin(player.angle) * 22);
  ctx.stroke();
}

// Day tint: a slow 3-minute cycle from morning gold to dusk violet.
export function dayTint(time) {
  const t = (time % 180) / 180;
  if (t < 0.55) return null; // bright day
  if (t < 0.75) return 'rgba(255,150,60,0.10)'; // golden hour
  if (t < 0.9) return 'rgba(90,60,160,0.16)'; // dusk
  return 'rgba(30,40,110,0.20)'; // night
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function drawWorld(ctx, game, time) {
  const { player, cars, quest } = game;
  const cam = game.camera;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawTerrain(ctx, cam);
  for (const lm of LANDMARKS) drawLandmark(ctx, lm, quest, time);
  for (const car of cars) drawCar(ctx, car);
  if (!player.inCar) drawPlayer(ctx, player, time);
  ctx.restore();
  // Day tint over the whole view.
  const tint = dayTint(time);
  if (tint) {
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

export function drawHud(ctx, game, time) {
  const { quest, player } = game;
  // Top-left: quest tracker panel.
  ctx.fillStyle = 'rgba(16,24,36,0.78)';
  ctx.beginPath();
  ctx.roundRect(14, 14, 300, 118, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('雲海列島 · 包裹任務', 28, 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px sans-serif';
  const next = nextParcel(quest);
  if (quest.complete) {
    ctx.fillText('✓ 全部包裹已送達！', 28, 66);
  } else if (next) {
    const lm = LANDMARKS.find((l) => l.id === next.to);
    ctx.fillText(`包裹 ${next.id}/5：送「${next.item}」到 ${lm.name}`, 28, 66);
  }
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '14px sans-serif';
  ctx.fillText(`貝殼 ${quest.shells}/20　　時間 ${formatTime(quest.elapsed)}`, 28, 92);
  ctx.fillStyle = '#9fe8a8';
  ctx.fillText(`已送達 ${quest.delivered}/5　　${player.inCar ? '開車中 (F 下車)' : '步行中 (E 附近上車)'}`, 28, 114);

  // Toast banner.
  if (quest.toast && quest.elapsed < quest.toastUntil) {
    ctx.font = 'bold 18px sans-serif';
    const w = ctx.measureText(quest.toast).width + 36;
    ctx.fillStyle = 'rgba(16,24,36,0.82)';
    ctx.beginPath();
    ctx.roundRect((VIEW_W - w) / 2, 18, w, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.textAlign = 'center';
    ctx.fillText(quest.toast, VIEW_W / 2, 45);
    ctx.textAlign = 'left';
  }

  // Bottom hint bar.
  ctx.fillStyle = 'rgba(16,24,36,0.66)';
  ctx.beginPath();
  ctx.roundRect(14, VIEW_H - 42, 560, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#dce8f2';
  ctx.font = '13px sans-serif';
  ctx.fillText('WASD/方向鍵 移動　Shift 跑　E 上車　F 下車　M 地圖　N 靜音　P 暫停　R 重開', 26, VIEW_H - 23);
}
