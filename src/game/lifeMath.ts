import type { BiomeId, LifeId, MaterialId, WeaponId } from './types';
import {
  groundHeightAt,
  SKY_ISLAND_HEIGHT,
  WATER_LEVEL,
} from './worldMath';

export type LifeCategory = 'combat' | 'gathering' | 'crafting';

export interface LifeDefinition {
  id: LifeId;
  name: string;
  category: LifeCategory;
  color: string;
  shortDesc: string;
  toolLabel: string;
  abilityName: string;
  questLabel: string;
  questTarget: number;
  questGold: number;
  questXp: number;
  preferredWeapon?: WeaponId;
  /** Optional crafting recipe consumed by the quick Life Workshop action */
  recipe?: {
    cost: Partial<Record<MaterialId, number>>;
    productLabel: string;
    goldGain: number;
    lifeXpGain: number;
    heroXpGain: number;
    healAmount?: number;
  };
}

export interface MaterialInfo {
  id: MaterialId;
  name: string;
  color: string;
}

export const MATERIAL_INFOS: Record<MaterialId, MaterialInfo> = {
  wood: { id: 'wood', name: 'Yog‘och', color: '#B87A4B' },
  iron_ore: { id: 'iron_ore', name: 'Temir rudasi', color: '#A5B4C4' },
  crystal_shard: { id: 'crystal_shard', name: 'Kristall', color: '#65CFFF' },
  fish: { id: 'fish', name: 'Baliq', color: '#28C9C1' },
  wheat: { id: 'wheat', name: 'Bug‘doy', color: '#FFD36B' },
  herb: { id: 'herb', name: 'Giyoh', color: '#72C85A' },
  fiber: { id: 'fiber', name: 'Tola', color: '#E8C991' },
  pigment: { id: 'pigment', name: 'Rang kukuni', color: '#E98BD9' },
  monster_essence: { id: 'monster_essence', name: 'Maxluq ruhi', color: '#985CEB' },
};

export const MATERIAL_ORDER: MaterialId[] = [
  'wood',
  'iron_ore',
  'crystal_shard',
  'fish',
  'wheat',
  'herb',
  'fiber',
  'pigment',
  'monster_essence',
];

