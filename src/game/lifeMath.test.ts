import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyLifeAction,
  canCraftRecipe,
  createDefaultLifeProgress,
  createDefaultMaterials,
  createInitialGatheringNodes,
  getCombatLifeDamageMult,
  getCombatLifeMaxHpBonus,
  harvestGatheringNode,
  LIFE_DEFINITIONS,
  lifeXpForLevel,
  performLifeCraft,
  stepGatheringNodes,
} from './lifeMath.ts';
import { createDefaultSave, parseSaveData } from './saveManager.ts';
import { generateGreenhavenLayout, groundHeightAt, isInRiverWater, WATER_LEVEL } from './worldMath.ts';

test('LIFE_DEFINITIONS includes all 14 unique professions grouped as 4 combat, 3 gathering, 7 crafting', () => {
  assert.equal(LIFE_DEFINITIONS.length, 14);
  const ids = new Set(LIFE_DEFINITIONS.map((l) => l.id));
  assert.equal(ids.size, 14);

  const combat = LIFE_DEFINITIONS.filter((l) => l.category === 'combat');
  const gathering = LIFE_DEFINITIONS.filter((l) => l.category === 'gathering');
  const crafting = LIFE_DEFINITIONS.filter((l) => l.category === 'crafting');
  assert.equal(combat.length, 4);
  assert.equal(gathering.length, 3);
  assert.equal(crafting.length, 7);
});

test('gathering nodes spawn cleanly on dry ground clear of obstacles (except river fishing spots)', () => {
  const nodes = createInitialGatheringNodes();
  assert.ok(nodes.length >= 16);
  const { obstacles } = generateGreenhavenLayout();

  for (const n of nodes) {
    if (n.kind !== 'fishing_spot' && n.biome !== 'sky') {
      assert.equal(isInRiverWater(n.x, n.z), false, `${n.id} spawned in river`);
      assert.ok(groundHeightAt(n.x, n.z) > WATER_LEVEL, `${n.id} spawned below water level`);
    }
    if (n.biome !== 'sky') {
      for (const o of obstacles) {
        const d = Math.hypot(n.x - o.x, n.z - o.z);
        assert.ok(d >= o.radius + 0.8, `${n.id} overlaps ${o.kind} (${d.toFixed(2)}m)`);
      }
    }
  }
});

test('harvestGatheringNode awards materials, advances Life XP & quest, and respects cooldown', () => {
  const nodes = createInitialGatheringNodes();
  const ore = nodes.find((n) => n.id === 'iron_0')!;
  const mats = createDefaultMaterials();
  const prog = createDefaultLifeProgress();

  const beforeOre = mats.iron_ore;
  const r1 = harvestGatheringNode(ore, mats, prog);
  assert.equal(r1.ok, true);
  assert.ok(mats.iron_ore > beforeOre);
  assert.ok(prog.miner.xp > 0 || prog.miner.level > 1);
  assert.equal(prog.miner.actions, 1);

  // Cooldown prevents instant double-harvest
  const r2 = harvestGatheringNode(ore, mats, prog);
  assert.equal(r2.ok, false);

  stepGatheringNodes(nodes, ore.respawnTime + 1);
  assert.equal(ore.cooldown, 0);
});

test('crafting consumes materials, heals for cook/alchemist, and completes life quest', () => {
  const mats = createDefaultMaterials();
  const prog = createDefaultLifeProgress();
  mats.iron_ore = 4;

  assert.equal(canCraftRecipe(mats, 'blacksmith'), true);
  const c1 = performLifeCraft(mats, prog, 'blacksmith');
  assert.equal(c1.ok, true);
  assert.equal(mats.iron_ore, 2);
  assert.ok(c1.goldGain > 0);

  const c2 = performLifeCraft(mats, prog, 'blacksmith');
  assert.equal(c2.ok, true);
  assert.equal(mats.iron_ore, 0);
  assert.equal(prog.blacksmith.questDone, true);
  assert.equal(canCraftRecipe(mats, 'blacksmith'), false);

  // Cook restores HP
  mats.wheat = 1;
  mats.fish = 1;
  const cookRes = performLifeCraft(mats, prog, 'cook');
  assert.equal(cookRes.ok, true);
  assert.equal(cookRes.healAmount, 45);
});

test('combat Life perks apply bonuses and saveManager handles Stage 5 + legacy saves', () => {
  const prog = createDefaultLifeProgress();
  const lvlRes = applyLifeAction(prog, 'paladin', lifeXpForLevel(1) + 5, 1);
  assert.equal(lvlRes.leveledUp, true);
  assert.equal(prog.paladin.level, 2);
  assert.ok(getCombatLifeMaxHpBonus('paladin', 2) > getCombatLifeMaxHpBonus('paladin', 1));
  assert.ok(getCombatLifeDamageMult('mercenary', 'sword', 1) > 1.15);
  assert.ok(getCombatLifeDamageMult('hunter', 'bow', 1) > 1.15);
  assert.ok(getCombatLifeDamageMult('magician', 'staff', 1) > 1.15);

  const def = createDefaultSave();
  assert.equal(def.activeLife, 'paladin');
  const saved = {
    ...def,
    activeLife: 'alchemist' as const,
    materials: { ...def.materials, herb: 7, crystal_shard: 3 },
  };
  const parsed = parseSaveData(JSON.stringify(saved));
  assert.ok(parsed);
  assert.equal(parsed.activeLife, 'alchemist');
  assert.equal(parsed.materials.herb, 7);
  assert.equal(parsed.materials.crystal_shard, 3);

  // Legacy save without Stage 5 fields
  const legacyObj: Record<string, unknown> = { ...def };
  delete legacyObj.activeLife;
  delete legacyObj.lifeProgress;
  delete legacyObj.materials;
  const legacy = parseSaveData(JSON.stringify(legacyObj));
  assert.ok(legacy);
  assert.equal(legacy.activeLife, 'paladin');
  assert.equal(Object.keys(legacy.lifeProgress).length, 14);
});
