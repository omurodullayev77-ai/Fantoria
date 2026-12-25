import {
  BRIDGE_CENTER_X,
  BRIDGE_CENTER_Z,
  BRIDGE_HALF_LENGTH,
  BRIDGE_HALF_WIDTH,
  groundHeightAt,
  isInRiverWater,
  isOnBridge,
  surfaceTypeAt,
  WORLD_PLAY_RADIUS,
  type WorldObstacle,
} from './worldMath';
import type { SurfaceType } from './types';

export interface PlayerSimState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  energy: number;
  maxEnergy: number;
  hp: number;
  maxHp: number;
  isGrounded: boolean;
  isSprinting: boolean;
  isInWater: boolean;
  surface: SurfaceType;
  coyoteTimer: number;
  jumpBufferTimer: number;
  stepDistance: number;
  squashY: number;
  squashVel: number;
  exhausted: boolean;
  walkPhase: number;
}

export interface PlayerStepInput {
  moveX: number; // -1..1 camera right
  moveZ: number; // -1..1 camera forward (positive = forward)
  camYaw: number;
  sprintHeld: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
}

export interface PlayerStepEvents {
  jumped: boolean;
  landed: boolean;
  landImpact: number;
  footstep: boolean;
  footstepSurface: SurfaceType;
}

export const PLAYER_RADIUS = 0.45;
export const WALK_SPEED = 5.8;
export const SPRINT_SPEED = 10.2;
export const WATER_SPEED_MULT = 0.68;
export const GRAVITY = 24.5;
export const JUMP_VELOCITY = 9.6;
export const COYOTE_TIME = 0.12;
export const JUMP_BUFFER_TIME = 0.13;
export const ENERGY_DRAIN_PER_SEC = 22;
export const ENERGY_REGEN_PER_SEC = 18;
export const ENERGY_REGEN_IDLE_PER_SEC = 26;

export function createInitialPlayerState(x: number, z: number, yaw = Math.PI): PlayerSimState {
  const y = groundHeightAt(x, z);
  return {
    x,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw,
    energy: 100,
    maxEnergy: 100,
    hp: 100,
    maxHp: 100,
    isGrounded: true,
    isSprinting: false,
    isInWater: isInRiverWater(x, z),
    surface: surfaceTypeAt(x, z, y),
    coyoteTimer: COYOTE_TIME,
    jumpBufferTimer: 0,
    stepDistance: 0,
    squashY: 1,
    squashVel: 0,
    exhausted: false,
    walkPhase: 0,
  };
}

