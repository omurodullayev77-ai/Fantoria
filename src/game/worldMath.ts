import type { BiomeId, SurfaceType } from './types';

export const WORLD_PLAY_RADIUS = 102;
export const WORLD_VISUAL_RADIUS = 175;
export const WATER_LEVEL = -0.35;

// Bridge spans from south meadow across the winding river toward the Crystal Shrine
export const BRIDGE_CENTER_X = 0;
export const BRIDGE_CENTER_Z = -4.5;
export const BRIDGE_HALF_WIDTH = 2.6;
export const BRIDGE_HALF_LENGTH = 7.4;
export const BRIDGE_DECK_BASE_Y = 0.25;
export const BRIDGE_ARCH_HEIGHT = 1.65;

export const SHRINE_CENTER = { x: 0, z: -22 };
export const SHRINE_PLAZA_RADIUS = 9.2;
export const SHRINE_HEIGHT = 1.1;

// Floating Sky Island & ascending Magic Crystal Bridge (north-east)
export const SKY_ISLAND_CENTER = { x: 52, z: -52 };
export const SKY_ISLAND_RADIUS = 16.5;
export const SKY_ISLAND_HEIGHT = 13.5;

export const SKY_BRIDGE_START = { x: 16, z: -21, y: 1.05 };
export const SKY_BRIDGE_END = { x: 42.5, z: -44, y: SKY_ISLAND_HEIGHT };
export const SKY_BRIDGE_HALF_WIDTH = 2.3;

// Regional centers & identity
export interface BiomeInfo {
  id: BiomeId;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  color: string;
}

export const BIOME_INFOS: BiomeInfo[] = [
  { id: 'greenhaven', name: 'Greenhaven Vodiysi', subtitle: 'Yashil yaylovlar va ziyoratgoh', x: 0, z: 0, color: '#72C85A' },
  { id: 'mountains', name: 'Kristall Tog‘lari', subtitle: 'Qorli cho‘qqilar, muzli ko‘l va kon', x: -54, z: -44, color: '#65CFFF' },
  { id: 'desert', name: 'Sunset Cho‘li', subtitle: 'Oltin barxanlar va qadimiy ibodatxona', x: 58, z: 14, color: '#FFD36B' },
  { id: 'forest', name: 'Sehrli O‘rmon', subtitle: 'Yorqin zamburug‘lar va kapalaklar', x: -48, z: 50, color: '#E98BD9' },
  { id: 'sky', name: 'Osmon Orollari', subtitle: 'Suzuvchi orol va sharshara', x: SKY_ISLAND_CENTER.x, z: SKY_ISLAND_CENTER.z, color: '#985CEB' },
];

export const FROZEN_POND_CENTER = { x: -52, z: -38 };
export const FROZEN_POND_RADIUS = 10.5;
export const DESERT_TEMPLE_CENTER = { x: 64, z: 12 };
export const MINE_CENTER = { x: -64, z: -55 };

export const SPAWN_POINT = { x: 0, z: 10.5, yaw: Math.PI };

export interface WorldObstacle {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  yBase?: number;
  kind: 'tree' | 'rock' | 'pillar' | 'cottage' | 'pedestal' | 'cactus' | 'mushroom' | 'crystal';
}

export interface CrystalBeacon {
  id: string;
  label: string;
  biome: BiomeId;
  x: number;
  z: number;
  color: string;
  radius: number;
}

