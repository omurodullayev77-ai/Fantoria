import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyRewards,
  computeMeleeHits,
  createInitialEnemies,
  ENEMY_ARCHETYPES,
  stepEnemyAi,
  stepProjectiles,
  xpForLevel,
  type ProjectileState,
} from './combatMath.ts';
import { createDefaultSave, parseSaveData } from './saveManager.ts';
import { generateGreenhavenLayout, groundHeightAt, isInRiverWater, MINE_CENTER, WATER_LEVEL } from './worldMath.ts';

test('createInitialEnemies spawns 19 enemies including 2 bosses safely away from spawn and river', () => {
  const enemies = createInitialEnemies();
  assert.equal(enemies.length, 19);

  const bosses = enemies.filter((e) => ENEMY_ARCHETYPES[e.kind].isBoss);
  assert.equal(bosses.length, 2);

  const { obstacles } = generateGreenhavenLayout();
  for (const e of enemies) {
    if (e.biome === 'greenhaven') {
      const distSpawn = Math.hypot(e.x, e.z - 10.5);
      assert.ok(distSpawn > 14, `${e.id} too close to Greenhaven spawn (${distSpawn.toFixed(1)}m)`);
    }
    if (ENEMY_ARCHETYPES[e.kind].hoverAlt === 0) {
      assert.equal(isInRiverWater(e.x, e.z), false, `${e.id} spawned in river`);
      assert.ok(groundHeightAt(e.x, e.z) > WATER_LEVEL, `${e.id} spawned below water level`);
    }
    if (e.biome !== 'sky') {
      const hitR = ENEMY_ARCHETYPES[e.kind].hitRadius;
      for (const o of obstacles) {
        const d = Math.hypot(e.x - o.x, e.z - o.z);
        assert.ok(d >= o.radius + hitR * 0.5, `${e.id} overlaps ${o.kind} (${d.toFixed(2)}m)`);
      }
    }
    if (e.id === 'boss_titan') {
      assert.ok(Math.hypot(e.x - MINE_CENTER.x, e.z - MINE_CENTER.z) > 12, 'boss_titan too close to mine boulder');
    }
  }
});

test('computeMeleeHits damages enemies in front arc and applies finisher knockback', () => {
  const enemies = createInitialEnemies();
  const slime = enemies.find((e) => e.kind === 'slime');
  assert.ok(slime);
  slime.x = 0;
  slime.z = 2.0;
  slime.y = 0;

  // Player at (0, 0, 0) facing +Z (yaw = 0)
  const hits0 = computeMeleeHits(0, 0, 0, 0, 0, 1, [slime]);
  assert.equal(hits0.length, 1);
  assert.ok(hits0[0].damage > 0);
  assert.ok(slime.hp < slime.maxHp);

  // Finisher kills weakened slime and rewards XP + gold
  slime.hp = 10;
  const hits2 = computeMeleeHits(0, 0, 0, 0, 2, 1, [slime]);
  assert.equal(hits2[0].killed, true);
  assert.equal(slime.state, 'dead');
  assert.ok(hits2[0].xp > 0);
  assert.ok(hits2[0].gold > 0);
});

test('stepEnemyAi transitions patrol -> chase -> windup -> strike event -> recover', () => {
  const enemies = createInitialEnemies();
  const golem = enemies.find((e) => e.kind === 'ice_golem');
  assert.ok(golem);

  // Move player within attack range
  stepEnemyAi(golem, golem.x + 1.8, golem.y, golem.z, 0.1, 0);
  assert.equal(golem.state, 'chase');

  stepEnemyAi(golem, golem.x + 1.8, golem.y, golem.z, 0.1, 0.1);
  assert.equal(golem.state, 'windup');

  let strikeFired = false;
  for (let i = 0; i < 15; i++) {
    const res = stepEnemyAi(golem, golem.x + 1.8, golem.y, golem.z, 0.08, 0.2 + i * 0.08);
    if (res) {
      strikeFired = true;
      break;
    }
  }
  assert.equal(strikeFired, true);
  assert.equal(golem.state, 'recover');
});

test('stepProjectiles hits enemy with AoE magic orb and damages player with enemy orb', () => {
  const enemies = createInitialEnemies();
  const slime = enemies.find((e) => e.kind === 'slime');
  assert.ok(slime);
  slime.x = 5;
  slime.y = 0;
  slime.z = 0;

  const pool: ProjectileState[] = [
    {
      active: true,
      fromPlayer: true,
      kind: 'magic',
      x: 4.5,
      y: 0.9,
      z: 0,
      vx: 15,
      vy: 0,
      vz: 0,
      damage: 25,
      radius: 0.5,
      splashRadius: 2.5,
      life: 1,
      color: '#C78BFF',
    },
    {
      active: true,
      fromPlayer: false,
      kind: 'enemy_orb',
      x: 0.2,
      y: 1.0,
      z: 0,
      vx: -10,
      vy: 0,
      vz: 0,
      damage: 12,
      radius: 0.45,
      splashRadius: 0,
      life: 1,
      color: '#FF4B5C',
    },
  ];

  const res = stepProjectiles(pool, [slime], 0, 0, 0, 0.05);
  assert.equal(res.enemyHits.length, 1);
  assert.equal(res.playerHitDamage, 12);
});

test('applyRewards handles multiple level ups and saveManager persists combat fields with legacy fallback', () => {
  const r1 = applyRewards(1, 0, 10, xpForLevel(1) + 15, 20);
  assert.equal(r1.level, 2);
  assert.equal(r1.xp, 15);
  assert.equal(r1.gold, 30);
  assert.equal(r1.leveledUp, true);

  const def = createDefaultSave();
  assert.equal(def.level, 1);
  assert.equal(def.weapon, 'sword');

  const saved = { ...def, level: 3, xp: 40, gold: 120, weapon: 'staff' as const, defeatedBosses: ['boss_titan'] };
  const parsed = parseSaveData(JSON.stringify(saved));
  assert.ok(parsed);
  assert.equal(parsed.level, 3);
  assert.equal(parsed.gold, 120);
  assert.equal(parsed.weapon, 'staff');
  assert.deepEqual(parsed.defeatedBosses, ['boss_titan']);

  // Legacy save without combat fields
  const legacyObj: Record<string, unknown> = { ...def };
  delete legacyObj.level;
  delete legacyObj.xp;
  delete legacyObj.gold;
  delete legacyObj.weapon;
  delete legacyObj.defeatedBosses;
  const legacy = parseSaveData(JSON.stringify(legacyObj));
  assert.ok(legacy);
  assert.equal(legacy.level, 1);
  assert.equal(legacy.gold, 0);
  assert.equal(legacy.weapon, 'sword');
  assert.deepEqual(legacy.defeatedBosses, []);
});