export function normalizeAngleDiff(target: number, current: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function stepPlayerSimulation(
  state: PlayerSimState,
  input: PlayerStepInput,
  obstacles: readonly WorldObstacle[],
  rawDt: number,
): PlayerStepEvents {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  const events: PlayerStepEvents = {
    jumped: false,
    landed: false,
    landImpact: 0,
    footstep: false,
    footstepSurface: state.surface,
  };

  if (dt <= 0) return events;

  // Input magnitude clamped so diagonal keys aren't faster
  let ix = input.moveX;
  let iz = input.moveZ;
  const inputMag = Math.hypot(ix, iz);
  if (inputMag > 1) {
    ix /= inputMag;
    iz /= inputMag;
  }
  const hasMoveInput = inputMag > 0.08;

  // Convert camera-relative input into world XZ vector
  // Camera looks from behind player along (-sin(camYaw), -cos(camYaw))
  const fwdX = -Math.sin(input.camYaw);
  const fwdZ = -Math.cos(input.camYaw);
  const rightX = Math.cos(input.camYaw);
  const rightZ = -Math.sin(input.camYaw);

  const wishX = fwdX * iz + rightX * ix;
  const wishZ = fwdZ * iz + rightZ * ix;

  // Sprint stamina management
  if (state.energy <= 1) {
    state.exhausted = true;
  } else if (state.exhausted && state.energy >= 24) {
    state.exhausted = false;
  }

  const wantsSprint = input.sprintHeld && hasMoveInput && !state.exhausted && !state.isInWater;
  state.isSprinting = wantsSprint;

  if (wantsSprint) {
    state.energy = Math.max(0, state.energy - ENERGY_DRAIN_PER_SEC * dt);
  } else {
    const regen = hasMoveInput ? ENERGY_REGEN_PER_SEC : ENERGY_REGEN_IDLE_PER_SEC;
    state.energy = Math.min(state.maxEnergy, state.energy + regen * dt);
  }

  const speedMult = state.isInWater ? WATER_SPEED_MULT : 1;
  const targetSpeed = (wantsSprint ? SPRINT_SPEED : WALK_SPEED) * Math.min(1, inputMag) * speedMult;
  const targetVx = hasMoveInput ? wishX * targetSpeed : 0;
  const targetVz = hasMoveInput ? wishZ * targetSpeed : 0;

  // Exponential acceleration / deceleration damping (snappier on ground, softer in air)
  const accelLambda = state.isGrounded ? (hasMoveInput ? 14 : 16) : hasMoveInput ? 5.5 : 2.2;
  const blend = 1 - Math.exp(-accelLambda * dt);
  state.vx += (targetVx - state.vx) * blend;
  state.vz += (targetVz - state.vz) * blend;

  // Smoothly face movement direction
  if (hasMoveInput) {
    const targetYaw = Math.atan2(wishX, wishZ);
    const diff = normalizeAngleDiff(targetYaw, state.yaw);
    const turnBlend = 1 - Math.exp(-14 * dt);
    state.yaw += diff * turnBlend;
  }

  // Coyote time & jump buffering
  if (state.isGrounded) {
    state.coyoteTimer = COYOTE_TIME;
  } else {
    state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
  }

  if (input.jumpPressed) {
    state.jumpBufferTimer = JUMP_BUFFER_TIME;
  } else {
    state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);
  }

  if (state.jumpBufferTimer > 0 && state.coyoteTimer > 0) {
    state.vy = state.isInWater ? JUMP_VELOCITY * 0.85 : JUMP_VELOCITY;
    state.isGrounded = false;
    state.coyoteTimer = 0;
    state.jumpBufferTimer = 0;
    state.squashY = 1.18;
    state.squashVel = 0;
    events.jumped = true;
  }

  // Variable jump height cut when releasing jump early while ascending
  if (!input.jumpHeld && state.vy > 3.2) {
    state.vy *= 0.84;
  }

  // Apply gravity & integrate position
  const prevX = state.x;
  const prevZ = state.z;
  const prevVy = state.vy;
  const wasGrounded = state.isGrounded;

  state.vy -= GRAVITY * dt;
  state.x += state.vx * dt;
  state.z += state.vz * dt;
  state.y += state.vy * dt;

  // Keep player off the outer bridge side rails when crossing the bridge
  if (isOnBridge(prevX, prevZ) && Math.abs(state.z - BRIDGE_CENTER_Z) < BRIDGE_HALF_LENGTH - 0.3) {
    const railMaxX = BRIDGE_CENTER_X + BRIDGE_HALF_WIDTH - PLAYER_RADIUS - 0.12;
    const railMinX = BRIDGE_CENTER_X - BRIDGE_HALF_WIDTH + PLAYER_RADIUS + 0.12;
    if (state.x > railMaxX) state.x = railMaxX;
    if (state.x < railMinX) state.x = railMinX;
  }

  // Resolve horizontal collisions against world obstacles
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    const minDist = o.radius + PLAYER_RADIUS;
    const dx = state.x - o.x;
    const dz = state.z - o.z;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = minDist - dist;
        state.x += (dx / dist) * push;
        state.z += (dz / dist) * push;
      } else {
        state.z += minDist;
      }
    }
  }

  // Natural valley perimeter pushback
  const distFromCenter = Math.hypot(state.x, state.z);
  const maxR = WORLD_PLAY_RADIUS - PLAYER_RADIUS;
  if (distFromCenter > maxR) {
    const scale = maxR / distFromCenter;
    state.x *= scale;
    state.z *= scale;
  }

  // Resolve ground height collision (supports multi-level Sky Bridge & Sky Islands!)
  const groundY = groundHeightAt(state.x, state.z, state.y);
  if (state.y <= groundY) {
    state.y = groundY;
    if (!wasGrounded && prevVy < -3.5) {
      const impact = Math.min(1, Math.abs(prevVy) / 14);
      events.landed = true;
      events.landImpact = impact;
      state.squashY = Math.max(0.76, 1 - impact * 0.22);
      state.squashVel = 0;
    }
    state.vy = 0;
    state.isGrounded = true;
  } else if (wasGrounded && state.y - groundY <= 0.45 && state.vy <= 0.1) {
    // Stick to gentle downward slopes including the Sky Bridge ramp
    state.y = groundY;
    state.vy = 0;
    state.isGrounded = true;
  } else {
    state.isGrounded = false;
  }

  // Surface and water state
  state.isInWater = isInRiverWater(state.x, state.z) && state.y < groundY + 0.3;
  state.surface = surfaceTypeAt(state.x, state.z, state.y);

  // Sync walk cycle & footstep events to actual distance traveled (zero foot skating!)
  const movedDist = Math.hypot(state.x - prevX, state.z - prevZ);
  if (state.isGrounded && movedDist > 0.002) {
    state.walkPhase += movedDist * (state.isSprinting ? 1.45 : 1.75);
    state.stepDistance += movedDist;
    const strideLen = state.isSprinting ? 2.1 : 1.7;
    if (state.stepDistance >= strideLen) {
      state.stepDistance -= strideLen;
      events.footstep = true;
      events.footstepSurface = state.surface;
    }
  } else {
    state.stepDistance = Math.min(state.stepDistance, 0.4);
  }

  // Second-order spring damping back to squashY = 1
  const k = 160;
  const c = 16;
  const force = (1 - state.squashY) * k - state.squashVel * c;
  state.squashVel += force * dt;
  state.squashY += state.squashVel * dt;

  return events;
}
