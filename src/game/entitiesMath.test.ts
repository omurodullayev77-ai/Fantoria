import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createInitialCreatures,
  createInitialNpcs,
  NPC_DEFINITIONS,
  stepCreatureAi,
  stepNpcAi,
} from './entitiesMath.ts';
import { createDefaultSave, parseSaveData } from './saveManager.ts';
import { isInRiverWater } from './worldMath.ts';

test('createInitialCreatures spawns 32 actors across 10 unique species and all 5 biomes', () => {
  const creatures = createInitialCreatures();
  assert.equal(creatures.length, 32);

  const speciesSet = new Set(creatures.map((c) => c.species));
  assert.equal(speciesSet.size, 10);

  const biomeSet = new Set(creatures.map((c) => c.biome));
  assert.deepEqual(
    Array.from(biomeSet).sort(),
    ['desert', 'forest', 'greenhaven', 'mountains', 'sky'],
  );

  for (const c of creatures) {
    if (!c.isFlying) {
      assert.equal(isInRiverWater(c.x, c.z), false, `${c.id} spawned in river`);
    }
  }
});

test('stepCreatureAi makes skittish rabbit flee when player sprints close and keeps flying creatures aloft', () => {
  const creatures = createInitialCreatures();
  const rabbit = creatures.find((c) => c.species === 'rabbit');
  assert.ok(rabbit);
  const startX = rabbit.x;
  const startZ = rabbit.z;

  // Player sprints right next to rabbit
  stepCreatureAi(rabbit, startX + 0.5, startZ + 0.5, true, 0.25, 1.0);
  assert.equal(rabbit.state, 'flee');
  assert.ok(Math.hypot(rabbit.x - startX, rabbit.z - startZ) > 0.05);

  const dragon = creatures.find((c) => c.species === 'mini_dragon');
  assert.ok(dragon);
  const prevX = dragon.x;
  const prevZ = dragon.z;
  stepCreatureAi(dragon, 0, 0, false, 0.25, 2.0);
  assert.ok(Math.hypot(dragon.x - prevX, dragon.z - prevZ) > 0.01);
  assert.ok(dragon.y > 4);
});

test('stepCreatureAi keeps wandering ground creature within reasonable home radius', () => {
  const creatures = createInitialCreatures();
  const sheep = creatures.find((c) => c.species === 'sheep');
  assert.ok(sheep);

  for (let i = 0; i < 60; i++) {
    stepCreatureAi(sheep, 100, 100, false, 0.1, i * 0.1);
  }
  const distFromHome = Math.hypot(sheep.x - sheep.homeX, sheep.z - sheep.homeZ);
  assert.ok(distFromHome <= sheep.homeRadius + 0.5);
});

test('stepNpcAi walks between waypoints and turns toward nearby player when talking', () => {
  const npcs = createInitialNpcs(new Set(['elder_eldor']));
  assert.equal(npcs.length, NPC_DEFINITIONS.length);
  assert.equal(npcs.length, 6);

  const elder = npcs.find((n) => n.def.id === 'elder_eldor');
  assert.ok(elder);
  assert.equal(elder.met, true);

  // Move far from player and drain waitTimer so NPC patrols toward next waypoint
  elder.waitTimer = 0;
  elder.waypointIdx = 1;
  const startX = elder.x;
  for (let i = 0; i < 10; i++) {
    stepNpcAi(elder, -80, -80, 0.1);
  }
  assert.ok(Math.abs(elder.x - startX) > 0.2);

  // When talking, NPC stops patrolling and turns to face player
  elder.talking = true;
  const talkX = elder.x;
  const talkZ = elder.z;
  for (let i = 0; i < 20; i++) {
    stepNpcAi(elder, talkX + 5, talkZ, 0.1);
  }
  assert.equal(elder.x, talkX);
  assert.equal(elder.z, talkZ);
  assert.ok(Math.abs(elder.yaw - Math.PI / 2) < 0.2);
});

test('saveManager round-trips metNpcs and defaults missing metNpcs to empty array for legacy saves', () => {
  const def = createDefaultSave();
  assert.deepEqual(def.metNpcs, []);

  const saved = { ...def, metNpcs: ['elder_eldor', 'smith_temir'] };
  const parsed = parseSaveData(JSON.stringify(saved));
  assert.ok(parsed);
  assert.deepEqual(parsed.metNpcs, ['elder_eldor', 'smith_temir']);

  const legacyObj: Record<string, unknown> = { ...def };
  delete legacyObj.metNpcs;
  const parsedLegacy = parseSaveData(JSON.stringify(legacyObj));
  assert.ok(parsedLegacy);
  assert.deepEqual(parsedLegacy.metNpcs, []);
});
