// The vale itself: terrain, roads, landmarks and everything placed in the world.
// All placement is deterministic (seeded), so every visit crosses the same country.

export const WORLD = { width: 2700, height: 1950 };

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rng = mulberry32(20261225);
const rand = (lo, hi) => lo + rng() * (hi - lo);

/** Named places the map, compass and quest routes all refer to. */
export const LANDMARKS = [
  { id: 'village', name: 'Ember Village', x: 620, y: 1180, icon: '⌂', color: '#ffb454' },
  { id: 'windmill', name: 'Windmill Hill', x: 1050, y: 860, icon: '✦', color: '#ffe08a' },
  { id: 'lighthouse', name: 'Gull Lighthouse', x: 300, y: 560, icon: '♜', color: '#ff8a7a' },
  { id: 'castle', name: 'Sky Castle', x: 1450, y: 330, icon: '♞', color: '#c9b8ff' },
  { id: 'shrine', name: 'Crystal Shrine', x: 2150, y: 760, icon: '◆', color: '#7ae7ff' },
  { id: 'harbor', name: 'Lantern Harbor', x: 900, y: 1680, icon: '⚓', color: '#8affc1' },
  { id: 'roost', name: 'Dragon Roost', x: 2320, y: 300, icon: '▲', color: '#ff9ad5' },
  { id: 'falls', name: 'Moon Falls', x: 1780, y: 1250, icon: '≈', color: '#9ad1ff' },
];
export const landmark = (id) => LANDMARKS.find((l) => l.id === id);

/** The road network: routes the minimap draws and the quest guide follows. */
export const ROADS = [
  [[620, 1180], [820, 1040], [1050, 860], [1240, 620], [1450, 330]],
  [[620, 1180], [470, 900], [300, 560]],
  [[620, 1180], [760, 1420], [900, 1680]],
  [[1050, 860], [1420, 900], [1780, 1250], [2050, 980], [2150, 760]],
  [[1450, 330], [1900, 300], [2320, 300]],
  [[2150, 760], [2280, 520], [2320, 300]],
];

/** River spine, drawn wide and blue; the bridge on the east road crosses it. */
export const RIVER = [[1560, -40], [1500, 420], [1620, 820], [1560, 1180], [1700, 1560], [1660, 1990]];

export const HOUSES = [];
{
  const spots = [[520, 1080], [700, 1060], [470, 1240], [760, 1260], [590, 1330], [830, 1140], [420, 1130], [700, 1380]];
  const roofs = ['#c65d3b', '#a84a5e', '#7a5ea8', '#3f7d8c', '#c98a3b', '#8c4a3f', '#5e7da8', '#b85c7a'];
  spots.forEach(([x, y], i) => HOUSES.push({ x, y, w: rand(74, 96), h: rand(56, 72), roof: roofs[i % roofs.length], chimney: i % 2 === 0 }));
}

export const TREES = [];
export const FLOWERS = [];
export const ROCKS = [];
export const GRASS = [];
{
  const clearOfRoad = (x, y) => ROADS.every((road) => road.every(([rx, ry]) => Math.hypot(rx - x, ry - y) > 130))
    && LANDMARKS.every((l) => Math.hypot(l.x - x, l.y - y) > 150);
  for (let i = 0; i < 900 && TREES.length < 330; i++) {
    const x = rand(40, WORLD.width - 40), y = rand(60, WORLD.height - 40);
    if (!clearOfRoad(x, y) || x > 1420 && x < 1760) continue; // keep the river banks open
    const pine = y < 700 || rng() < 0.35;
    TREES.push({ x, y, s: rand(0.75, 1.5), pine, hue: rand(-14, 14), phase: rand(0, 6.28) });
  }
  for (let i = 0; i < 700; i++) FLOWERS.push({ x: rand(30, WORLD.width - 30), y: rand(30, WORLD.height - 30), c: ['#ffd166', '#ff8fab', '#c9b8ff', '#ffffff', '#8affc1'][i % 5], s: rand(2, 4.2) });
  for (let i = 0; i < 160; i++) ROCKS.push({ x: rand(30, WORLD.width - 30), y: rand(30, WORLD.height - 30), s: rand(6, 26), a: rand(0, 3.14) });
  for (let i = 0; i < 900; i++) GRASS.push({ x: rand(20, WORLD.width - 20), y: rand(20, WORLD.height - 20), s: rand(5, 11), phase: rand(0, 6.28) });
}

export const SHARDS = [
  { x: 520, y: 980 }, { x: 820, y: 980 }, { x: 430, y: 1350 }, { x: 880, y: 1320 }, { x: 650, y: 820 },
].map((s, i) => ({ ...s, id: i, taken: false }));

export const HERBS = [
  { x: 1500, y: 1010 }, { x: 1660, y: 1120 }, { x: 1400, y: 1180 }, { x: 1820, y: 1080 },
].map((s, i) => ({ ...s, id: i, taken: false }));

/** Hidden treasure chests: optional exploration rewards, opened with E. */
export const CHESTS = [
  { x: 356, y: 842, gold: 25 },   // Gull Coast, south of the lighthouse road
  { x: 1768, y: 1176, gold: 30 }, // riverbank east of the bridge, herb country
  { x: 1962, y: 1372, gold: 35 }, // Moon Falls lakeshore
  { x: 2268, y: 1018, gold: 40 }, // south of the Crystal Shrine
  { x: 1120, y: 1560, gold: 30 }, // coast road above Lantern Harbor
  { x: 2046, y: 452, gold: 45 },  // Dragon Roost approach
].map((c, i) => ({ ...c, id: i, opened: false }));

export const NPCS = [
  { name: 'Mira the Baker', x: 660, y: 1130, color: '#ff8fab', line: 'The beacons went dark at dusk. Follow the gold route on your map, traveler!' },
  { name: 'Old Fenwick', x: 980, y: 920, color: '#8affc1', line: 'Windmill Hill first, then the bridge. Mind the slimes by the river.' },
  { name: 'Sailor June', x: 930, y: 1620, color: '#7ae7ff', line: 'Lantern Harbor lights guide ships home. Your horse loves the coast road.' },
  { name: 'Warden Ash', x: 1400, y: 430, color: '#c9b8ff', line: 'Sky Castle holds the last beacon. Only a lit shrine opens its gate.' },
];

export function makeSlimes() {
  const homes = [[1480, 940], [1600, 1060], [1380, 1100], [1900, 900], [2050, 1050], [1150, 620], [520, 760]];
  return homes.map(([x, y], i) => ({ id: i, x, y, homeX: x, homeY: y, hp: 3, phase: i * 1.7, vx: 0, vy: 0, hurt: 0, alive: true }));
}

export const REGION_NAMES = [
  { name: 'Ember Village', x: 620, y: 1180, r: 330 },
  { name: 'Windmill Hill', x: 1050, y: 860, r: 300 },
  { name: 'The Gull Coast', x: 300, y: 560, r: 360 },
  { name: 'Sky Castle Heights', x: 1450, y: 330, r: 380 },
  { name: 'Crystal Shrine', x: 2150, y: 760, r: 340 },
  { name: 'Lantern Harbor', x: 900, y: 1680, r: 340 },
  { name: 'Dragon Roost', x: 2320, y: 300, r: 360 },
  { name: 'Moon Falls', x: 1780, y: 1250, r: 320 },
  { name: 'The Riverlands', x: 1580, y: 1000, r: 420 },
];
