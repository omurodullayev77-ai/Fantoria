import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BUILDING_DEFS,
  BUILDING_MAP,
  buildingToObstacle,
  canAffordBuilding,
  computeTownLevel,
  demolishBuildingAction,
  placeBuildingAction,
  validateBuildingPlacement,
  type PlacedBuilding,
} from './buildingMath.ts';
import { createDefaultMaterials } from './lifeMath.ts';
import { createDefaultSave, parseSaveData } from './saveManager.ts';
import { generateGreenhavenLayout } from './worldMath.ts';

test('BUILDING_DEFS defines 10 unique stylized structures across all categories', () => {
  assert.equal(BUILDING_DEFS.length, 10);
  const ids = new Set(BUILDING_DEFS.map((d) => d.id));
  assert.equal(ids.size, 10);
  assert.ok(canAffordBuilding(BUILDING_MAP.cottage, createDefaultMaterials(), 0));
  assert.ok(canAffordBuilding(BUILDING_MAP.lantern, createDefaultMaterials(), 0));
  assert.ok(!canAffordBuilding(BUILDING_MAP.palace, createDefaultMaterials(), 0));
});

test('validateBuildingPlacement rejects water, spawn overlap, and nearby building overlap', () => {
  const layout = generateGreenhavenLayout();
  const inRiver = validateBuildingPlacement('cottage', 11.0, 4.3, [], layout.obstacles, 0);
  assert.equal(inRiver.valid, false);

  const onSpawn = validateBuildingPlacement('cottage', 0, 10.5, [], layout.obstacles, 0);
  assert.equal(onSpawn.valid, false);

  // Pick a guaranteed open dry meadow spot south-east of spawn
  const existing: PlacedBuilding[] = [
    { uid: 'b_1', type: 'lantern', x: 7.5, y: 0.4, z: 16.5, rotY: 0 },
  ];
  const overlap = validateBuildingPlacement('lantern', 8.0, 16.8, existing, layout.obstacles, 0);
  assert.equal(overlap.valid, false);

  const valid = validateBuildingPlacement('lantern', 12.5, 19.5, existing, layout.obstacles, 0);
  assert.equal(valid.valid, true);
});

test('placeBuildingAction deducts cost, scales Town level & HP bonus, and demolishBuildingAction refunds cleanly', () => {
  const layout = generateGreenhavenLayout();
  const mats = createDefaultMaterials();
  const buildings: PlacedBuilding[] = [];

  const placed = placeBuildingAction('cottage', 12.5, 19.5, Math.PI * 0.25, mats, 25, buildings, 1, layout.obstacles, 0);
  assert.equal(placed.ok, true);
  assert.equal(mats.wood, 0);
  assert.equal(buildings.length, 1);
  assert.equal(placed.nextUid, 2);

  const obs = buildingToObstacle(placed.building!);
  assert.equal(obs.id, 'bld_b_1');

  // Enough XP from cottage (22) + palace (90) => 112 XP => Town Lv.3 (+20 HP)
  const lv1 = computeTownLevel(buildings);
  assert.equal(lv1.level, 1);
  assert.equal(lv1.xp, 22);

  const mockPalace: PlacedBuilding = { uid: 'b_2', type: 'palace', x: -12, y: 0.5, z: 22, rotY: 0 };
  const lv3 = computeTownLevel([...buildings, mockPalace]);
  assert.equal(lv3.level, 3);
  assert.equal(lv3.hpBonus, 20);

  const demo = demolishBuildingAction('b_1', mats, placed.gold, buildings);
  assert.equal(demo.ok, true);
  assert.equal(buildings.length, 0);
  assert.equal(mats.wood, 2);
});

test('saveManager persists Stage 7 buildings and defaults cleanly for legacy saves', () => {
  const save = createDefaultSave();
  save.buildings = [
    { uid: 'b_1', type: 'cottage', x: 12.5, y: 0.4, z: 19.5, rotY: 0.785 },
  ];
  save.nextBuildingUid = 2;

  const parsed = parseSaveData(JSON.stringify(save));
  assert.ok(parsed);
  assert.equal(parsed.buildings.length, 1);
  assert.equal(parsed.buildings[0].type, 'cottage');
  assert.equal(parsed.nextBuildingUid, 2);

  // Legacy save without Stage 7 fields
  const legacyObj = JSON.parse(JSON.stringify(save));
  delete legacyObj.buildings;
  delete legacyObj.nextBuildingUid;
  const legacyParsed = parseSaveData(JSON.stringify(legacyObj));
  assert.ok(legacyParsed);
  assert.deepEqual(legacyParsed.buildings, []);
  assert.equal(legacyParsed.nextBuildingUid, 1);
});
