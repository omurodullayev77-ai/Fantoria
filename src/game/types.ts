import type { WeatherId } from './atmosphereMath';

export type GameScreen = 'title' | 'playing' | 'paused' | 'character' | 'settings' | 'map' | 'lives' | 'inventory' | 'build' | 'quests';

export type BiomeId = 'greenhaven' | 'mountains' | 'desert' | 'forest' | 'sky';

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type FpsLimit = 30 | 60;
export type HeroGender = 'male' | 'female';
export type HairStyle = 0 | 1 | 2;
export type SurfaceType = 'grass' | 'sand' | 'stone' | 'wood' | 'water' | 'ice' | 'magic';
export type WeaponId = 'sword' | 'bow' | 'staff';

export type LifeId =
  | 'paladin'
  | 'mercenary'
  | 'hunter'
  | 'magician'
  | 'miner'
  | 'woodcutter'
  | 'angler'
  | 'blacksmith'
  | 'carpenter'
  | 'tailor'
  | 'cook'
  | 'alchemist'
  | 'artist'
  | 'farmer';

export type MaterialId =
  | 'wood'
  | 'iron_ore'
  | 'crystal_shard'
  | 'fish'
  | 'wheat'
  | 'herb'
  | 'fiber'
  | 'pigment'
  | 'monster_essence';

export interface LifeProgressSnapshot {
  level: number;
  xp: number;
  actions: number;
  questDone: boolean;
}

export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface InventoryItemSnapshot {
  uid: string;
  recipeId: string;
  rarity: ItemRarity;
  bonusDmg: number;
  bonusHp: number;
  sellValue: number;
  count: number;
}

export interface BossHudInfo {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  color: string;
}

export interface HeroAppearance {
  gender: HeroGender;
  hairStyle: HairStyle;
  hairColor: string;
  skinColor: string;
  eyeColor: string;
  tunicColor: string;
  accentColor: string;
}

export interface GameSettings {
  quality: GraphicsQuality;
  fpsLimit: FpsLimit;
  muted: boolean;
  showTouchControls: boolean;
}

export interface SaveData {
  version: number;
  savedAt: number;
  appearance: HeroAppearance;
  playerPos: { x: number; y: number; z: number };
  playerYaw: number;
  energy: number;
  discoveredCrystals: string[];
  metNpcs: string[];
  level: number;
  xp: number;
  gold: number;
  weapon: WeaponId;
  defeatedBosses: string[];
  activeLife: LifeId;
  lifeProgress: Record<LifeId, LifeProgressSnapshot>;
  materials: Record<MaterialId, number>;
  inventory: InventoryItemSnapshot[];
  equippedWeaponUid: string | null;
  equippedArmorUid: string | null;
  nextItemUid: number;
  buildings: Array<{ uid: string; type: string; x: number; y: number; z: number; rotY: number }>;
  nextBuildingUid: number;
  claimedQuests: string[];
  trackedQuestId: string | null;
  defeatedEnemies: number;
  gatheredCount: number;
  craftedCount: number;
  timeOfDay: number;
  weather: WeatherId;
  settings: GameSettings;
}

export interface ActiveDialogue {
  npcId: string;
  name: string;
  role: string;
  color: string;
  lines: string[];
  lineIndex: number;
}

export interface HudSnapshot {
  screen: GameScreen;
  x: number;
  y: number;
  z: number;
  yaw: number;
  camYaw: number;
  speed: number;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  isGrounded: boolean;
  isSprinting: boolean;
  isInWater: boolean;
  surface: SurfaceType;
  biomeId: BiomeId;
  zoneName: string;
  fps: number;
  discoveredCount: number;
  totalCrystals: number;
  discoveredCrystalIds: string[];
  metNpcCount: number;
  totalNpcs: number;
  nearbyCrystalLabel: string | null;
  nearbyInteract: { kind: 'crystal' | 'npc' | 'pet' | 'gather'; id: string; label: string } | null;
  activeDialogue: ActiveDialogue | null;
  level: number;
  xp: number;
  xpToNext: number;
  gold: number;
  weapon: WeaponId;
  isDodging: boolean;
  activeBoss: BossHudInfo | null;
  defeatedBossCount: number;
  totalBosses: number;
  activeLife: LifeId;
  activeLifeLevel: number;
  lifeProgress: Record<LifeId, LifeProgressSnapshot>;
  materials: Record<MaterialId, number>;
  completedLifeQuests: number;
  inventory: InventoryItemSnapshot[];
  equippedWeaponUid: string | null;
  equippedArmorUid: string | null;
  equippedDmgBonus: number;
  equippedHpBonus: number;
  buildings: Array<{ uid: string; type: string; x: number; y: number; z: number; rotY: number }>;
  townLevel: number;
  townXp: number;
  townNextXp: number;
  townHpBonus: number;
  placingBuilding: {
    type: string;
    name: string;
    valid: boolean;
    reason?: string;
    rotDeg: number;
  } | null;
  claimedQuests: string[];
  trackedQuestId: string | null;
  claimableQuestCount: number;
  defeatedEnemies: number;
  gatheredCount: number;
  craftedCount: number;
  timeOfDay: number;
  weather: WeatherId;
  dayPhaseLabel: string;
  lastSavedAt: number | null;
  hasSave: boolean;
  toastText: string | null;
}

