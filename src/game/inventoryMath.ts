import type {
  InventoryItemSnapshot,
  ItemRarity,
  LifeId,
  MaterialId,
  WeaponId,
} from './types';
import { applyLifeAction, type LifeProgressMap, type MaterialInventory } from './lifeMath';

export type ItemCategory = 'weapon' | 'armor' | 'consumable' | 'decor';

export interface RarityInfo {
  id: ItemRarity;
  label: string;
  color: string;
  statMult: number;
  sellMult: number;
}

export const RARITY_INFOS: Record<ItemRarity, RarityInfo> = {
  common: { id: 'common', label: 'Oddiy', color: '#CBD7E5', statMult: 1.0, sellMult: 1.0 },
  rare: { id: 'rare', label: 'Noyob', color: '#65CFFF', statMult: 1.35, sellMult: 1.6 },
  epic: { id: 'epic', label: 'Epik', color: '#985CEB', statMult: 1.75, sellMult: 2.4 },
  legendary: { id: 'legendary', label: 'Afsonaviy', color: '#FFD36B', statMult: 2.3, sellMult: 4.0 },
};

export interface CraftingRecipe {
  id: string;
  name: string;
  category: ItemCategory;
  lifeId: LifeId;
  cost: Partial<Record<MaterialId, number>>;
  weaponKind?: WeaponId;
  baseDmg?: number;
  baseHp?: number;
  healHp?: number;
  restoreEnergy?: number;
  baseSellValue: number;
  lifeXp: number;
  heroXp: number;
  desc: string;
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  // Weapons (4)
  {
    id: 'iron_blade',
    name: 'Temir qilich',
    category: 'weapon',
    lifeId: 'blacksmith',
    cost: { iron_ore: 2, wood: 1 },
    weaponKind: 'sword',
    baseDmg: 8,
    baseSellValue: 40,
    lifeXp: 40,
    heroXp: 24,
    desc: 'Ishonchli po‘lat qilich. Qilich zarbasini oshiradi.',
  },
  {
    id: 'crystal_greatsword',
    name: 'Kristall qilich',
    category: 'weapon',
    lifeId: 'blacksmith',
    cost: { iron_ore: 2, crystal_shard: 2, monster_essence: 1 },
    weaponKind: 'sword',
    baseDmg: 18,
    baseSellValue: 95,
    lifeXp: 65,
    heroXp: 42,
    desc: 'Muz kristalli bilan toblangan kuchli qilich.',
  },
  {
    id: 'hunter_yew_bow',
    name: 'O‘rmon kamoni',
    category: 'weapon',
    lifeId: 'carpenter',
    cost: { wood: 2, fiber: 1 },
    weaponKind: 'bow',
    baseDmg: 12,
    baseSellValue: 48,
    lifeXp: 42,
    heroXp: 26,
    desc: 'Yengil va uzoqqa otadigan ovchi kamoni.',
  },
  {
    id: 'starlight_staff',
    name: 'Yulduz tayog‘i',
    category: 'weapon',
    lifeId: 'alchemist',
    cost: { wood: 1, crystal_shard: 2, pigment: 1 },
    weaponKind: 'staff',
    baseDmg: 16,
    baseSellValue: 88,
    lifeXp: 60,
    heroXp: 38,
    desc: 'Sehrli nurlar taratadigan yulduz tayog‘i.',
  },
  // Armor (3)
  {
    id: 'wooden_buckler',
    name: 'Yog‘och qalqon',
    category: 'armor',
    lifeId: 'carpenter',
    cost: { wood: 2 },
    baseHp: 18,
    baseSellValue: 30,
    lifeXp: 34,
    heroXp: 20,
    desc: 'Eman yog‘ochidan yasalgan mustahkam qalqon.',
  },
  {
    id: 'explorer_cloak',
    name: 'Sarguzasht yopinchig‘i',
    category: 'armor',
    lifeId: 'tailor',
    cost: { fiber: 2, pigment: 1 },
    baseHp: 28,
    baseSellValue: 55,
    lifeXp: 46,
    heroXp: 28,
    desc: 'Yengil va qulay sayohat yopinchig‘i.',
  },
  {
    id: 'mystic_mantle',
    name: 'Sehrli rido',
    category: 'armor',
    lifeId: 'tailor',
    cost: { fiber: 2, crystal_shard: 1, monster_essence: 1 },
    baseHp: 45,
    baseSellValue: 105,
    lifeXp: 68,
    heroXp: 44,
    desc: 'Sehrli energiya bilan himoyalovchi rido.',
  },
  // Consumables (3)
  {
    id: 'fish_bread',
    name: 'Baliqli non',
    category: 'consumable',
    lifeId: 'cook',
    cost: { wheat: 1, fish: 1 },
    healHp: 50,
    restoreEnergy: 30,
    baseSellValue: 26,
    lifeXp: 36,
    heroXp: 18,
    desc: 'Tez jon va energiyani tiklovchi issiq taom.',
  },
  {
    id: 'healing_elixir',
    name: 'Shifo eliksiri',
    category: 'consumable',
    lifeId: 'alchemist',
    cost: { herb: 1, crystal_shard: 1 },
    healHp: 85,
    restoreEnergy: 40,
    baseSellValue: 42,
    lifeXp: 44,
    heroXp: 26,
    desc: 'Jangda hayotni tez tiklovchi sehrli ichimlik.',
  },
  {
    id: 'star_tonic',
    name: 'Yulduz tonigi',
    category: 'consumable',
    lifeId: 'alchemist',
    cost: { herb: 2, monster_essence: 1 },
    healHp: 120,
    restoreEnergy: 100,
    baseSellValue: 68,
    lifeXp: 58,
    heroXp: 34,
    desc: 'Jon va energiyani to‘liq tiklaydigan noyob tonik.',
  },
  // Decor / Tradeables (2)
  {
    id: 'crystal_painting',
    name: 'Kristall surati',
    category: 'decor',
    lifeId: 'artist',
    cost: { wood: 1, pigment: 1 },
    baseSellValue: 72,
    lifeXp: 42,
    heroXp: 24,
    desc: 'Qimmatbaho san’at asari — yuqori narxga sotiladi.',
  },
  {
    id: 'golden_flour',
    name: 'Oltin un to‘plami',
    category: 'decor',
    lifeId: 'farmer',
    cost: { wheat: 2 },
    baseSellValue: 32,
    lifeXp: 30,
    heroXp: 16,
    desc: 'Sifatli maydalangan bug‘doy uni to‘plami.',
  },
];

