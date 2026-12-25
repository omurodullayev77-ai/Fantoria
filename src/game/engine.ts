import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  computeLightingProfile,
  formatGameClock,
  GAME_HOURS_PER_SECOND,
  getDayPhase,
  getNextWeather,
  WEATHER_INFOS,
  wrapTimeOfDay,
  type WeatherId,
} from './atmosphereMath';
import { AudioManager } from './audioManager';
import {
  applyRewards,
  computeDamageBonus,
  computeMaxHp,
  computeMeleeHits,
  createInitialEnemies,
  ENEMY_ARCHETYPES,
  stepEnemyAi,
  stepProjectiles,
  WEAPON_INFOS,
  xpForLevel,
  type EnemyActorState,
  type MeleeHitResult,
  type ProjectileState,
} from './combatMath';
import { buildCombatVisuals, type CombatVisualHandles } from './enemyBuilder';
import {
  createInitialCreatures,
  createInitialNpcs,
  stepCreatureAi,
  stepNpcAi,
  type CreatureActorState,
  type NpcActorState,
} from './entitiesMath';
import { buildEntitiesWorld, type EntityWorldHandles } from './entityBuilder';
import { createHeroRig, type HeroRig } from './heroBuilder';
import { InputManager } from './inputManager';
import { buildGatheringWorld, type GatheringWorldHandles } from './gatheringBuilder';
import {
  applyLifeAction,
  createDefaultLifeProgress,
  createDefaultMaterials,
  createInitialGatheringNodes,
  getCombatLifeDamageMult,
  getCombatLifeMaxHpBonus,
  harvestGatheringNode,
  LIFE_MAP,
  LIFE_ORDER,
  MATERIAL_INFOS,
  performLifeCraft,
  stepGatheringNodes,
  type GatheringNodeState,
  type LifeProgressMap,
  type MaterialInventory,
} from './lifeMath';
import { createBuildingWorld, type BuildingWorldHandles } from './buildingBuilder';
import {
  BUILDING_MAP,
  buildingToObstacle,
  computeTownLevel,
  demolishBuildingAction,
  placeBuildingAction,
  validateBuildingPlacement,
  type BuildingId,
  type PlacedBuilding,
} from './buildingMath';
import {
  claimQuestReward,
  countClaimableQuests,
  pickNextTrackedQuestId,
  QUEST_MAP,
  type QuestMetrics,
} from './questMath';
import {
  consumeInventoryItem,
  craftInventoryItem,
  createStarterInventory,
  getEquippedBonuses,
  RARITY_INFOS,
  RECIPE_MAP,
  sellInventoryItem,
} from './inventoryMath';
import {
  createInitialPlayerState,
  stepPlayerSimulation,
  type PlayerSimState,
} from './playerPhysics';
import { clearSave, createDefaultSave, loadSave, writeSave } from './saveManager';
import { createProceduralTextures, type ProceduralTextures } from './textures';
import type {
  ActiveDialogue,
  BiomeId,
  BossHudInfo,
  GameScreen,
  GameSettings,
  HeroAppearance,
  HudSnapshot,
  InventoryItemSnapshot,
  LifeId,
  SaveData,
  WeaponId,
} from './types';
import { buildGreenhavenWorld, type WorldHandles } from './worldBuilder';
import {
  BIOME_INFOS,
  CRYSTAL_BEACONS,
  generateGreenhavenLayout,
  getBiomeIdAt,
  getZoneNameAt,
  groundHeightAt,
  SKY_ISLAND_HEIGHT,
  SPAWN_POINT,
  WATER_LEVEL,
  type WorldLayoutData,
} from './worldMath';

interface BiomeAtmosphere {
  top: THREE.Color;
  mid: THREE.Color;
  horizon: THREE.Color;
  fog: THREE.Color;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  fogDensity: number;
}

const BIOME_ATMOS: Record<BiomeId, BiomeAtmosphere> = {
  greenhaven: {
    top: new THREE.Color('#1F79C7'),
    mid: new THREE.Color('#5EC9F2'),
    horizon: new THREE.Color('#D5F4FF'),
    fog: new THREE.Color('#BFE9FA'),
    hemiSky: new THREE.Color('#BCEBFF'),
    hemiGround: new THREE.Color('#3B7832'),
    fogDensity: 0.0044,
  },
  mountains: {
    top: new THREE.Color('#1C4E91'),
    mid: new THREE.Color('#6BB7E6'),
    horizon: new THREE.Color('#E3F4FC'),
    fog: new THREE.Color('#CFEAFA'),
    hemiSky: new THREE.Color('#D4F0FF'),
    hemiGround: new THREE.Color('#6A96B0'),
    fogDensity: 0.0052,
  },
  desert: {
    top: new THREE.Color('#D16B3E'),
    mid: new THREE.Color('#F5A962'),
    horizon: new THREE.Color('#FFE6B8'),
    fog: new THREE.Color('#F9D79E'),
    hemiSky: new THREE.Color('#FFE4B8'),
    hemiGround: new THREE.Color('#B5793E'),
    fogDensity: 0.0048,
  },
  forest: {
    top: new THREE.Color('#273D73'),
    mid: new THREE.Color('#5D70B8'),
    horizon: new THREE.Color('#C5C8F2'),
    fog: new THREE.Color('#B7B6EB'),
    hemiSky: new THREE.Color('#C2B8F7'),
    hemiGround: new THREE.Color('#1F5447'),
    fogDensity: 0.0058,
  },
  sky: {
    top: new THREE.Color('#2165C9'),
    mid: new THREE.Color('#74D2FA'),
    horizon: new THREE.Color('#FFF2D6'),
    fog: new THREE.Color('#E4F5FF'),
    hemiSky: new THREE.Color('#DCF4FF'),
    hemiGround: new THREE.Color('#63B85A'),
    fogDensity: 0.0028,
  },
};

interface ParticleSlot {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
  r: number;
  g: number;
  b: number;
}