export const LIFE_DEFINITIONS: LifeDefinition[] = [
  // Combat Lives (4)
  {
    id: 'paladin',
    name: 'Paladin',
    category: 'combat',
    color: '#65CFFF',
    shortDesc: 'Qilich va qalqon himoyachisi. Maksimal HP oshiradi.',
    toolLabel: 'Qilich va qalqon',
    abilityName: 'Muqaddas Qalqon (+20 HP)',
    questLabel: '2 ta dushmanni yenging',
    questTarget: 2,
    questGold: 35,
    questXp: 55,
    preferredWeapon: 'sword',
  },
  {
    id: 'mercenary',
    name: 'Yollanma askar',
    category: 'combat',
    color: '#F05D6C',
    shortDesc: 'Og‘ir zarba ustasi. Qilich zarbasini +20% kuchaytiradi.',
    toolLabel: 'Og‘ir qilich',
    abilityName: 'Qattiq Zarba (+20% DMG)',
    questLabel: '3 ta dushmanni yenging',
    questTarget: 3,
    questGold: 45,
    questXp: 65,
    preferredWeapon: 'sword',
  },
  {
    id: 'hunter',
    name: 'Ovchi',
    category: 'combat',
    color: '#FFD36B',
    shortDesc: 'Uzoq masofali kamonchi. Kamon zarbasi +20% kuchli.',
    toolLabel: 'Ovchi kamoni',
    abilityName: 'Aniq O‘q (+20% Kamon)',
    questLabel: '2 ta dushmanni yenging',
    questTarget: 2,
    questGold: 40,
    questXp: 60,
    preferredWeapon: 'bow',
  },
  {
    id: 'magician',
    name: 'Sehrgar',
    category: 'combat',
    color: '#985CEB',
    shortDesc: 'Elementlar sehrgari. Sehrli zarbani +22% kuchaytiradi.',
    toolLabel: 'Sehrli tayoq',
    abilityName: 'Yulduz Portlashi (+22% Sehr)',
    questLabel: '2 ta dushmanni yenging',
    questTarget: 2,
    questGold: 45,
    questXp: 65,
    preferredWeapon: 'staff',
  },
  // Gathering Lives (3)
  {
    id: 'miner',
    name: 'Konchi',
    category: 'gathering',
    color: '#A5B4C4',
    shortDesc: 'Ruda va yorqin kristall konlarini qazib oladi.',
    toolLabel: 'Cho‘kich',
    abilityName: 'Oltin Tomir (+1 resurs ehtimoli)',
    questLabel: '3 ta ruda yoki kristall qazing',
    questTarget: 3,
    questGold: 35,
    questXp: 55,
  },
  {
    id: 'woodcutter',
    name: 'O‘rmonchi',
    category: 'gathering',
    color: '#B87A4B',
    shortDesc: 'Sifatli daraxtlarni kesib yog‘och yig‘adi.',
    toolLabel: 'Bolta',
    abilityName: 'Tez Kesish (+1 yog‘och)',
    questLabel: '3 ta daraxt kesing',
    questTarget: 3,
    questGold: 30,
    questXp: 50,
  },
  {
    id: 'angler',
    name: 'Baliqchi',
    category: 'gathering',
    color: '#28C9C1',
    shortDesc: 'Daryo va muz ko‘llaridan baliq ovlaydi.',
    toolLabel: 'Qarmoq',
    abilityName: 'Yaxshi Ilonish (+1 baliq)',
    questLabel: '2 marta baliq ovlang',
    questTarget: 2,
    questGold: 35,
    questXp: 50,
  },
  // Crafting / Production Lives (7)
  {
    id: 'blacksmith',
    name: 'Temirchi',
    category: 'crafting',
    color: '#E59A4B',
    shortDesc: 'Temir rudasidan kuchli qurol va zirhlar yasaydi.',
    toolLabel: 'Bolg‘a va sandon',
    abilityName: 'Sifatli Tob (+oltin)',
    questLabel: '2 ta temir buyum yasang',
    questTarget: 2,
    questGold: 55,
    questXp: 70,
    recipe: {
      cost: { iron_ore: 2 },
      productLabel: 'Temir qilich yasash',
      goldGain: 28,
      lifeXpGain: 38,
      heroXpGain: 22,
    },
  },
  {
    id: 'carpenter',
    name: 'Duradgor',
    category: 'crafting',
    color: '#C78A52',
    shortDesc: 'Yog‘ochdan mebel, qalqon va bino qismlarini yasaydi.',
    toolLabel: 'Arra',
    abilityName: 'Aniq Kesim (+oltin)',
    questLabel: '2 ta yog‘och buyum yasang',
    questTarget: 2,
    questGold: 50,
    questXp: 65,
    recipe: {
      cost: { wood: 2 },
      productLabel: 'Yog‘och qalqon yasash',
      goldGain: 24,
      lifeXpGain: 35,
      heroXpGain: 20,
    },
  },
  {
    id: 'tailor',
    name: 'Tikuvchi',
    category: 'crafting',
    color: '#E98BD9',
    shortDesc: 'Tola va rang kukunidan qahramon kiyimlarini tikadi.',
    toolLabel: 'Igna va qaychi',
    abilityName: 'Zarif Tikuv (+oltin)',
    questLabel: '2 ta kiyim buyumi tiking',
    questTarget: 2,
    questGold: 50,
    questXp: 65,
    recipe: {
      cost: { fiber: 2 },
      productLabel: 'Sarguzasht yopinchig‘i',
      goldGain: 26,
      lifeXpGain: 36,
      heroXpGain: 20,
    },
  },
  {
    id: 'cook',
    name: 'Oshpaz',
    category: 'crafting',
    color: '#F5B041',
    shortDesc: 'Bug‘doy va baliqdan jonni tiklovchi taomlar pishiradi.',
    toolLabel: 'Tova',
    abilityName: 'Mazali Taom (+45 HP)',
    questLabel: '2 ta taom tayyorlang',
    questTarget: 2,
    questGold: 45,
    questXp: 60,
    recipe: {
      cost: { wheat: 1, fish: 1 },
      productLabel: 'Baliqli non pishirish',
      goldGain: 22,
      lifeXpGain: 36,
      heroXpGain: 18,
      healAmount: 45,
    },
  },
  {
    id: 'alchemist',
    name: 'Alkimyogar',
    category: 'crafting',
    color: '#5CE1A8',
    shortDesc: 'Giyoh va kristalldan sehrli eliksirlar tayyorlaydi.',
    toolLabel: 'Kimyo idishi',
    abilityName: 'Shifobaxsh Eliksir (+60 HP)',
    questLabel: '2 ta eliksir tayyorlang',
    questTarget: 2,
    questGold: 60,
    questXp: 75,
    recipe: {
      cost: { herb: 1, crystal_shard: 1 },
      productLabel: 'Shifo eliksiri yasash',
      goldGain: 32,
      lifeXpGain: 42,
      heroXpGain: 24,
      healAmount: 60,
    },
  },
  {
    id: 'artist',
    name: 'Rassom',
    category: 'crafting',
    color: '#C78BFF',
    shortDesc: 'Rang kukuni va yog‘ochdan san’at bezaklarini yaratadi.',
    toolLabel: 'Mo‘yqalam',
    abilityName: 'Yorqin Asar (+oltin)',
    questLabel: '2 ta bezak yarating',
    questTarget: 2,
    questGold: 55,
    questXp: 70,
    recipe: {
      cost: { pigment: 1, wood: 1 },
      productLabel: 'Sehrli surat chizish',
      goldGain: 30,
      lifeXpGain: 38,
      heroXpGain: 22,
    },
  },
  {
    id: 'farmer',
    name: 'Dehqon',
    category: 'gathering',
    color: '#A5D96B',
    shortDesc: 'Ekin ekib bug‘doy, tola va shifobaxsh hosil yig‘adi.',
    toolLabel: 'O‘roq va ketmon',
    abilityName: 'Mo‘l Hosil (+1 bug‘doy)',
    questLabel: '3 marta hosil yig‘ing',
    questTarget: 3,
    questGold: 35,
    questXp: 55,
    recipe: {
      cost: { wheat: 2 },
      productLabel: 'Un tayyorlash',
      goldGain: 18,
      lifeXpGain: 28,
      heroXpGain: 15,
    },
  },
];

