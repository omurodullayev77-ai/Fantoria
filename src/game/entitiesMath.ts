import type { BiomeId } from './types';
import {
  DESERT_TEMPLE_CENTER,
  FROZEN_POND_CENTER,
  groundHeightAt,
  isInRiverWater,
  mulberry32,
  SHRINE_CENTER,
  SKY_ISLAND_CENTER,
  SKY_ISLAND_HEIGHT,
} from './worldMath';

export type CreatureSpecies =
  | 'rabbit'
  | 'sheep'
  | 'deer'
  | 'fox'
  | 'horse'
  | 'bird'
  | 'frost_wolf'
  | 'crystal_golem'
  | 'mystic_deer'
  | 'mini_dragon';

export type CreatureAiState = 'idle' | 'wander' | 'graze' | 'flee' | 'patrol_air';

export interface CreatureActorState {
  id: string;
  species: CreatureSpecies;
  label: string;
  biome: BiomeId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  homeX: number;
  homeZ: number;
  homeRadius: number;
  targetX: number;
  targetZ: number;
  speed: number;
  state: CreatureAiState;
  stateTimer: number;
  phase: number;
  isFlying: boolean;
  flyAlt: number;
  scaredBySprint: boolean;
  happyTimer: number;
}

export interface NpcDefinition {
  id: string;
  name: string;
  role: string;
  biome: BiomeId;
  color: string;
  hatColor: string;
  hairColor: string;
  waypoints: Array<{ x: number; z: number }>;
  lines: string[];
}

export interface NpcActorState {
  def: NpcDefinition;
  x: number;
  y: number;
  z: number;
  yaw: number;
  waypointIdx: number;
  waitTimer: number;
  walkPhase: number;
  talking: boolean;
  met: boolean;
}

export const NPC_DEFINITIONS: NpcDefinition[] = [
  {
    id: 'elder_eldor',
    name: 'Donishmand Eldor',
    role: 'Ziyoratgoh Qo‘riqchisi',
    biome: 'greenhaven',
    color: '#2972B5',
    hatColor: '#FFD36B',
    hairColor: '#E5EAF2',
    waypoints: [
      { x: SHRINE_CENTER.x + 3.4, z: SHRINE_CENTER.z + 5.2 },
      { x: SHRINE_CENTER.x - 3.0, z: SHRINE_CENTER.z + 5.6 },
    ],
    lines: [
      'Xush kelibsiz, sarguzashtchi! Fantoria kristallari o‘z nurini yo‘qotmoqda.',
      '5 ta hududdagi jami 10 ta kristallni topib, vodiymizga hayot qaytaring.',
      'Shimoli-sharqdagi sehrli ko‘prik orqali Osmon Oroliga ko‘tarilishingiz mumkin!',
    ],
  },
  {
    id: 'smith_temir',
    name: 'Usta Temir',
    role: 'Temirchi',
    biome: 'greenhaven',
    color: '#B84D35',
    hatColor: '#5F3B26',
    hairColor: '#23293A',
    waypoints: [
      { x: -12.2, z: 12.6 },
      { x: -13.5, z: 10.0 },
    ],
    lines: [
      'Salom! Hozir ustaxonamni tayyorlayapman.',
      'Keyingi bosqichlarda qurol, qalqon va zirhlarni birgalikda yasaymiz!',
      'G‘arbda Sehrli O‘rmon, shimoli-g‘arbda esa Kristall Tog‘lari joylashgan.',
    ],
  },
  {
    id: 'farmer_gulnor',
    name: 'Opa Gulnor',
    role: 'Dehqon',
    biome: 'greenhaven',
    color: '#247A45',
    hatColor: '#E8C991',
    hairColor: '#6E4226',
    waypoints: [
      { x: 11.8, z: 13.0 },
      { x: 10.5, z: 10.2 },
    ],
    lines: [
      'Yaylovdagi quyon va qo‘ylarni ko‘rdingizmi? Ular bilan do‘stlashishingiz mumkin!',
      'Yaqin borib [F] tugmasini bossangiz, jonivorlarni silab xursand qilasiz.',
      'Sharq tomon yursangiz, issiq Sunset Cho‘li va qadimiy ibodatxonaga yetasiz.',
    ],
  },
  {
    id: 'scout_zarina',
    name: 'Zarina',
    role: 'Muz Tadqiqotchisi',
    biome: 'mountains',
    color: '#2E93D8',
    hatColor: '#F4FBFF',
    hairColor: '#B84D35',
    waypoints: [
      { x: FROZEN_POND_CENTER.x + 8.5, z: FROZEN_POND_CENTER.z + 7.5 },
      { x: FROZEN_POND_CENTER.x + 4.5, z: FROZEN_POND_CENTER.z + 10.2 },
    ],
    lines: [
      'Muzli ko‘l atrofi sovuq, lekin ko‘k kristallar juda chiroyli porlaydi.',
      'Bu yerda muz bo‘rilari va suzuvchi kristall maxluqlarni uchratishingiz mumkin.',
    ],
  },
  {
    id: 'traveler_amir',
    name: 'Sayyoh Amir',
    role: 'Cho‘l Yo‘lovchisi',
    biome: 'desert',
    color: '#C9842E',
    hatColor: '#F4FBFF',
    hairColor: '#23293A',
    waypoints: [
      { x: DESERT_TEMPLE_CENTER.x - 10.5, z: DESERT_TEMPLE_CENTER.z + 3.5 },
      { x: DESERT_TEMPLE_CENTER.x - 9.2, z: DESERT_TEMPLE_CENTER.z - 2.5 },
    ],
    lines: [
      'Sunset Cho‘lidagi Quyosh Ibodatxonasi asrlar davomida saqlanib kelgan.',
      'Uning markazida oltin Quyosh Kristali porlaydi — uni albatta kashf eting!',
    ],
  },
  {
    id: 'mage_laylo',
    name: 'Sehrgar Laylo',
    role: 'O‘rmon Qo‘riqchisi',
    biome: 'forest',
    color: '#6E47B8',
    hatColor: '#E98BD9',
    hairColor: '#DCE6F2',
    waypoints: [
      { x: -42.5, z: 45.5 },
      { x: -46.0, z: 44.0 },
    ],
    lines: [
      'Shh... Sehrli O‘rmon kapalaklari va sehrli kiyiklarini qo‘rqitib yubormang.',
      'Yorqin zamburug‘lar orasida Sehrli Gul Kristali yashiringan.',
    ],
  },
];