const MAX_PARTICLES = 120;
const WEATHER_PARTICLE_COUNT = 220;
const _tmpVec = new THREE.Vector3();
const _tmpLook = new THREE.Vector3();
const _tmpColor = new THREE.Color();
const _tmpSkyMix = new THREE.Color();
const _tmpHorizonMix = new THREE.Color();
const _tmpTargetTop = new THREE.Color();
const _tmpTargetMid = new THREE.Color();
const _tmpTargetHorizon = new THREE.Color();
const _tmpTargetFog = new THREE.Color();
const _tmpTargetHemiSky = new THREE.Color();
const _tmpTargetHemiGround = new THREE.Color();
const _tmpSunColor = new THREE.Color();

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onScreenChange: (screen: GameScreen) => void;
  onAppearanceChange: (appearance: HeroAppearance) => void;
  onSettingsChange: (settings: GameSettings) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class FantoriaEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private hemiLight: THREE.HemisphereLight;
  private fogObj: THREE.FogExp2;
  private dirLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private textures: ProceduralTextures;
  private layout: WorldLayoutData;
  private world: WorldHandles;
  private entities: EntityWorldHandles;
  private combat: CombatVisualHandles;
  private gathering: GatheringWorldHandles;
  private gatheringNodes: GatheringNodeState[];
  private enemyStates: EnemyActorState[];
  private projectiles: ProjectileState[] = [];
  private projectileCursor = 0;
  private creatureStates: CreatureActorState[];
  private npcStates: NpcActorState[];
  private hero: HeroRig;
  private audio = new AudioManager();
  public input = new InputManager();
  private lastBiomeId: BiomeId = 'greenhaven';

  // Ambient drifting pollen + pooled action particles
  private particlePositions: Float32Array;
  private particleColors: Float32Array;
  private particleGeo: THREE.BufferGeometry;
  private particleSlots: ParticleSlot[] = [];
  private particleCursor = 0;
  private ambientPollen: THREE.Points;

  // Stage 9: Day/Night cycle, celestial discs & pooled weather system
  private timeOfDay = 10.0;
  private weather: WeatherId = 'clear';
  private celestialGroup: THREE.Group;
  private sunMesh: THREE.Mesh;
  private sunHaloMesh: THREE.Mesh;
  private moonMesh: THREE.Mesh;
  private weatherPoints: THREE.Points;
  private weatherGeo: THREE.BufferGeometry;
  private weatherMat: THREE.PointsMaterial;
  private rainLines: THREE.LineSegments;
  private rainGeo: THREE.BufferGeometry;
  private rainMat: THREE.LineBasicMaterial;
  private rainPositions: Float32Array;
  private weatherOffsets: Float32Array;
  private weatherPositions: Float32Array;

  // Game state
  private screen: GameScreen = 'title';
  private saveData: SaveData;
  private hasExistingSave: boolean;
  private discovered = new Set<string>();
  private metNpcs = new Set<string>();
  private defeatedBosses = new Set<string>();
  private activeDialogue: ActiveDialogue | null = null;
  private level = 1;
  private xp = 0;
  private gold = 0;
  private weapon: WeaponId = 'sword';
  private activeLife: LifeId = 'paladin';
  private lifeProgress: LifeProgressMap = createDefaultLifeProgress();
  private materials: MaterialInventory = createDefaultMaterials();
  private inventory: InventoryItemSnapshot[] = createStarterInventory();
  private equippedWeaponUid: string | null = null;
  private equippedArmorUid: string | null = null;
  private nextItemUid = 2;
  private buildingWorld: BuildingWorldHandles;
  private buildings: PlacedBuilding[] = [];
  private nextBuildingUid = 1;
  private placingType: BuildingId | null = null;
  private placingRotY = 0;
  private placingPreviewX = 0;
  private placingPreviewY = 0;
  private placingPreviewZ = 0;
  private placingValid = false;
  private placingReason: string | undefined;
  private claimedQuests = new Set<string>();
  private trackedQuestId: string | null = 'story_1';
  private defeatedEnemies = 0;
  private gatheredCount = 0;
  private craftedCount = 0;
  private attackTimer = 0;
  private attackDuration = 0.28;
  private attackCooldown = 0;
  private comboStep = 0;
  private comboResetTimer = 0;
  private dodgeTimer = 0;
  private dodgeCooldown = 0;
  private dodgeDirX = 0;
  private dodgeDirZ = -1;
  private hurtFlash = 0;
  private invulnTimer = 0;
  private shakeIntensity = 0;
  private player: PlayerSimState;
  private appearance: HeroAppearance;
  private settings: GameSettings;

  // Camera state (camYaw = 0 places camera at +Z behind player looking toward -Z bridge & shrine)
  private camYaw = 0;
  private camPitch = 0.24;
  private camDist = 8.4;
  private currentCamPos = new THREE.Vector3(0, 6, 20);
  private currentCamLook = new THREE.Vector3(0, 2, -2);
  private customizerRotOffset = 0;
  private pointerDownId: number | null = null;
  private pointerDownTime = 0;
  private pointerMovedDist = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Timing & pacing
  private frameId = 0;
  private lastTime = 0;
  private elapsedTime = 0;
  private hudTimer = 0;
  private saveTimer = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private toastText: string | null = null;
  private toastTimer = 0;
  private lastSavedAt: number | null = null;
  private disposed = false;
  private contextLost = false;

  private resizeObserver: ResizeObserver;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onWheelBound: (e: WheelEvent) => void;
  private onPageHideBound: () => void;
  private onVisibilitySaveBound: () => void;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    // Load offline save or create fresh state
    const loaded = loadSave();
    this.hasExistingSave = loaded !== null;
    this.saveData = loaded ?? createDefaultSave();
    this.appearance = { ...this.saveData.appearance };
    this.settings = { ...this.saveData.settings };
    this.discovered = new Set(this.saveData.discoveredCrystals);
    this.metNpcs = new Set(this.saveData.metNpcs);
    this.defeatedBosses = new Set(this.saveData.defeatedBosses);
    this.level = this.saveData.level;
    this.xp = this.saveData.xp;
    this.gold = this.saveData.gold;
    this.weapon = this.saveData.weapon;
    this.activeLife = this.saveData.activeLife;
    this.lifeProgress = this.cloneLifeProgress(this.saveData.lifeProgress);
    this.materials = { ...this.saveData.materials };
    this.inventory = this.saveData.inventory.map((it) => ({ ...it }));
    this.equippedWeaponUid = this.saveData.equippedWeaponUid;
    this.equippedArmorUid = this.saveData.equippedArmorUid;
    this.nextItemUid = this.saveData.nextItemUid;
    this.buildings = this.saveData.buildings.map((b) => ({
      uid: b.uid,
      type: b.type as BuildingId,
      x: b.x,
      y: b.y,
      z: b.z,
      rotY: b.rotY,
    }));
    this.nextBuildingUid = this.saveData.nextBuildingUid;
    this.claimedQuests = new Set(this.saveData.claimedQuests);
    this.trackedQuestId = pickNextTrackedQuestId(this.saveData.trackedQuestId, this.claimedQuests);
    this.defeatedEnemies = this.saveData.defeatedEnemies;
    this.gatheredCount = this.saveData.gatheredCount;
    this.craftedCount = this.saveData.craftedCount;
    this.timeOfDay = this.saveData.timeOfDay;
    this.weather = this.saveData.weather;
    this.lastSavedAt = loaded ? loaded.savedAt : null;

    this.player = createInitialPlayerState(
      this.saveData.playerPos.x,
      this.saveData.playerPos.z,
      this.saveData.playerYaw,
    );
    this.player.maxHp = this.computeEffectiveMaxHp();
    this.player.hp = this.player.maxHp;
    this.player.energy = this.saveData.energy;
    this.audio.setMuted(this.settings.muted);
    this.lastBiomeId = getBiomeIdAt(this.player.x, this.player.z, this.player.y);
    this.audio.setBiome(this.lastBiomeId);
    this.audio.setWeather(this.weather);

    // Initialize WebGLRenderer with software WebGL guard
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.applyQualitySettings();

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'fantoria-canvas');
    container.appendChild(this.renderer.domElement);

    // Scene & crisp bright sky horizon fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#73D6F5');
    this.fogObj = new THREE.FogExp2('#BFE9FA', 0.0044);
    this.scene.fog = this.fogObj;

    // Procedural RoomEnvironment reflections kept subtle so matte grass stays richly saturated
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.28;
    pmrem.dispose();

    // Camera
    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.25, 380);

    // Warm sunlit key light vs cool sky/grass hemisphere contrast
    this.hemiLight = new THREE.HemisphereLight('#BCEBFF', '#3B7832', 0.62);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight('#FFEED0', 1.65);
    this.dirLight.position.set(28, 42, -26);
    this.dirLight.castShadow = !this.isSoftwareGl && this.settings.quality !== 'low';
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 5;
    this.dirLight.shadow.camera.far = 120;
    const d = 38;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.03;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.rimLight = new THREE.DirectionalLight('#84D6FF', 0.55);
    this.rimLight.position.set(-22, 18, 28);
    this.scene.add(this.rimLight);

    // Build textures, deterministic layout, 3D world & articulated hero
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.layout = generateGreenhavenLayout();
    this.world = buildGreenhavenWorld(this.layout, this.textures, this.isSoftwareGl);
    this.scene.add(this.world.group);

    // Stage 3: Build roaming AI creatures (10 species / 32 actors) & 6 village NPCs
    this.creatureStates = createInitialCreatures();
    this.npcStates = createInitialNpcs(this.metNpcs);
    this.entities = buildEntitiesWorld(
      this.creatureStates,
      this.npcStates,
      this.textures.contactShadow,
    );
    for (let i = 0; i < this.entities.creatures.length; i++) {
      this.scene.add(this.entities.creatures[i].group);
    }
    for (let i = 0; i < this.entities.npcs.length; i++) {
      this.scene.add(this.entities.npcs[i].group);
    }

    // Stage 4: Build 17 biome enemies + 2 bosses, slash arc & projectile pool
    this.enemyStates = createInitialEnemies();
    for (let i = 0; i < 28; i++) {
      this.projectiles.push({
        active: false,
        fromPlayer: true,
        kind: 'arrow',
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        damage: 0,
        radius: 0.35,
        splashRadius: 0,
        life: 0,
        color: '#FFD36B',
      });
    }
    this.combat = buildCombatVisuals(this.enemyStates, this.textures.contactShadow);
    for (let i = 0; i < this.combat.enemies.length; i++) {
      this.scene.add(this.combat.enemies[i].group);
    }
    this.scene.add(this.combat.slashArc);
    this.scene.add(this.combat.projectileGroup);

    // Stage 5: Build 19 gathering nodes across all 5 biomes
    this.gatheringNodes = createInitialGatheringNodes();
    this.gathering = buildGatheringWorld(this.gatheringNodes, this.textures.contactShadow);
    for (let i = 0; i < this.gathering.nodes.length; i++) {
      this.scene.add(this.gathering.nodes[i].group);
    }

    // Stage 7: Town building world + translucent ghost placement preview
    this.buildingWorld = createBuildingWorld();
    this.scene.add(this.buildingWorld.root);
    this.scene.add(this.buildingWorld.ghostGroup);
    this.syncBuildingWorldAndObstacles();

    this.hero = createHeroRig(this.appearance, this.textures.contactShadow);
    this.hero.applyWeapon(this.weapon);
    this.hero.root.position.set(this.player.x, this.player.y, this.player.z);
    this.hero.root.rotation.y = this.player.yaw;
    this.scene.add(this.hero.root);

    // Pooled action particle points buffer (zero GC per frame)
    this.particlePositions = new Float32Array(MAX_PARTICLES * 3);
    this.particleColors = new Float32Array(MAX_PARTICLES * 3);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particleSlots.push({
        active: false,
        life: 0,
        maxLife: 1,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        scale: 1,
        r: 1,
        g: 1,
        b: 1,
      });
      this.particlePositions[i * 3 + 1] = -999;
    }
    this.particleGeo = new THREE.BufferGeometry();
    this.particleGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));
    this.particleGeo.setAttribute('color', new THREE.BufferAttribute(this.particleColors, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.42,
      map: this.textures.sparkleSprite,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const particlePoints = new THREE.Points(this.particleGeo, pMat);
    particlePoints.frustumCulled = false;
    this.scene.add(particlePoints);

    // Ambient sunlit pollen motes floating softly around the valley
    const pollenCount = 55;
    const pollenPos = new Float32Array(pollenCount * 3);
    for (let i = 0; i < pollenCount; i++) {
      pollenPos[i * 3] = (Math.random() - 0.5) * 68;
      pollenPos[i * 3 + 1] = 1.2 + Math.random() * 6.5;
      pollenPos[i * 3 + 2] = (Math.random() - 0.5) * 68;
    }
    const pollenGeo = new THREE.BufferGeometry();
    pollenGeo.setAttribute('position', new THREE.BufferAttribute(pollenPos, 3));
    const pollenMat = new THREE.PointsMaterial({
      size: 0.28,
      color: '#FFF1A8',
      map: this.textures.sparkleSprite,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.ambientPollen = new THREE.Points(pollenGeo, pollenMat);
    this.scene.add(this.ambientPollen);

    // Stage 9: Glowing sun & moon orbiting sky discs
    this.celestialGroup = new THREE.Group();
    const sunGeo = new THREE.SphereGeometry(7.5, 16, 12);
    const sunMat = new THREE.MeshBasicMaterial({ color: '#FFF0B0', fog: false });
    this.sunMesh = new THREE.Mesh(sunGeo, sunMat);
    const haloGeo = new THREE.SphereGeometry(12.2, 16, 12);
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#FFB85C',
      transparent: true,
      opacity: 0.34,
      fog: false,
      depthWrite: false,
    });
    this.sunHaloMesh = new THREE.Mesh(haloGeo, haloMat);
    this.sunMesh.add(this.sunHaloMesh);

    const moonGeo = new THREE.SphereGeometry(5.6, 16, 12);
    const moonMat = new THREE.MeshBasicMaterial({ color: '#DCEBFF', fog: false });
    this.moonMesh = new THREE.Mesh(moonGeo, moonMat);
    this.celestialGroup.add(this.sunMesh);
    this.celestialGroup.add(this.moonMesh);
    this.scene.add(this.celestialGroup);

    // Stage 9: Pooled weather particle system (rain / snow / petals)
    this.weatherOffsets = new Float32Array(WEATHER_PARTICLE_COUNT * 3);
    this.weatherPositions = new Float32Array(WEATHER_PARTICLE_COUNT * 3);
    for (let i = 0; i < WEATHER_PARTICLE_COUNT; i++) {
      this.weatherOffsets[i * 3] = (Math.random() - 0.5) * 40;
      this.weatherOffsets[i * 3 + 1] = Math.random() * 19;
      this.weatherOffsets[i * 3 + 2] = (Math.random() - 0.5) * 40;
    }
    this.weatherGeo = new THREE.BufferGeometry();
    this.weatherGeo.setAttribute('position', new THREE.BufferAttribute(this.weatherPositions, 3));
    this.weatherMat = new THREE.PointsMaterial({
      size: 0.34,
      color: '#E8F7FF',
      map: this.textures.sparkleSprite,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.weatherPoints = new THREE.Points(this.weatherGeo, this.weatherMat);
    this.weatherPoints.frustumCulled = false;
    this.weatherPoints.visible = false;
    this.scene.add(this.weatherPoints);

    // Crisp falling rain streaks (LineSegments sharing the same pooled offsets)
    this.rainPositions = new Float32Array(WEATHER_PARTICLE_COUNT * 6);
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: '#BEEFFF',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);

    // Apply initial atmosphere lighting immediately before first render
    this.applyAtmosphereVisuals(1.0);
    this.updateWeatherVisuals(0.016);

    // Pre-warm shaders on real GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind input manager & DOM pointer orbit listeners
    this.input.onPauseToggle = () => {
      if (this.placingType && this.screen === 'playing') {
        this.cancelPlacement();
        return;
      }
      if (this.screen === 'playing') this.setScreen('paused');
      else if (
        this.screen === 'paused' ||
        this.screen === 'map' ||
        this.screen === 'lives' ||
        this.screen === 'inventory' ||
        this.screen === 'build' ||
        this.screen === 'quests'
      ) {
        this.setScreen('playing');
      } else if (this.screen === 'character' || this.screen === 'settings') {
        this.setScreen(this.hasStarted ? 'paused' : 'title');
      }
    };
    this.input.onMapToggle = () => {
      if (
        this.screen === 'playing' ||
        this.screen === 'lives' ||
        this.screen === 'inventory' ||
        this.screen === 'build' ||
        this.screen === 'quests'
      ) {
        this.setScreen('map');
      } else if (this.screen === 'map') {
        this.setScreen('playing');
      }
    };
    this.input.onLivesToggle = () => {
      if (
        this.screen === 'playing' ||
        this.screen === 'map' ||
        this.screen === 'inventory' ||
        this.screen === 'build' ||
        this.screen === 'quests'
      ) {
        this.setScreen('lives');
      } else if (this.screen === 'lives') {
        this.setScreen('playing');
      }
    };
    this.input.onInventoryToggle = () => {
      if (
        this.screen === 'playing' ||
        this.screen === 'map' ||
        this.screen === 'lives' ||
        this.screen === 'build' ||
        this.screen === 'quests'
      ) {
        this.setScreen('inventory');
      } else if (this.screen === 'inventory') {
        this.setScreen('playing');
      }
    };
    this.input.onBuildToggle = () => {
      if (
        this.screen === 'playing' ||
        this.screen === 'map' ||
        this.screen === 'lives' ||
        this.screen === 'inventory' ||
        this.screen === 'quests'
      ) {
        this.setScreen('build');
      } else if (this.screen === 'build') {
        this.setScreen('playing');
      }
    };
    this.input.onQuestsToggle = () => {
      if (
        this.screen === 'playing' ||
        this.screen === 'map' ||
        this.screen === 'lives' ||
        this.screen === 'inventory' ||
        this.screen === 'build'
      ) {
        this.setScreen('quests');
      } else if (this.screen === 'quests') {
        this.setScreen('playing');
      }
    };
    this.input.onRotateBuilding = () => {
      if (this.placingType && this.screen === 'playing') {
        this.rotatePlacement();
      }
    };
    this.input.onCycleWeather = () => {
      if (this.screen === 'playing' || this.screen === 'settings') {
        this.cycleWeather();
      }
    };
    this.input.onAdvanceTime = () => {
      if (this.screen === 'playing' || this.screen === 'settings') {
        this.advanceTimeOfDay(4.0);
      }
    };
    this.input.onMuteToggle = () => {
      this.updateSettings({ ...this.settings, muted: !this.settings.muted });
    };
    this.input.onStartKey = () => {
      if (this.screen === 'title') this.startGame();
    };
    this.input.attach();

    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);
    this.onWheelBound = this.handleWheel.bind(this);
    this.onPageHideBound = () => {
      if (this.hasStarted) this.persistSave();
    };
    this.onVisibilitySaveBound = () => {
      if (document.hidden && this.hasStarted) this.persistSave();
    };
    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
    };
    this.onContextRestoredBound = () => {
      this.contextLost = false;
      this.applyQualitySettings();
      this.applyAtmosphereVisuals(1.0);
    };

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerUpBound);
    dom.addEventListener('wheel', this.onWheelBound, { passive: true });
    dom.addEventListener('webglcontextlost', this.onContextLostBound, false);
    dom.addEventListener('webglcontextrestored', this.onContextRestoredBound, false);
    window.addEventListener('pagehide', this.onPageHideBound);
    document.addEventListener('visibilitychange', this.onVisibilitySaveBound);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Emit initial state & start loop
    this.syncBodyDataset();
    this.callbacks.onAppearanceChange({ ...this.appearance });
    this.callbacks.onSettingsChange({ ...this.settings });
    this.updateCameraInstantTitle();
    this.emitHudSnapshot();
    // Draw first frame immediately so the viewport never flashes solid background color
    this.renderer.render(this.scene, this.camera);

    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private hasStarted = false;

  private applyQualitySettings(): void {
    const q = this.settings.quality;
    const baseRatio = this.isSoftwareGl
      ? 1
      : q === 'low'
        ? 1
        : q === 'medium'
          ? Math.min(window.devicePixelRatio || 1, 1.5)
          : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(baseRatio);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && q !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (this.dirLight) {
      this.dirLight.castShadow = !this.isSoftwareGl && q !== 'low';
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private handlePointerDown(e: PointerEvent): void {
    if (this.pointerDownId !== null) return;
    this.pointerDownId = e.pointerId;
    this.pointerDownTime = performance.now();
    this.pointerMovedDist = 0;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.audio.unlock();
  }

  private handlePointerMove(e: PointerEvent): void {
    if (this.pointerDownId !== e.pointerId) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.pointerMovedDist += Math.hypot(dx, dy);
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (this.screen === 'playing') {
      this.input.addCameraDrag(dx, dy);
    } else if (this.screen === 'character') {
      this.customizerRotOffset += dx * 0.012;
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (this.pointerDownId === e.pointerId) {
      const tapMs = performance.now() - this.pointerDownTime;
      if (
        this.screen === 'playing' &&
        !this.activeDialogue &&
        tapMs < 240 &&
        this.pointerMovedDist < 8 &&
        e.button === 0
      ) {
        this.input.triggerAttack();
      }
      this.pointerDownId = null;
    }
  }

  private handleWheel(e: WheelEvent): void {
    if (this.screen === 'playing') {
      this.input.addZoom(e.deltaY * 0.008);
    }
  }

  private syncBodyDataset(): void {
    const state =
      this.screen === 'playing'
        ? 'playing'
        : this.screen === 'paused' || this.screen === 'settings' || this.screen === 'character'
          ? this.hasStarted
            ? 'paused'
            : 'title'
          : 'title';
    document.body.dataset.state = state;
  }

  private snapCameraToGameplay(): void {
    const horiz = Math.cos(this.camPitch) * this.camDist;
    const vert = Math.sin(this.camPitch) * this.camDist + 1.85;
    _tmpVec.set(
      this.player.x + Math.sin(this.camYaw) * horiz,
      this.player.y + vert,
      this.player.z + Math.cos(this.camYaw) * horiz,
    );
    const camGround = groundHeightAt(_tmpVec.x, _tmpVec.z) + 0.9;
    if (_tmpVec.y < camGround) _tmpVec.y = camGround;
    _tmpLook.set(this.player.x, this.player.y + 1.55, this.player.z);
    this.currentCamPos.copy(_tmpVec);
    this.currentCamLook.copy(_tmpLook);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentCamLook);
  }

  private snapCameraToCharacter(): void {
    const faceAngle = this.player.yaw + this.customizerRotOffset;
    const fx = Math.sin(faceAngle);
    const fz = Math.cos(faceAngle);
    // Hero right vector perpendicular to face direction (shifts hero slightly left beside right modal)
    const rx = fz;
    const rz = -fx;
    _tmpVec.set(
      this.player.x + fx * 3.6 + rx * 0.72,
      this.player.y + 1.48,
      this.player.z + fz * 3.6 + rz * 0.72,
    );
    _tmpLook.set(
      this.player.x + rx * 0.65,
      this.player.y + 1.08,
      this.player.z + rz * 0.65,
    );
    this.currentCamPos.copy(_tmpVec);
    this.currentCamLook.copy(_tmpLook);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentCamLook);
  }

  public startGame(resetNew = false, isAutoStart = false): void {
    if (!isAutoStart) {
      this.audio.unlock();
      this.audio.playUiClick();
    }
    if (resetNew) {
      clearSave();
      this.saveData = createDefaultSave();
      this.hasExistingSave = false;
      this.discovered.clear();
      this.metNpcs.clear();
      this.defeatedBosses.clear();
      this.level = 1;
      this.xp = 0;
      this.gold = 0;
      this.weapon = 'sword';
      this.activeLife = 'paladin';
      this.lifeProgress = createDefaultLifeProgress();
      this.materials = createDefaultMaterials();
      this.inventory = createStarterInventory();
      this.equippedWeaponUid = null;
      this.equippedArmorUid = null;
      this.nextItemUid = 2;
      this.buildings = [];
      this.nextBuildingUid = 1;
      this.claimedQuests.clear();
      this.trackedQuestId = 'story_1';
      this.defeatedEnemies = 0;
      this.gatheredCount = 0;
      this.craftedCount = 0;
      this.timeOfDay = 10.0;
      this.weather = 'clear';
      this.audio.setWeather('clear');
      this.placingType = null;
      this.buildingWorld.setGhost(null, 0, 0, 0, 0, false);
      this.syncBuildingWorldAndObstacles();
      this.gatheringNodes.forEach((n) => {
        n.cooldown = 0;
        n.hitPulse = 0;
      });
      this.hero.applyWeapon('sword');
      this.closeDialogue(false);
      for (let i = 0; i < this.npcStates.length; i++) {
        this.npcStates[i].met = false;
        this.npcStates[i].talking = false;
      }
      this.enemyStates = createInitialEnemies();
      for (let i = 0; i < this.combat.enemies.length; i++) {
        this.combat.enemies[i].state = this.enemyStates[i];
      }
      this.player = createInitialPlayerState(SPAWN_POINT.x, SPAWN_POINT.z, SPAWN_POINT.yaw);
      this.hero.root.position.set(this.player.x, this.player.y, this.player.z);
      this.hero.root.rotation.y = this.player.yaw;
      this.saveTimer = 0;
    }
    this.hasStarted = true;
    // Place camera BEHIND the hero facing the same forward direction (hero yaw = PI -> camYaw = 0)
    this.camYaw = this.player.yaw - Math.PI;
    this.camPitch = 0.24;
    this.input.clearAll();
    this.snapCameraToGameplay();
    this.setScreen('playing');
    this.showToast('Greenhaven vodiysiga xush kelibsiz!');
    this.persistSave();
    this.renderer.render(this.scene, this.camera);
  }

  public setScreen(screen: GameScreen): void {
    if (screen !== 'playing') {
      this.audio.unlock();
    }
    if (screen !== this.screen && this.screen !== 'title') {
      this.audio.playUiClick();
    }
    this.screen = screen;
    if (screen !== 'playing') {
      this.closeDialogue(false);
    }
    if (screen === 'playing') {
      this.input.clearAll();
    }
    if (screen === 'paused') {
      this.persistSave();
    }
    if (screen === 'character') {
      this.customizerRotOffset = 0;
      this.snapCameraToCharacter();
      this.renderer.render(this.scene, this.camera);
    }
    this.syncBodyDataset();
    this.callbacks.onScreenChange(screen);
    this.emitHudSnapshot();
  }

  public updateAppearance(appearance: HeroAppearance): void {
    this.appearance = { ...appearance };
    this.hero.applyAppearance(this.appearance);
    this.callbacks.onAppearanceChange({ ...this.appearance });
    this.persistSave();
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.audio.setMuted(settings.muted);
    this.applyQualitySettings();
    this.callbacks.onSettingsChange({ ...this.settings });
    this.persistSave();
    this.emitHudSnapshot();
  }

  public resetProgress(): void {
    this.audio.unlock();
    clearSave();
    this.hasExistingSave = false;
    this.discovered.clear();
    this.metNpcs.clear();
    this.defeatedBosses.clear();
    this.level = 1;
    this.xp = 0;
    this.gold = 0;
    this.weapon = 'sword';
    this.activeLife = 'paladin';
    this.lifeProgress = createDefaultLifeProgress();
    this.materials = createDefaultMaterials();
    this.inventory = createStarterInventory();
    this.equippedWeaponUid = null;
    this.equippedArmorUid = null;
    this.nextItemUid = 2;
    this.buildings = [];
    this.nextBuildingUid = 1;
    this.claimedQuests.clear();
    this.trackedQuestId = 'story_1';
    this.defeatedEnemies = 0;
    this.gatheredCount = 0;
    this.craftedCount = 0;
    this.timeOfDay = 10.0;
    this.weather = 'clear';
    this.audio.setWeather('clear');
    this.applyAtmosphereVisuals(1.0);
    this.placingType = null;
    this.buildingWorld.setGhost(null, 0, 0, 0, 0, false);
    this.syncBuildingWorldAndObstacles();
    this.gatheringNodes.forEach((n) => {
      n.cooldown = 0;
      n.hitPulse = 0;
    });
    this.hero.applyWeapon('sword');
    this.closeDialogue(false);
    for (let i = 0; i < this.npcStates.length; i++) {
      this.npcStates[i].met = false;
      this.npcStates[i].talking = false;
    }
    this.enemyStates = createInitialEnemies();
    for (let i = 0; i < this.combat.enemies.length; i++) {
      this.combat.enemies[i].state = this.enemyStates[i];
    }
    this.player = createInitialPlayerState(SPAWN_POINT.x, SPAWN_POINT.z, SPAWN_POINT.yaw);
    this.appearance = { ...createDefaultSave().appearance };
    this.hero.applyAppearance(this.appearance);
    this.callbacks.onAppearanceChange({ ...this.appearance });
    this.showToast('Saqlangan ma‘lumotlar tozalandi');
    this.emitHudSnapshot();
  }

  public fastTravelTo(x: number, z: number, biome: BiomeId, label: string, yaw?: number): void {
    this.audio.unlock();
    this.audio.playCrystalChime();
    const targetY = biome === 'sky' ? SKY_ISLAND_HEIGHT + 0.65 : groundHeightAt(x, z);
    this.player.x = x;
    this.player.z = z;
    this.player.y = targetY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.isGrounded = true;
    this.player.isInWater = false;
    if (yaw !== undefined) {
      this.player.yaw = yaw;
      this.camYaw = yaw - Math.PI;
    }
    this.lastBiomeId = biome;
    this.audio.setBiome(biome);
    this.snapCameraToGameplay();
    this.setScreen('playing');
    this.emitDustBurst(x, targetY + 0.8, z, 20, '#65CFFF', 3.4);
    this.showToast(`${label}`);
    this.persistSave();
    this.renderer.render(this.scene, this.camera);
  }

  public triggerInteract(): void {
    this.audio.unlock();
    if (this.activeDialogue) {
      this.advanceDialogue();
      return;
    }
    this.input.triggerInteract();
  }

  public triggerAttack(): void {
    this.audio.unlock();
    if (this.screen === 'playing' && !this.activeDialogue) {
      this.input.triggerAttack();
    }
  }

  public triggerDodge(): void {
    this.audio.unlock();
    if (this.screen === 'playing' && !this.activeDialogue) {
      this.input.triggerDodge();
    }
  }

  public setWeapon(weapon: WeaponId): void {
    if (this.weapon === weapon) return;
    this.audio.unlock();
    this.audio.playUiClick();
    this.weapon = weapon;
    this.hero.applyWeapon(weapon);
    this.showToast(`Qurol: ${WEAPON_INFOS[weapon].name}`);
    this.persistSave();
    this.emitHudSnapshot();
  }

  public setActiveLife(lifeId: LifeId): void {
    this.audio.unlock();
    this.audio.playUiClick();
    this.activeLife = lifeId;
    const def = LIFE_MAP[lifeId];
    if (def.preferredWeapon) {
      this.weapon = def.preferredWeapon;
      this.hero.applyWeapon(def.preferredWeapon);
    }
    const prevMax = this.player.maxHp;
    this.player.maxHp = this.computeEffectiveMaxHp();
    if (this.player.maxHp > prevMax) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + (this.player.maxHp - prevMax));
    } else if (this.player.hp > this.player.maxHp) {
      this.player.hp = this.player.maxHp;
    }
    this.emitDustBurst(this.player.x, this.player.y + 1.0, this.player.z, 12, def.color, 2.8);
    this.showToast(`Faol kasb: ${def.name} (Lv.${this.lifeProgress[lifeId].level})`);
    this.persistSave();
    this.emitHudSnapshot();
  }

  public craftLifeItem(lifeId: LifeId): void {
    this.audio.unlock();
    const res = performLifeCraft(this.materials, this.lifeProgress, lifeId);
    if (!res.ok) {
      this.showToast('Kerakli resurslar yetarli emas!');
      return;
    }
    this.audio.playCraftSuccess();
    this.craftedCount += 1;
    const rew = applyRewards(this.level, this.xp, this.gold, res.heroXpGain, res.goldGain);
    this.level = rew.level;
    this.xp = rew.xp;
    this.gold = rew.gold;
    this.player.maxHp = this.computeEffectiveMaxHp();
    if (res.healAmount > 0) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + res.healAmount);
    }
    if (rew.leveledUp) {
      this.player.hp = this.player.maxHp;
      this.audio.playLevelUp();
    }
    const qNote = res.lifeResult?.questJustCompleted ? ' · Topshiriq bajarildi!' : '';
    const lvNote = res.lifeResult?.leveledUp ? ` · ${LIFE_MAP[lifeId].name} Lv.${res.lifeResult.newLevel}!` : '';
    this.showToast(`${res.productLabel} (+${res.goldGain} oltin${res.healAmount ? `, +${res.healAmount} HP` : ''})${lvNote}${qNote}`);
    this.emitDustBurst(this.player.x, this.player.y + 1.1, this.player.z, 16, LIFE_MAP[lifeId].color, 3.0);
    this.persistSave();
    this.emitHudSnapshot();
  }

  public craftRecipe(recipeId: string): InventoryItemSnapshot | null {
    this.audio.unlock();
    const res = craftInventoryItem(
      this.materials,
      this.lifeProgress,
      this.inventory,
      this.nextItemUid,
      recipeId,
    );
    if (!res.ok || !res.item) {
      this.showToast('Kerakli resurslar yetarli emas!');
      return null;
    }
    this.nextItemUid = res.nextUid;
    this.craftedCount += 1;
    this.audio.playCraftSuccess();
    const rew = applyRewards(this.level, this.xp, this.gold, res.heroXpGain, res.bonusGold);
    this.level = rew.level;
    this.xp = rew.xp;
    this.gold = rew.gold;
    this.player.maxHp = this.computeEffectiveMaxHp();
    if (rew.leveledUp) {
      this.player.hp = this.player.maxHp;
      this.audio.playLevelUp();
    }
    const recipe = RECIPE_MAP[recipeId];
    const rarityInfo = RARITY_INFOS[res.item.rarity];
    const lvNote =
      res.lifeLeveledUp && recipe
        ? ` · ${LIFE_MAP[recipe.lifeId].name} Lv.${res.newLifeLevel}!`
        : '';
    const qNote = res.questJustCompleted ? ' · Topshiriq bajarildi!' : '';
    this.showToast(`${rarityInfo.label} ${recipe?.name ?? recipeId} yaratildi!${lvNote}${qNote}`);
    this.emitDustBurst(this.player.x, this.player.y + 1.15, this.player.z, 18, rarityInfo.color, 3.2);
    this.persistSave();
    this.emitHudSnapshot();
    return { ...res.item };
  }

  public toggleEquipItem(uid: string): void {
    const item = this.inventory.find((i) => i.uid === uid);
    if (!item) return;
    const recipe = RECIPE_MAP[item.recipeId];
    if (!recipe) return;
    this.audio.unlock();
    this.audio.playUiClick();

    const prevMax = this.player.maxHp;
    if (recipe.category === 'weapon') {
      if (this.equippedWeaponUid === uid) {
        this.equippedWeaponUid = null;
        this.showToast(`${recipe.name} yechildi`);
      } else {
        this.equippedWeaponUid = uid;
        if (recipe.weaponKind) {
          this.weapon = recipe.weaponKind;
          this.hero.applyWeapon(recipe.weaponKind);
        }
        this.showToast(`Kiyildi: ${RARITY_INFOS[item.rarity].label} ${recipe.name} (+${item.bonusDmg} DMG)`);
      }
    } else if (recipe.category === 'armor') {
      if (this.equippedArmorUid === uid) {
        this.equippedArmorUid = null;
        this.showToast(`${recipe.name} yechildi`);
      } else {
        this.equippedArmorUid = uid;
        this.showToast(`Kiyildi: ${RARITY_INFOS[item.rarity].label} ${recipe.name} (+${item.bonusHp} HP)`);
      }
    }

    this.player.maxHp = this.computeEffectiveMaxHp();
    if (this.player.maxHp > prevMax) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + (this.player.maxHp - prevMax));
    } else if (this.player.hp > this.player.maxHp) {
      this.player.hp = this.player.maxHp;
    }
    this.persistSave();
    this.emitHudSnapshot();
  }

  public useBagItem(uid: string): void {
    this.audio.unlock();
    const res = consumeInventoryItem(this.inventory, uid);
    if (!res.ok) return;
    this.audio.playCraftSuccess();
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + res.healHp);
    this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + res.restoreEnergy);
    this.emitDustBurst(this.player.x, this.player.y + 1.0, this.player.z, 14, '#A5D96B', 2.8);
    this.showToast(`${res.name} ishlatildi (+${res.healHp} HP, +${res.restoreEnergy} EN)`);
    this.persistSave();
    this.emitHudSnapshot();
  }

  public sellBagItem(uid: string): void {
    this.audio.unlock();
    if (this.equippedWeaponUid === uid) this.equippedWeaponUid = null;
    if (this.equippedArmorUid === uid) this.equippedArmorUid = null;
    const res = sellInventoryItem(this.inventory, uid);
    if (!res.ok) return;
    this.gold += res.goldGain;
    this.player.maxHp = this.computeEffectiveMaxHp();
    if (this.player.hp > this.player.maxHp) this.player.hp = this.player.maxHp;
    this.audio.playUiClick();
    this.showToast(`${res.name} sotildi (+${res.goldGain} oltin)`);
    this.persistSave();
    this.emitHudSnapshot();
  }

  public startBuildingPlacement(type: BuildingId): void {
    this.audio.unlock();
    this.audio.playUiClick();
    this.placingType = type;
    this.placingRotY = 0;
    this.updatePlacementPreview();
    this.setScreen('playing');
    this.showToast(`${BUILDING_MAP[type].name}: joy tanlang ([T] aylantir, [F] qurish)`);
  }

  public rotatePlacement(): void {
    if (!this.placingType) return;
    this.audio.unlock();
    this.audio.playUiClick();
    this.placingRotY = (this.placingRotY + Math.PI * 0.25) % (Math.PI * 2);
    this.updatePlacementPreview();
    this.emitHudSnapshot();
  }

  public cancelPlacement(): void {
    if (!this.placingType) return;
    this.audio.unlock();
    this.audio.playUiClick();
    this.placingType = null;
    this.buildingWorld.setGhost(null, 0, 0, 0, 0, false);
    this.showToast('Qurilish bekor qilindi');
    this.emitHudSnapshot();
  }

  public confirmPlacement(): void {
    if (!this.placingType) return;
    this.audio.unlock();
    this.updatePlacementPreview();
    const res = placeBuildingAction(
      this.placingType,
      this.placingPreviewX,
      this.placingPreviewZ,
      this.placingRotY,
      this.materials,
      this.gold,
      this.buildings,
      this.nextBuildingUid,
      this.layout.obstacles,
      this.player.y,
    );
    if (!res.ok || !res.building) {
      this.showToast(res.reason ?? 'Bu yerga qurib bo‘lmaydi!');
      return;
    }
    const prevTownLv = computeTownLevel(this.buildings.slice(0, -1)).level;
    this.gold = res.gold;
    this.nextBuildingUid = res.nextUid;
    this.placingType = null;
    this.buildingWorld.setGhost(null, 0, 0, 0, 0, false);
    this.syncBuildingWorldAndObstacles();

    const town = computeTownLevel(this.buildings);
    this.player.maxHp = this.computeEffectiveMaxHp();
    if (town.level > prevTownLv) {
      this.player.hp = this.player.maxHp;
      this.audio.playLevelUp();
      this.showToast(
        `${BUILDING_MAP[res.building.type].name} qurildi! Shahar Lv.${town.level}!`,
      );
    } else {
      this.audio.playCraftSuccess();
      this.showToast(`${BUILDING_MAP[res.building.type].name} qurildi!`);
    }
    this.emitDustBurst(res.building.x, res.building.y + 1.0, res.building.z, 22, '#FFD36B', 3.6);
    this.persistSave();
    this.emitHudSnapshot();
  }

  public demolishBuilding(uid: string): void {
    this.audio.unlock();
    const res = demolishBuildingAction(uid, this.materials, this.gold, this.buildings);
    if (!res.ok) return;
    this.gold = res.gold;
    this.syncBuildingWorldAndObstacles();
    this.player.maxHp = this.computeEffectiveMaxHp();
    if (this.player.hp > this.player.maxHp) this.player.hp = this.player.maxHp;
    this.audio.playUiClick();
    this.showToast(`${res.removedName} olib tashlandi — resurslar qaytarildi`);
    this.persistSave();
    this.emitHudSnapshot();
  }

  private syncBuildingWorldAndObstacles(): void {
    this.layout.obstacles = this.layout.obstacles.filter((o) => !o.id.startsWith('bld_'));
    for (let i = 0; i < this.buildings.length; i++) {
      this.layout.obstacles.push(buildingToObstacle(this.buildings[i]));
    }
    if (this.buildingWorld) {
      this.buildingWorld.syncBuildings(this.buildings, this.textures.contactShadow);
    }
  }

  private updatePlacementPreview(): void {
    if (!this.placingType) {
      this.buildingWorld.setGhost(null, 0, 0, 0, 0, false);
      return;
    }
    const def = BUILDING_MAP[this.placingType];
    const dist = Math.max(4.6, def.radius + 3.6);
    const gx = this.player.x + Math.sin(this.player.yaw) * dist;
    const gz = this.player.z + Math.cos(this.player.yaw) * dist;
    const check = validateBuildingPlacement(
      this.placingType,
      gx,
      gz,
      this.buildings,
      this.layout.obstacles,
      this.player.y,
    );
    this.placingPreviewX = gx;
    this.placingPreviewY = check.y;
    this.placingPreviewZ = gz;
    this.placingValid = check.valid;
    this.placingReason = check.reason;
    this.buildingWorld.setGhost(
      this.placingType,
      gx,
      check.y,
      gz,
      this.placingRotY,
      check.valid,
    );
  }

  public getQuestMetrics(): QuestMetrics {
    return {
      discoveredCount: this.discovered.size,
      metNpcCount: this.metNpcs.size,
      defeatedEnemies: this.defeatedEnemies,
      defeatedBossCount: this.defeatedBosses.size,
      gatheredCount: this.gatheredCount,
      craftedCount: this.craftedCount,
      builtCount: this.buildings.length,
      completedLifeQuests: this.getCompletedLifeQuestsCount(),
      townLevel: computeTownLevel(this.buildings).level,
    };
  }

  public claimQuest(questId: string): void {
    this.audio.unlock();
    const res = claimQuestReward(questId, this.getQuestMetrics(), this.claimedQuests, this.materials);
    if (!res.ok) return;
    this.trackedQuestId = res.nextTrackedId;
    const rew = applyRewards(this.level, this.xp, this.gold, res.xpGain, res.goldGain);
    this.level = rew.level;
    this.xp = rew.xp;
    this.gold = rew.gold;
    this.player.maxHp = this.computeEffectiveMaxHp();
    if (rew.leveledUp) {
      this.player.hp = this.player.maxHp;
      this.audio.playLevelUp();
    } else {
      this.audio.playCrystalChime();
    }
    this.emitDustBurst(this.player.x, this.player.y + 1.2, this.player.z, 22, '#FFD36B', 3.4);
    this.showToast(`Mukofot: ${res.title} (+${res.xpGain} XP, +${res.goldGain} oltin)`);
    this.persistSave();
    this.emitHudSnapshot();
  }

  public setTrackedQuest(questId: string): void {
    if (!QUEST_MAP[questId] || this.claimedQuests.has(questId)) return;
    this.audio.unlock();
    this.audio.playUiClick();
    this.trackedQuestId = questId;
    this.showToast(`Kuzatilmoqda: ${QUEST_MAP[questId].title}`);
    this.persistSave();
    this.emitHudSnapshot();
  }

  public setTimeOfDay(hours: number): void {
    this.audio.unlock();
    this.audio.playUiClick();
    this.timeOfDay = wrapTimeOfDay(hours);
    this.applyAtmosphereVisuals(1.0);
    const phase = getDayPhase(this.timeOfDay);
    this.showToast(`${formatGameClock(this.timeOfDay)} · ${phase.label}`);
    this.persistSave();
    this.emitHudSnapshot();
    this.renderer.render(this.scene, this.camera);
  }

  public advanceTimeOfDay(deltaHours: number): void {
    this.setTimeOfDay(this.timeOfDay + deltaHours);
  }

  public setWeather(weather: WeatherId): void {
    this.audio.unlock();
    this.audio.playUiClick();
    this.weather = weather;
    this.audio.setWeather(weather);
    this.applyAtmosphereVisuals(1.0);
    this.updateWeatherVisuals(0.016);
    this.showToast(`Ob-havo: ${WEATHER_INFOS[weather].label}`);
    this.persistSave();
    this.emitHudSnapshot();
    this.renderer.render(this.scene, this.camera);
  }

  public cycleWeather(): void {
    this.setWeather(getNextWeather(this.weather));
  }

  private applyAtmosphereVisuals(blend: number): void {
    const targetAtmos = BIOME_ATMOS[this.lastBiomeId];
    const lp = computeLightingProfile(this.timeOfDay, this.weather);
    _tmpSkyMix.set(lp.skyMixColor);
    _tmpHorizonMix.set(lp.horizonMixColor);
    const mixAmt = lp.skyMixAmount;

    _tmpTargetTop.copy(targetAtmos.top).lerp(_tmpSkyMix, mixAmt);
    _tmpTargetMid.copy(targetAtmos.mid).lerp(_tmpSkyMix, mixAmt * 0.65).lerp(_tmpHorizonMix, mixAmt * 0.35);
    _tmpTargetHorizon.copy(targetAtmos.horizon).lerp(_tmpHorizonMix, mixAmt * 0.96);
    _tmpTargetFog.copy(targetAtmos.fog).lerp(_tmpHorizonMix, mixAmt * 0.85);
    _tmpTargetHemiSky.copy(targetAtmos.hemiSky).lerp(_tmpSkyMix, mixAmt * 0.7);
    _tmpTargetHemiGround.copy(targetAtmos.hemiGround).multiplyScalar(lp.ambientBoost);

    this.world.skyMaterial.uniforms.topColor.value.lerp(_tmpTargetTop, blend);
    this.world.skyMaterial.uniforms.midColor.value.lerp(_tmpTargetMid, blend);
    this.world.skyMaterial.uniforms.horizonColor.value.lerp(_tmpTargetHorizon, blend);
    this.fogObj.color.lerp(_tmpTargetFog, blend);
    const targetFogDensity = targetAtmos.fogDensity * lp.fogMult;
    this.fogObj.density += (targetFogDensity - this.fogObj.density) * blend;
    this.hemiLight.color.lerp(_tmpTargetHemiSky, blend);
    this.hemiLight.groundColor.lerp(_tmpTargetHemiGround, blend);
    this.hemiLight.intensity += (lp.hemiIntensity - this.hemiLight.intensity) * blend;
    this.scene.environmentIntensity += (lp.envIntensity - this.scene.environmentIntensity) * blend;
    this.rimLight.intensity += (lp.rimIntensity - this.rimLight.intensity) * blend;
    this.rimLight.color.lerp(lp.phase === 'dusk' || lp.phase === 'dawn' ? _tmpHorizonMix : _tmpSkyMix, blend * 0.35);

    _tmpSunColor.set(lp.sunColor);
    this.dirLight.color.lerp(_tmpSunColor, blend);
    this.dirLight.intensity += (lp.sunIntensity - this.dirLight.intensity) * blend;

    // Position orbiting sun & moon sky discs around player
    this.celestialGroup.position.set(this.player.x, this.player.y, this.player.z);
    const orbitR = 148;
    const sunElev = Math.sin(lp.sunAngleRad);
    const sunHoriz = Math.cos(lp.sunAngleRad);
    this.sunMesh.visible = lp.sunVisible;
    this.sunMesh.position.set(sunHoriz * orbitR * 0.82, Math.max(12, sunElev * orbitR * 0.72), -orbitR * 0.56);
    const haloMat = this.sunHaloMesh.material as THREE.MeshBasicMaterial;
    haloMat.color.set(lp.phase === 'dusk' || lp.phase === 'dawn' ? '#FF8E66' : '#FFD36B');
    haloMat.opacity = lp.phase === 'day' ? 0.28 : 0.48;

    this.moonMesh.visible = !lp.sunVisible;
    this.moonMesh.position.set(-sunHoriz * orbitR * 0.78, Math.max(26, Math.abs(sunElev) * orbitR * 0.65 + 22), -orbitR * 0.58);
  }

  private updateWeatherVisuals(dt: number): void {
    const isRain = this.weather === 'rain';
    const isPts = this.weather === 'snow' || this.weather === 'petals';
    this.rainLines.visible = isRain;
    this.weatherPoints.visible = isPts;
    if (!isRain && !isPts) return;

    const fallSpeed = isRain ? 21.0 : this.weather === 'snow' ? 2.4 : 1.7;
    const driftX = isRain ? 2.2 : this.weather === 'snow' ? 0.85 : 1.45;
    const driftZ = isRain ? 0.6 : this.weather === 'snow' ? 0.55 : 0.9;

    if (this.weather === 'snow') {
      this.weatherMat.color.set('#F4FBFF');
      this.weatherMat.size = 0.46;
      this.weatherMat.opacity = 0.94;
    } else if (this.weather === 'petals') {
      this.weatherMat.color.set('#F5A2DE');
      this.weatherMat.size = 0.54;
      this.weatherMat.opacity = 0.95;
    }

    const px = this.player.x;
    const py = this.player.y;
    const pz = this.player.z;
    for (let i = 0; i < WEATHER_PARTICLE_COUNT; i++) {
      const idx = i * 3;
      let ox = this.weatherOffsets[idx];
      let oy = this.weatherOffsets[idx + 1];
      let oz = this.weatherOffsets[idx + 2];

      oy -= fallSpeed * dt;
      ox += (driftX + Math.sin(this.elapsedTime * 1.4 + i) * (isRain ? 0.08 : 0.75)) * dt;
      oz += (driftZ + Math.cos(this.elapsedTime * 1.1 + i * 0.7) * (isRain ? 0.08 : 0.5)) * dt;

      if (oy < 0) oy += 19;
      if (ox > 20) ox -= 40;
      if (ox < -20) ox += 40;
      if (oz > 20) oz -= 40;
      if (oz < -20) oz += 40;

      this.weatherOffsets[idx] = ox;
      this.weatherOffsets[idx + 1] = oy;
      this.weatherOffsets[idx + 2] = oz;

      if (isRain) {
        const lIdx = i * 6;
        this.rainPositions[lIdx] = px + ox;
        this.rainPositions[lIdx + 1] = py + oy;
        this.rainPositions[lIdx + 2] = pz + oz;
        this.rainPositions[lIdx + 3] = px + ox + 0.16;
        this.rainPositions[lIdx + 4] = py + oy + 1.05;
        this.rainPositions[lIdx + 5] = pz + oz + 0.04;
      } else {
        this.weatherPositions[idx] = px + ox;
        this.weatherPositions[idx + 1] = py + oy;
        this.weatherPositions[idx + 2] = pz + oz;
      }
    }
    if (isRain) {
      this.rainGeo.attributes.position.needsUpdate = true;
    } else {
      this.weatherGeo.attributes.position.needsUpdate = true;
    }
  }

  private cloneLifeProgress(src: LifeProgressMap): LifeProgressMap {
    const out = createDefaultLifeProgress();
    for (const id of LIFE_ORDER) {
      const e = src[id];
      if (e) out[id] = { ...e };
    }
    return out;
  }

  private computeEffectiveMaxHp(): number {
    const equip = getEquippedBonuses(this.inventory, this.equippedWeaponUid, this.equippedArmorUid);
    const town = computeTownLevel(this.buildings);
    return (
      computeMaxHp(this.level) +
      getCombatLifeMaxHpBonus(this.activeLife, this.lifeProgress[this.activeLife].level) +
      equip.hpBonus +
      town.hpBonus
    );
  }

  private getCompletedLifeQuestsCount(): number {
    let n = 0;
    for (const id of LIFE_ORDER) {
      if (this.lifeProgress[id].questDone) n += 1;
    }
    return n;
  }

  public advanceDialogue(): void {
    if (!this.activeDialogue) return;
    this.audio.unlock();
    this.audio.playUiClick();
    if (this.activeDialogue.lineIndex + 1 < this.activeDialogue.lines.length) {
      this.activeDialogue = {
        ...this.activeDialogue,
        lineIndex: this.activeDialogue.lineIndex + 1,
      };
      this.emitHudSnapshot();
    } else {
      this.closeDialogue(true);
    }
  }

  public closeDialogue(emit = true): void {
    if (!this.activeDialogue) return;
    const npcId = this.activeDialogue.npcId;
    this.activeDialogue = null;
    for (let i = 0; i < this.npcStates.length; i++) {
      if (this.npcStates[i].def.id === npcId) {
        this.npcStates[i].talking = false;
      }
    }
    if (emit) {
      this.emitHudSnapshot();
    }
  }

  public showToast(text: string): void {
    this.toastText = text;
    this.toastTimer = 2.8;
    this.emitHudSnapshot();
  }

  public persistSave(): void {
    const payload: SaveData = {
      version: 1,
      savedAt: Date.now(),
      appearance: { ...this.appearance },
      playerPos: { x: this.player.x, y: this.player.y, z: this.player.z },
      playerYaw: this.player.yaw,
      energy: this.player.energy,
      discoveredCrystals: Array.from(this.discovered),
      metNpcs: Array.from(this.metNpcs),
      level: this.level,
      xp: this.xp,
      gold: this.gold,
      weapon: this.weapon,
      defeatedBosses: Array.from(this.defeatedBosses),
      activeLife: this.activeLife,
      lifeProgress: this.cloneLifeProgress(this.lifeProgress),
      materials: { ...this.materials },
      inventory: this.inventory.map((it) => ({ ...it })),
      equippedWeaponUid: this.equippedWeaponUid,
      equippedArmorUid: this.equippedArmorUid,
      nextItemUid: this.nextItemUid,
      buildings: this.buildings.map((b) => ({ ...b })),
      nextBuildingUid: this.nextBuildingUid,
      claimedQuests: Array.from(this.claimedQuests),
      trackedQuestId: this.trackedQuestId,
      defeatedEnemies: this.defeatedEnemies,
      gatheredCount: this.gatheredCount,
      craftedCount: this.craftedCount,
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      settings: { ...this.settings },
    };
    if (writeSave(payload)) {
      this.hasExistingSave = true;
      this.lastSavedAt = payload.savedAt;
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    maxLife: number,
    colorHex: string,
  ): void {
    const slot = this.particleSlots[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
    _tmpColor.set(colorHex);
    slot.active = true;
    slot.life = 0;
    slot.maxLife = maxLife;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.r = _tmpColor.r;
    slot.g = _tmpColor.g;
    slot.b = _tmpColor.b;
  }

  private emitDustBurst(x: number, y: number, z: number, count: number, colorHex: string, speed = 1.6): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.7);
      this.spawnParticle(
        x + Math.cos(a) * 0.2,
        y + 0.14,
        z + Math.sin(a) * 0.2,
        Math.cos(a) * spd,
        1.1 + Math.random() * 1.4,
        Math.sin(a) * spd,
        0.35 + Math.random() * 0.28,
        colorHex,
      );
    }
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particleSlots[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.particlePositions[i * 3 + 1] = -999;
        continue;
      }
      p.vy -= 4.2 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const fade = 1 - p.life / p.maxLife;
      this.particlePositions[i * 3] = p.x;
      this.particlePositions[i * 3 + 1] = p.y;
      this.particlePositions[i * 3 + 2] = p.z;
      this.particleColors[i * 3] = p.r * fade;
      this.particleColors[i * 3 + 1] = p.g * fade;
      this.particleColors[i * 3 + 2] = p.b * fade;
    }
    this.particleGeo.attributes.position.needsUpdate = true;
    this.particleGeo.attributes.color.needsUpdate = true;

    // Slow drifting golden pollen
    this.ambientPollen.rotation.y += 0.018 * dt;
    this.ambientPollen.position.y = Math.sin(this.elapsedTime * 0.5) * 0.35;
  }

  private updateCameraInstantTitle(): void {
    const angle = 0.42;
    this.camera.position.set(
      Math.sin(angle) * 20,
      9.2,
      Math.cos(angle) * 19 + 4,
    );
    this.camera.lookAt(0, 3.2, -11);
    this.currentCamPos.copy(this.camera.position);
    this.currentCamLook.set(0, 3.2, -11);
  }

  private getNearbyBeacon() {
    for (let i = 0; i < CRYSTAL_BEACONS.length; i++) {
      const b = CRYSTAL_BEACONS[i];
      if (Math.hypot(this.player.x - b.x, this.player.z - b.z) <= b.radius) {
        return b;
      }
    }
    return null;
  }

  private getNearbyInteract(): { kind: 'crystal' | 'npc' | 'pet' | 'gather'; id: string; label: string } | null {
    const beacon = this.getNearbyBeacon();
    if (beacon && !this.discovered.has(beacon.id)) {
      return { kind: 'crystal', id: beacon.id, label: beacon.label };
    }

    let bestNpc: NpcActorState | null = null;
    let bestNpcDist = 3.8;
    for (let i = 0; i < this.npcStates.length; i++) {
      const npc = this.npcStates[i];
      const d = Math.hypot(this.player.x - npc.x, this.player.z - npc.z);
      const dy = Math.abs(this.player.y - npc.y);
      if (d < bestNpcDist && dy < 3.0) {
        bestNpcDist = d;
        bestNpc = npc;
      }
    }
    if (bestNpc) {
      return { kind: 'npc', id: bestNpc.def.id, label: `${bestNpc.def.name} (Suhbat)` };
    }

    let bestNode: GatheringNodeState | null = null;
    let bestNodeDist = Infinity;
    for (let i = 0; i < this.gatheringNodes.length; i++) {
      const node = this.gatheringNodes[i];
      if (node.cooldown > 0) continue;
      const maxReach = node.kind === 'fishing_spot' ? 5.2 : 4.2;
      const d = Math.hypot(this.player.x - node.x, this.player.z - node.z);
      const dy = Math.abs(this.player.y - node.y);
      if (d < maxReach && d < bestNodeDist && dy < 3.5) {
        bestNodeDist = d;
        bestNode = node;
      }
    }
    if (bestNode) {
      const lifeName = LIFE_MAP[bestNode.lifeId].name;
      return { kind: 'gather', id: bestNode.id, label: `${bestNode.label} (${lifeName})` };
    }

    let bestPet: CreatureActorState | null = null;
    let bestPetDist = 3.2;
    for (let i = 0; i < this.creatureStates.length; i++) {
      const c = this.creatureStates[i];
      if (c.isFlying && c.species !== 'crystal_golem') continue;
      const d = Math.hypot(this.player.x - c.x, this.player.z - c.z);
      const dy = Math.abs(this.player.y - c.y);
      if (d < bestPetDist && dy < 3.0) {
        bestPetDist = d;
        bestPet = c;
      }
    }
    if (bestPet) {
      return { kind: 'pet', id: bestPet.id, label: `${bestPet.label} (Silash)` };
    }

    return null;
  }

  private spawnProjectile(
    fromPlayer: boolean,
    kind: ProjectileState['kind'],
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    damage: number,
    splashRadius: number,
    life: number,
    color: string,
  ): void {
    const p = this.projectiles[this.projectileCursor];
    this.projectileCursor = (this.projectileCursor + 1) % this.projectiles.length;
    p.active = true;
    p.fromPlayer = fromPlayer;
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.damage = damage;
    p.radius = kind === 'arrow' ? 0.35 : 0.48;
    p.splashRadius = splashRadius;
    p.life = life;
    p.color = color;
  }

  private processEnemyHits(hits: MeleeHitResult[], heavy: boolean): void {
    if (hits.length === 0) return;
    let totalXp = 0;
    let totalGold = 0;
    let killedName: string | null = null;
    let killedBoss = false;

    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      this.emitDustBurst(
        h.enemy.x,
        h.enemy.y + 0.9,
        h.enemy.z,
        h.killed ? 18 : 8,
        h.killed ? '#FFD36B' : '#FFFFFF',
        h.killed ? 3.8 : 2.5,
      );
      if (h.killed) {
        totalXp += h.xp;
        totalGold += h.gold;
        const arch = ENEMY_ARCHETYPES[h.enemy.kind];
        killedName = arch.name;
        if (arch.isBoss) {
          killedBoss = true;
          this.defeatedBosses.add(h.enemy.id);
        }
      }
    }

    if (killedName) {
      this.audio.playEnemyDefeat();
      this.defeatedEnemies += 1;
      this.materials.monster_essence = (this.materials.monster_essence ?? 0) + (killedBoss ? 3 : 1);
      const combatLife =
        LIFE_MAP[this.activeLife].category === 'combat' ? this.activeLife : 'paladin';
      const lifeRes = applyLifeAction(this.lifeProgress, combatLife, killedBoss ? 55 : 22, 1);
      const rew = applyRewards(
        this.level,
        this.xp,
        this.gold,
        totalXp + lifeRes.bonusHeroXp,
        totalGold + lifeRes.bonusGold,
      );
      this.level = rew.level;
      this.xp = rew.xp;
      this.gold = rew.gold;
      if (rew.leveledUp) {
        this.player.maxHp = this.computeEffectiveMaxHp();
        this.player.hp = this.player.maxHp;
        this.player.energy = this.player.maxEnergy;
        this.audio.playLevelUp();
        this.emitDustBurst(this.player.x, this.player.y + 1.0, this.player.z, 26, '#FFD36B', 4.2);
        this.showToast(`Daraja oshdi: Lv.${this.level}!`);
      } else {
        const lifeNote = lifeRes.questJustCompleted
          ? ` · ${LIFE_MAP[combatLife].name} topshirig‘i!`
          : lifeRes.leveledUp
            ? ` · ${LIFE_MAP[combatLife].name} Lv.${lifeRes.newLevel}!`
            : '';
        this.showToast(
          `${killedBoss ? 'BOSS yengildi: ' : ''}${killedName} (+${totalXp} XP, +${totalGold} oltin)${lifeNote}`,
        );
      }
      this.shakeIntensity = Math.max(this.shakeIntensity, killedBoss ? 0.55 : 0.2);
      this.persistSave();
    } else {
      this.audio.playHit(heavy);
      this.shakeIntensity = Math.max(this.shakeIntensity, heavy ? 0.24 : 0.11);
    }
  }

  private damagePlayer(amount: number, fromX: number, fromZ: number): void {
    if (this.invulnTimer > 0 || this.dodgeTimer > 0 || this.screen !== 'playing') return;
    this.player.hp = Math.max(0, this.player.hp - amount);
    this.invulnTimer = 0.72;
    this.hurtFlash = 0.35;
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.38);
    this.audio.playPlayerHurt();
    this.emitDustBurst(this.player.x, this.player.y + 1.0, this.player.z, 10, '#FF4B5C', 2.8);

    const dx = this.player.x - fromX;
    const dz = this.player.z - fromZ;
    const d = Math.hypot(dx, dz) || 1;
    this.player.vx = (dx / d) * 6.5;
    this.player.vz = (dz / d) * 6.5;

    if (this.player.hp <= 0) {
      this.player.hp = this.player.maxHp;
      this.player.energy = this.player.maxEnergy;
      this.player.x = SPAWN_POINT.x;
      this.player.z = SPAWN_POINT.z;
      this.player.y = groundHeightAt(SPAWN_POINT.x, SPAWN_POINT.z);
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.vz = 0;
      this.player.yaw = SPAWN_POINT.yaw;
      this.camYaw = SPAWN_POINT.yaw - Math.PI;
      this.invulnTimer = 1.5;
      this.snapCameraToGameplay();
      this.showToast('Hushdan ketdingiz — Greenhavenga qaytdingiz!');
    }
  }

  private getActiveBossHud(): BossHudInfo | null {
    for (let i = 0; i < this.enemyStates.length; i++) {
      const e = this.enemyStates[i];
      const arch = ENEMY_ARCHETYPES[e.kind];
      if (!arch.isBoss || e.state === 'dead') continue;
      if (Math.hypot(this.player.x - e.x, this.player.z - e.z) <= 26) {
        return {
          id: e.id,
          name: arch.name,
          hp: Math.ceil(e.hp),
          maxHp: e.maxHp,
          color: arch.color,
        };
      }
    }
    return null;
  }

  private findAimDirection(maxRange: number): { fx: number; fz: number } {
    const baseFx = Math.sin(this.player.yaw);
    const baseFz = Math.cos(this.player.yaw);
    let bestScore = Infinity;
    let aimX = baseFx;
    let aimZ = baseFz;

    for (let i = 0; i < this.enemyStates.length; i++) {
      const e = this.enemyStates[i];
      if (e.state === 'dead') continue;
      const dx = e.x - this.player.x;
      const dz = e.z - this.player.z;
      const d = Math.hypot(dx, dz);
      if (d > maxRange || d < 0.2) continue;
      const dot = (dx / d) * baseFx + (dz / d) * baseFz;
      if (dot > 0.65 && d < bestScore) {
        bestScore = d;
        aimX = dx / d;
        aimZ = dz / d;
      }
    }
    return { fx: aimX, fz: aimZ };
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    if (this.contextLost || document.hidden) {
      this.frameId = window.setTimeout(() => this.tick(), 250);
      return;
    }
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;

    // Optional 30 FPS throttle on real mobile devices
    if (!this.isSoftwareGl && this.settings.fpsLimit === 30 && rawDt < 0.029) {
      this.scheduleNextFrame();
      return;
    }

    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsedTime += dt;

    // Track smoothed FPS
    this.fpsAccum += rawDt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / Math.max(0.01, this.fpsAccum));
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastText = null;
      }
    }

    // Advance simulation when actively playing
    if (this.screen === 'playing') {
      const inp = this.input.consume(dt);

      // Update orbit camera angles
      this.camYaw += inp.camDeltaYaw;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + inp.camDeltaPitch, 0.08, 1.05);
      this.camDist = THREE.MathUtils.clamp(this.camDist + inp.camZoomDelta, 5.2, 16.5);

      // Combat timers
      if (this.attackTimer > 0) this.attackTimer = Math.max(0, this.attackTimer - dt);
      if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
      if (this.comboResetTimer > 0) {
        this.comboResetTimer -= dt;
        if (this.comboResetTimer <= 0) this.comboStep = 0;
      }
      if (this.dodgeCooldown > 0) this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
      if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt);
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.shakeIntensity > 0) this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.9);

      if (!this.activeDialogue && inp.weaponSwitch) {
        this.setWeapon(inp.weaponSwitch);
      }

      // Dodge roll trigger
      if (
        !this.activeDialogue &&
        inp.dodgePressed &&
        this.dodgeTimer <= 0 &&
        this.dodgeCooldown <= 0 &&
        this.player.energy >= 18
      ) {
        this.player.energy = Math.max(0, this.player.energy - 18);
        this.dodgeTimer = 0.32;
        this.dodgeCooldown = 0.64;
        const moveMag = Math.hypot(inp.moveX, inp.moveZ);
        if (moveMag > 0.1) {
          const sinY = Math.sin(this.camYaw);
          const cosY = Math.cos(this.camYaw);
          const rx = inp.moveX * cosY - inp.moveZ * sinY;
          const rz = -inp.moveX * sinY - inp.moveZ * cosY;
          const rl = Math.hypot(rx, rz) || 1;
          this.dodgeDirX = rx / rl;
          this.dodgeDirZ = rz / rl;
          this.player.yaw = Math.atan2(this.dodgeDirX, this.dodgeDirZ);
        } else {
          this.dodgeDirX = Math.sin(this.player.yaw);
          this.dodgeDirZ = Math.cos(this.player.yaw);
        }
        this.audio.playDodge();
        this.emitDustBurst(this.player.x, this.player.y, this.player.z, 10, '#FFD36B', 2.4);
      }

      // Attack trigger (Sword combo / Bow arrow / Staff magic orb)
      if (!this.activeDialogue && inp.attackPressed && this.attackCooldown <= 0 && this.dodgeTimer <= 0) {
        const wInfo = WEAPON_INFOS[this.weapon];
        if (this.player.energy >= wInfo.energyCost) {
          this.player.energy = Math.max(0, this.player.energy - wInfo.energyCost);
          this.attackCooldown = wInfo.cooldown;
          this.attackDuration = this.weapon === 'sword' ? 0.28 : 0.32;
          this.attackTimer = this.attackDuration;

          const equipBonuses = getEquippedBonuses(
            this.inventory,
            this.equippedWeaponUid,
            this.equippedArmorUid,
          );
          const weaponBonusDmg =
            equipBonuses.weaponKind === this.weapon ? equipBonuses.dmgBonus : 0;

          if (this.weapon === 'sword') {
            const lifeMult = getCombatLifeDamageMult(this.activeLife, 'sword', this.lifeProgress[this.activeLife].level);
            const hits = computeMeleeHits(
              this.player.x,
              this.player.y,
              this.player.z,
              this.player.yaw,
              this.comboStep,
              Math.max(1, Math.round(this.level * lifeMult)),
              this.enemyStates,
              weaponBonusDmg,
            );
            this.audio.playSwordSwing(this.comboStep);
            this.combat.showSlash(
              this.player.x,
              this.player.y,
              this.player.z,
              this.player.yaw,
              this.comboStep,
            );
            this.processEnemyHits(hits, this.comboStep === 2);
            this.comboStep = (this.comboStep + 1) % 3;
            this.comboResetTimer = 0.9;
          } else if (this.weapon === 'bow') {
            const aim = this.findAimDirection(wInfo.range);
            this.player.yaw = Math.atan2(aim.fx, aim.fz);
            const lifeMult = getCombatLifeDamageMult(this.activeLife, 'bow', this.lifeProgress[this.activeLife].level);
            const dmg = Math.round((wInfo.damage + computeDamageBonus(this.level) + weaponBonusDmg) * lifeMult);
            this.spawnProjectile(
              true,
              'arrow',
              this.player.x + aim.fx * 0.9,
              this.player.y + 1.15,
              this.player.z + aim.fz * 0.9,
              aim.fx * 28,
              0,
              aim.fz * 28,
              dmg,
              0,
              0.85,
              '#FFD36B',
            );
            this.audio.playBowShot();
          } else {
            const aim = this.findAimDirection(wInfo.range);
            this.player.yaw = Math.atan2(aim.fx, aim.fz);
            const lifeMult = getCombatLifeDamageMult(this.activeLife, 'staff', this.lifeProgress[this.activeLife].level);
            const dmg = Math.round((wInfo.damage + computeDamageBonus(this.level) + weaponBonusDmg) * lifeMult);
            this.spawnProjectile(
              true,
              'magic',
              this.player.x + aim.fx * 1.0,
              this.player.y + 1.25,
              this.player.z + aim.fz * 1.0,
              aim.fx * 18,
              0,
              aim.fz * 18,
              dmg,
              2.6,
              1.1,
              '#C78BFF',
            );
            this.audio.playMagicCast();
            this.emitDustBurst(
              this.player.x + aim.fx * 0.9,
              this.player.y + 1.2,
              this.player.z + aim.fz * 0.9,
              8,
              '#E98BD9',
              2.0,
            );
          }
        } else {
          this.showToast('Energiya yetarli emas!');
        }
      }

      const events = this.activeDialogue
        ? { jumped: false, landed: false, landImpact: 0, footstep: false, footstepSurface: this.player.surface }
        : this.dodgeTimer > 0
          ? (() => {
              this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
              this.player.vx = this.dodgeDirX * 14.5;
              this.player.vz = this.dodgeDirZ * 14.5;
              this.player.x += this.player.vx * dt;
              this.player.z += this.player.vz * dt;
              this.player.y = groundHeightAt(this.player.x, this.player.z, this.player.y);
              return { jumped: false, landed: false, landImpact: 0, footstep: false, footstepSurface: this.player.surface };
            })()
          : stepPlayerSimulation(
              this.player,
              {
                moveX: inp.moveX,
                moveZ: inp.moveZ,
                camYaw: this.camYaw,
                sprintHeld: inp.sprintHeld,
                jumpPressed: inp.jumpPressed,
                jumpHeld: inp.jumpHeld,
              },
              this.layout.obstacles,
              dt,
            );

      if (this.activeDialogue) {
        this.player.vx = 0;
        this.player.vz = 0;
        this.player.isSprinting = false;
      }

      if (events.jumped) {
        this.audio.playJump();
        this.emitDustBurst(
          this.player.x,
          this.player.y,
          this.player.z,
          this.player.isInWater ? 10 : 6,
          this.player.isInWater ? '#E8FAFF' : '#E8C991',
          2.1,
        );
      }
      if (events.landed) {
        this.audio.playLand(events.landImpact, this.player.isInWater);
        this.emitDustBurst(
          this.player.x,
          this.player.y,
          this.player.z,
          this.player.isInWater ? 14 : 9,
          this.player.isInWater ? '#E8FAFF' : '#E8C991',
          2.6 * events.landImpact + 0.8,
        );
      }
      if (events.footstep) {
        this.audio.playFootstep(events.footstepSurface);
        if (events.footstepSurface === 'water') {
          this.emitDustBurst(this.player.x, WATER_LEVEL, this.player.z, 4, '#E8FAFF', 1.2);
        } else if (this.player.isSprinting) {
          this.emitDustBurst(this.player.x, this.player.y, this.player.z, 3, '#E8C991', 0.9);
        }
      }

      // Advance game clock smoothly during active exploration
      this.timeOfDay = wrapTimeOfDay(this.timeOfDay + GAME_HOURS_PER_SECOND * dt);

      // Detect biome transitions and blend atmosphere smoothly
      const currentBiome = getBiomeIdAt(this.player.x, this.player.z, this.player.y);
      if (currentBiome !== this.lastBiomeId) {
        this.lastBiomeId = currentBiome;
        this.audio.setBiome(currentBiome);
        const bInfo = BIOME_INFOS.find((b) => b.id === currentBiome);
        if (bInfo) {
          this.showToast(`${bInfo.name}`);
        }
      }
      this.applyAtmosphereVisuals(1 - Math.exp(-1.6 * dt));

      // Step wildlife, NPC & enemy AI while playing
      for (let i = 0; i < this.creatureStates.length; i++) {
        stepCreatureAi(
          this.creatureStates[i],
          this.player.x,
          this.player.z,
          this.player.isSprinting,
          dt,
          this.elapsedTime,
        );
      }
      for (let i = 0; i < this.npcStates.length; i++) {
        stepNpcAi(this.npcStates[i], this.player.x, this.player.z, dt);
      }
      if (!this.activeDialogue) {
        for (let i = 0; i < this.enemyStates.length; i++) {
          const strike = stepEnemyAi(
            this.enemyStates[i],
            this.player.x,
            this.player.y,
            this.player.z,
            dt,
            this.elapsedTime,
          );
          if (strike) {
            if (strike.isRanged) {
              const dx = this.player.x - strike.enemy.x;
              const dz = this.player.z - strike.enemy.z;
              const d = Math.hypot(dx, dz) || 1;
              this.spawnProjectile(
                false,
                'enemy_orb',
                strike.enemy.x,
                strike.enemy.y + 0.4,
                strike.enemy.z,
                (dx / d) * 11.5,
                0,
                (dz / d) * 11.5,
                strike.damage,
                0,
                2.0,
                '#FF4B5C',
              );
            } else {
              const d = Math.hypot(this.player.x - strike.enemy.x, this.player.z - strike.enemy.z);
              this.emitDustBurst(
                strike.enemy.x,
                strike.enemy.y + 0.3,
                strike.enemy.z,
                12,
                '#FF7B54',
                3.2,
              );
              if (d <= strike.radius) {
                this.damagePlayer(strike.damage, strike.enemy.x, strike.enemy.z);
              }
            }
          }
        }
        const projRes = stepProjectiles(
          this.projectiles,
          this.enemyStates,
          this.player.x,
          this.player.y,
          this.player.z,
          dt,
        );
        if (projRes.enemyHits.length > 0) {
          this.processEnemyHits(projRes.enemyHits, true);
        }
        if (projRes.playerHitDamage > 0) {
          this.damagePlayer(projRes.playerHitDamage, projRes.hitX, projRes.hitZ);
        }
      }

      // Step gathering respawn timers
      stepGatheringNodes(this.gatheringNodes, dt);

      // Handle context interaction (Placement confirm / Crystal discovery / NPC dialogue / Gathering / Creature petting)
      if (this.placingType && inp.interactPressed) {
        this.confirmPlacement();
      } else if (!this.activeDialogue && !this.placingType) {
        const nearbyBeacon = this.getNearbyBeacon();
        if (
          nearbyBeacon &&
          !this.discovered.has(nearbyBeacon.id) &&
          (inp.interactPressed ||
            Math.hypot(this.player.x - nearbyBeacon.x, this.player.z - nearbyBeacon.z) < 2.2)
        ) {
          this.discovered.add(nearbyBeacon.id);
          this.audio.playCrystalChime();
          const by =
            nearbyBeacon.biome === 'sky'
              ? SKY_ISLAND_HEIGHT + 1.5
              : groundHeightAt(nearbyBeacon.x, nearbyBeacon.z) + 1.5;
          this.emitDustBurst(nearbyBeacon.x, by, nearbyBeacon.z, 26, '#FFD36B', 4.5);
          this.emitDustBurst(nearbyBeacon.x, by, nearbyBeacon.z, 18, nearbyBeacon.color, 3.8);
          this.showToast(`Kashf etildi: ${nearbyBeacon.label}!`);
          this.persistSave();
        } else if (inp.interactPressed) {
          const interact = this.getNearbyInteract();
          if (interact?.kind === 'npc') {
            const npc = this.npcStates.find((n) => n.def.id === interact.id);
            if (npc) {
              npc.talking = true;
              const isNew = !this.metNpcs.has(npc.def.id);
              this.metNpcs.add(npc.def.id);
              npc.met = true;
              this.activeDialogue = {
                npcId: npc.def.id,
                name: npc.def.name,
                role: npc.def.role,
                color: npc.def.color,
                lines: npc.def.lines,
                lineIndex: 0,
              };
              this.audio.playNpcGreet();
              this.emitDustBurst(npc.x, npc.y + 1.4, npc.z, 10, '#FFD36B', 2.0);
              if (isNew) {
                this.persistSave();
              }
              this.emitHudSnapshot();
            }
          } else if (interact?.kind === 'gather') {
            const node = this.gatheringNodes.find((n) => n.id === interact.id);
            if (node) {
              const res = harvestGatheringNode(node, this.materials, this.lifeProgress);
              if (res.ok) {
                this.gatheredCount += 1;
                const sKind =
                  node.kind === 'tree_oak'
                    ? 'wood'
                    : node.kind === 'ore_iron' || node.kind === 'ore_crystal'
                      ? 'ore'
                      : node.kind === 'fishing_spot'
                        ? 'fish'
                        : 'herb';
                this.audio.playGather(sKind);
                const rew = applyRewards(
                  this.level,
                  this.xp,
                  this.gold,
                  node.heroXp + res.lifeResult.bonusHeroXp,
                  node.gold + res.lifeResult.bonusGold,
                );
                this.level = rew.level;
                this.xp = rew.xp;
                this.gold = rew.gold;
                if (rew.leveledUp) {
                  this.player.maxHp = this.computeEffectiveMaxHp();
                  this.player.hp = this.player.maxHp;
                  this.audio.playLevelUp();
                }
                const m1 = MATERIAL_INFOS[node.yieldPrimary];
                const extra =
                  node.yieldSecondary && res.secondaryQty > 0
                    ? `, +${res.secondaryQty} ${MATERIAL_INFOS[node.yieldSecondary].name}`
                    : '';
                const lifeNote = res.lifeResult.questJustCompleted
                  ? ` · ${LIFE_MAP[node.lifeId].name} topshirig‘i!`
                  : res.lifeResult.leveledUp
                    ? ` · ${LIFE_MAP[node.lifeId].name} Lv.${res.lifeResult.newLevel}!`
                    : '';
                this.emitDustBurst(node.x, node.y + 0.85, node.z, 14, m1.color, 3.0);
                this.showToast(`+${res.primaryQty} ${m1.name}${extra}${lifeNote}`);
                this.persistSave();
              }
            }
          } else if (interact?.kind === 'pet') {
            const creature = this.creatureStates.find((c) => c.id === interact.id);
            if (creature) {
              creature.happyTimer = 0.85;
              this.audio.playPetChime();
              this.emitDustBurst(creature.x, creature.y + 0.7, creature.z, 9, '#FFD36B', 2.2);
              this.emitDustBurst(creature.x, creature.y + 0.8, creature.z, 7, '#E98BD9', 1.8);
              this.showToast(`${creature.label} xursand bo‘ldi!`);
            }
          }
        }
      }

      // Auto-save every 6 seconds while exploring
      this.saveTimer += dt;
      if (this.saveTimer >= 6.0) {
        this.saveTimer = 0;
        this.persistSave();
      }

      // Update directional shadow frustum to follow player smoothly
      this.dirLight.position.set(this.player.x + 26, 40, this.player.z - 22);
      this.dirLight.target.position.set(this.player.x, this.player.y, this.player.z);

      // Update third-person camera with terrain collision pull-in
      const horiz = Math.cos(this.camPitch) * this.camDist;
      const vert = Math.sin(this.camPitch) * this.camDist + 1.85;
      _tmpVec.set(
        this.player.x + Math.sin(this.camYaw) * horiz,
        this.player.y + vert,
        this.player.z + Math.cos(this.camYaw) * horiz,
      );
      const camGround = groundHeightAt(_tmpVec.x, _tmpVec.z) + 0.9;
      if (_tmpVec.y < camGround) _tmpVec.y = camGround;

      _tmpLook.set(this.player.x, this.player.y + 1.45, this.player.z);
      const camLerp = 1 - Math.exp(-9.5 * dt);
      this.currentCamPos.lerp(_tmpVec, camLerp);
      this.currentCamLook.lerp(_tmpLook, 1 - Math.exp(-12 * dt));

      const targetFov = this.player.isSprinting ? 64 : 58;
      if (Math.abs(this.camera.fov - targetFov) > 0.1) {
        this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-6 * dt));
        this.camera.updateProjectionMatrix();
      }
    } else if (this.screen === 'title') {
      // Atmospheric live world orbit framing hero, bridge & Crystal Shrine
      const orbitAngle = Math.sin(this.elapsedTime * 0.13) * 0.65 + 0.42;
      _tmpVec.set(Math.sin(orbitAngle) * 21, 9.0 + Math.sin(this.elapsedTime * 0.25) * 0.6, Math.cos(orbitAngle) * 19 + 3);
      _tmpLook.set(-2.5, 3.0, -10.5);
      const lerp = 1 - Math.exp(-2.8 * dt);
      this.currentCamPos.lerp(_tmpVec, lerp);
      this.currentCamLook.lerp(_tmpLook, lerp);
    } else if (this.screen === 'character') {
      // Showcase camera right in front of the hero for live customization
      const faceAngle = this.player.yaw + this.customizerRotOffset;
      const fx = Math.sin(faceAngle);
      const fz = Math.cos(faceAngle);
      const rx = fz;
      const rz = -fx;
      _tmpVec.set(
        this.player.x + fx * 3.6 + rx * 0.72,
        this.player.y + 1.48,
        this.player.z + fz * 3.6 + rz * 0.72,
      );
      _tmpLook.set(
        this.player.x + rx * 0.65,
        this.player.y + 1.08,
        this.player.z + rz * 0.65,
      );
      const lerp = 1 - Math.exp(-8.5 * dt);
      this.currentCamPos.lerp(_tmpVec, lerp);
      this.currentCamLook.lerp(_tmpLook, lerp);
    }

    this.camera.position.copy(this.currentCamPos);
    if (this.shakeIntensity > 0.005) {
      this.camera.position.x += Math.sin(this.elapsedTime * 70) * this.shakeIntensity * 0.45;
      this.camera.position.y += Math.cos(this.elapsedTime * 82) * this.shakeIntensity * 0.35;
    }
    this.camera.lookAt(this.currentCamLook);

    // Sync hero rig transform & distance-based animation
    const speed = Math.hypot(this.player.vx, this.player.vz);
    this.hero.root.position.set(this.player.x, this.player.y, this.player.z);
    this.hero.root.rotation.y = this.player.yaw;
    const heightAboveGround = Math.max(0, this.player.y - groundHeightAt(this.player.x, this.player.z));
    const shadowScale = Math.max(0.45, 1 - heightAboveGround * 0.14);
    this.hero.shadowDisc.scale.setScalar(shadowScale);
    this.hero.shadowDisc.position.y = -heightAboveGround + 0.04;
    this.hero.updateAnimation(
      dt,
      this.elapsedTime,
      this.player.walkPhase,
      this.screen === 'playing' ? speed : 0,
      this.player.isGrounded,
      this.player.isSprinting,
      this.player.squashY,
      this.attackDuration > 0 ? this.attackTimer / this.attackDuration : 0,
      this.comboStep === 0 ? 2 : this.comboStep - 1,
      this.dodgeTimer > 0,
      1 - this.dodgeTimer / 0.32,
      this.hurtFlash,
    );

    // Animate world, creatures, NPCs, enemies, projectiles & pooled particles
    this.world.updateWorld(this.elapsedTime, dt, this.discovered);
    for (let i = 0; i < this.entities.creatures.length; i++) {
      this.entities.creatures[i].updateVisual(this.elapsedTime);
    }
    for (let i = 0; i < this.entities.npcs.length; i++) {
      this.entities.npcs[i].updateVisual(this.elapsedTime);
    }
    for (let i = 0; i < this.combat.enemies.length; i++) {
      this.combat.enemies[i].updateVisual(this.elapsedTime, this.camera.position);
    }
    for (let i = 0; i < this.gathering.nodes.length; i++) {
      this.gathering.nodes[i].updateVisual(this.elapsedTime);
    }
    this.buildingWorld.updateVisuals(this.elapsedTime);
    if (this.placingType && this.screen === 'playing') {
      this.updatePlacementPreview();
    }
    this.combat.updateSlash(dt);
    this.combat.syncProjectiles(this.projectiles);
    this.updateParticles(dt);
    this.updateWeatherVisuals(dt);

    // Render frame
    this.renderer.render(this.scene, this.camera);

    // Throttled HUD update (<= 10 Hz)
    this.hudTimer += dt;
    if (this.hudTimer >= 0.1) {
      this.hudTimer = 0;
      this.emitHudSnapshot();
    }

    this.scheduleNextFrame();
  }

  private emitHudSnapshot(): void {
    const nearby = this.getNearbyBeacon();
    const nearbyLabel =
      nearby && !this.discovered.has(nearby.id) ? nearby.label : null;
    const nearbyInteract = this.activeDialogue ? null : this.getNearbyInteract();
    const biomeId = getBiomeIdAt(this.player.x, this.player.z, this.player.y);
    const equipBonuses = getEquippedBonuses(
      this.inventory,
      this.equippedWeaponUid,
      this.equippedArmorUid,
    );
    this.callbacks.onHudUpdate({
      screen: this.screen,
      x: this.player.x,
      y: this.player.y,
      z: this.player.z,
      yaw: this.player.yaw,
      camYaw: this.camYaw,
      speed: Math.hypot(this.player.vx, this.player.vz),
      hp: Math.round(this.player.hp),
      maxHp: Math.round(this.player.maxHp),
      energy: Math.round(this.player.energy),
      maxEnergy: Math.round(this.player.maxEnergy),
      isGrounded: this.player.isGrounded,
      isSprinting: this.player.isSprinting,
      isInWater: this.player.isInWater,
      surface: this.player.surface,
      biomeId,
      zoneName: getZoneNameAt(this.player.x, this.player.z, this.player.y),
      fps: this.currentFps,
      discoveredCount: this.discovered.size,
      totalCrystals: CRYSTAL_BEACONS.length,
      discoveredCrystalIds: Array.from(this.discovered),
      metNpcCount: this.metNpcs.size,
      totalNpcs: this.npcStates.length,
      nearbyCrystalLabel: nearbyLabel,
      nearbyInteract,
      activeDialogue: this.activeDialogue ? { ...this.activeDialogue } : null,
      level: this.level,
      xp: this.xp,
      xpToNext: xpForLevel(this.level),
      gold: this.gold,
      weapon: this.weapon,
      isDodging: this.dodgeTimer > 0,
      activeBoss: this.getActiveBossHud(),
      defeatedBossCount: this.defeatedBosses.size,
      totalBosses: 2,
      activeLife: this.activeLife,
      activeLifeLevel: this.lifeProgress[this.activeLife].level,
      lifeProgress: this.cloneLifeProgress(this.lifeProgress),
      materials: { ...this.materials },
      completedLifeQuests: this.getCompletedLifeQuestsCount(),
      inventory: this.inventory.map((it) => ({ ...it })),
      equippedWeaponUid: this.equippedWeaponUid,
      equippedArmorUid: this.equippedArmorUid,
      equippedDmgBonus: equipBonuses.dmgBonus,
      equippedHpBonus: equipBonuses.hpBonus,
      buildings: this.buildings.map((b) => ({ ...b })),
      ...(() => {
        const t = computeTownLevel(this.buildings);
        return {
          townLevel: t.level,
          townXp: t.xp,
          townNextXp: t.nextLevelXp,
          townHpBonus: t.hpBonus,
        };
      })(),
      placingBuilding: this.placingType
        ? {
            type: this.placingType,
            name: BUILDING_MAP[this.placingType].name,
            valid: this.placingValid,
            reason: this.placingReason,
            rotDeg: Math.round(((this.placingRotY * 180) / Math.PI) % 360),
          }
        : null,
      claimedQuests: Array.from(this.claimedQuests),
      trackedQuestId: this.trackedQuestId,
      claimableQuestCount: countClaimableQuests(this.getQuestMetrics(), this.claimedQuests),
      defeatedEnemies: this.defeatedEnemies,
      gatheredCount: this.gatheredCount,
      craftedCount: this.craftedCount,
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      dayPhaseLabel: getDayPhase(this.timeOfDay).label,
      lastSavedAt: this.lastSavedAt,
      hasSave: this.hasExistingSave,
      toastText: this.toastText,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.input.detach();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerUpBound);
    dom.removeEventListener('wheel', this.onWheelBound);
    dom.removeEventListener('webglcontextlost', this.onContextLostBound);
    dom.removeEventListener('webglcontextrestored', this.onContextRestoredBound);
    window.removeEventListener('pagehide', this.onPageHideBound);
    document.removeEventListener('visibilitychange', this.onVisibilitySaveBound);

    this.world.dispose();
    this.entities.dispose();
    this.combat.dispose();
    this.gathering.dispose();
    this.buildingWorld.dispose();
    this.hero.dispose();
    this.textures.dispose();
    this.particleGeo.dispose();
    this.ambientPollen.geometry.dispose();
    this.weatherGeo.dispose();
    this.weatherMat.dispose();
    this.rainGeo.dispose();
    this.rainMat.dispose();
    this.sunMesh.geometry.dispose();
    (this.sunMesh.material as THREE.Material).dispose();
    this.sunHaloMesh.geometry.dispose();
    (this.sunHaloMesh.material as THREE.Material).dispose();
    this.moonMesh.geometry.dispose();
    (this.moonMesh.material as THREE.Material).dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
