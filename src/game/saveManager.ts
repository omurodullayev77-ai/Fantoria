import { WEATHER_ORDER, wrapTimeOfDay, type WeatherId } from './atmosphereMath';
import { BUILDING_IDS } from './buildingMath';
import { createStarterInventory } from './inventoryMath';
import {
  createDefaultLifeProgress,
  createDefaultMaterials,
  LIFE_ORDER,
  MATERIAL_ORDER,
} from './lifeMath';
import {
  DEFAULT_APPEARANCE,
  DEFAULT_SETTINGS,
  type InventoryItemSnapshot,
  type ItemRarity,
  type LifeId,
  type SaveData,
} from './types';
import { groundHeightAt, SPAWN_POINT, WORLD_PLAY_RADIUS } from './worldMath';

export const SAVE_STORAGE_KEY = 'fantoria_stage1_save_v1';
export const SAVE_VERSION = 1;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function createDefaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    appearance: { ...DEFAULT_APPEARANCE },
    playerPos: {
      x: SPAWN_POINT.x,
      y: groundHeightAt(SPAWN_POINT.x, SPAWN_POINT.z),
      z: SPAWN_POINT.z,
    },
    playerYaw: SPAWN_POINT.yaw,
    energy: 100,
    discoveredCrystals: [],
    metNpcs: [],
    level: 1,
    xp: 0,
    gold: 0,
    weapon: 'sword',
    defeatedBosses: [],
    activeLife: 'paladin',
    lifeProgress: createDefaultLifeProgress(),
    materials: createDefaultMaterials(),
    inventory: createStarterInventory(),
    equippedWeaponUid: null,
    equippedArmorUid: null,
    nextItemUid: 2,
    buildings: [],
    nextBuildingUid: 1,
    claimedQuests: [],
    trackedQuestId: 'story_1',
    defeatedEnemies: 0,
    gatheredCount: 0,
    craftedCount: 0,
    timeOfDay: 10.0,
    weather: 'clear',
    settings: { ...DEFAULT_SETTINGS },
  };
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export function parseSaveData(raw: string | null): SaveData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== SAVE_VERSION) {
      return null;
    }

    const x = isFiniteNumber(parsed.playerPos?.x) ? parsed.playerPos!.x : SPAWN_POINT.x;
    const z = isFiniteNumber(parsed.playerPos?.z) ? parsed.playerPos!.z : SPAWN_POINT.z;
    const r = Math.hypot(x, z);
    const clampedX = r > WORLD_PLAY_RADIUS - 1 ? (x / r) * (WORLD_PLAY_RADIUS - 1) : x;
    const clampedZ = r > WORLD_PLAY_RADIUS - 1 ? (z / r) * (WORLD_PLAY_RADIUS - 1) : z;
    const y = groundHeightAt(clampedX, clampedZ);

    const appearance = {
      gender: parsed.appearance?.gender === 'female' ? 'female' : 'male',
      hairStyle:
        parsed.appearance?.hairStyle === 1 || parsed.appearance?.hairStyle === 2
          ? parsed.appearance.hairStyle
          : 0,
      hairColor:
        typeof parsed.appearance?.hairColor === 'string'
          ? parsed.appearance.hairColor
          : DEFAULT_APPEARANCE.hairColor,
      skinColor:
        typeof parsed.appearance?.skinColor === 'string'
          ? parsed.appearance.skinColor
          : DEFAULT_APPEARANCE.skinColor,
      eyeColor:
        typeof parsed.appearance?.eyeColor === 'string'
          ? parsed.appearance.eyeColor
          : DEFAULT_APPEARANCE.eyeColor,
      tunicColor:
        typeof parsed.appearance?.tunicColor === 'string'
          ? parsed.appearance.tunicColor
          : DEFAULT_APPEARANCE.tunicColor,
      accentColor:
        typeof parsed.appearance?.accentColor === 'string'
          ? parsed.appearance.accentColor
          : DEFAULT_APPEARANCE.accentColor,
    } as SaveData['appearance'];

    const q = parsed.settings?.quality;
    const quality = q === 'low' || q === 'medium' || q === 'high' ? q : DEFAULT_SETTINGS.quality;
    const fpsLimit = parsed.settings?.fpsLimit === 30 ? 30 : 60;

    return {
      version: SAVE_VERSION,
      savedAt: isFiniteNumber(parsed.savedAt) ? parsed.savedAt : Date.now(),
      appearance,
      playerPos: { x: clampedX, y, z: clampedZ },
      playerYaw: isFiniteNumber(parsed.playerYaw) ? parsed.playerYaw : SPAWN_POINT.yaw,
      energy: isFiniteNumber(parsed.energy) ? Math.max(0, Math.min(100, parsed.energy)) : 100,
      discoveredCrystals: Array.isArray(parsed.discoveredCrystals)
        ? parsed.discoveredCrystals.filter((id): id is string => typeof id === 'string')
        : [],
      metNpcs: Array.isArray(parsed.metNpcs)
        ? parsed.metNpcs.filter((id): id is string => typeof id === 'string')
        : [],
      level: isFiniteNumber(parsed.level) ? Math.max(1, Math.floor(parsed.level)) : 1,
      xp: isFiniteNumber(parsed.xp) ? Math.max(0, Math.floor(parsed.xp)) : 0,
      gold: isFiniteNumber(parsed.gold) ? Math.max(0, Math.floor(parsed.gold)) : 0,
      weapon:
        parsed.weapon === 'bow' || parsed.weapon === 'staff' || parsed.weapon === 'sword'
          ? parsed.weapon
          : 'sword',
      defeatedBosses: Array.isArray(parsed.defeatedBosses)
        ? parsed.defeatedBosses.filter((id): id is string => typeof id === 'string')
        : [],
      activeLife:
        typeof parsed.activeLife === 'string' && (LIFE_ORDER as string[]).includes(parsed.activeLife)
          ? (parsed.activeLife as LifeId)
          : 'paladin',
      lifeProgress: (() => {
        const defaults = createDefaultLifeProgress();
        const rawProg = parsed.lifeProgress as Record<string, Partial<{ level: number; xp: number; actions: number; questDone: boolean }>> | undefined;
        if (rawProg && typeof rawProg === 'object') {
          for (const id of LIFE_ORDER) {
            const e = rawProg[id];
            if (e && typeof e === 'object') {
              defaults[id] = {
                level: isFiniteNumber(e.level) ? Math.max(1, Math.floor(e.level)) : 1,
                xp: isFiniteNumber(e.xp) ? Math.max(0, Math.floor(e.xp)) : 0,
                actions: isFiniteNumber(e.actions) ? Math.max(0, Math.floor(e.actions)) : 0,
                questDone: Boolean(e.questDone),
              };
            }
          }
        }
        return defaults;
      })(),
      materials: (() => {
        const defaults = createDefaultMaterials();
        const rawMats = parsed.materials as Record<string, number> | undefined;
        if (rawMats && typeof rawMats === 'object') {
          for (const m of MATERIAL_ORDER) {
            if (isFiniteNumber(rawMats[m])) {
              defaults[m] = Math.max(0, Math.floor(rawMats[m]));
            }
          }
        }
        return defaults;
      })(),
      inventory: (() => {
        if (!Array.isArray(parsed.inventory)) return createStarterInventory();
        const validRarities = new Set<ItemRarity>(['common', 'rare', 'epic', 'legendary']);
        const out: InventoryItemSnapshot[] = [];
        for (const raw of parsed.inventory) {
          if (!raw || typeof raw !== 'object') continue;
          const r = raw as Partial<InventoryItemSnapshot>;
          if (typeof r.uid !== 'string' || typeof r.recipeId !== 'string') continue;
          out.push({
            uid: r.uid,
            recipeId: r.recipeId,
            rarity: r.rarity && validRarities.has(r.rarity) ? r.rarity : 'common',
            bonusDmg: isFiniteNumber(r.bonusDmg) ? Math.max(0, Math.floor(r.bonusDmg)) : 0,
            bonusHp: isFiniteNumber(r.bonusHp) ? Math.max(0, Math.floor(r.bonusHp)) : 0,
            sellValue: isFiniteNumber(r.sellValue) ? Math.max(1, Math.floor(r.sellValue)) : 1,
            count: isFiniteNumber(r.count) ? Math.max(1, Math.floor(r.count)) : 1,
          });
        }
        return out;
      })(),
      equippedWeaponUid: typeof parsed.equippedWeaponUid === 'string' ? parsed.equippedWeaponUid : null,
      equippedArmorUid: typeof parsed.equippedArmorUid === 'string' ? parsed.equippedArmorUid : null,
      nextItemUid: isFiniteNumber(parsed.nextItemUid) ? Math.max(2, Math.floor(parsed.nextItemUid)) : 2,
      buildings: (() => {
        if (!Array.isArray(parsed.buildings)) return [];
        const validIds = new Set<string>(BUILDING_IDS);
        const out: Array<{ uid: string; type: string; x: number; y: number; z: number; rotY: number }> = [];
        for (const raw of parsed.buildings) {
          if (!raw || typeof raw !== 'object') continue;
          const b = raw as Partial<{ uid: string; type: string; x: number; y: number; z: number; rotY: number }>;
          if (typeof b.uid !== 'string' || typeof b.type !== 'string' || !validIds.has(b.type)) continue;
          if (!isFiniteNumber(b.x) || !isFiniteNumber(b.z)) continue;
          out.push({
            uid: b.uid,
            type: b.type,
            x: b.x,
            y: isFiniteNumber(b.y) ? b.y : groundHeightAt(b.x, b.z),
            z: b.z,
            rotY: isFiniteNumber(b.rotY) ? b.rotY : 0,
          });
        }
        return out;
      })(),
      nextBuildingUid: isFiniteNumber(parsed.nextBuildingUid) ? Math.max(1, Math.floor(parsed.nextBuildingUid)) : 1,
      claimedQuests: Array.isArray(parsed.claimedQuests)
        ? parsed.claimedQuests.filter((id): id is string => typeof id === 'string')
        : [],
      trackedQuestId:
        typeof parsed.trackedQuestId === 'string' || parsed.trackedQuestId === null
          ? parsed.trackedQuestId
          : 'story_1',
      defeatedEnemies: isFiniteNumber(parsed.defeatedEnemies) ? Math.max(0, Math.floor(parsed.defeatedEnemies)) : 0,
      gatheredCount: isFiniteNumber(parsed.gatheredCount) ? Math.max(0, Math.floor(parsed.gatheredCount)) : 0,
      craftedCount: isFiniteNumber(parsed.craftedCount) ? Math.max(0, Math.floor(parsed.craftedCount)) : 0,
      timeOfDay: isFiniteNumber(parsed.timeOfDay) ? wrapTimeOfDay(parsed.timeOfDay) : 10.0,
      weather:
        typeof parsed.weather === 'string' && (WEATHER_ORDER as string[]).includes(parsed.weather)
          ? (parsed.weather as WeatherId)
          : 'clear',
      settings: {
        quality,
        fpsLimit,
        muted: Boolean(parsed.settings?.muted),
        showTouchControls: Boolean(parsed.settings?.showTouchControls),
      },
    };
  } catch {
    return null;
  }
}

export function loadSave(storage: StorageLike | null = getBrowserStorage()): SaveData | null {
  if (!storage) return null;
  try {
    return parseSaveData(storage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeSave(data: SaveData, storage: StorageLike | null = getBrowserStorage()): boolean {
  if (!storage) return false;
  try {
    const payload: SaveData = {
      ...data,
      version: SAVE_VERSION,
      savedAt: Date.now(),
    };
    storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearSave(storage: StorageLike | null = getBrowserStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
