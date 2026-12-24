// world.js — the archipelago: six isles, nine beacons, harbours, paths, wildlife.
// Everything is placed from a fixed seed so the map always matches the world.
export const WORLD = { w: 4600, h: 3200 };

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rng = mulberry(20261224);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const lerp = (a, b, t) => a + (b - a) * t;

// Six regions, each a blob of overlapping discs with its own palette and name.
export const ISLES = [
  { id: 'ember', name: 'Emberwick', sub: 'harbour town', cx: 900, cy: 2350, r: 620, grass: '#5da653', sand: '#ecd28f', hill: '#3f7d43', roof: '#c8543f', tree: '#2e6b3e' },
  { id: 'pine', name: 'Pinefall', sub: 'tall pines', cx: 1050, cy: 950, r: 580, grass: '#4c8a58', sand: '#e2cf96', hill: '#33684a', roof: '#7a4a2b', tree: '#1f5638' },
  { id: 'dune', name: 'Saffron Dunes', sub: 'spice market', cx: 2350, cy: 2500, r: 640, grass: '#d9b96a', sand: '#f2dd9e', hill: '#b98f45', roof: '#a03d5c', tree: '#7d8a3a' },
  { id: 'mist', name: 'Mistral Reach', sub: 'glide cliffs', cx: 2450, cy: 900, r: 600, grass: '#6fae7e', sand: '#e8d8a4', hill: '#4a7d63', roof: '#3f6d8e', tree: '#2c6b52' },
  { id: 'frost', name: 'Frostmere', sub: 'frozen lake', cx: 3750, cy: 1050, r: 590, grass: '#cfe3e2', sand: '#eef3ea', hill: '#9fc3c9', roof: '#405a8a', tree: '#3d6b6e' },
  { id: 'bloom', name: 'Bloomhaven', sub: 'lantern festival', cx: 3800, cy: 2450, r: 630, grass: '#71b45e', sand: '#f0d79a', hill: '#4c8a4a', roof: '#d06a9a', tree: '#c96a9a' },
];
for (const isle of ISLES) {
  isle.discs = [{ x: isle.cx, y: isle.cy, r: isle.r * 0.82 }];
  for (let i = 0; i < 7; i++) {
    const a = rng() * Math.PI * 2, d = isle.r * (0.3 + rng() * 0.34);
    isle.discs.push({ x: isle.cx + Math.cos(a) * d, y: isle.cy + Math.sin(a) * d * 0.78, r: isle.r * (0.3 + rng() * 0.24) });
  }
}
export function landAt(x, y) {
  for (const isle of ISLES) for (const d of isle.discs) if (dist(x, y, d.x, d.y) < d.r) return isle;
  return null;
}
export function shoreDist(x, y) {
  let best = 1e9;
  for (const isle of ISLES) for (const d of isle.discs) best = Math.min(best, Math.abs(dist(x, y, d.x, d.y) - d.r));
  return best;
}

// Nine beacons: the signature goal. Lighting all nine ends the long night.
export const BEACONS = [
  { id: 0, name: 'Emberwick Light', x: 620, y: 2050, isle: 'ember' },
  { id: 1, name: 'Harbour Mouth', x: 1330, y: 2680, isle: 'ember' },
  { id: 2, name: 'Pinefall Crown', x: 900, y: 620, isle: 'pine' },
  { id: 3, name: 'Saffron Spire', x: 2350, y: 2180, isle: 'dune' },
  { id: 4, name: 'Dune Gate', x: 2700, y: 2700, isle: 'dune' },
  { id: 5, name: 'Mistral Leap', x: 2450, y: 560, isle: 'mist' },
  { id: 6, name: 'Frostmere Eye', x: 3750, y: 720, isle: 'frost' },
  { id: 7, name: 'Bloomhaven Grand', x: 3800, y: 2120, isle: 'bloom' },
  { id: 8, name: 'Festival Point', x: 4230, y: 2720, isle: 'bloom' },
].map(b => ({ ...b, lit: false, pulse: rng() * 6 }));

