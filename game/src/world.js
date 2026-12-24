// world.js — the island of 雲海列島 (Cloudsea Archipelago): terrain, roads,
// landmarks, route, shells and every deterministic placement in the world.
// All placement uses a seeded RNG so the world is identical on every load.

export const WORLD_W = 3200;
export const WORLD_H = 2400;
export const ISLAND_CX = 1600;
export const ISLAND_CY = 1200;
export const ISLAND_RX = 1480;
export const ISLAND_RY = 1030;

// Deterministic RNG (mulberry32) so trees, shells and flowers never move.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Wobbly island outline: ellipse radius modulated by angle.
export function islandRadiusAt(angle) {
  return 1 + 0.07 * Math.sin(angle * 3 + 1.2) + 0.05 * Math.sin(angle * 5 + 0.4);
}

export function isLand(x, y) {
  const dx = (x - ISLAND_CX) / ISLAND_RX;
  const dy = (y - ISLAND_CY) / ISLAND_RY;
  const angle = Math.atan2(dy, dx);
  const r = Math.sqrt(dx * dx + dy * dy);
  return r < islandRadiusAt(angle) * 0.985;
}

export function isBeach(x, y) {
  const dx = (x - ISLAND_CX) / ISLAND_RX;
  const dy = (y - ISLAND_CY) / ISLAND_RY;
  const angle = Math.atan2(dy, dx);
  const r = Math.sqrt(dx * dx + dy * dy);
  const edge = islandRadiusAt(angle);
  return r >= edge * 0.86 && r < edge * 0.985;
}

// Five landmarks. Each is a delivery stop in the parcel quest.
export const LANDMARKS = [
  { id: 'market',    name: '雲海市集',   en: 'Cloudsea Market',  x: 1600, y: 1200, color: '#e07b39', icon: 'market' },
  { id: 'harbor',    name: '朝陽港口',   en: 'Sunrise Harbor',   x: 2650, y: 1850, color: '#3f8fbf', icon: 'harbor' },
  { id: 'farm',      name: '風車農場',   en: 'Windmill Farm',    x: 550,  y: 1800, color: '#d9a441', icon: 'farm' },
  { id: 'shrine',    name: '霧林神社',   en: 'Mistwood Shrine',  x: 2500, y: 550,  color: '#c94f5e', icon: 'shrine' },
  { id: 'lighthouse',name: '燈塔',       en: 'Lighthouse',       x: 450,  y: 450,  color: '#f2e6c9', icon: 'lighthouse' },
];

export function landmarkById(id) {
  return LANDMARKS.find((l) => l.id === id);
}

// Roads are polylines between landmarks; the route strings them together.
export const ROADS = [
  { a: 'market', b: 'harbor', points: [[1600, 1200], [1900, 1400], [2200, 1600], [2450, 1750], [2650, 1850]] },
  { a: 'market', b: 'farm',   points: [[1600, 1200], [1300, 1450], [950, 1650], [700, 1750], [550, 1800]] },
  { a: 'market', b: 'shrine', points: [[1600, 1200], [1900, 1000], [2200, 750], [2400, 650], [2500, 550]] },
  { a: 'market', b: 'lighthouse', points: [[1600, 1200], [1200, 950], [850, 700], [600, 550], [450, 450]] },
  { a: 'harbor', b: 'farm',   points: [[2650, 1850], [2200, 2050], [1700, 2100], [1100, 2000], [550, 1800]] },
  { a: 'lighthouse', b: 'shrine', points: [[450, 450], [1000, 350], [1600, 300], [2100, 400], [2500, 550]] },
];

function roadPoints(a, b) {
  const road = ROADS.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a));
  if (!road) return [];
  const pts = road.points.map((p) => [...p]);
  if (road.a !== a) pts.reverse();
  return pts;
}

// Quest route: Market -> Harbor -> Farm -> Shrine -> Lighthouse -> Market.
export const ROUTE_STOPS = ['market', 'harbor', 'farm', 'shrine', 'lighthouse', 'market'];
export const ROUTE_POINTS = (() => {
  const pts = [];
  for (let i = 0; i < ROUTE_STOPS.length - 1; i++) {
    const leg = roadPoints(ROUTE_STOPS[i], ROUTE_STOPS[i + 1]);
    if (i > 0) leg.shift(); // drop the shared joint
    pts.push(...leg);
  }
  return pts;
})();

// Forest patches (centre + radius) where trees cluster.
export const FORESTS = [
  { x: 2350, y: 700, r: 340 },
  { x: 900, y: 900, r: 300 },
  { x: 2000, y: 1950, r: 260 },
  { x: 1150, y: 1750, r: 200 },
];

// Deterministic scatter: trees, rocks, flowers, shells.
function scatter(seed, count, accept) {
  const rand = mulberry32(seed);
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 40) {
    const x = 80 + rand() * (WORLD_W - 160);
    const y = 80 + rand() * (WORLD_H - 160);
    if (accept(x, y, rand)) out.push({ x, y, s: 0.7 + rand() * 0.7, r: rand() * Math.PI * 2 });
  }
  return out;
}

const nearLandmark = (x, y, d) => LANDMARKS.some((l) => Math.hypot(x - l.x, y - l.y) < d);
const inForest = (x, y) => FORESTS.some((f) => Math.hypot(x - f.x, y - f.y) < f.r);

export const TREES = scatter(11, 260, (x, y) =>
  isLand(x, y) && !isBeach(x, y) && inForest(x, y) && !nearLandmark(x, y, 170));
export const ROCKS = scatter(23, 60, (x, y) =>
  isLand(x, y) && !nearLandmark(x, y, 130));
export const FLOWERS = scatter(37, 160, (x, y) =>
  isLand(x, y) && !isBeach(x, y) && !inForest(x, y) && !nearLandmark(x, y, 120));
export const SHELLS = scatter(51, 20, (x, y) =>
  isBeach(x, y) || (isLand(x, y) && !nearLandmark(x, y, 150) && Math.hypot(x - ISLAND_CX, y - ISLAND_CY) > 900))
  .map((s, i) => ({ ...s, id: i, taken: false }));

// Car parking spots: Market square, Harbor pier, Windmill Farm yard.
export const CAR_SPOTS = [
  { x: 1700, y: 1300, angle: -0.5, color: '#d94f3d' },
  { x: 2550, y: 1780, angle: 0.9, color: '#3f7fd9' },
  { x: 640, y: 1720, angle: 2.4, color: '#e8b93c' },
];

export const PLAYER_START = { x: 1600, y: 1360 };

// Distance from a point to a polyline segment (used for road driving feel).
export function distToRoad(x, y) {
  let best = Infinity;
  for (const road of ROADS) {
    for (let i = 0; i < road.points.length - 1; i++) {
      const [ax, ay] = road.points[i];
      const [bx, by] = road.points[i + 1];
      const dx = bx - ax, dy = by - ay;
      const len2 = dx * dx + dy * dy;
      let t = len2 === 0 ? 0 : ((x - ax) * dx + (y - ay) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
      if (d < best) best = d;
    }
  }
  return best;
}