export const CRYSTAL_BEACONS: CrystalBeacon[] = [
  // Greenhaven (5 original crystals)
  { id: 'shrine_heart', label: 'Greenhaven Yurak Kristali', biome: 'greenhaven', x: 0, z: -22, color: '#65CFFF', radius: 4.5 },
  { id: 'west_grove', label: 'G‘arbiy Zumrad Kristali', biome: 'greenhaven', x: -24, z: -8, color: '#16A878', radius: 3.4 },
  { id: 'east_meadow', label: 'Sharqiy Quyosh Kristali', biome: 'greenhaven', x: 24, z: 6, color: '#FFD36B', radius: 3.4 },
  { id: 'river_bend', label: 'Daryo Qo‘ltig‘i Kristali', biome: 'greenhaven', x: -21, z: 20, color: '#985CEB', radius: 3.4 },
  { id: 'north_ridge', label: 'Shimoliy Qoya Kristali', biome: 'greenhaven', x: 18, z: -33, color: '#E98BD9', radius: 3.4 },
  // Stage 2 Regional Landmark Crystals (5 new crystals!)
  { id: 'mountain_frost', label: 'Muzli Cho‘qqi Kristali', biome: 'mountains', x: -56, z: -48, color: '#65CFFF', radius: 4.0 },
  { id: 'mountain_mine', label: 'Kristall Kon Kristali', biome: 'mountains', x: -62, z: -53, color: '#985CEB', radius: 3.8 },
  { id: 'desert_sun', label: 'Quyosh Ibodatxonasi Kristali', biome: 'desert', x: 64, z: 12, color: '#FFD36B', radius: 4.2 },
  { id: 'forest_bloom', label: 'Sehrli Gul Kristali', biome: 'forest', x: -49, z: 52, color: '#E98BD9', radius: 4.2 },
  { id: 'sky_heart', label: 'Osmon Oroli Kristali', biome: 'sky', x: SKY_ISLAND_CENTER.x, z: SKY_ISLAND_CENTER.z, color: '#985CEB', radius: 4.5 },
];

export function riverCenterZ(x: number): number {
  return -4.5 + Math.sin(x * 0.065) * 6.5 + Math.sin(x * 0.025 + 0.6) * 2.5;
}

