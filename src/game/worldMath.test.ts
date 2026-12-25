import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BRIDGE_CENTER_X,
  BRIDGE_CENTER_Z,
  bridgeHeightAt,
  CRYSTAL_BEACONS,
  DESERT_TEMPLE_CENTER,
  FROZEN_POND_CENTER,
  generateGreenhavenLayout,
  getBiomeIdAt,
  getZoneNameAt,
  groundHeightAt,
  isInRiverWater,
  rawTerrainHeightAt,
  riverCenterZ,
  SHRINE_CENTER,
  SKY_BRIDGE_END,
  SKY_BRIDGE_START,
  skyBridgeHeightAt,
  SKY_ISLAND_CENTER,
  SKY_ISLAND_HEIGHT,
  skyIslandHeightAt,
  SPAWN_POINT,
  surfaceTypeAt,
  WATER_LEVEL,
} from './worldMath';

test('bridge raises player cleanly above river water level', () => {
  const deckY = bridgeHeightAt(BRIDGE_CENTER_X, BRIDGE_CENTER_Z);
  assert.ok(deckY !== null);
  assert.ok(deckY > WATER_LEVEL + 1.5);
  assert.equal(isInRiverWater(BRIDGE_CENTER_X, BRIDGE_CENTER_Z), false);
  assert.equal(surfaceTypeAt(BRIDGE_CENTER_X, BRIDGE_CENTER_Z, deckY), 'wood');
});

test('river bed lies below water level away from the bridge', () => {
  const rx = 18;
  const rz = riverCenterZ(rx);
  assert.ok(rawTerrainHeightAt(rx, rz) < WATER_LEVEL);
  assert.equal(isInRiverWater(rx, rz), true);
  assert.equal(surfaceTypeAt(rx, rz, WATER_LEVEL), 'water');
});

test('all 5 Open World biomes map accurately and have unique props', () => {
  assert.equal(getBiomeIdAt(0, 10), 'greenhaven');
  assert.equal(getBiomeIdAt(-54, -44), 'mountains');
  assert.equal(getBiomeIdAt(60, 14), 'desert');
  assert.equal(getBiomeIdAt(-48, 50), 'forest');
  assert.equal(getBiomeIdAt(SKY_ISLAND_CENTER.x, SKY_ISLAND_CENTER.z, SKY_ISLAND_HEIGHT + 0.5), 'sky');

  const layout = generateGreenhavenLayout();
  assert.ok(layout.cacti.length >= 20, 'Expected desert cacti');
  assert.ok(layout.mushrooms.length >= 20, 'Expected mystic mushrooms');
  assert.ok(layout.skyTrees.length >= 5, 'Expected sky island trees');
  assert.equal(CRYSTAL_BEACONS.length, 10);
});

test('Magic Sky Bridge ramps smoothly from valley up to floating Sky Island', () => {
  const hStart = skyBridgeHeightAt(SKY_BRIDGE_START.x, SKY_BRIDGE_START.z);
  const hMid = skyBridgeHeightAt(
    (SKY_BRIDGE_START.x + SKY_BRIDGE_END.x) / 2,
    (SKY_BRIDGE_START.z + SKY_BRIDGE_END.z) / 2,
  );
  const hEnd = skyBridgeHeightAt(SKY_BRIDGE_END.x, SKY_BRIDGE_END.z);
  assert.ok(hStart !== null && hMid !== null && hEnd !== null);
  assert.ok(hMid > hStart && hEnd > hMid, 'Expected ascending ramp');

  const islandY = skyIslandHeightAt(SKY_ISLAND_CENTER.x, SKY_ISLAND_CENTER.z);
  assert.ok(islandY !== null && islandY >= SKY_ISLAND_HEIGHT);
  assert.equal(surfaceTypeAt(SKY_BRIDGE_START.x, SKY_BRIDGE_START.z, hStart), 'magic');
});

test('outer mountain rim elevates higher than spawn meadow and landmarks stay unobstructed', () => {
  const spawnY = groundHeightAt(SPAWN_POINT.x, SPAWN_POINT.z);
  const rimY = groundHeightAt(132, 0);
  assert.ok(rimY > spawnY + 20);

  const layout = generateGreenhavenLayout();
  for (const o of layout.obstacles) {
    assert.ok(Math.hypot(o.x - SPAWN_POINT.x, o.z - SPAWN_POINT.z) > o.radius + 2.5);
    assert.equal(Math.abs(o.x - BRIDGE_CENTER_X) < 3.0 && Math.abs(o.z - BRIDGE_CENTER_Z) < 8.0, false);
  }
});

test('zone names match key landmarks across all 5 biomes', () => {
  assert.equal(getZoneNameAt(SHRINE_CENTER.x, SHRINE_CENTER.z), 'Kristall Ziyoratgohi');
  assert.equal(getZoneNameAt(BRIDGE_CENTER_X, BRIDGE_CENTER_Z), 'Yog‘och Ko‘prik');
  assert.equal(getZoneNameAt(FROZEN_POND_CENTER.x, FROZEN_POND_CENTER.z), 'Muzli Ko‘l');
  assert.equal(getZoneNameAt(DESERT_TEMPLE_CENTER.x, DESERT_TEMPLE_CENTER.z), 'Quyosh Ibodatxonasi');
  assert.equal(getZoneNameAt(SKY_ISLAND_CENTER.x, SKY_ISLAND_CENTER.z, SKY_ISLAND_HEIGHT + 0.5), 'Osmon Oroli');
  assert.equal(isInRiverWater(-38, 42), false);
  assert.equal(getZoneNameAt(-38, 42), 'Sehrli O‘rmon');
});