// Keep exact user-brief categories accurate: 4 Combat, 3 Gathering, 7 Crafting
LIFE_DEFINITIONS.find((l) => l.id === 'farmer')!.category = 'crafting';

export const LIFE_MAP: Record<LifeId, LifeDefinition> = LIFE_DEFINITIONS.reduce(
  (acc, def) => {
    acc[def.id] = def;
    return acc;
  },
  {} as Record<LifeId, LifeDefinition>,
);

export const LIFE_ORDER: LifeId[] = LIFE_DEFINITIONS.map((d) => d.id);

export interface LifeProgressEntry {
  level: number;
  xp: number;
  actions: number;
  questDone: boolean;
}

export type LifeProgressMap = Record<LifeId, LifeProgressEntry>;
export type MaterialInventory = Record<MaterialId, number>;

export function createDefaultLifeProgress(): LifeProgressMap {
  const out = {} as LifeProgressMap;
  for (const id of LIFE_ORDER) {
    out[id] = { level: 1, xp: 0, actions: 0, questDone: false };
  }
  return out;
}

export function createDefaultMaterials(): MaterialInventory {
  return {
    wood: 2,
    iron_ore: 2,
    crystal_shard: 0,
    fish: 0,
    wheat: 2,
    herb: 1,
    fiber: 0,
    pigment: 0,
    monster_essence: 0,
  };
}

