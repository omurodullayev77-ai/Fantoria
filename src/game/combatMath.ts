import type { BiomeId, WeaponId } from './types';
import {
  DESERT_TEMPLE_CENTER,
  FROZEN_POND_CENTER,
  generateGreenhavenLayout,
  groundHeightAt,
  isInRiverWater,
  mulberry32,
  SKY_ISLAND_CENTER,
  SKY_ISLAND_HEIGHT,
  WATER_LEVEL,
} from './worldMath';

export type EnemyKind =
  | 'slime'
  | 'ice_golem'
  | 'sand_scorpion'
  | 'forest_wisp'
  | 'boss_titan'
  | 'boss_dragon';

export type EnemyAiState = 'patrol' | 'chase' | 'windup' | 'recover' | 'dead';

export interface WeaponInfo {
  id: WeaponId;
  name: string;
  shortName: string;
  hotkey: string;
  color: string;
  cooldown: number;
  range: number;
  damage: number;
  energyCost: number;
}

export const WEAPON_INFOS: Record<WeaponId, WeaponInfo> = {
  sword: {
    id: 'sword',
    name: 'Qilich va Qalqon',
    shortName: 'Qilich',
    hotkey: '1',
    color: '#65CFFF',
    cooldown: 0.34,
    range: 3.1,
    damage: 18,
    energyCost: 0,
  },
  bow: {
    id: 'bow',
    name: 'Ovchi Kamoni',
    shortName: 'Kamon',
    hotkey: '2',
    color: '#FFD36B',
    cooldown: 0.42,
    range: 19,
    damage: 20,
    energyCost: 4,
  },
  staff: {
    id: 'staff',
    name: 'Sehrli Tayoq',
    shortName: 'Sehr',
    hotkey: '3',
    color: '#985CEB',
    cooldown: 0.52,
    range: 17,
    damage: 26,
    energyCost: 14,
  },
};

export const WEAPON_ORDER: WeaponId[] = ['sword', 'bow', 'staff'];

export function xpForLevel(level: number): number {
  return Math.round(60 + (level - 1) * 45);
}

export function computeMaxHp(level: number): number {
  return 100 + (level - 1) * 18;
}

export function computeDamageBonus(level: number): number {
  return (level - 1) * 3;
}

export interface EnemyArchetype {
  kind: EnemyKind;
  name: string;
  isBoss: boolean;
  maxHp: number;
  attackDmg: number;
  moveSpeed: number;
  aggroRange: number;
  attackRange: number;
  hitRadius: number;
  windupDuration: number;
  recoverDuration: number;
  respawnTime: number;
  xpReward: number;
  goldReward: number;
  color: string;
  hoverAlt: number;
}