export const RECIPE_MAP: Record<string, CraftingRecipe> = CRAFTING_RECIPES.reduce(
  (acc, r) => {
    acc[r.id] = r;
    return acc;
  },
  {} as Record<string, CraftingRecipe>,
);

export function getHighQualityChancePercent(lifeLevel: number): number {
  return Math.min(82, 22 + (lifeLevel - 1) * 9);
}

/**
 * Rolls crafting quality (Oddiy / Noyob / Epik / Afsonaviy) scaled by Life level.
 * Passing `rng` makes tests 100% deterministic.
 */
export function rollCraftRarity(lifeLevel: number, rng: () => number = Math.random): ItemRarity {
  const bonus = Math.min(0.45, (lifeLevel - 1) * 0.065);
  const legThreshold = 0.04 + bonus * 0.28;
  const epicThreshold = legThreshold + 0.12 + bonus * 0.36;
  const rareThreshold = epicThreshold + 0.24 + bonus * 0.32;
  const roll = rng();
  if (roll < legThreshold) return 'legendary';
  if (roll < epicThreshold) return 'epic';
  if (roll < rareThreshold) return 'rare';
  return 'common';
}

export function canCraftInventoryRecipe(
  materials: MaterialInventory,
  recipeId: string,
): boolean {
  const recipe = RECIPE_MAP[recipeId];
  if (!recipe) return false;
  for (const [mat, qty] of Object.entries(recipe.cost) as Array<[MaterialId, number]>) {
    if ((materials[mat] ?? 0) < qty) return false;
  }
  return true;
}

export interface InventoryCraftOutcome {
  ok: boolean;
  item?: InventoryItemSnapshot;
  nextUid: number;
  heroXpGain: number;
  bonusGold: number;
  lifeLeveledUp: boolean;
  newLifeLevel: number;
  questJustCompleted: boolean;
}