export function lifeXpForLevel(level: number): number {
  return Math.round(40 + (level - 1) * 30);
}

export function getLifeRankLabel(level: number): string {
  if (level >= 10) return 'Afsona';
  if (level >= 7) return 'Mohir usta';
  if (level >= 4) return 'Usta';
  if (level >= 2) return 'Shogird';
  return 'Yangi boshlovchi';
}

export interface LifeActionResult {
  leveledUp: boolean;
  newLevel: number;
  questJustCompleted: boolean;
  bonusGold: number;
  bonusHeroXp: number;
}

export function applyLifeAction(
  progress: LifeProgressMap,
  lifeId: LifeId,
  xpGain: number,
  incrementActions = 1,
): LifeActionResult {
  const entry = progress[lifeId];
  const def = LIFE_MAP[lifeId];
  entry.xp += xpGain;
  entry.actions += incrementActions;

  let leveledUp = false;
  while (entry.xp >= lifeXpForLevel(entry.level)) {
    entry.xp -= lifeXpForLevel(entry.level);
    entry.level += 1;
    leveledUp = true;
  }

  let questJustCompleted = false;
  let bonusGold = 0;
  let bonusHeroXp = 0;
  if (!entry.questDone && entry.actions >= def.questTarget) {
    entry.questDone = true;
    questJustCompleted = true;
    bonusGold = def.questGold;
    bonusHeroXp = def.questXp;
  }

  return {
    leveledUp,
    newLevel: entry.level,
    questJustCompleted,
    bonusGold,
    bonusHeroXp,
  };
}

export function canCraftRecipe(materials: MaterialInventory, lifeId: LifeId): boolean {
  const recipe = LIFE_MAP[lifeId].recipe;
  if (!recipe) return false;
  for (const [mat, qty] of Object.entries(recipe.cost) as Array<[MaterialId, number]>) {
    if ((materials[mat] ?? 0) < qty) return false;
  }
  return true;
}

export interface CraftResult {
  ok: boolean;
  goldGain: number;
  heroXpGain: number;
  healAmount: number;
  productLabel: string;
  lifeResult?: LifeActionResult;
}

export function performLifeCraft(
  materials: MaterialInventory,
  progress: LifeProgressMap,
  lifeId: LifeId,
): CraftResult {
  const def = LIFE_MAP[lifeId];
  const recipe = def.recipe;
  if (!recipe || !canCraftRecipe(materials, lifeId)) {
    return {
      ok: false,
      goldGain: 0,
      heroXpGain: 0,
      healAmount: 0,
      productLabel: recipe?.productLabel ?? def.name,
    };
  }

  for (const [mat, qty] of Object.entries(recipe.cost) as Array<[MaterialId, number]>) {
    materials[mat] = Math.max(0, (materials[mat] ?? 0) - qty);
  }

  const levelBonus = 1 + (progress[lifeId].level - 1) * 0.08;
  const lifeResult = applyLifeAction(progress, lifeId, recipe.lifeXpGain, 1);

  return {
    ok: true,
    goldGain: Math.round(recipe.goldGain * levelBonus) + lifeResult.bonusGold,
    heroXpGain: recipe.heroXpGain + lifeResult.bonusHeroXp,
    healAmount: recipe.healAmount ?? 0,
    productLabel: recipe.productLabel,
    lifeResult,
  };
}

export function getCombatLifeMaxHpBonus(lifeId: LifeId, level: number): number {
  if (lifeId === 'paladin') return 20 + (level - 1) * 6;
  return 0;
}