export const ENEMY_ARCHETYPES: Record<EnemyKind, EnemyArchetype> = {
  slime: {
    kind: 'slime',
    name: 'Yashil Shilimshiq',
    isBoss: false,
    maxHp: 46,
    attackDmg: 8,
    moveSpeed: 2.35,
    aggroRange: 11,
    attackRange: 2.3,
    hitRadius: 1.0,
    windupDuration: 0.55,
    recoverDuration: 0.85,
    respawnTime: 22,
    xpReward: 22,
    goldReward: 8,
    color: '#4CD964',
    hoverAlt: 0,
  },
  ice_golem: {
    kind: 'ice_golem',
    name: 'Muz Golemi',
    isBoss: false,
    maxHp: 88,
    attackDmg: 14,
    moveSpeed: 2.1,
    aggroRange: 13,
    attackRange: 2.9,
    hitRadius: 1.3,
    windupDuration: 0.72,
    recoverDuration: 1.05,
    respawnTime: 26,
    xpReward: 38,
    goldReward: 15,
    color: '#65CFFF',
    hoverAlt: 0,
  },
  sand_scorpion: {
    kind: 'sand_scorpion',
    name: 'Cho‘l Chayoni',
    isBoss: false,
    maxHp: 74,
    attackDmg: 12,
    moveSpeed: 3.15,
    aggroRange: 12.5,
    attackRange: 2.5,
    hitRadius: 1.15,
    windupDuration: 0.5,
    recoverDuration: 0.78,
    respawnTime: 24,
    xpReward: 34,
    goldReward: 13,
    color: '#E59A4B',
    hoverAlt: 0,
  },
  forest_wisp: {
    kind: 'forest_wisp',
    name: 'Sehrli Arvoh',
    isBoss: false,
    maxHp: 68,
    attackDmg: 11,
    moveSpeed: 2.8,
    aggroRange: 13,
    attackRange: 6.5,
    hitRadius: 1.05,
    windupDuration: 0.65,
    recoverDuration: 1.15,
    respawnTime: 24,
    xpReward: 36,
    goldReward: 14,
    color: '#E98BD9',
    hoverAlt: 1.35,
  },
  boss_titan: {
    kind: 'boss_titan',
    name: 'Tosh Titan (Boss)',
    isBoss: true,
    maxHp: 260,
    attackDmg: 22,
    moveSpeed: 2.45,
    aggroRange: 20,
    attackRange: 4.5,
    hitRadius: 2.25,
    windupDuration: 0.95,
    recoverDuration: 1.3,
    respawnTime: 48,
    xpReward: 130,
    goldReward: 65,
    color: '#985CEB',
    hoverAlt: 0,
  },
  boss_dragon: {
    kind: 'boss_dragon',
    name: 'Osmon Ajdari (Boss)',
    isBoss: true,
    maxHp: 320,
    attackDmg: 26,
    moveSpeed: 3.1,
    aggroRange: 22,
    attackRange: 8.5,
    hitRadius: 2.4,
    windupDuration: 0.9,
    recoverDuration: 1.25,
    respawnTime: 52,
    xpReward: 175,
    goldReward: 95,
    color: '#FFD36B',
    hoverAlt: 2.4,
  },
};

export interface EnemyActorState {
  id: string;
  kind: EnemyKind;
  biome: BiomeId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  homeX: number;
  homeZ: number;
  hp: number;
  maxHp: number;
  state: EnemyAiState;
  stateTimer: number;
  windupDuration: number;
  hitFlash: number;
  phase: number;
  attackTargetX: number;
  attackTargetZ: number;
  defeatedCount: number;
}

export interface ProjectileState {
  active: boolean;
  fromPlayer: boolean;
  kind: 'arrow' | 'magic' | 'enemy_orb';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  radius: number;
  splashRadius: number;
  life: number;
  color: string;
}

export interface EnemyStrikeEvent {
  enemy: EnemyActorState;
  damage: number;
  isRanged: boolean;
  radius: number;
}