export function riverHalfWidth(x: number): number {
  return 4.3 + Math.sin(x * 0.09 + 1.2) * 0.6;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function isOnBridge(x: number, z: number): boolean {
  return (
    Math.abs(x - BRIDGE_CENTER_X) <= BRIDGE_HALF_WIDTH &&
    Math.abs(z - BRIDGE_CENTER_Z) <= BRIDGE_HALF_LENGTH
  );
}

export function bridgeHeightAt(x: number, z: number): number | null {
  if (!isOnBridge(x, z)) return null;
  const norm = (z - BRIDGE_CENTER_Z) / BRIDGE_HALF_LENGTH;
  const arch = Math.cos(norm * Math.PI * 0.5);
  return BRIDGE_DECK_BASE_Y + arch * arch * BRIDGE_ARCH_HEIGHT;
}

// Compute projection onto the ascending Magic Sky Bridge (0..1)
export function skyBridgeParam(x: number, z: number): { t: number; perpDist: number } | null {
  const dx = SKY_BRIDGE_END.x - SKY_BRIDGE_START.x;
  const dz = SKY_BRIDGE_END.z - SKY_BRIDGE_START.z;
  const lenSq = dx * dx + dz * dz;
  const rawT = ((x - SKY_BRIDGE_START.x) * dx + (z - SKY_BRIDGE_START.z) * dz) / lenSq;
  if (rawT < -0.02 || rawT > 1.04) return null;
  const t = Math.max(0, Math.min(1, rawT));
  const projX = SKY_BRIDGE_START.x + dx * t;
  const projZ = SKY_BRIDGE_START.z + dz * t;
  const perpDist = Math.hypot(x - projX, z - projZ);
  if (perpDist > SKY_BRIDGE_HALF_WIDTH) return null;
  return { t, perpDist };
}

export function skyBridgeHeightAt(x: number, z: number): number | null {
  const param = skyBridgeParam(x, z);
  if (!param) return null;
  // Smooth S-curve ascent
  const ease = param.t * param.t * (3 - 2 * param.t);
  return SKY_BRIDGE_START.y + (SKY_BRIDGE_END.y - SKY_BRIDGE_START.y) * ease;
}

export function skyIslandHeightAt(x: number, z: number): number | null {
  const d = Math.hypot(x - SKY_ISLAND_CENTER.x, z - SKY_ISLAND_CENTER.z);
  if (d > SKY_ISLAND_RADIUS) return null;
  // Gently crowned plateau
  const mound = (1 - smoothstep(4, SKY_ISLAND_RADIUS, d)) * 0.55;
  return SKY_ISLAND_HEIGHT + mound;
}

export interface BiomeWeights {
  greenhaven: number;
  mountains: number;
  desert: number;
  forest: number;
}

// Smooth regional influence weights across the ground biomes
export function getBiomeWeights(x: number, z: number): BiomeWeights {
  const dMtn = Math.hypot(x - -54, z - -44);
  const dDes = Math.hypot(x - 60, z - 14);
  const dFor = Math.hypot(x - -48, z - 50);

  const wMtn = 1 - smoothstep(22, 48, dMtn);
  const wDes = 1 - smoothstep(24, 52, dDes);
  const wFor = 1 - smoothstep(22, 48, dFor);

  const totalOther = wMtn + wDes + wFor;
  const wGreen = Math.max(0, 1 - totalOther);
  const sum = wGreen + totalOther || 1;
  return {
    greenhaven: wGreen / sum,
    mountains: wMtn / sum,
    desert: wDes / sum,
    forest: wFor / sum,
  };
}

export function getBiomeIdAt(x: number, z: number, y?: number): BiomeId {
  if (y !== undefined && y >= SKY_ISLAND_HEIGHT - 3.2) {
    if (Math.hypot(x - SKY_ISLAND_CENTER.x, z - SKY_ISLAND_CENTER.z) <= SKY_ISLAND_RADIUS + 2) {
      return 'sky';
    }
    if (skyBridgeParam(x, z) !== null) {
      return 'sky';
    }
  }
  const w = getBiomeWeights(x, z);
  if (w.mountains > w.greenhaven && w.mountains >= w.desert && w.mountains >= w.forest) return 'mountains';
  if (w.desert > w.greenhaven && w.desert >= w.mountains && w.desert >= w.forest) return 'desert';
  if (w.forest > w.greenhaven && w.forest >= w.mountains && w.forest >= w.desert) return 'forest';
  return 'greenhaven';
}

// Base rolling open-world terrain height (excluding floating bridges/islands)
export function rawTerrainHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const bw = getBiomeWeights(x, z);

  // Greenhaven base meadow hills
  let h =
    Math.sin(x * 0.048) * Math.cos(z * 0.045) * 1.4 +
    Math.sin(x * 0.11 + z * 0.08) * 0.4 +
    Math.cos(x * 0.03 - z * 0.04) * 0.65;

  // Sunset Desert dunes
  if (bw.desert > 0.01) {
    const dune = Math.sin(x * 0.085 + z * 0.03) * 1.85 + Math.cos(z * 0.11 - x * 0.04) * 0.7;
    h += dune * bw.desert;
    // Flat sandstone temple terrace
    const dTemp = Math.hypot(x - DESERT_TEMPLE_CENTER.x, z - DESERT_TEMPLE_CENTER.z);
    if (dTemp < 13) {
      const plat = 1 - smoothstep(7, 13, dTemp);
      h = h * (1 - plat) + 1.45 * plat;
    }
  }

  // Crystal Mountains elevation (dramatic terraced slopes around frozen lake)
  if (bw.mountains > 0.01) {
    const ridge = 3.2 + Math.abs(Math.sin(x * 0.065 - z * 0.055)) * 2.4;
    h += ridge * bw.mountains;
    // Carve flat frozen crystal lake basin
    const dPond = Math.hypot(x - FROZEN_POND_CENTER.x, z - FROZEN_POND_CENTER.z);
    if (dPond < FROZEN_POND_RADIUS + 4.5) {
      const flat = 1 - smoothstep(FROZEN_POND_RADIUS - 1.5, FROZEN_POND_RADIUS + 4.5, dPond);
      h = h * (1 - flat) + 2.15 * flat;
    }
  }

  // Mystic Forest lush gentle hollows
  if (bw.forest > 0.01) {
    const hollow = -0.3 + Math.sin(x * 0.09) * Math.cos(z * 0.09) * 1.1;
    h += hollow * bw.forest;
  }

  // Flatten spawn meadow
  const spawnDist = Math.hypot(x - SPAWN_POINT.x, z - SPAWN_POINT.z);
  const spawnFlatten = 1 - smoothstep(4, 15, spawnDist);
  h = h * (1 - spawnFlatten * 0.85) + 0.35 * spawnFlatten;

  // Elevated Crystal Shrine plateau
  const shrineDist = Math.hypot(x - SHRINE_CENTER.x, z - SHRINE_CENTER.z);
  if (shrineDist < SHRINE_PLAZA_RADIUS + 8) {
    const plat = 1 - smoothstep(SHRINE_PLAZA_RADIUS - 1.2, SHRINE_PLAZA_RADIUS + 7.5, shrineDist);
    h = h * (1 - plat) + SHRINE_HEIGHT * plat;
  }

  // Carve the winding turquoise river through Greenhaven (fades out into desert & mountains)
  if (x > -42 && x < 40) {
    const fadeEnds = (1 - smoothstep(26, 40, Math.abs(x + 1))) * (1 - bw.desert * 0.9);
    const rz = riverCenterZ(x);
    const rw = riverHalfWidth(x);
    const rDist = Math.abs(z - rz);
    if (rDist < rw + 4.5) {
      const bankT = (1 - smoothstep(rw * 0.55, rw + 4.2, rDist)) * fadeEnds;
      const bedDepth = -1.65;
      h = h * (1 - bankT) + bedDepth * bankT;
    }
  }

  // Outer natural mountain ring pushed far out to r > 94m so all 4 ground biomes fit luxuriously
  if (r > 94) {
    const rimT = smoothstep(94, 134, r);
    const angle = Math.atan2(z, x);
    const ridgeNoise =
      1 +
      Math.sin(angle * 7) * 0.25 +
      Math.cos(angle * 13 + 0.8) * 0.18 +
      Math.sin(angle * 5 - 1.1) * 0.22;
    h += rimT * rimT * 34 * ridgeNoise;
  }
  if (r > 134) {
    const outerT = smoothstep(134, 170, r);
    const angle = Math.atan2(z, x);
    h += outerT * 20 * (0.8 + 0.35 * Math.sin(angle * 9 + 1.4));
  }

  return h;
}