export const SPECIES_LABELS: Record<CreatureSpecies, string> = {
  rabbit: 'Quyon',
  sheep: 'Qo‘y',
  deer: 'Kiyik',
  fox: 'Tulki',
  horse: 'Ot',
  bird: 'Qush',
  frost_wolf: 'Muz Bo‘risi',
  crystal_golem: 'Kristall Maxluq',
  mystic_deer: 'Sehrli Kiyik',
  mini_dragon: 'Kichik Ajdar',
};

export function createInitialCreatures(): CreatureActorState[] {
  const rng = mulberry32(991144);
  const list: CreatureActorState[] = [];

  const spawnGroup = (
    species: CreatureSpecies,
    count: number,
    biome: BiomeId,
    cx: number,
    cz: number,
    homeRadius: number,
    speed: number,
    isFlying = false,
    flyAlt = 0,
    scaredBySprint = true,
  ) => {
    for (let i = 0; i < count; i++) {
      let x = cx;
      let z = cz;
      for (let attempt = 0; attempt < 24; attempt++) {
        const a = rng() * Math.PI * 2;
        const r = 1.5 + rng() * (homeRadius * 0.72);
        const tx = cx + Math.cos(a) * r;
        const tz = cz + Math.sin(a) * r;
        if (isFlying || !isInRiverWater(tx, tz)) {
          x = tx;
          z = tz;
          break;
        }
      }
      const y = isFlying
        ? (biome === 'sky' ? SKY_ISLAND_HEIGHT : groundHeightAt(x, z)) + flyAlt
        : biome === 'sky'
          ? SKY_ISLAND_HEIGHT + 0.65
          : groundHeightAt(x, z);
      list.push({
        id: `${species}_${i}`,
        species,
        label: SPECIES_LABELS[species],
        biome,
        x,
        y,
        z,
        yaw: rng() * Math.PI * 2,
        homeX: cx,
        homeZ: cz,
        homeRadius,
        targetX: x,
        targetZ: z,
        speed,
        state: isFlying ? 'patrol_air' : 'idle',
        stateTimer: 1 + rng() * 2.5,
        phase: rng() * Math.PI * 2,
        isFlying,
        flyAlt,
        scaredBySprint,
        happyTimer: 0,
      });
    }
  };

  // Greenhaven peaceful wildlife (18) — placed on dry meadows clear of river & cottages
  spawnGroup('rabbit', 5, 'greenhaven', -8, 20, 7.5, 2.5, false, 0, true);
  spawnGroup('sheep', 4, 'greenhaven', 13, 21, 8.0, 1.5, false, 0, false);
  spawnGroup('deer', 2, 'greenhaven', -22, -18, 10, 3.2, false, 0, true);
  spawnGroup('fox', 2, 'greenhaven', 21, -20, 8.5, 3.0, false, 0, true);
  spawnGroup('horse', 2, 'greenhaven', -16, 25, 7.0, 2.4, false, 0, false);
  spawnGroup('bird', 3, 'greenhaven', 0, -6, 22, 5.2, true, 9.5, false);

  // Crystal Mountains fantasy creatures (5)
  spawnGroup('frost_wolf', 3, 'mountains', -54, -44, 18, 3.3, false, 0, false);
  spawnGroup('crystal_golem', 2, 'mountains', FROZEN_POND_CENTER.x, FROZEN_POND_CENTER.z, 12, 1.4, true, 1.4, false);

  // Sunset Desert dragon (2)
  spawnGroup('mini_dragon', 2, 'desert', DESERT_TEMPLE_CENTER.x, DESERT_TEMPLE_CENTER.z, 18, 4.6, true, 7.2, false);

  // Mystic Forest magical deer (3)
  spawnGroup('mystic_deer', 3, 'forest', -48, 50, 16, 2.6, false, 0, true);

  // Sky Islands dragons & sky birds (4)
  spawnGroup('mini_dragon', 2, 'sky', SKY_ISLAND_CENTER.x, SKY_ISLAND_CENTER.z, 16, 5.0, true, 6.2, false);
  spawnGroup('bird', 2, 'sky', SKY_ISLAND_CENTER.x, SKY_ISLAND_CENTER.z, 18, 5.5, true, 8.8, false);

  return list;
}