export function createInitialEnemies(): EnemyActorState[] {
  const rng = mulberry32(448822);
  const { obstacles } = generateGreenhavenLayout();
  const list: EnemyActorState[] = [];

  const isClearOfObstacles = (tx: number, tz: number, pad: number): boolean => {
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (Math.hypot(tx - o.x, tz - o.z) < o.radius + pad) return false;
    }
    return true;
  };

  const spawn = (
    id: string,
    kind: EnemyKind,
    biome: BiomeId,
    cx: number,
    cz: number,
    spread: number,
  ) => {
    const arch = ENEMY_ARCHETYPES[kind];
    let x = cx;
    let z = cz;
    const minClearance = arch.hitRadius + 1.0;
    if (spread > 0) {
      for (let attempt = 0; attempt < 36; attempt++) {
        const a = rng() * Math.PI * 2;
        const r = attempt < 18 ? 1.5 + rng() * spread : 1.0 + rng() * (spread + 3.0);
        const tx = cx + Math.cos(a) * r;
        const tz = cz + Math.sin(a) * r;
        // Keep ground enemies out of river, below-water dips, obstacles & central spawn meadow
        const distSpawn = Math.hypot(tx, tz - 10.5);
        const dryEnough = arch.hoverAlt > 0 || (!isInRiverWater(tx, tz) && groundHeightAt(tx, tz) > WATER_LEVEL + 0.22);
        const clearProps = biome === 'sky' || isClearOfObstacles(tx, tz, minClearance);
        if (dryEnough && clearProps && (biome !== 'greenhaven' || distSpawn > 16)) {
          x = tx;
          z = tz;
          break;
        }
      }
    }
    const baseY = biome === 'sky' ? SKY_ISLAND_HEIGHT + 0.65 : groundHeightAt(x, z);
    list.push({
      id,
      kind,
      biome,
      x,
      y: baseY + arch.hoverAlt,
      z,
      vx: 0,
      vz: 0,
      yaw: rng() * Math.PI * 2,
      homeX: x,
      homeZ: z,
      hp: arch.maxHp,
      maxHp: arch.maxHp,
      state: 'patrol',
      stateTimer: 1.0 + rng() * 2.0,
      windupDuration: arch.windupDuration,
      hitFlash: 0,
      phase: rng() * Math.PI * 2,
      attackTargetX: x,
      attackTargetZ: z,
      defeatedCount: 0,
    });
  };

  // Greenhaven outer meadow slimes (5) — dry meadows clear of river, cottages & safe spawn zone
  spawn('slime_0', 'slime', 'greenhaven', 26, 12, 2.5);
  spawn('slime_1', 'slime', 'greenhaven', -24, -22, 3.5);
  spawn('slime_2', 'slime', 'greenhaven', 28, -18, 3.5);
  spawn('slime_3', 'slime', 'greenhaven', -12, 30, 3.0);
  spawn('slime_4', 'slime', 'greenhaven', 8, -30, 3.0);

  // Crystal Mountains ice golems (4) + Boss Titan (1, clear open plateau away from mine mound & pond)
  spawn('ice_golem_0', 'ice_golem', 'mountains', -42, -32, 4.0);
  spawn('ice_golem_1', 'ice_golem', 'mountains', -58, -32, 4.0);
  spawn('ice_golem_2', 'ice_golem', 'mountains', -56, -62, 3.5);
  spawn('ice_golem_3', 'ice_golem', 'mountains', FROZEN_POND_CENTER.x - 10, FROZEN_POND_CENTER.z - 8, 3.0);
  spawn('boss_titan', 'boss_titan', 'mountains', -48, -54, 0);

  // Sunset Desert sand scorpions (4) — dry golden dunes south and east of the temple
  spawn('sand_scorpion_0', 'sand_scorpion', 'desert', DESERT_TEMPLE_CENTER.x + 1, DESERT_TEMPLE_CENTER.z + 16, 2.5);
  spawn('sand_scorpion_1', 'sand_scorpion', 'desert', DESERT_TEMPLE_CENTER.x + 12, DESERT_TEMPLE_CENTER.z + 16, 3.0);
  spawn('sand_scorpion_2', 'sand_scorpion', 'desert', DESERT_TEMPLE_CENTER.x + 18, DESERT_TEMPLE_CENTER.z + 26, 3.0);
  spawn('sand_scorpion_3', 'sand_scorpion', 'desert', DESERT_TEMPLE_CENTER.x + 12, DESERT_TEMPLE_CENTER.z + 6, 2.5);

  // Mystic Forest wisps (4)
  spawn('forest_wisp_0', 'forest_wisp', 'forest', -38, 42, 4.0);
  spawn('forest_wisp_1', 'forest_wisp', 'forest', -56, 46, 4.0);
  spawn('forest_wisp_2', 'forest_wisp', 'forest', -46, 62, 4.0);
  spawn('forest_wisp_3', 'forest_wisp', 'forest', -60, 58, 4.0);

  // Sky Islands Dragon King Boss (1)
  spawn('boss_dragon', 'boss_dragon', 'sky', SKY_ISLAND_CENTER.x + 3.5, SKY_ISLAND_CENTER.z - 3.5, 0);

  return list;
}

