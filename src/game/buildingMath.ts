import type { MaterialId } from './types';
import {
  groundHeightAt,
  isInRiverWater,
  SKY_ISLAND_HEIGHT,
  SPAWN_POINT,
  WATER_LEVEL,
  WORLD_PLAY_RADIUS,
  type WorldObstacle,
} from './worldMath';
import type { MaterialInventory } from './lifeMath';

export type BuildingId =
  | 'cottage'
  | 'shop'
  | 'smithy'
  | 'kitchen'
  | 'farm_bed'
  | 'fountain'
  | 'garden'
  | 'lantern'
  | 'wall_gate'
  | 'palace';

export type BuildingCategory = 'house' | 'workshop' | 'nature' | 'decor';

export interface BuildingDef {
  id: BuildingId;
  name: string;
  category: BuildingCategory;
  radius: number;
  height: number;
  goldCost: number;
  materials: Partial<Record<MaterialId, number>>;
  townXp: number;
  color: string;
  desc: string;
}

export interface PlacedBuilding {
  uid: string;
  type: BuildingId;
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export const BUILDING_DEFS: BuildingDef[] = [
  {
    id: 'cottage',
    name: 'Yashil Uy',
    category: 'house',
    radius: 2.35,
    height: 3.4,
    goldCost: 0,
    materials: { wood: 2 },
    townXp: 22,
    color: '#72C85A',
    desc: 'Shinam yog‘och uy — shahar aholisi uchun asosiy maskan.',
  },
  {
    id: 'farm_bed',
    name: 'Ferma Maydoni',
    category: 'nature',
    radius: 1.85,
    height: 0.9,
    goldCost: 0,
    materials: { wood: 1, wheat: 1 },
    townXp: 15,
    color: '#FFD36B',
    desc: 'Oltin bug‘doy ekilgan unumdor tomorqa maydoni.',
  },
  {
    id: 'lantern',
    name: 'Shahar Chirog‘i',
    category: 'decor',
    radius: 0.72,
    height: 2.8,
    goldCost: 0,
    materials: { wood: 1 },
    townXp: 10,
    color: '#FFD36B',
    desc: 'Ko‘chalarni yoritib turuvchi sehrli oltin chiroq.',
  },
  {
    id: 'wall_gate',
    name: 'Tosh Devor',
    category: 'decor',
    radius: 1.75,
    height: 2.2,
    goldCost: 0,
    materials: { wood: 1, iron_ore: 1 },
    townXp: 16,
    color: '#929AA4',
    desc: 'Qishloqni himoyalovchi mustahkam tosh devor qismi.',
  },
  {
    id: 'kitchen',
    name: 'Oshxona',
    category: 'workshop',
    radius: 2.25,
    height: 3.2,
    goldCost: 10,
    materials: { wood: 2, wheat: 2 },
    townXp: 25,
    color: '#E59A4B',
    desc: 'Issiq taomlar pishiriladigan shinam qishloq oshxonasi.',
  },
  {
    id: 'garden',
    name: 'Gulzor Bog‘i',
    category: 'nature',
    radius: 1.7,
    height: 1.0,
    goldCost: 10,
    materials: { herb: 1, pigment: 1 },
    townXp: 18,
    color: '#E98BD9',
    desc: 'Rang-barang gullar bilan bezatilgan oromgoh bog‘i.',
  },
  {
    id: 'smithy',
    name: 'Temirchilik',
    category: 'workshop',
    radius: 2.4,
    height: 3.3,
    goldCost: 15,
    materials: { wood: 2, iron_ore: 2 },
    townXp: 30,
    color: '#65CFFF',
    desc: 'O‘choq va sandon bilan jihozlangan ustaxona.',
  },
  {
    id: 'shop',
    name: 'Savdo Do‘koni',
    category: 'workshop',
    radius: 2.3,
    height: 3.1,
    goldCost: 20,
    materials: { wood: 2, fiber: 1 },
    townXp: 28,
    color: '#28C9C1',
    desc: 'Rangli soyabonli savdo rastasi va mahsulot do‘koni.',
  },
  {
    id: 'fountain',
    name: 'Sehrli Favvora',
    category: 'decor',
    radius: 1.9,
    height: 2.5,
    goldCost: 25,
    materials: { iron_ore: 2, crystal_shard: 1 },
    townXp: 38,
    color: '#65CFFF',
    desc: 'Kristall suv otilib turadigan markaziy shahar favvorasi.',
  },
  {
    id: 'palace',
    name: 'Fantoria Saroyi',
    category: 'house',
    radius: 3.4,
    height: 6.2,
    goldCost: 60,
    materials: { wood: 4, iron_ore: 3, crystal_shard: 2 },
    townXp: 90,
    color: '#985CEB',
    desc: 'Shahar faxri bo‘lgan ikki minorali muhtasham saroy.',
  },
];

export const BUILDING_MAP: Record<BuildingId, BuildingDef> = BUILDING_DEFS.reduce(
  (acc, d) => {
    acc[d.id] = d;
    return acc;
  },
  {} as Record<BuildingId, BuildingDef>,
);

export const BUILDING_IDS: BuildingId[] = BUILDING_DEFS.map((d) => d.id);

export function computeTownXp(buildings: PlacedBuilding[]): number {
  let xp = 0;
  for (let i = 0; i < buildings.length; i++) {
    xp += BUILDING_MAP[buildings[i].type]?.townXp ?? 0;
  }
  return xp;
}

export function computeTownLevel(buildings: PlacedBuilding[]): {
  level: number;
  xp: number;
  nextLevelXp: number;
  hpBonus: number;
} {
  const xp = computeTownXp(buildings);
  const level = Math.min(10, 1 + Math.floor(xp / 50));
  const nextLevelXp = level >= 10 ? xp : level * 50;
  const hpBonus = (level - 1) * 10;
  return { level, xp, nextLevelXp, hpBonus };
}

export function canAffordBuilding(
  def: BuildingDef,
  materials: MaterialInventory,
  gold: number,
): boolean {
  if (gold < def.goldCost) return false;
  for (const [m, q] of Object.entries(def.materials) as Array<[MaterialId, number]>) {
    if ((materials[m] ?? 0) < q) return false;
  }
  return true;
}

export interface PlacementCheckResult {
  valid: boolean;
  y: number;
  reason?: string;
}

export function validateBuildingPlacement(
  type: BuildingId,
  x: number,
  z: number,
  existingBuildings: PlacedBuilding[],
  worldObstacles: WorldObstacle[],
  playerY = 0,
): PlacementCheckResult {
  const def = BUILDING_MAP[type];
  const r = Math.hypot(x, z);
  if (r > WORLD_PLAY_RADIUS - def.radius - 4) {
    return { valid: false, y: 0, reason: 'Dunyo chegarasidan tashqarida' };
  }
  if (playerY > SKY_ISLAND_HEIGHT - 2) {
    return { valid: false, y: playerY, reason: 'Osmon orolida qurish mumkin emas' };
  }
  const y = groundHeightAt(x, z);
  if (isInRiverWater(x, z) || y < WATER_LEVEL + 0.25) {
    return { valid: false, y, reason: 'Suv ustiga qurish mumkin emas' };
  }
  // Ensure the full circular footprint stays on dry bank (no river overhang)
  const checkR = def.radius * 0.95;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = x + Math.cos(a) * checkR;
    const pz = z + Math.sin(a) * checkR;
    const py = groundHeightAt(px, pz);
    if (isInRiverWater(px, pz) || py < WATER_LEVEL + 0.22) {
      return { valid: false, y, reason: 'Qirg‘oqqa juda yaqin (suv ustiga chiqmoqda)' };
    }
  }
  // Keep exact spawn circle open
  if (Math.hypot(x - SPAWN_POINT.x, z - SPAWN_POINT.z) < def.radius + 2.4) {
    return { valid: false, y, reason: 'Boshlanish nuqtasiga juda yaqin' };
  }
  // Avoid overlapping existing static world obstacles
  for (let i = 0; i < worldObstacles.length; i++) {
    const o = worldObstacles[i];
    if (o.id.startsWith('bld_')) continue;
    const minDist = def.radius + o.radius + 0.25;
    if (Math.hypot(x - o.x, z - o.z) < minDist) {
      return { valid: false, y, reason: 'To‘siqqa juda yaqin' };
    }
  }
  // Avoid overlapping other placed buildings
  for (let i = 0; i < existingBuildings.length; i++) {
    const b = existingBuildings[i];
    const bDef = BUILDING_MAP[b.type];
    const minDist = def.radius + (bDef?.radius ?? 1.5) + 0.4;
    if (Math.hypot(x - b.x, z - b.z) < minDist) {
      return { valid: false, y, reason: 'Boshqa bino bilan to‘qnashmoqda' };
    }
  }
  return { valid: true, y };
}