// Effective walkable ground height considering current player elevation for multi-level Sky Islands!
export function groundHeightAt(x: number, z: number, playerY?: number): number {
  const terrain = rawTerrainHeightAt(x, z);
  let best = terrain;

  const bridge = bridgeHeightAt(x, z);
  if (bridge !== null && bridge > best) {
    best = bridge;
  }

  const skyB = skyBridgeHeightAt(x, z);
  if (skyB !== null) {
    // Allow stepping onto sky bridge seamlessly from the start ramp or when already elevated near it
    if (playerY === undefined || playerY >= skyB - 2.6) {
      if (skyB > best) best = skyB;
    }
  }

  const skyI = skyIslandHeightAt(x, z);
  if (skyI !== null) {
    if (playerY === undefined || playerY >= skyI - 2.8) {
      if (skyI > best) best = skyI;
    }
  }

  return best;
}

// Winding main cobblestone trail & regional paths connecting all biomes
export function pathFactorAt(x: number, z: number): number {
  let minD = 999;

  // Main Greenhaven path: spawn -> bridge -> shrine
  if (z >= -24 && z <= 22) {
    const curveX = z > 2 ? Math.sin((z - 2) * 0.14) * 1.4 : 0;
    minD = Math.min(minD, Math.abs(x - curveX));
  }

  // Path to Crystal Mountains (north-west from shrine)
  if (x <= 0 && x >= -58 && z <= -18 && z >= -52) {
    const targetZ = -22 + (x / -54) * -22;
    minD = Math.min(minD, Math.abs(z - targetZ));
  }

  // Path to Sunset Desert (east from spawn meadow)
  if (x >= 0 && x <= 64 && z >= 2 && z <= 22) {
    const targetZ = 10.5 + Math.sin(x * 0.08) * 2.5 + (x / 64) * 2.5;
    minD = Math.min(minD, Math.abs(z - targetZ));
  }

  // Path to Mystic Forest (south-west from spawn meadow)
  if (x <= 0 && x >= -52 && z >= 10 && z <= 54) {
    const targetZ = 11 + (x / -48) * 39;
    minD = Math.min(minD, Math.abs(z - targetZ));
  }

  // Short ramp path to Sky Bridge entrance
  if (x >= 0 && x <= 18 && z <= -18 && z >= -26) {
    minD = Math.min(minD, Math.abs(z - -21.5));
  }

  return 1 - smoothstep(1.4, 3.2, minD);
}