function normalizeDiff(target: number, current: number): number {
  let d = (target - current) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function stepEnemyAi(
  enemy: EnemyActorState,
  playerX: number,
  playerY: number,
  playerZ: number,
  dt: number,
  time: number,
): EnemyStrikeEvent | null {
  const arch = ENEMY_ARCHETYPES[enemy.kind];

  if (enemy.hitFlash > 0) {
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
  }

  // Smooth knockback decay
  if (enemy.state !== 'dead') {
    const kbDecay = Math.exp(-9 * dt);
    if (Math.abs(enemy.vx) > 0.05 || Math.abs(enemy.vz) > 0.05) {
      const nx = enemy.x + enemy.vx * dt;
      const nz = enemy.z + enemy.vz * dt;
      if (arch.hoverAlt > 0 || !isInRiverWater(nx, nz)) {
        enemy.x = nx;
        enemy.z = nz;
      }
      enemy.vx *= kbDecay;
      enemy.vz *= kbDecay;
    }
  }

  if (enemy.state === 'dead') {
    enemy.stateTimer -= dt;
    if (enemy.stateTimer <= 0) {
      enemy.state = 'patrol';
      enemy.hp = enemy.maxHp;
      enemy.x = enemy.homeX;
      enemy.z = enemy.homeZ;
      enemy.vx = 0;
      enemy.vz = 0;
      enemy.stateTimer = 1.5;
    }
    return null;
  }

  const dx = playerX - enemy.x;
  const dz = playerZ - enemy.z;
  const dy = Math.abs(playerY - enemy.y);
  const distToPlayer = Math.hypot(dx, dz);
  const distToHome = Math.hypot(enemy.x - enemy.homeX, enemy.z - enemy.homeZ);

  const canSeePlayer = distToPlayer <= arch.aggroRange && dy < 7.5 && distToHome < arch.aggroRange * 1.9;
  const isRanged = enemy.kind === 'forest_wisp' || enemy.kind === 'boss_dragon';

  let strike: EnemyStrikeEvent | null = null;

  if (enemy.state === 'patrol') {
    if (canSeePlayer) {
      enemy.state = 'chase';
      enemy.stateTimer = 0.25;
    } else {
      const orbitR = arch.isBoss ? 2.4 : 3.2;
      const ang = time * 0.45 + enemy.phase;
      const tx = enemy.homeX + Math.cos(ang) * orbitR;
      const tz = enemy.homeZ + Math.sin(ang) * orbitR;
      const px = tx - enemy.x;
      const pz = tz - enemy.z;
      const pd = Math.hypot(px, pz);
      if (pd > 0.25) {
        const step = Math.min(pd, arch.moveSpeed * 0.42 * dt);
        const nx = enemy.x + (px / pd) * step;
        const nz = enemy.z + (pz / pd) * step;
        if (arch.hoverAlt > 0 || (!isInRiverWater(nx, nz) && groundHeightAt(nx, nz) > WATER_LEVEL + 0.15)) {
          enemy.x = nx;
          enemy.z = nz;
        }
        enemy.yaw += normalizeDiff(Math.atan2(px, pz), enemy.yaw) * (1 - Math.exp(-5 * dt));
      }
    }
  } else if (enemy.state === 'chase') {
    if (distToPlayer > arch.aggroRange * 1.45 || distToHome > arch.aggroRange * 2.1 || dy > 10) {
      enemy.state = 'patrol';
    } else if (distToPlayer <= arch.attackRange) {
      enemy.state = 'windup';
      enemy.stateTimer = arch.windupDuration;
      enemy.windupDuration = arch.windupDuration;
      enemy.attackTargetX = playerX;
      enemy.attackTargetZ = playerZ;
      enemy.yaw = Math.atan2(dx, dz);
    } else if (distToPlayer > 0.1) {
      const step = Math.min(distToPlayer, arch.moveSpeed * dt);
      const nx = enemy.x + (dx / distToPlayer) * step;
      const nz = enemy.z + (dz / distToPlayer) * step;
      if (arch.hoverAlt > 0 || !isInRiverWater(nx, nz)) {
        enemy.x = nx;
        enemy.z = nz;
      }
      enemy.yaw += normalizeDiff(Math.atan2(dx, dz), enemy.yaw) * (1 - Math.exp(-8 * dt));
    }
  } else if (enemy.state === 'windup') {
    // Telegraphing attack — track slowly at start then lock so player can dodge!
    if (enemy.stateTimer > arch.windupDuration * 0.45 && distToPlayer > 0.1) {
      enemy.yaw += normalizeDiff(Math.atan2(dx, dz), enemy.yaw) * (1 - Math.exp(-6 * dt));
    }
    enemy.stateTimer -= dt;
    if (enemy.stateTimer <= 0) {
      strike = {
        enemy,
        damage: arch.attackDmg,
        isRanged,
        radius: isRanged ? 0 : arch.attackRange + (arch.isBoss ? 1.1 : 0.45),
      };
      enemy.state = 'recover';
      enemy.stateTimer = arch.recoverDuration;
    }
  } else if (enemy.state === 'recover') {
    enemy.stateTimer -= dt;
    if (enemy.stateTimer <= 0) {
      enemy.state = canSeePlayer ? 'chase' : 'patrol';
    }
  }

  enemy.phase += dt * (enemy.state === 'chase' ? 5.5 : 2.6);
  const baseY = enemy.biome === 'sky' ? SKY_ISLAND_HEIGHT + 0.65 : groundHeightAt(enemy.x, enemy.z);
  const bob = arch.hoverAlt > 0 ? Math.sin(time * 2.6 + enemy.phase * 0.3) * 0.35 : 0;
  enemy.y = baseY + arch.hoverAlt + bob;

  return strike;
}

export interface MeleeHitResult {
  enemy: EnemyActorState;
  damage: number;
  killed: boolean;
  xp: number;
  gold: number;
}

export function computeMeleeHits(
  playerX: number,
  playerY: number,
  playerZ: number,
  playerYaw: number,
  comboStep: number,
  level: number,
  enemies: EnemyActorState[],
  extraDmg = 0,
): MeleeHitResult[] {
  const base = WEAPON_INFOS.sword.damage + computeDamageBonus(level) + extraDmg;
  const mult = comboStep === 2 ? 1.72 : comboStep === 1 ? 1.22 : 1.0;
  const dmg = Math.round(base * mult);
  const range = WEAPON_INFOS.sword.range + (comboStep === 2 ? 0.65 : 0);
  const fx = Math.sin(playerYaw);
  const fz = Math.cos(playerYaw);
  const results: MeleeHitResult[] = [];

  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.state === 'dead') continue;
    const arch = ENEMY_ARCHETYPES[e.kind];
    const dx = e.x - playerX;
    const dz = e.z - playerZ;
    const dist = Math.hypot(dx, dz);
    if (dist > range + arch.hitRadius || Math.abs(e.y - playerY) > 4.2) continue;

    // Generous 145-degree front arc (or automatic hit if very close)
    const dot = dist > 0.01 ? (dx / dist) * fx + (dz / dist) * fz : 1;
    if (dot < -0.15 && dist > 1.8) continue;

    const hit = applyDamageToEnemy(e, dmg, dx, dz, comboStep === 2 ? 8.5 : 4.5);
    results.push(hit);
  }

  return results;
}