export function createInitialNpcs(metIds: Set<string>): NpcActorState[] {
  return NPC_DEFINITIONS.map((def) => {
    const start = def.waypoints[0];
    const y = groundHeightAt(start.x, start.z);
    return {
      def,
      x: start.x,
      y,
      z: start.z,
      yaw: 0,
      waypointIdx: 0,
      waitTimer: 2.5,
      walkPhase: 0,
      talking: false,
      met: metIds.has(def.id),
    };
  });
}

function normalizeDiff(target: number, current: number): number {
  let d = (target - current) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function stepCreatureAi(
  c: CreatureActorState,
  playerX: number,
  playerZ: number,
  playerSprinting: boolean,
  dt: number,
  time: number,
): void {
  if (c.happyTimer > 0) {
    c.happyTimer = Math.max(0, c.happyTimer - dt);
  }

  // Flyers gracefully circle their home landmark
  if (c.isFlying) {
    const orbitSpeed = c.species === 'crystal_golem' ? 0.35 : c.speed / c.homeRadius;
    const ang = time * orbitSpeed + c.phase;
    const nx = c.homeX + Math.cos(ang) * (c.homeRadius * 0.72);
    const nz = c.homeZ + Math.sin(ang) * (c.homeRadius * 0.72);
    const dx = nx - c.x;
    const dz = nz - c.z;
    if (Math.hypot(dx, dz) > 0.01) {
      c.yaw = Math.atan2(dx, dz);
    }
    c.x = nx;
    c.z = nz;
    const base = c.biome === 'sky' ? SKY_ISLAND_HEIGHT : groundHeightAt(nx, nz);
    c.y = base + c.flyAlt + Math.sin(time * 2.2 + c.phase) * 0.55;
    return;
  }

  const distToPlayer = Math.hypot(playerX - c.x, playerZ - c.z);
  const fleeRadius = playerSprinting ? 7.5 : 4.2;

  // React to sprinting player if skittish
  if (c.scaredBySprint && distToPlayer < fleeRadius && c.happyTimer <= 0) {
    c.state = 'flee';
    c.stateTimer = 1.6;
    const awayAngle = Math.atan2(c.x - playerX, c.z - playerZ);
    c.targetX = c.homeX + Math.sin(awayAngle) * Math.min(c.homeRadius, 9);
    c.targetZ = c.homeZ + Math.cos(awayAngle) * Math.min(c.homeRadius, 9);
  }

  c.stateTimer -= dt;
  if (c.state === 'idle' || c.state === 'graze') {
    if (c.stateTimer <= 0) {
      // Pick a new gentle dry-land waypoint inside home radius
      let picked = false;
      for (let attempt = 0; attempt < 6; attempt++) {
        const a = Math.sin((time + attempt * 0.7) * 3.1 + c.phase * 7.3) * Math.PI * 2;
        const r = 1.5 + Math.abs(Math.cos(time * 1.9 + c.phase + attempt)) * (c.homeRadius - 1.5);
        const tx = c.homeX + Math.cos(a) * r;
        const tz = c.homeZ + Math.sin(a) * r;
        if (!isInRiverWater(tx, tz)) {
          c.targetX = tx;
          c.targetZ = tz;
          picked = true;
          break;
        }
      }
      if (!picked) {
        c.targetX = c.homeX;
        c.targetZ = c.homeZ;
      }
      c.state = 'wander';
      c.stateTimer = 3.5 + Math.abs(Math.sin(c.phase + time)) * 3.0;
    }
  } else if (c.state === 'wander' || c.state === 'flee') {
    const dx = c.targetX - c.x;
    const dz = c.targetZ - c.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.45 || c.stateTimer <= 0) {
      c.state = Math.sin(time + c.phase) > 0 ? 'graze' : 'idle';
      c.stateTimer = 1.8 + Math.abs(Math.cos(c.phase * 2.1)) * 2.5;
    } else {
      const moveSpd = c.state === 'flee' ? c.speed * 1.65 : c.speed;
      const step = Math.min(dist, moveSpd * dt);
      const nx = c.x + (dx / dist) * step;
      const nz = c.z + (dz / dist) * step;
      if (isInRiverWater(nx, nz)) {
        // Turn back toward safe dry home meadow
        c.targetX = c.homeX;
        c.targetZ = c.homeZ;
        c.state = 'wander';
        c.stateTimer = 2.0;
      } else {
        c.x = nx;
        c.z = nz;
        const targetYaw = Math.atan2(dx, dz);
        c.yaw += normalizeDiff(targetYaw, c.yaw) * (1 - Math.exp(-8 * dt));
        c.phase += moveSpd * dt * 2.2;
      }
    }
  }

  c.y = groundHeightAt(c.x, c.z);
}