// Towns: houses, market stalls, docks and a named keeper per isle.
export const TOWNS = ISLES.map((isle, i) => ({
  isle: isle.id, name: isle.name, x: isle.cx + (i % 2 ? -90 : 110), y: isle.cy + 90,
  keeper: ['Mara the harbourmaster', 'Old Fenwick', 'Saffron merchant Yara', 'Glide-master Ilse', 'Skater Bram', 'Festival aunt Luma'][i],
}));
export const HOUSES = [];
for (const town of TOWNS) {
  const isle = ISLES.find(s => s.id === town.isle);
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 2, d = 60 + rng() * 300;
    const x = town.x + Math.cos(a) * d, y = town.y + Math.sin(a) * d * 0.75;
    if (landAt(x, y)) HOUSES.push({ x, y, w: 44 + rng() * 34, h: 34 + rng() * 24, roof: isle.roof, wall: ['#f3e5c3', '#e8d3ae', '#f7ecd2', '#e2c9a0'][i % 4], lit: rng() > 0.4 });
  }
}
export const STALLS = [];
for (const town of TOWNS) for (let i = 0; i < 6; i++)
  STALLS.push({ x: town.x - 150 + i * 58, y: town.y + 190 + (i % 2) * 44, hue: ['#d94f4f', '#e8a13a', '#4f9ad9', '#7ac74f', '#b45fd9', '#e86a9a'][i] });

export const TREES = [], ROCKS = [], FLOWERS = [], LAMPS = [];
for (let i = 0; i < 5600; i++) {
  const x = rng() * WORLD.w, y = rng() * WORLD.h, isle = landAt(x, y);
  if (!isle) continue;
  const sd = shoreDist(x, y);
  if (sd < 46) continue;
  const roll = rng();
  if (roll < 0.62) TREES.push({ x, y, s: 0.7 + rng() * 0.9, c: isle.tree, pine: isle.id === 'pine' || isle.id === 'frost', sway: rng() * 6 });
  else if (roll < 0.78) ROCKS.push({ x, y, s: 0.6 + rng() * 1.3, a: rng() * 6 });
  else FLOWERS.push({ x, y, c: ['#ff8fb2', '#ffd166', '#ffffff', '#c39bff'][i % 4] });
}
for (const town of TOWNS) for (let i = 0; i < 10; i++)
  LAMPS.push({ x: town.x - 260 + i * 58, y: town.y + 120 + Math.sin(i) * 26 });

// Bridges and causeways the route planner can chain between isles.
export const BRIDGES = [
  { ax: 1422, ay: 2404, bx: 1828, by: 2446 }, { ax: 1498, ay: 934, bx: 2002, by: 916 },
  { ax: 2918, ay: 954, bx: 3282, by: 996 }, { ax: 2872, ay: 2482, bx: 3278, by: 2468 },
  { ax: 2414, ay: 1476, bx: 2366, by: 1924 }, { ax: 3768, ay: 1554, bx: 3792, by: 1946 },
];
export function onBridge(x, y) {
  for (const b of BRIDGES) {
    const vx = b.bx - b.ax, vy = b.by - b.ay, len2 = vx * vx + vy * vy;
    const t = clamp(((x - b.ax) * vx + (y - b.ay) * vy) / len2, 0, 1);
    if (dist(x, y, b.ax + vx * t, b.ay + vy * t) < 42) return true;
  }
  return false;
}
export const walkable = (x, y) => !!landAt(x, y) || onBridge(x, y);

// Living world: townsfolk, deer, gulls and fireflies wander on their own.
export function makeCritters() {
  const folk = [];
  for (const town of TOWNS) for (let i = 0; i < 7; i++)
    folk.push({ kind: 'folk', x: town.x + (rng() - 0.5) * 420, y: town.y + (rng() - 0.5) * 300, home: town, a: rng() * 6, t: rng() * 9, c: ['#d94f4f', '#4f9ad9', '#e8a13a', '#7ac74f', '#b45fd9'][i % 5] });
  for (let i = 0; i < 26; i++) {
    const isle = ISLES[i % ISLES.length];
    folk.push({ kind: 'deer', x: isle.cx + (rng() - 0.5) * 700, y: isle.cy + (rng() - 0.5) * 500, home: { x: isle.cx, y: isle.cy }, a: rng() * 6, t: rng() * 9, c: '#a9744f' });
  }
  for (let i = 0; i < 40; i++)
    folk.push({ kind: 'gull', x: rng() * WORLD.w, y: rng() * WORLD.h, home: { x: WORLD.w / 2, y: WORLD.h / 2 }, a: rng() * 6, t: rng() * 9, c: '#ffffff' });
  return folk;
}
export const SHARDS = [];
for (let i = 0; i < 36; i++) {
  const isle = ISLES[i % ISLES.length];
  SHARDS.push({ x: isle.cx + (rng() - 0.5) * 900, y: isle.cy + (rng() - 0.5) * 640, got: false, bob: rng() * 6 });
}
export const GLIDE_TOWERS = [
  { x: 2450, y: 620, name: 'Mistral Leap tower' }, { x: 900, y: 700, name: 'Pinefall tower' },
  { x: 3750, y: 800, name: 'Frostmere tower' }, { x: 3800, y: 2200, name: 'Bloomhaven tower' },
];