export function isInRiverWater(x: number, z: number): boolean {
  if (isOnBridge(x, z)) return false;
  if (x < -36 || x > 36) return false;
  if (Math.abs(z - riverCenterZ(x)) > riverHalfWidth(x) + 1.2) return false;
  return rawTerrainHeightAt(x, z) < WATER_LEVEL - 0.08;
}

export function isOnFrozenPond(x: number, z: number): boolean {
  return Math.hypot(x - FROZEN_POND_CENTER.x, z - FROZEN_POND_CENTER.z) < FROZEN_POND_RADIUS - 0.6;
}

export function surfaceTypeAt(x: number, z: number, playerY: number): SurfaceType {
  const skyB = skyBridgeHeightAt(x, z);
  if (skyB !== null && Math.abs(playerY - skyB) < 0.75) {
    return 'magic';
  }
  const skyI = skyIslandHeightAt(x, z);
  if (skyI !== null && Math.abs(playerY - skyI) < 0.9) {
    return 'stone';
  }
  const bridge = bridgeHeightAt(x, z);
  if (bridge !== null && Math.abs(playerY - bridge) < 0.45) {
    return 'wood';
  }
  const shrineDist = Math.hypot(x - SHRINE_CENTER.x, z - SHRINE_CENTER.z);
  if (shrineDist < SHRINE_PLAZA_RADIUS - 0.6) {
    return 'stone';
  }
  if (isOnFrozenPond(x, z)) {
    return 'ice';
  }
  const terrain = rawTerrainHeightAt(x, z);
  if (isInRiverWater(x, z)) {
    return 'water';
  }
  const bw = getBiomeWeights(x, z);
  if (bw.desert > 0.45 || terrain < WATER_LEVEL + 0.38) {
    return 'sand';
  }
  if (pathFactorAt(x, z) > 0.48) {
    return 'stone';
  }
  return 'grass';
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface WorldLayoutData {
  obstacles: WorldObstacle[];
  trees: Array<{ x: number; z: number; scale: number; kind: 'oak' | 'pine' | 'frost' | 'mystic'; rotY: number; tint: number }>;
  rocks: Array<{ x: number; z: number; scale: number; rotY: number; tint: 'gray' | 'sand' | 'ice' }>;
  crystals: Array<{ x: number; z: number; scale: number; rotY: number; colorIndex: number; tall?: boolean }>;
  cottages: Array<{ x: number; z: number; rotY: number; roofColor: string }>;
  flowers: Array<{ x: number; z: number; scale: number; colorIndex: number }>;
  cacti: Array<{ x: number; z: number; scale: number; rotY: number }>;
  mushrooms: Array<{ x: number; z: number; scale: number; rotY: number; colorIndex: number }>;
  skyTrees: Array<{ x: number; z: number; scale: number; rotY: number }>;
}

export function generateGreenhavenLayout(): WorldLayoutData {
  const rng = mulberry32(20261224);
  const obstacles: WorldObstacle[] = [];
  const trees: WorldLayoutData['trees'] = [];
  const rocks: WorldLayoutData['rocks'] = [];
  const crystals: WorldLayoutData['crystals'] = [];
  const flowers: WorldLayoutData['flowers'] = [];
  const cacti: WorldLayoutData['cacti'] = [];
  const mushrooms: WorldLayoutData['mushrooms'] = [];
  const skyTrees: WorldLayoutData['skyTrees'] = [];

  // 1. Shrine pedestal + 4 pillars
  obstacles.push({ id: 'shrine_pedestal', x: SHRINE_CENTER.x, z: SHRINE_CENTER.z, radius: 1.55, height: 2.2, kind: 'pedestal' });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    obstacles.push({
      id: `shrine_pillar_${i}`,
      x: SHRINE_CENTER.x + Math.cos(a) * 6.4,
      z: SHRINE_CENTER.z + Math.sin(a) * 6.4,
      radius: 0.72,
      height: 6.2,
      kind: 'pillar',
    });
  }

  // 2. Cozy Greenhaven cottages
  const cottages: WorldLayoutData['cottages'] = [
    { x: -16.5, z: 13.5, rotY: 0.65, roofColor: '#B84D35' },
    { x: 16.5, z: 14.5, rotY: -0.78, roofColor: '#2972B5' },
    { x: 13.5, z: -21.5, rotY: -1.1, roofColor: '#985CEB' },
  ];
  cottages.forEach((c, idx) => {
    obstacles.push({ id: `cottage_${idx}`, x: c.x, z: c.z, radius: 3.35, height: 4.8, kind: 'cottage' });
  });

  // Desert Temple Pillars
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    obstacles.push({
      id: `desert_pillar_${i}`,
      x: DESERT_TEMPLE_CENTER.x + Math.cos(a) * 6.5,
      z: DESERT_TEMPLE_CENTER.z + Math.sin(a) * 6.5,
      radius: 0.85,
      height: 7.5,
      kind: 'pillar',
    });
  }

  const isReserved = (x: number, z: number, pad: number): boolean => {
    if (Math.hypot(x - SPAWN_POINT.x, z - SPAWN_POINT.z) < 6.5 + pad) return true;
    if (Math.abs(x) < 4.8 + pad && z > -25 && z < 16) return true;
    if (Math.abs(x - BRIDGE_CENTER_X) < BRIDGE_HALF_WIDTH + 2.2 + pad && Math.abs(z - BRIDGE_CENTER_Z) < BRIDGE_HALF_LENGTH + 2.2 + pad) return true;
    if (Math.hypot(x - SHRINE_CENTER.x, z - SHRINE_CENTER.z) < SHRINE_PLAZA_RADIUS + 1.5 + pad) return true;
    if (skyBridgeParam(x, z) !== null) return true;
    if (Math.hypot(x - FROZEN_POND_CENTER.x, z - FROZEN_POND_CENTER.z) < FROZEN_POND_RADIUS + 1.2 + pad) return true;
    if (Math.hypot(x - DESERT_TEMPLE_CENTER.x, z - DESERT_TEMPLE_CENTER.z) < 9.5 + pad) return true;
    for (const c of cottages) {
      if (Math.hypot(x - c.x, z - c.z) < 5.6 + pad) return true;
    }
    for (const b of CRYSTAL_BEACONS) {
      if (b.biome !== 'sky' && Math.hypot(x - b.x, z - b.z) < 3.0 + pad) return true;
    }
    if (pathFactorAt(x, z) > 0.28) return true;
    if (x > -42 && x < 40) {
      const rz = riverCenterZ(x);
      if (Math.abs(z - rz) < riverHalfWidth(x) + 1.8 + pad) return true;
    }
    for (const o of obstacles) {
      if (o.yBase !== undefined && o.yBase > 5) continue;
      if (Math.hypot(x - o.x, z - o.z) < o.radius + 1.4 + pad) return true;
    }
    return false;
  };

  // 3. Trees across Greenhaven, Crystal Mountains (frost pines), and Mystic Forest (mystic trees)
  let attempts = 0;
  while (trees.length < 165 && attempts < 1800) {
    attempts++;
    const angle = rng() * Math.PI * 2;
    const radius = 14 + Math.pow(rng(), 0.72) * 78;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (isReserved(x, z, 0.8)) continue;

    const biome = getBiomeIdAt(x, z);
    if (biome === 'desert') continue;

    let kind: 'oak' | 'pine' | 'frost' | 'mystic' = 'oak';
    if (biome === 'mountains') {
      kind = 'frost';
    } else if (biome === 'forest') {
      kind = rng() < 0.72 ? 'mystic' : 'pine';
    } else {
      kind = z < -12 || radius > 38 ? (rng() < 0.65 ? 'pine' : 'oak') : (rng() < 0.68 ? 'oak' : 'pine');
    }

    const scale = (kind === 'mystic' ? 1.1 : 0.82) + rng() * 0.48;
    trees.push({ x, z, scale, kind, rotY: rng() * Math.PI * 2, tint: rng() });
    obstacles.push({
      id: `tree_${trees.length}`,
      x,
      z,
      radius: (kind === 'pine' || kind === 'frost' ? 0.58 : 0.7) * scale,
      height: 5.5 * scale,
      kind: 'tree',
    });
  }

  // 4. Stylized Cacti in Sunset Desert
  attempts = 0;
  while (cacti.length < 34 && attempts < 600) {
    attempts++;
    const x = 32 + rng() * 58;
    const z = -18 + rng() * 64;
    if (isReserved(x, z, 0.9)) continue;
    if (getBiomeIdAt(x, z) !== 'desert') continue;
    const scale = 0.8 + rng() * 0.65;
    cacti.push({ x, z, scale, rotY: rng() * Math.PI * 2 });
    obstacles.push({ id: `cactus_${cacti.length}`, x, z, radius: 0.55 * scale, height: 3.4 * scale, kind: 'cactus' });
  }

  // 5. Giant Glowing Mushrooms in Mystic Forest
  attempts = 0;
  while (mushrooms.length < 30 && attempts < 600) {
    attempts++;
    const x = -82 + rng() * 58;
    const z = 24 + rng() * 58;
    if (isReserved(x, z, 0.9)) continue;
    if (getBiomeIdAt(x, z) !== 'forest') continue;
    const scale = 0.75 + rng() * 0.95;
    mushrooms.push({ x, z, scale, rotY: rng() * Math.PI * 2, colorIndex: Math.floor(rng() * 3) });
    if (scale > 1.05) {
      obstacles.push({ id: `mush_${mushrooms.length}`, x, z, radius: 0.52 * scale, height: 3.0 * scale, kind: 'mushroom' });
    }
  }

  // 6. Stylized boulders matched to biome
  attempts = 0;
  while (rocks.length < 72 && attempts < 900) {
    attempts++;
    const angle = rng() * Math.PI * 2;
    const radius = 14 + rng() * 78;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (isReserved(x, z, 0.3)) continue;
    const biome = getBiomeIdAt(x, z);
    const tint = biome === 'desert' ? 'sand' : biome === 'mountains' ? 'ice' : 'gray';
    const scale = 0.72 + rng() * 1.1;
    rocks.push({ x, z, scale, rotY: rng() * Math.PI * 2, tint });
    if (scale > 1.05) {
      obstacles.push({ id: `rock_${rocks.length}`, x, z, radius: 0.95 * scale, height: 1.6 * scale, kind: 'rock' });
    }
  }

  // 7. Decorative glowing crystal clusters (extra dense in Crystal Mountains!)
  for (let i = 0; i < 42; i++) {
    const inMountains = i < 24;
    const x = inMountains ? -78 + rng() * 44 : (rng() - 0.5) * 140;
    const z = inMountains ? -72 + rng() * 44 : (rng() - 0.5) * 140;
    if (isReserved(x, z, 0.2)) continue;
    crystals.push({
      x,
      z,
      scale: (inMountains ? 0.95 : 0.55) + rng() * (inMountains ? 1.1 : 0.7),
      rotY: rng() * Math.PI * 2,
      colorIndex: inMountains ? (i % 2 === 0 ? 0 : 1) : i % 4,
      tall: inMountains,
    });
  }

  // 8. Cheerful flower patches across Greenhaven & Mystic Forest
  for (let i = 0; i < 160; i++) {
    const angle = rng() * Math.PI * 2;
    const radius = 4 + Math.sqrt(rng()) * 68;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (getBiomeIdAt(x, z) === 'desert') continue;
    if (isInRiverWater(x, z) || isOnFrozenPond(x, z)) continue;
    if (pathFactorAt(x, z) > 0.5) continue;
    if (Math.hypot(x - SHRINE_CENTER.x, z - SHRINE_CENTER.z) < SHRINE_PLAZA_RADIUS) continue;
    flowers.push({ x, z, scale: 0.7 + rng() * 0.65, colorIndex: i % 5 });
  }

  // 9. Sky Island ring of golden-leaf trees & decorative pillars
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.25;
    const r = 11.2;
    const tx = SKY_ISLAND_CENTER.x + Math.cos(a) * r;
    const tz = SKY_ISLAND_CENTER.z + Math.sin(a) * r;
    // Keep Sky Bridge landing edge open
    if (Math.hypot(tx - SKY_BRIDGE_END.x, tz - SKY_BRIDGE_END.z) < 4.5) continue;
    skyTrees.push({ x: tx, z: tz, scale: 0.95 + (i % 3) * 0.14, rotY: a });
  }

  return { obstacles, trees, rocks, crystals, cottages, flowers, cacti, mushrooms, skyTrees };
}