export function applyDamageToEnemy(
  enemy: EnemyActorState,
  damage: number,
  dirX: number,
  dirZ: number,
  knockback: number,
): MeleeHitResult {
  const arch = ENEMY_ARCHETYPES[enemy.kind];
  enemy.hp = Math.max(0, enemy.hp - damage);
  enemy.hitFlash = 0.2;
  const len = Math.hypot(dirX, dirZ) || 1;
  const kbResist = arch.isBoss ? 0.3 : 1.0;
  enemy.vx = (dirX / len) * knockback * kbResist;
  enemy.vz = (dirZ / len) * knockback * kbResist;

  if (enemy.state === 'patrol') {
    enemy.state = 'chase';
  }

  if (enemy.hp <= 0) {
    enemy.state = 'dead';
    enemy.stateTimer = arch.respawnTime;
    enemy.defeatedCount += 1;
    return {
      enemy,
      damage,
      killed: true,
      xp: arch.xpReward,
      gold: arch.goldReward,
    };
  }

  return { enemy, damage, killed: false, xp: 0, gold: 0 };
}

export interface RewardResult {
  level: number;
  xp: number;
  gold: number;
  leveledUp: boolean;
}

export function applyRewards(
  currentLevel: number,
  currentXp: number,
  currentGold: number,
  gainXp: number,
  gainGold: number,
): RewardResult {
  let level = currentLevel;
  let xp = currentXp + gainXp;
  const gold = currentGold + gainGold;
  let leveledUp = false;

  while (xp >= xpForLevel(level)) {
    xp -= xpForLevel(level);
    level += 1;
    leveledUp = true;
  }

  return { level, xp, gold, leveledUp };
}

