import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialPlayerState,
  PLAYER_RADIUS,
  stepPlayerSimulation,
} from './playerPhysics';
import { createDefaultSave, loadSave, parseSaveData, writeSave, type StorageLike } from './saveManager';
import { SPAWN_POINT, WORLD_PLAY_RADIUS } from './worldMath';

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

test('player moves forward relative to camera yaw and drains energy when sprinting', () => {
  const player = createInitialPlayerState(SPAWN_POINT.x, SPAWN_POINT.z, Math.PI);
  const startZ = player.z;
  const startEnergy = player.energy;

  for (let i = 0; i < 20; i++) {
    stepPlayerSimulation(
      player,
      {
        moveX: 0,
        moveZ: 1,
        camYaw: 0, // camera looks toward -Z
        sprintHeld: true,
        jumpPressed: false,
        jumpHeld: false,
      },
      [],
      0.03,
    );
  }

  assert.ok(player.z < startZ - 2.0, `Expected forward movement toward -Z, got ${player.z} from ${startZ}`);
  assert.ok(player.energy < startEnergy, 'Expected sprint to drain energy');
  assert.equal(player.isSprinting, true);
});

test('jump triggers with coyote time and lands cleanly back on terrain', () => {
  const player = createInitialPlayerState(0, 10, Math.PI);
  const groundY = player.y;

  // Simulate stepping off slightly with coyote time still valid
  player.isGrounded = false;
  player.coyoteTimer = 0.08;

  const ev = stepPlayerSimulation(
    player,
    { moveX: 0, moveZ: 0, camYaw: 0, sprintHeld: false, jumpPressed: true, jumpHeld: true },
    [],
    0.016,
  );
  assert.equal(ev.jumped, true);
  assert.ok(player.y > groundY);

  let landed = false;
  for (let i = 0; i < 90; i++) {
    const stepEv = stepPlayerSimulation(
      player,
      { moveX: 0, moveZ: 0, camYaw: 0, sprintHeld: false, jumpPressed: false, jumpHeld: false },
      [],
      0.02,
    );
    if (stepEv.landed) landed = true;
  }

  assert.equal(landed, true);
  assert.equal(player.isGrounded, true);
  assert.ok(Math.abs(player.y - groundY) < 0.05);
});

test('player collides cleanly with solid obstacles and outer valley boundary', () => {
  const player = createInitialPlayerState(0, 10, 0);
  const obstacle = { id: 'test_pillar', x: 0, z: 9.4, radius: 1.0, height: 4, kind: 'pillar' as const };
  stepPlayerSimulation(
    player,
    { moveX: 0, moveZ: 0, camYaw: 0, sprintHeld: false, jumpPressed: false, jumpHeld: false },
    [obstacle],
    0.016,
  );
  const dist = Math.hypot(player.x - obstacle.x, player.z - obstacle.z);
  assert.ok(dist >= obstacle.radius + PLAYER_RADIUS - 0.01);

  // Push past outer boundary
  player.x = WORLD_PLAY_RADIUS + 20;
  player.z = 0;
  stepPlayerSimulation(
    player,
    { moveX: 0, moveZ: 0, camYaw: 0, sprintHeld: false, jumpPressed: false, jumpHeld: false },
    [],
    0.016,
  );
  assert.ok(Math.hypot(player.x, player.z) <= WORLD_PLAY_RADIUS);
});

test('saveManager round-trips valid data and rejects corrupted saves', () => {
  const store = new MemoryStorage();
  const data = createDefaultSave();
  data.appearance.gender = 'female';
  data.appearance.hairStyle = 2;
  data.discoveredCrystals = ['shrine_heart'];
  data.playerPos = { x: 4, y: 1, z: -8 };

  assert.equal(writeSave(data, store), true);
  const loaded = loadSave(store);
  assert.ok(loaded);
  assert.equal(loaded.appearance.gender, 'female');
  assert.equal(loaded.appearance.hairStyle, 2);
  assert.deepEqual(loaded.discoveredCrystals, ['shrine_heart']);
  assert.equal(loaded.playerPos.x, 4);

  assert.equal(parseSaveData('{bad json'), null);
  assert.equal(parseSaveData(JSON.stringify({ version: 99 })), null);
});