export const PALETTE = {
  // Nature
  forestGreen: '#247A45',
  grassGreen: '#72C85A',
  emerald: '#16A878',
  leafGreen: '#A5D96B',
  // Sky & Water
  skyBlue: '#73D6F5',
  oceanTurquoise: '#28C9C1',
  deepOcean: '#176B9A',
  cloudWhite: '#F4FBFF',
  // Magic
  magicPurple: '#985CEB',
  crystalBlue: '#65CFFF',
  mysticPink: '#E98BD9',
  goldenMagic: '#FFD36B',
  // Earth & Buildings
  earthBrown: '#916044',
  sandBeige: '#E8C991',
  woodBrown: '#70462F',
  stoneGray: '#929AA4',
  // UI
  darkNavy: '#172A45',
  panelBlue: '#294B70',
  gold: '#FFD36B',
  textWhite: '#FFFFFF',
  secondaryText: '#CBD7E5',
} as const;

export const HAIR_COLORS = [
  { id: 'chestnut', label: 'Kashtan', hex: '#6E4226' },
  { id: 'golden', label: 'Oltin', hex: '#E8B84B' },
  { id: 'raven', label: 'Qora', hex: '#23293A' },
  { id: 'auburn', label: 'Mis', hex: '#B84D35' },
  { id: 'silver', label: 'Kumush', hex: '#DCE6F2' },
  { id: 'mystic', label: 'Sehrli', hex: '#985CEB' },
] as const;

export const SKIN_COLORS = [
  { id: 'fair', label: 'Och', hex: '#F7D7BE' },
  { id: 'warm', label: 'Iliq', hex: '#EAC09A' },
  { id: 'tan', label: 'Bug‘doyrang', hex: '#CE9B6D' },
  { id: 'deep', label: 'To‘q', hex: '#986644' },
] as const;

export const EYE_COLORS = [
  { id: 'sky', label: 'Moviy', hex: '#2F9CE8' },
  { id: 'emerald', label: 'Zumrad', hex: '#16A878' },
  { id: 'amber', label: 'Qahrabo', hex: '#C98A2E' },
  { id: 'violet', label: 'Binafsha', hex: '#985CEB' },
] as const;

export const TUNIC_COLORS = [
  { id: 'emerald', label: 'Zumrad', hex: '#16A878', accent: '#FFD36B' },
  { id: 'sky', label: 'Osmon', hex: '#2972B5', accent: '#65CFFF' },
  { id: 'crimson', label: 'Yoqut', hex: '#B83F52', accent: '#FFD36B' },
  { id: 'violet', label: 'Sehrgar', hex: '#6E47B8', accent: '#E98BD9' },
  { id: 'forest', label: 'O‘rmon', hex: '#247A45', accent: '#A5D96B' },
  { id: 'amber', label: 'Quyosh', hex: '#C9842E', accent: '#F4FBFF' },
] as const;

export const DEFAULT_APPEARANCE: HeroAppearance = {
  gender: 'male',
  hairStyle: 0,
  hairColor: '#6E4226',
  skinColor: '#F7D7BE',
  eyeColor: '#2F9CE8',
  tunicColor: '#16A878',
  accentColor: '#FFD36B',
};

export const DEFAULT_SETTINGS: GameSettings = {
  quality: 'medium',
  fpsLimit: 60,
  muted: false,
  showTouchControls: false,
};

export interface RoadmapStage {
  stage: number;
  title: string;
  status: 'done' | 'next';
  detail: string;
}

export const ROADMAP_STAGES: RoadmapStage[] = [
  {
    stage: 1,
    title: '3D xarita, qahramon va harakat',
    status: 'done',
    detail: 'Greenhaven vodiysi, 3-shaxs kamera, yurish, yugurish, sakrash, kristallar va saqlash',
  },
  {
    stage: 2,
    title: 'Keng Ochiq Dunyo hududlari',
    status: 'done',
    detail: 'Crystal Mountains, Sunset Desert, Mystic Forest, Sky Islands va interaktiv xarita',
  },
  {
    stage: 3,
    title: 'Hayvonlar, NPC va AI',
    status: 'done',
    detail: '10 turdagi jonivor (32 ta AI), 6 ta NPC, suhbat va silash',
  },
  {
    stage: 4,
    title: 'Jang va dushmanlar',
    status: 'done',
    detail: '3 qurol (qilich, kamon, sehr), 17 dushman, 2 boss, dodge va daraja tizimi',
  },
  {
    stage: 5,
    title: '14 ta kasb (Life System)',
    status: 'done',
    detail: '14 kasb, 19 yig‘ish nuqtasi, 9 resurs, hunarmandchilik va topshiriqlar',
  },
  {
    stage: 6,
    title: 'Inventory va Crafting',
    status: 'done',
    detail: '12 retsept, Rare / Epic / Legendary sifat, jihozlash, ishlatish va sotish',
  },
  {
    stage: 7,
    title: 'Qurilish va shahar rivoji',
    status: 'done',
    detail: '10 ta 3D bino, aylantirish, jonli joylashuv ko‘rsatkichi, buzish va shahar darajasi',
  },
  {
    stage: 8,
    title: 'Quest va Story tizimi',
    status: 'done',
    detail: '12 ta topshiriq (4 bob hikoya, kundalik, kasb va shahar), kuzatuv va mukofotlar',
  },
  {
    stage: 9,
    title: 'Kun/Tun, ob-havo va musiqa',
    status: 'done',
    detail: 'Tong-tun sikli, 4 ob-havo, quyosh/oy va 5 hudud uchun protsedurali musiqa',
  },
  {
    stage: 10,
    title: 'Optimizatsiya va Android APK',
    status: 'next',
    detail: 'Android ARM64 loyiha, ikonkalar va offline PWA tayyor; .apk yig‘ish uchun JDK 17 + Android SDK kerak',
  },
];
