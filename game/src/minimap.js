// minimap.js — the island map: a small live minimap in the corner and a
// full-screen map overlay (M or Tab) with roads, route, landmarks, the courier
// and the cars. The map is drawn from the same world data as the game, so it
// always matches the world.

import {
  WORLD_W, WORLD_H, ISLAND_CX, ISLAND_CY, ISLAND_RX, ISLAND_RY,
  LANDMARKS, ROADS, ROUTE_POINTS, islandRadiusAt,
} from './world.js';
import { VIEW_W, VIEW_H } from './render.js';
import { nextParcel, isDelivered } from './quests.js';

const MAP_W = 220;
const MAP_H = 165;

function islandPathScaled(ctx, ox, oy, sx, sy) {
  ctx.beginPath();
  const steps = 72;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = islandRadiusAt(a);
    const x = ox + Math.cos(a) * ISLAND_RX * r * sx;
    const y = oy + Math.sin(a) * ISLAND_RY * r * sy;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// Draw the island, roads, route, landmarks, cars and player into a rect.
// `scale` is world-units -> pixels; `label` draws landmark names.
function drawMapInto(ctx, ox, oy, scale, game, label, showPlayer) {
  const sx = scale, sy = scale;
  const cx = ox + ISLAND_CX * sx;
  const cy = oy + ISLAND_CY * sy;
  // Sea panel.
  ctx.fillStyle = '#2f7fb8';
  ctx.fillRect(ox, oy, WORLD_W * sx, WORLD_H * sy);
  // Island.
  ctx.save();
  islandPathScaled(ctx, cx, cy, sx, sy);
  ctx.fillStyle = '#7cbf5e';
  ctx.fill();
  ctx.restore();
  // Beach rim.
  ctx.save();
  islandPathScaled(ctx, cx, cy, sx, sy);
  ctx.strokeStyle = '#ecd9a0';
  ctx.lineWidth = Math.max(2, 6 * sx);
  ctx.stroke();
  ctx.restore();
  // Roads.
  ctx.strokeStyle = '#e8d3a0';
  ctx.lineWidth = Math.max(1.5, 12 * sx);
  ctx.lineCap = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    road.points.forEach(([x, y], i) => {
      const px = ox + x * sx, py = oy + y * sy;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  // Quest route.
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = Math.max(1.5, 5 * sx);
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ROUTE_POINTS.forEach(([x, y], i) => {
    const px = ox + x * sx, py = oy + y * sy;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  // Landmarks.
  for (const lm of LANDMARKS) {
    const px = ox + lm.x * sx, py = oy + lm.y * sy;
    const r = Math.max(4, 10 * sx);
    ctx.fillStyle = lm.color;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const next = nextParcel(game.quest);
    if (next && next.to === lm.id && !game.quest.complete) {
      ctx.strokeStyle = '#ffd34d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, py, r + 4 + 2 * Math.sin(Date.now() / 300), 0, Math.PI * 2);
      ctx.stroke();
    }
    if (isDelivered(game.quest, lm.id)) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(9, 14 * sx)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('✓', px, py + 4);
    }
    if (label) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(lm.name, px, py + r + 16);
    }
  }
  // Cars.
  for (const car of game.cars) {
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.arc(ox + car.x * sx, oy + car.y * sy, Math.max(3, 6 * sx), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // Player.
  if (showPlayer) {
    const px = ox + game.player.x * sx, py = oy + game.player.y * sy;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, Math.max(4, 7 * sx), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f7fd9';
    ctx.beginPath();
    ctx.arc(px, py, Math.max(2.5, 4.5 * sx), 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawMinimap(ctx, game) {
  const ox = VIEW_W - MAP_W - 14;
  const oy = 14;
  const scale = MAP_W / WORLD_W;
  ctx.fillStyle = 'rgba(16,24,36,0.78)';
  ctx.beginPath();
  ctx.roundRect(ox - 6, oy - 6, MAP_W + 12, MAP_H + 12, 10);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, MAP_W, MAP_H);
  ctx.clip();
  drawMapInto(ctx, ox, oy, scale, game, false, true);
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('雲海列島 (M 開大地圖)', ox, oy + MAP_H + 22);
}

export function drawFullMap(ctx, game) {
  ctx.fillStyle = 'rgba(10,16,26,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const scale = Math.min(880 / WORLD_W, 560 / WORLD_H);
  const mw = WORLD_W * scale, mh = WORLD_H * scale;
  const ox = (VIEW_W - mw) / 2;
  const oy = 90;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('雲海列島 · 世界地圖', VIEW_W / 2, 52);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText('金色虛線是包裹路線　● 角色　◆ 地標　✓ 已送達　按 M 或 Tab 關閉', VIEW_W / 2, 76);
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, mw, mh);
  ctx.clip();
  drawMapInto(ctx, ox, oy, scale, game, true, true);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(ox, oy, mw, mh);
  // Legend: quest progress.
  const next = nextParcel(game.quest);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px sans-serif';
  const line = game.quest.complete
    ? '任務完成：5/5 包裹已送達'
    : next
      ? `下一站：${LANDMARKS.find((l) => l.id === next.to).name}（包裹 ${next.id}/5：${next.item}）`
      : '';
  ctx.fillText(line, VIEW_W / 2, oy + mh + 34);
  ctx.fillText(`貝殼 ${game.quest.shells}/20`, VIEW_W / 2, oy + mh + 58);
}