export function getZoneNameAt(x: number, z: number, y?: number): string {
  if (y !== undefined && y >= SKY_ISLAND_HEIGHT - 3.2) {
    if (Math.hypot(x - SKY_ISLAND_CENTER.x, z - SKY_ISLAND_CENTER.z) <= SKY_ISLAND_RADIUS + 2) {
      return 'Osmon Oroli';
    }
    if (skyBridgeParam(x, z) !== null) {
      return 'Sehrli Osmon Ko‘prigi';
    }
  }
  if (Math.hypot(x - SHRINE_CENTER.x, z - SHRINE_CENTER.z) < SHRINE_PLAZA_RADIUS + 1.5) {
    return 'Kristall Ziyoratgohi';
  }
  if (isOnBridge(x, z)) {
    return 'Yog‘och Ko‘prik';
  }
  if (isOnFrozenPond(x, z)) {
    return 'Muzli Ko‘l';
  }
  if (Math.hypot(x - DESERT_TEMPLE_CENTER.x, z - DESERT_TEMPLE_CENTER.z) < 11) {
    return 'Quyosh Ibodatxonasi';
  }
  if (isInRiverWater(x, z)) {
    return 'Zumrad Daryo';
  }
  const biome = getBiomeIdAt(x, z, y);
  if (biome === 'mountains') return 'Kristall Tog‘lari';
  if (biome === 'desert') return 'Sunset Cho‘li';
  if (biome === 'forest') return 'Sehrli O‘rmon';
  return 'Greenhaven Vodiysi';
}