export function craftInventoryItem(
  materials: MaterialInventory,
  progress: LifeProgressMap,
  inventory: InventoryItemSnapshot[],
  nextUid: number,
  recipeId: string,
  rng: () => number = Math.random,
): InventoryCraftOutcome {
  const recipe = RECIPE_MAP[recipeId];
  if (!recipe || !canCraftInventoryRecipe(materials, recipeId)) {
    return {
      ok: false,
      nextUid,
      heroXpGain: 0,
      bonusGold: 0,
      lifeLeveledUp: false,
      newLifeLevel: 1,
      questJustCompleted: false,
    };
  }

  for (const [mat, qty] of Object.entries(recipe.cost) as Array<[MaterialId, number]>) {
    materials[mat] = Math.max(0, (materials[mat] ?? 0) - qty);
  }

  const lifeLevel = progress[recipe.lifeId].level;
  const rarity = rollCraftRarity(lifeLevel, rng);
  const rInfo = RARITY_INFOS[rarity];

  const bonusDmg = recipe.baseDmg ? Math.max(1, Math.round(recipe.baseDmg * rInfo.statMult)) : 0;
  const bonusHp = recipe.baseHp ? Math.max(1, Math.round(recipe.baseHp * rInfo.statMult)) : 0;
  const sellValue = Math.max(1, Math.round(recipe.baseSellValue * rInfo.sellMult));

  let created: InventoryItemSnapshot;
  let updatedUid = nextUid;
  const stackable = recipe.category === 'consumable' || recipe.category === 'decor';
  const existing = stackable
    ? inventory.find((it) => it.recipeId === recipe.id && it.rarity === rarity)
    : undefined;

  if (existing) {
    existing.count += 1;
    created = { ...existing };
  } else {
    created = {
      uid: `item_${updatedUid}`,
      recipeId: recipe.id,
      rarity,
      bonusDmg,
      bonusHp,
      sellValue,
      count: 1,
    };
    updatedUid += 1;
    inventory.push(created);
  }

  const lifeRes = applyLifeAction(progress, recipe.lifeId, recipe.lifeXp, 1);

  return {
    ok: true,
    item: created,
    nextUid: updatedUid,
    heroXpGain: recipe.heroXp + lifeRes.bonusHeroXp,
    bonusGold: lifeRes.bonusGold,
    lifeLeveledUp: lifeRes.leveledUp,
    newLifeLevel: lifeRes.newLevel,
    questJustCompleted: lifeRes.questJustCompleted,
  };
}

export function getEquippedBonuses(
  inventory: InventoryItemSnapshot[],
  equippedWeaponUid: string | null,
  equippedArmorUid: string | null,
): { dmgBonus: number; hpBonus: number; weaponKind: WeaponId | null } {
  let dmgBonus = 0;
  let hpBonus = 0;
  let weaponKind: WeaponId | null = null;

  if (equippedWeaponUid) {
    const w = inventory.find((i) => i.uid === equippedWeaponUid);
    if (w) {
      dmgBonus = w.bonusDmg;
      weaponKind = RECIPE_MAP[w.recipeId]?.weaponKind ?? null;
    }
  }
  if (equippedArmorUid) {
    const a = inventory.find((i) => i.uid === equippedArmorUid);
    if (a) {
      hpBonus = a.bonusHp;
    }
  }
  return { dmgBonus, hpBonus, weaponKind };
}

export function consumeInventoryItem(
  inventory: InventoryItemSnapshot[],
  uid: string,
): { ok: boolean; healHp: number; restoreEnergy: number; name: string } {
  const idx = inventory.findIndex((i) => i.uid === uid);
  if (idx === -1) return { ok: false, healHp: 0, restoreEnergy: 0, name: '' };
  const item = inventory[idx];
  const recipe = RECIPE_MAP[item.recipeId];
  if (!recipe || recipe.category !== 'consumable') {
    return { ok: false, healHp: 0, restoreEnergy: 0, name: '' };
  }
  const mult = RARITY_INFOS[item.rarity].statMult;
  const healHp = Math.round((recipe.healHp ?? 0) * mult);
  const restoreEnergy = Math.round((recipe.restoreEnergy ?? 0) * mult);

  if (item.count > 1) {
    item.count -= 1;
  } else {
    inventory.splice(idx, 1);
  }
  return { ok: true, healHp, restoreEnergy, name: recipe.name };
}

export function sellInventoryItem(
  inventory: InventoryItemSnapshot[],
  uid: string,
): { ok: boolean; goldGain: number; name: string } {
  const idx = inventory.findIndex((i) => i.uid === uid);
  if (idx === -1) return { ok: false, goldGain: 0, name: '' };
  const item = inventory[idx];
  const goldGain = item.sellValue;
  const name = RECIPE_MAP[item.recipeId]?.name ?? item.recipeId;
  if (item.count > 1) {
    item.count -= 1;
  } else {
    inventory.splice(idx, 1);
  }
  return { ok: true, goldGain, name };
}

export function createStarterInventory(): InventoryItemSnapshot[] {
  return [
    {
      uid: 'item_1',
      recipeId: 'fish_bread',
      rarity: 'common',
      bonusDmg: 0,
      bonusHp: 0,
      sellValue: 26,
      count: 2,
    },
  ];
}