export function getCombatLifeDamageMult(lifeId: LifeId, weapon: WeaponId, level: number): number {
  const extra = Math.min(0.35, (level - 1) * 0.03);
  if (lifeId === 'mercenary' && weapon === 'sword') return 1.2 + extra;
  if (lifeId === 'hunter' && weapon === 'bow') return 1.2 + extra;
  if (lifeId === 'magician' && weapon === 'staff') return 1.22 + extra;
  return 1.0;
}

// ---------- 3D Gathering Nodes across all 5 biomes ----------
export type GatheringNodeKind =
  | 'tree_oak'
  | 'ore_iron'
  | 'ore_crystal'
  | 'fishing_spot'
  | 'farm_plot'
  | 'herb_bush';

export interface GatheringNodeState {
  id: string;
  kind: GatheringNodeKind;
  lifeId: LifeId;
  label: string;
  biome: BiomeId;
  x: number;
  y: number;
  z: number;
  yieldPrimary: MaterialId;
  yieldAmount: number;
  yieldSecondary?: MaterialId;
  lifeXp: number;
  heroXp: number;
  gold: number;
  respawnTime: number;
  cooldown: number; // 0 = ready
  hitPulse: number;
}

export function createInitialGatheringNodes(): GatheringNodeState[] {
  const node = (
    id: string,
    kind: GatheringNodeKind,
    lifeId: LifeId,
    label: string,
    biome: BiomeId,
    x: number,
    z: number,
    yieldPrimary: MaterialId,
    yieldAmount: number,
    yieldSecondary: MaterialId | undefined,
    lifeXp: number,
    heroXp: number,
    gold: number,
    respawnTime: number,
  ): GatheringNodeState => {
    const y =
      kind === 'fishing_spot'
        ? WATER_LEVEL + 0.06
        : biome === 'sky'
          ? SKY_ISLAND_HEIGHT + 0.65
          : groundHeightAt(x, z);
    return {
      id,
      kind,
      lifeId,
      label,
      biome,
      x,
      y,
      z,
      yieldPrimary,
      yieldAmount,
      yieldSecondary,
      lifeXp,
      heroXp,
      gold,
      respawnTime,
      cooldown: 0,
      hitPulse: 0,
    };
  };

  return [
    // Greenhaven starter & meadow nodes (immediately visible & interactive!)
    node('farm_0', 'farm_plot', 'farmer', 'Bug‘doy o‘rish', 'greenhaven', -8.0, 13.5, 'wheat', 2, 'fiber', 24, 12, 6, 16),
    node('farm_1', 'farm_plot', 'farmer', 'Zig‘ir va bug‘doy', 'greenhaven', -5.0, 19.0, 'wheat', 2, 'fiber', 24, 12, 6, 16),
    node('farm_2', 'farm_plot', 'farmer', 'Oltin bug‘doy', 'greenhaven', 9.0, 13.5, 'wheat', 2, 'fiber', 24, 12, 6, 16),
    node('wood_0', 'tree_oak', 'woodcutter', 'Eman kesish', 'greenhaven', -8.0, 18.0, 'wood', 2, undefined, 26, 12, 6, 18),
    node('wood_1', 'tree_oak', 'woodcutter', 'Yog‘och kesish', 'greenhaven', 18.0, 22.0, 'wood', 2, undefined, 26, 12, 6, 18),
    node('wood_2', 'tree_oak', 'woodcutter', 'O‘rmon daraxti', 'greenhaven', -14.0, -22.0, 'wood', 2, undefined, 26, 12, 6, 18),
    node('iron_0', 'ore_iron', 'miner', 'Temir rudasi', 'greenhaven', 24.0, 5.0, 'iron_ore', 2, undefined, 28, 14, 8, 20),
    node('iron_1', 'ore_iron', 'miner', 'Tog‘ rudasi', 'greenhaven', 18.0, -14.0, 'iron_ore', 2, undefined, 28, 14, 8, 20),
    node('fish_0', 'fishing_spot', 'angler', 'Baliq ovlash', 'greenhaven', 11.0, 4.3, 'fish', 2, undefined, 26, 12, 8, 14),
    node('fish_1', 'fishing_spot', 'angler', 'Daryo baliqlari', 'greenhaven', -11.0, -5.5, 'fish', 2, undefined, 26, 12, 8, 14),
    node('herb_0', 'herb_bush', 'alchemist', 'Shifobaxsh giyoh', 'greenhaven', 8.0, -28.0, 'herb', 2, 'pigment', 26, 12, 7, 16),

    // Crystal Mountains nodes
    node('iron_2', 'ore_iron', 'miner', 'Muzli ruda', 'mountains', -30.0, -34.0, 'iron_ore', 2, 'crystal_shard', 32, 16, 10, 22),
    node('cryst_0', 'ore_crystal', 'miner', 'Moviy kristall', 'mountains', -44.0, -46.0, 'crystal_shard', 2, 'iron_ore', 36, 18, 12, 24),
    node('cryst_1', 'ore_crystal', 'miner', 'Noyob kristall', 'mountains', -62.0, -62.0, 'crystal_shard', 3, undefined, 40, 20, 14, 26),

    // Sunset Desert nodes
    node('herb_1', 'herb_bush', 'alchemist', 'Cho‘l bo‘yog‘i', 'desert', 58.0, 22.0, 'pigment', 2, 'herb', 30, 14, 9, 18),
    node('herb_2', 'herb_bush', 'alchemist', 'Oltin gul', 'desert', 82.0, 32.0, 'fiber', 2, 'pigment', 30, 14, 9, 18),

    // Mystic Forest nodes
    node('wood_3', 'tree_oak', 'woodcutter', 'Sehrli daraxt', 'forest', -44.0, 62.0, 'wood', 3, 'pigment', 34, 16, 10, 22),
    node('herb_3', 'herb_bush', 'alchemist', 'Sehrli giyoh', 'forest', -50.0, 62.0, 'herb', 2, 'crystal_shard', 34, 16, 11, 20),

    // Sky Island rare crystal node
    node('cryst_2', 'ore_crystal', 'miner', 'Osmon kristalli', 'sky', 55.0, -52.0, 'crystal_shard', 3, 'pigment', 46, 24, 18, 28),
  ];
}