export function buildingToObstacle(b: PlacedBuilding): WorldObstacle {
  const def = BUILDING_MAP[b.type];
  return {
    id: `bld_${b.uid}`,
    x: b.x,
    z: b.z,
    radius: def.radius * 0.88,
    height: def.height,
    yBase: b.y,
    kind: 'cottage',
  };
}

export function placeBuildingAction(
  type: BuildingId,
  x: number,
  z: number,
  rotY: number,
  materials: MaterialInventory,
  gold: number,
  buildings: PlacedBuilding[],
  nextUid: number,
  worldObstacles: WorldObstacle[],
  playerY = 0,
): { ok: boolean; building?: PlacedBuilding; gold: number; nextUid: number; reason?: string } {
  const def = BUILDING_MAP[type];
  if (!canAffordBuilding(def, materials, gold)) {
    return { ok: false, gold, nextUid, reason: 'Resurs yoki oltin yetarli emas' };
  }
  const check = validateBuildingPlacement(type, x, z, buildings, worldObstacles, playerY);
  if (!check.valid) {
    return { ok: false, gold, nextUid, reason: check.reason };
  }
  for (const [m, q] of Object.entries(def.materials) as Array<[MaterialId, number]>) {
    materials[m] = Math.max(0, (materials[m] ?? 0) - q);
  }
  const created: PlacedBuilding = {
    uid: `b_${nextUid}`,
    type,
    x: Number(x.toFixed(2)),
    y: Number(check.y.toFixed(2)),
    z: Number(z.toFixed(2)),
    rotY,
  };
  buildings.push(created);
  return {
    ok: true,
    building: created,
    gold: gold - def.goldCost,
    nextUid: nextUid + 1,
  };
}

export function demolishBuildingAction(
  uid: string,
  materials: MaterialInventory,
  gold: number,
  buildings: PlacedBuilding[],
): { ok: boolean; gold: number; removedName: string } {
  const idx = buildings.findIndex((b) => b.uid === uid);
  if (idx === -1) return { ok: false, gold, removedName: '' };
  const [removed] = buildings.splice(idx, 1);
  const def = BUILDING_MAP[removed.type];
  // Full refund so players can freely redesign their town
  for (const [m, q] of Object.entries(def.materials) as Array<[MaterialId, number]>) {
    materials[m] = (materials[m] ?? 0) + q;
  }
  return {
    ok: true,
    gold: gold + def.goldCost,
    removedName: def.name,
  };
}