export function stepProjectiles(
  projectiles: ProjectileState[],
  enemies: EnemyActorState[],
  playerX: number,
  playerY: number,
  playerZ: number,
  dt: number,
): { enemyHits: MeleeHitResult[]; playerHitDamage: number; hitX: number; hitY: number; hitZ: number } {
  const enemyHits: MeleeHitResult[] = [];
  let playerHitDamage = 0;
  let hitX = 0;
  let hitY = 0;
  let hitZ = 0;

  for (let i = 0; i < projectiles.length; i++) {
    const p = projectiles[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;

    if (p.fromPlayer) {
      let struck: EnemyActorState | null = null;
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j];
        if (e.state === 'dead') continue;
        const arch = ENEMY_ARCHETYPES[e.kind];
        const d = Math.hypot(p.x - e.x, p.z - e.z);
        const dy = Math.abs(p.y - (e.y + 0.9));
        if (d <= arch.hitRadius + p.radius && dy <= (arch.isBoss ? 2.6 : 1.7)) {
          struck = e;
          break;
        }
      }
      if (struck) {
        p.active = false;
        hitX = p.x;
        hitY = p.y;
        hitZ = p.z;
        if (p.splashRadius > 0) {
          for (let j = 0; j < enemies.length; j++) {
            const e = enemies[j];
            if (e.state === 'dead') continue;
            const d = Math.hypot(p.x - e.x, p.z - e.z);
            if (d <= p.splashRadius + ENEMY_ARCHETYPES[e.kind].hitRadius) {
              enemyHits.push(applyDamageToEnemy(e, p.damage, e.x - p.x, e.z - p.z, 5.2));
            }
          }
        } else {
          enemyHits.push(applyDamageToEnemy(struck, p.damage, p.vx, p.vz, 3.2));
        }
      }
    } else {
      const d = Math.hypot(p.x - playerX, p.z - playerZ);
      const dy = Math.abs(p.y - (playerY + 1.0));
      if (d <= 0.85 + p.radius && dy <= 1.5) {
        p.active = false;
        playerHitDamage = Math.max(playerHitDamage, p.damage);
        hitX = p.x;
        hitY = p.y;
        hitZ = p.z;
      }
    }
  }

  return { enemyHits, playerHitDamage, hitX, hitY, hitZ };
}