export function stepGatheringNodes(nodes: GatheringNodeState[], dt: number): void {
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (n.cooldown > 0) {
      n.cooldown = Math.max(0, n.cooldown - dt);
    }
    if (n.hitPulse > 0) {
      n.hitPulse = Math.max(0, n.hitPulse - dt * 3.5);
    }
  }
}

export interface HarvestResult {
  ok: boolean;
  primaryQty: number;
  secondaryQty: number;
  lifeResult: LifeActionResult;
}

export function harvestGatheringNode(
  node: GatheringNodeState,
  materials: MaterialInventory,
  progress: LifeProgressMap,
): HarvestResult {
  if (node.cooldown > 0) {
    return {
      ok: false,
      primaryQty: 0,
      secondaryQty: 0,
      lifeResult: { leveledUp: false, newLevel: progress[node.lifeId].level, questJustCompleted: false, bonusGold: 0, bonusHeroXp: 0 },
    };
  }

  node.cooldown = node.respawnTime;
  node.hitPulse = 1.0;

  const bonus = progress[node.lifeId].level >= 3 ? 1 : 0;
  const primaryQty = node.yieldAmount + bonus;
  materials[node.yieldPrimary] = (materials[node.yieldPrimary] ?? 0) + primaryQty;

  let secondaryQty = 0;
  if (node.yieldSecondary) {
    secondaryQty = 1;
    materials[node.yieldSecondary] = (materials[node.yieldSecondary] ?? 0) + secondaryQty;
  }

  const lifeResult = applyLifeAction(progress, node.lifeId, node.lifeXp, 1);

  return { ok: true, primaryQty, secondaryQty, lifeResult };
}