export function stepNpcAi(
  npc: NpcActorState,
  playerX: number,
  playerZ: number,
  dt: number,
): void {
  if (npc.talking) {
    const targetYaw = Math.atan2(playerX - npc.x, playerZ - npc.z);
    npc.yaw += normalizeDiff(targetYaw, npc.yaw) * (1 - Math.exp(-9 * dt));
    return;
  }

  const distToPlayer = Math.hypot(playerX - npc.x, playerZ - npc.z);
  if (distToPlayer < 4.5) {
    // Politely turn toward the approaching adventurer
    const targetYaw = Math.atan2(playerX - npc.x, playerZ - npc.z);
    npc.yaw += normalizeDiff(targetYaw, npc.yaw) * (1 - Math.exp(-6 * dt));
    return;
  }

  if (npc.waitTimer > 0) {
    npc.waitTimer -= dt;
    return;
  }

  const wp = npc.def.waypoints[npc.waypointIdx];
  const dx = wp.x - npc.x;
  const dz = wp.z - npc.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.25) {
    npc.waypointIdx = (npc.waypointIdx + 1) % npc.def.waypoints.length;
    npc.waitTimer = 4.0;
  } else {
    const spd = 1.45;
    const step = Math.min(dist, spd * dt);
    npc.x += (dx / dist) * step;
    npc.z += (dz / dist) * step;
    npc.walkPhase += step * 2.6;
    const targetYaw = Math.atan2(dx, dz);
    npc.yaw += normalizeDiff(targetYaw, npc.yaw) * (1 - Math.exp(-6 * dt));
  }
  npc.y = groundHeightAt(npc.x, npc.z);
}
