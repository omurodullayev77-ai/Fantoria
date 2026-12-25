import * as THREE from 'three';
import {
  BRIDGE_ARCH_HEIGHT,
  BRIDGE_CENTER_X,
  BRIDGE_CENTER_Z,
  BRIDGE_DECK_BASE_Y,
  BRIDGE_HALF_LENGTH,
  BRIDGE_HALF_WIDTH,
  CRYSTAL_BEACONS,
  DESERT_TEMPLE_CENTER,
  FROZEN_POND_CENTER,
  FROZEN_POND_RADIUS,
  getBiomeWeights,
  groundHeightAt,
  MINE_CENTER,
  pathFactorAt,
  rawTerrainHeightAt,
  SHRINE_CENTER,
  SHRINE_HEIGHT,
  SHRINE_PLAZA_RADIUS,
  SKY_BRIDGE_END,
  SKY_BRIDGE_HALF_WIDTH,
  SKY_BRIDGE_START,
  SKY_ISLAND_CENTER,
  SKY_ISLAND_HEIGHT,
  SKY_ISLAND_RADIUS,
  WATER_LEVEL,
  WORLD_VISUAL_RADIUS,
  type WorldLayoutData,
} from './worldMath';
import type { ProceduralTextures } from './textures';

export interface BeaconVisual {
  id: string;
  crystalMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  beamMesh: THREE.Mesh;
  discovered: boolean;
  baseY: number;
  phase: number;
}

interface ButterflyActor {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  centerX: number;
  centerY: number;
  centerZ: number;
  radius: number;
  speed: number;
  phase: number;
}

export interface WorldHandles {
  group: THREE.Group;
  waterMaterial: THREE.ShaderMaterial;
  waterfallMaterial: THREE.ShaderMaterial;
  skyMaterial: THREE.ShaderMaterial;
  shrineCrystal: THREE.Group;
  shrineHalo: THREE.Mesh;
  skyCrystal: THREE.Group;
  clouds: THREE.Group[];
  beacons: BeaconVisual[];
  updateWorld: (time: number, dt: number, discoveredIds: Set<string>) => void;
  dispose: () => void;
}

function buildSkyDome(matTarget: { m: THREE.Material[] }): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#1F79C7') },
      midColor: { value: new THREE.Color('#5EC9F2') },
      horizonColor: { value: new THREE.Color('#D5F4FF') },
      sunDir: { value: new THREE.Vector3(0.55, 0.42, -0.72).normalize() },
      sunColor: { value: new THREE.Color('#FFE494') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.25, h));
        col = mix(col, topColor, smoothstep(0.25, 0.82, h));
        float sunAmt = max(dot(dir, sunDir), 0.0);
        col += sunColor * pow(sunAmt, 12.0) * 0.34;
        col += vec3(1.0, 0.98, 0.88) * smoothstep(0.996, 0.9992, sunAmt) * 0.95;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  matTarget.m.push(mat);
  return mat;
}

export function buildGreenhavenWorld(
  layout: WorldLayoutData,
  textures: ProceduralTextures,
  isSoftwareGl: boolean,
): WorldHandles {
  const group = new THREE.Group();
  group.name = 'FantoriaOpenWorld';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // --- 1. SKY DOME ---
  const skyGeo = trackGeo(new THREE.SphereGeometry(320, 28, 18));
  const skyMaterial = buildSkyDome({ m: materials });
  const skyMesh = new THREE.Mesh(skyGeo, skyMaterial);
  skyMesh.renderOrder = -10;
  group.add(skyMesh);

  // --- 2. 5-BIOME BLENDED TERRAIN MESH ---
  const segs = isSoftwareGl ? 112 : 144;
  const size = WORLD_VISUAL_RADIUS * 2;
  const terrainGeo = trackGeo(new THREE.PlaneGeometry(size, size, segs, segs));
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);

  const cGrass = new THREE.Color('#47A83A');
  const cLeaf = new THREE.Color('#74C64E');
  const cForest = new THREE.Color('#1F7039');
  const cEmerald = new THREE.Color('#138A68');
  const cSand = new THREE.Color('#E3BC76');
  const cDesertDeep = new THREE.Color('#CC9152');
  const cEarth = new THREE.Color('#8F5A38');
  const cStone = new THREE.Color('#6F7E91');
  const cSnow = new THREE.Color('#E9F4FA');
  const cIceTint = new THREE.Color('#A8DAF2');
  const cMysticMoss = new THREE.Color('#1E6F5E');
  const cMysticGlade = new THREE.Color('#494284');
  const tmpColor = new THREE.Color();
  const mtnColor = new THREE.Color();
  const desColor = new THREE.Color();
  const forColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = rawTerrainHeightAt(x, z);
    posAttr.setY(i, y);

    const bw = getBiomeWeights(x, z);
    const r = Math.hypot(x, z);
    const noise = Math.sin(x * 0.14) * Math.cos(z * 0.13) * 0.5 + 0.5;
    const pFactor = pathFactorAt(x, z);

    // Base Greenhaven grass
    tmpColor.copy(cGrass).lerp(cLeaf, noise * 0.55);
    if (x > -42 && x < 40 && y < WATER_LEVEL - 0.1) {
      tmpColor.copy(cSand).lerp(cEmerald, 0.32);
    } else if (x > -42 && x < 40 && y < WATER_LEVEL + 0.4) {
      tmpColor.copy(cSand).lerp(cGrass, Math.max(0, (y - (WATER_LEVEL - 0.1)) / 0.5));
    }

    // Crystal Mountains snow/frost tint
    mtnColor.copy(cSnow).lerp(cIceTint, noise * 0.32);
    if (y > 6.5) mtnColor.lerp(cStone, 0.25);

    // Sunset Desert warm dunes
    desColor.copy(cSand).lerp(cDesertDeep, noise * 0.42);

    // Mystic Forest deep enchanted emerald-violet moss
    forColor.copy(cMysticMoss).lerp(cMysticGlade, noise * 0.48);

    // Blend smoothly across regions
    tmpColor.setRGB(
      tmpColor.r * bw.greenhaven + mtnColor.r * bw.mountains + desColor.r * bw.desert + forColor.r * bw.forest,
      tmpColor.g * bw.greenhaven + mtnColor.g * bw.mountains + desColor.g * bw.desert + forColor.g * bw.forest,
      tmpColor.b * bw.greenhaven + mtnColor.b * bw.mountains + desColor.b * bw.desert + forColor.b * bw.forest,
    );

    // Connecting trails
    if (pFactor > 0.05) {
      const trailCol = bw.desert > 0.5 ? cDesertDeep : bw.mountains > 0.5 ? cStone : cEarth;
      tmpColor.lerp(trailCol, pFactor * 0.55);
    }

    // Outer mountain rim stone & snow peaks
    if (r > 94) {
      const rimRock = THREE.MathUtils.clamp((y - 9) / 14, 0, 1);
      tmpColor.lerp(cStone, rimRock * 0.7);
      if (y > 22) {
        tmpColor.lerp(cSnow, THREE.MathUtils.clamp((y - 22) / 10, 0, 0.92));
      }
    } else if (y > 16.5) {
      tmpColor.lerp(cSnow, THREE.MathUtils.clamp((y - 16.5) / 8, 0, 0.85));
    } else if (bw.mountains < 0.2 && r > 78) {
      tmpColor.lerp(cForest, 0.3);
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
      bumpMap: textures.grassBump,
      bumpScale: 0.07,
    }),
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Shared materials
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: textures.woodMap,
      bumpMap: textures.woodBump,
      bumpScale: 0.04,
      roughness: 0.82,
      metalness: 0.02,
    }),
  );
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5E3823', roughness: 0.86, metalness: 0.03 }));
  const stoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: textures.stoneMap,
      bumpMap: textures.stoneBump,
      bumpScale: 0.05,
      roughness: 0.78,
      metalness: 0.05,
    }),
  );
  const sandstoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#E2BA78', bumpMap: textures.stoneBump, bumpScale: 0.045, roughness: 0.84 }),
  );
  const goldTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFD36B', roughness: 0.3, metalness: 0.82 }));
  const grandCrystalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#65CFFF',
      emissive: '#3C9FE8',
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.94,
      transmission: isSoftwareGl ? 0 : 0.4,
    }),
  );
  const purpleCryMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#985CEB',
      emissive: '#7E45D4',
      emissiveIntensity: 0.42,
      roughness: 0.16,
      metalness: 0.15,
      clearcoat: 1.0,
    }),
  );

  // --- 3. ANIMATED TURQUOISE RIVER (Greenhaven) ---
  const waterGeo = trackGeo(new THREE.PlaneGeometry(78, 36, 48, 12));
  waterGeo.rotateX(-Math.PI / 2);
  const waterMaterial = trackMat(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uShallow: { value: new THREE.Color('#28C9C1') },
        uDeep: { value: new THREE.Color('#176B9A') },
        uFoam: { value: new THREE.Color('#F4FBFF') },
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        void main() {
          vec3 p = position;
          p.y += sin(p.x * 0.45 + uTime * 2.1) * 0.045 + cos(p.z * 0.65 - uTime * 1.7) * 0.035;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uShallow;
        uniform vec3 uDeep;
        uniform vec3 uFoam;
        varying vec3 vWorldPos;
        void main() {
          float w1 = sin(vWorldPos.x * 0.9 - uTime * 2.0 + sin(vWorldPos.z * 0.7) * 1.4);
          float w2 = cos(vWorldPos.z * 1.3 + uTime * 1.4 + vWorldPos.x * 0.4);
          float ripple = (w1 * 0.5 + w2 * 0.5) * 0.5 + 0.5;
          vec3 col = mix(uDeep, uShallow, 0.45 + ripple * 0.55);
          float foamLine = smoothstep(0.84, 0.97, ripple);
          col = mix(col, uFoam, foamLine * 0.52);
          float shimmer = smoothstep(0.92, 1.0, sin(vWorldPos.x * 2.4 + uTime * 2.8) * cos(vWorldPos.z * 2.1 - uTime * 2.2));
          col += vec3(1.0, 0.98, 0.9) * shimmer * 0.45;
          gl_FragColor = vec4(col, 0.85);
        }
      `,
    }),
  );
  const waterMesh = new THREE.Mesh(waterGeo, waterMaterial);
  waterMesh.position.set(0, WATER_LEVEL, -4.5);
  waterMesh.renderOrder = 1;
  group.add(waterMesh);

  // --- 4. ARCHED WOODEN BRIDGE ---
  const bridgeGroup = new THREE.Group();
  const plankCount = 30;
  const plankGeo = trackGeo(new THREE.BoxGeometry(BRIDGE_HALF_WIDTH * 2, 0.24, 0.72));
  for (let i = 0; i < plankCount; i++) {
    const t = i / (plankCount - 1);
    const norm = t * 2 - 1;
    const z = BRIDGE_CENTER_Z + norm * BRIDGE_HALF_LENGTH;
    const arch = Math.cos(norm * Math.PI * 0.5);
    const y = BRIDGE_DECK_BASE_Y + arch * arch * BRIDGE_ARCH_HEIGHT - 0.12;
    const slope = -Math.sin(norm * Math.PI) * (Math.PI * 0.5) * (BRIDGE_ARCH_HEIGHT / BRIDGE_HALF_LENGTH);
    const plank = new THREE.Mesh(plankGeo, i % 2 === 0 ? woodMat : darkWoodMat);
    plank.position.set(BRIDGE_CENTER_X, y, z);
    plank.rotation.x = Math.atan(slope);
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridgeGroup.add(plank);
  }
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 1.35, 8));
  const lanternGeo = trackGeo(new THREE.OctahedronGeometry(0.18, 0));
  const lanternMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#FFD36B', emissive: '#FFBE4F', emissiveIntensity: 0.9, roughness: 0.25 }),
  );
  for (const side of [-1, 1]) {
    const sx = BRIDGE_CENTER_X + side * (BRIDGE_HALF_WIDTH - 0.35);
    const archPts: THREE.Vector3[] = [];
    const railPoints: THREE.Vector3[] = [];
    const rx = BRIDGE_CENTER_X + side * (BRIDGE_HALF_WIDTH - 0.12);
    for (let i = 0; i <= 6; i++) {
      const norm = (i / 6) * 2 - 1;
      const z = BRIDGE_CENTER_Z + norm * BRIDGE_HALF_LENGTH;
      const arch = Math.cos(norm * Math.PI * 0.5);
      const deckY = BRIDGE_DECK_BASE_Y + arch * arch * BRIDGE_ARCH_HEIGHT;
      archPts.push(new THREE.Vector3(sx, deckY - 0.28, z));
      const post = new THREE.Mesh(postGeo, darkWoodMat);
      post.position.set(rx, deckY + 0.55, z);
      post.castShadow = true;
      bridgeGroup.add(post);
      railPoints.push(new THREE.Vector3(rx, deckY + 1.05, z));
      if (i === 0 || i === 3 || i === 6) {
        const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.1, 0.36)), goldTrimMat);
        cap.position.set(rx, deckY + 1.24, z);
        bridgeGroup.add(cap);
        const lamp = new THREE.Mesh(lanternGeo, lanternMat);
        lamp.position.set(rx, deckY + 1.48, z);
        bridgeGroup.add(lamp);
      }
    }
    bridgeGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 20, 0.18, 8, false)), darkWoodMat));
    const rail = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPoints), 20, 0.085, 8, false)), darkWoodMat);
    rail.castShadow = true;
    bridgeGroup.add(rail);
  }
  const abutGeo = trackGeo(new THREE.BoxGeometry(BRIDGE_HALF_WIDTH * 2.15, 2.4, 1.8));
  for (const end of [-1, 1]) {
    const abut = new THREE.Mesh(abutGeo, stoneMat);
    abut.position.set(BRIDGE_CENTER_X, BRIDGE_DECK_BASE_Y - 0.85, BRIDGE_CENTER_Z + end * (BRIDGE_HALF_LENGTH + 0.1));
    abut.receiveShadow = true;
    bridgeGroup.add(abut);
  }
  group.add(bridgeGroup);

  // --- 5. GREENHAVEN CRYSTAL SHRINE ---
  const shrineGroup = new THREE.Group();
  shrineGroup.position.set(SHRINE_CENTER.x, SHRINE_HEIGHT, SHRINE_CENTER.z);
  const plaza = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(SHRINE_PLAZA_RADIUS - 0.4, SHRINE_PLAZA_RADIUS + 0.8, 0.65, 28)), stoneMat);
  plaza.position.y = -0.2;
  plaza.receiveShadow = true;
  shrineGroup.add(plaza);
  const plazaTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(SHRINE_PLAZA_RADIUS - 0.55, 0.18, 8, 40)), goldTrimMat);
  plazaTrim.rotation.x = Math.PI / 2;
  plazaTrim.position.y = 0.12;
  shrineGroup.add(plazaTrim);
  const pedBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 1.95, 0.9, 8)), stoneMat);
  pedBase.position.y = 0.55;
  pedBase.castShadow = true;
  const pedCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.62, 1.48, 0.28, 8)), goldTrimMat);
  pedCap.position.y = 1.08;
  shrineGroup.add(pedBase, pedCap);

  const shrineCrystal = new THREE.Group();
  shrineCrystal.position.y = 3.55;
  const mainSpire = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.18, 0)), grandCrystalMat);
  mainSpire.scale.set(0.82, 2.05, 0.82);
  mainSpire.castShadow = true;
  shrineCrystal.add(mainSpire);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.3;
    const shard = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.46, 0)), i % 2 === 0 ? purpleCryMat : grandCrystalMat);
    shard.scale.set(0.62, 1.55, 0.62);
    shard.position.set(Math.cos(a) * 0.95, -0.45 + (i % 2) * 0.3, Math.sin(a) * 0.95);
    shard.rotation.set(Math.sin(a) * 0.38, a, -Math.cos(a) * 0.38);
    shrineCrystal.add(shard);
  }
  shrineGroup.add(shrineCrystal);
  const shrineHalo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.05, 0.075, 10, 40)), goldTrimMat);
  shrineHalo.position.y = 3.55;
  shrineGroup.add(shrineHalo);

  const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.48, 0.62, 5.4, 8));
  const pillarCapGeo = trackGeo(new THREE.BoxGeometry(1.38, 0.42, 1.38));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const px = Math.cos(a) * 6.4;
    const pz = Math.sin(a) * 6.4;
    const pillar = new THREE.Mesh(pillarGeo, stoneMat);
    pillar.position.set(px, 2.75, pz);
    pillar.castShadow = true;
    const cap = new THREE.Mesh(pillarCapGeo, goldTrimMat);
    cap.position.set(px, 5.55, pz);
    const orb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 0)), grandCrystalMat);
    orb.position.set(px, 6.18, pz);
    shrineGroup.add(pillar, cap, orb);
  }
  group.add(shrineGroup);

  // --- 6. BIOME 2: CRYSTAL MOUNTAINS (Frozen Pond + Crystal Mine Arch) ---
  const pondY = rawTerrainHeightAt(FROZEN_POND_CENTER.x, FROZEN_POND_CENTER.z) + 0.16;
  const pondMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#7CE4FF',
      emissive: '#3CA4DB',
      emissiveIntensity: 0.18,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const frozenPond = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(FROZEN_POND_RADIUS - 0.5, 28)), pondMat);
  frozenPond.rotation.x = -Math.PI / 2;
  frozenPond.position.set(FROZEN_POND_CENTER.x, pondY, FROZEN_POND_CENTER.z);
  frozenPond.receiveShadow = true;
  group.add(frozenPond);

  // Mine entrance arch with timber beams & crystal glow
  const mineGroup = new THREE.Group();
  const mineY = rawTerrainHeightAt(MINE_CENTER.x, MINE_CENTER.z);
  mineGroup.position.set(MINE_CENTER.x, mineY - 0.2, MINE_CENTER.z);
  mineGroup.rotation.y = Math.PI * 0.25;
  const mineRockMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5D6C80', roughness: 0.92 }));
  const mineMound = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(4.8, 1)), mineRockMat);
  mineMound.scale.set(1.3, 0.9, 1.0);
  mineMound.position.set(0, 2.1, -1.6);
  mineGroup.add(mineMound);
  const darkOpening = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.2, 3.2, 0.6)),
    trackMat(new THREE.MeshBasicMaterial({ color: '#101B3C' })),
  );
  darkOpening.position.set(0, 1.6, 1.6);
  mineGroup.add(darkOpening);
  for (const sx of [-1.75, 1.75]) {
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 3.8, 0.45)), darkWoodMat);
    beam.position.set(sx, 1.9, 1.9);
    mineGroup.add(beam);
  }
  const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.3, 0.52, 0.55)), darkWoodMat);
  lintel.position.set(0, 3.7, 1.9);
  mineGroup.add(lintel);
  const mineLamp = new THREE.Mesh(lanternGeo, lanternMat);
  mineLamp.position.set(0, 3.25, 2.25);
  mineGroup.add(mineLamp);
  group.add(mineGroup);

  // --- 7. BIOME 3: SUNSET DESERT (Ancient Sun Temple & Obelisk Ruins) ---
  const desertTemple = new THREE.Group();
  const dtY = rawTerrainHeightAt(DESERT_TEMPLE_CENTER.x, DESERT_TEMPLE_CENTER.z);
  desertTemple.position.set(DESERT_TEMPLE_CENTER.x, dtY, DESERT_TEMPLE_CENTER.z);
  const step1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8.6, 9.4, 0.65, 8)), sandstoneMat);
  step1.position.y = 0.2;
  step1.receiveShadow = true;
  const step2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.8, 7.3, 0.55, 8)), sandstoneMat);
  step2.position.y = 0.68;
  desertTemple.add(step1, step2);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.72, 6.2, 8)), sandstoneMat);
    col.position.set(Math.cos(a) * 6.5, 3.6, Math.sin(a) * 6.5);
    col.castShadow = true;
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.5, 1.65)), goldTrimMat);
    top.position.set(Math.cos(a) * 6.5, 6.8, Math.sin(a) * 6.5);
    desertTemple.add(col, top);
  }
  const sunRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(6.5, 0.26, 8, 24)), sandstoneMat);
  sunRing.rotation.x = Math.PI / 2;
  sunRing.position.y = 7.0;
  desertTemple.add(sunRing);
  group.add(desertTemple);

  // Stylized Multi-Arm Desert Cacti
  if (layout.cacti.length > 0) {
    const cactusMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2F8A47', roughness: 0.76 }));
    layout.cacti.forEach((c) => {
      const cy = rawTerrainHeightAt(c.x, c.z);
      const cg = new THREE.Group();
      cg.position.set(c.x, cy, c.z);
      cg.rotation.y = c.rotY;
      cg.scale.setScalar(c.scale);
      const stem = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.32, 2.5, 6, 8)), cactusMat);
      stem.position.y = 1.45;
      stem.castShadow = true;
      const armL = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.22, 1.0, 5, 8)), cactusMat);
      armL.position.set(-0.62, 1.75, 0);
      armL.rotation.z = 0.2;
      const armLBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.35, 0.35)), cactusMat);
      armLBase.position.set(-0.35, 1.35, 0);
      const armR = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.2, 0.85, 5, 8)), cactusMat);
      armR.position.set(0.58, 2.15, 0);
      armR.rotation.z = -0.18;
      const armRBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.32, 0.32)), cactusMat);
      armRBase.position.set(0.34, 1.82, 0);
      cg.add(stem, armL, armLBase, armR, armRBase);
      group.add(cg);
    });
  }

  // --- 8. BIOME 4: MYSTIC FOREST (Giant Glowing Mushrooms & Butterflies) ---
  const mushPalette = ['#E98BD9', '#985CEB', '#65CFFF'];
  const stemMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F4ECE1', roughness: 0.78 }));
  layout.mushrooms.forEach((m) => {
    const my = rawTerrainHeightAt(m.x, m.z);
    const mg = new THREE.Group();
    mg.position.set(m.x, my, m.z);
    mg.rotation.y = m.rotY;
    mg.scale.setScalar(m.scale);
    const col = mushPalette[m.colorIndex % mushPalette.length];
    const capMat = trackMat(
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.42 }),
    );
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.42, 2.1, 8)), stemMat);
    stem.position.y = 1.0;
    stem.castShadow = true;
    const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.35, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)), capMat);
    cap.position.y = 1.9;
    cap.castShadow = true;
    mg.add(stem, cap);
    group.add(mg);
  });

  // Animated colorful butterflies circling the Mystic Forest glade
  const butterflies: ButterflyActor[] = [];
  const bfWingGeo = trackGeo(new THREE.PlaneGeometry(0.32, 0.24));
  const bfColors = ['#E98BD9', '#65CFFF', '#FFD36B', '#A5D96B'];
  for (let i = 0; i < 14; i++) {
    const bMat = trackMat(
      new THREE.MeshBasicMaterial({ color: bfColors[i % bfColors.length], side: THREE.DoubleSide }),
    );
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(bfWingGeo, bMat);
    lw.position.x = -0.16;
    const rw = new THREE.Mesh(bfWingGeo, bMat);
    rw.position.x = 0.16;
    bg.add(lw, rw);
    group.add(bg);
    butterflies.push({
      group: bg,
      leftWing: lw,
      rightWing: rw,
      centerX: -48 + Math.cos(i * 1.4) * 14,
      centerY: 2.2 + (i % 4) * 0.75,
      centerZ: 50 + Math.sin(i * 1.4) * 14,
      radius: 2.5 + (i % 3) * 1.6,
      speed: 0.7 + (i % 3) * 0.28,
      phase: i * 0.9,
    });
  }

  // --- 9. BIOME 5: SKY ISLANDS + MAGIC SKY BRIDGE + CASCADING WATERFALL ---
  const skyIslandGroup = new THREE.Group();
  skyIslandGroup.position.set(SKY_ISLAND_CENTER.x, SKY_ISLAND_HEIGHT, SKY_ISLAND_CENTER.z);

  // Top emerald grassy plateau
  const islandTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(SKY_ISLAND_RADIUS, SKY_ISLAND_RADIUS - 0.6, 1.35, 24)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#53BC4A', roughness: 0.85 })),
  );
  islandTop.position.y = -0.45;
  islandTop.receiveShadow = true;
  skyIslandGroup.add(islandTop);

  // Tapered rocky floating underside cone
  const islandRock = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(SKY_ISLAND_RADIUS - 0.5, 11.5, 14)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#707F91', roughness: 0.92 })),
  );
  islandRock.rotation.x = Math.PI;
  islandRock.position.y = -6.7;
  skyIslandGroup.add(islandRock);

  // Hanging crystal roots beneath the floating island
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.5;
    const cryRoot = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.1, 0)), i % 2 === 0 ? grandCrystalMat : purpleCryMat);
    cryRoot.scale.set(0.65, 2.2, 0.65);
    cryRoot.position.set(Math.cos(a) * 4.5, -9.5, Math.sin(a) * 4.5);
    skyIslandGroup.add(cryRoot);
  }

  // Sky temple ring & floating Sky Crystal centerpiece
  const skyPlaza = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.8, 7.3, 0.45, 20)), stoneMat);
  skyPlaza.position.y = 0.52;
  skyIslandGroup.add(skyPlaza);
  const skyCrystal = new THREE.Group();
  skyCrystal.position.y = 4.1;
  const scCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.25, 0)), purpleCryMat);
  scCore.scale.set(0.85, 1.9, 0.85);
  const scRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.15, 0.08, 8, 32)), goldTrimMat);
  skyCrystal.add(scCore, scRing);
  skyIslandGroup.add(skyCrystal);

  // Sky Island golden-emerald trees
  layout.skyTrees.forEach((t) => {
    const lx = t.x - SKY_ISLAND_CENTER.x;
    const lz = t.z - SKY_ISLAND_CENTER.z;
    const st = new THREE.Group();
    st.position.set(lx, 0.15, lz);
    st.scale.setScalar(t.scale);
    const tr = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.36, 2.4, 7)), woodMat);
    tr.position.y = 1.2;
    const cr = new THREE.Mesh(
      trackGeo(new THREE.IcosahedronGeometry(1.65, 1)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#78DA66', emissive: '#16A878', emissiveIntensity: 0.12, roughness: 0.72 })),
    );
    cr.position.y = 3.2;
    st.add(tr, cr);
    skyIslandGroup.add(st);
  });

  // Animated cascading Sky Waterfall pouring off the south edge
  const waterfallMaterial = trackMat(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float streak = sin(vUv.x * 26.0) * 0.5 + 0.5;
          float flow = fract(vUv.y * 3.0 + uTime * 1.45);
          float foam = smoothstep(0.55, 0.92, streak * flow);
          vec3 col = mix(vec3(0.16, 0.78, 0.85), vec3(0.95, 0.99, 1.0), foam * 0.75);
          float alpha = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.85, vUv.y) * 0.78;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }),
  );
  const wfMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.2, 16.5)), waterfallMaterial);
  wfMesh.position.set(0, -7.8, SKY_ISLAND_RADIUS - 0.1);
  skyIslandGroup.add(wfMesh);
  group.add(skyIslandGroup);

  // Two smaller floating satellite islands framing the sky vista
  const miniIslets = [
    { x: SKY_ISLAND_CENTER.x + 24, y: SKY_ISLAND_HEIGHT + 4.2, z: SKY_ISLAND_CENTER.z - 12, r: 5.4 },
    { x: SKY_ISLAND_CENTER.x - 19, y: SKY_ISLAND_HEIGHT + 6.5, z: SKY_ISLAND_CENTER.z - 16, r: 4.5 },
  ];
  miniIslets.forEach((mi) => {
    const mg = new THREE.Group();
    mg.position.set(mi.x, mi.y, mi.z);
    mg.add(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(mi.r, mi.r - 0.4, 0.9, 14)), trackMat(new THREE.MeshStandardMaterial({ color: '#53BC4A', roughness: 0.85 }))));
    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(mi.r - 0.4, 6.2, 10)), trackMat(new THREE.MeshStandardMaterial({ color: '#707F91', roughness: 0.9 })));
    cone.rotation.x = Math.PI;
    cone.position.y = -3.4;
    mg.add(cone);
    group.add(mg);
  });

  // Ascending Magic Sky Bridge (stepped radiant translucent crystal tiles)
  const skySteps = 22;
  const sdx = SKY_BRIDGE_END.x - SKY_BRIDGE_START.x;
  const sdz = SKY_BRIDGE_END.z - SKY_BRIDGE_START.z;
  const bridgeYaw = Math.atan2(sdx, sdz);
  const stepMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#9BE8FF',
      emissive: '#65CFFF',
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.25,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const stepGeo = trackGeo(new THREE.BoxGeometry(SKY_BRIDGE_HALF_WIDTH * 1.9, 0.24, 1.95));
  for (let i = 0; i <= skySteps; i++) {
    const t = i / skySteps;
    const ease = t * t * (3 - 2 * t);
    const sx = SKY_BRIDGE_START.x + sdx * t;
    const sz = SKY_BRIDGE_START.z + sdz * t;
    const sy = SKY_BRIDGE_START.y + (SKY_BRIDGE_END.y - SKY_BRIDGE_START.y) * ease - 0.12;
    const tile = new THREE.Mesh(stepGeo, stepMat);
    tile.position.set(sx, sy, sz);
    tile.rotation.y = bridgeYaw;
    group.add(tile);

    if (i % 4 === 0) {
      for (const side of [-1, 1]) {
        const px = sx + Math.cos(bridgeYaw) * side * (SKY_BRIDGE_HALF_WIDTH - 0.1);
        const pz = sz - Math.sin(bridgeYaw) * side * (SKY_BRIDGE_HALF_WIDTH - 0.1);
        const orb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28, 0)), lanternMat);
        orb.position.set(px, sy + 1.15, pz);
        group.add(orb);
      }
    }
  }

  // --- 10. DISCOVERABLE CRYSTAL BEACONS (10 across all 5 biomes!) ---
  const beacons: BeaconVisual[] = [];
  CRYSTAL_BEACONS.forEach((b, idx) => {
    const by = b.biome === 'sky' ? SKY_ISLAND_HEIGHT + 0.72 : groundHeightAt(b.x, b.z);
    const isHeroCenter = b.id === 'shrine_heart' || b.id === 'sky_heart';

    const ringGeo = trackGeo(new THREE.RingGeometry(1.25, 1.6, 28));
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false }),
    );
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.set(b.x, by + (isHeroCenter ? 0.18 : 0.08), b.z);
    group.add(ringMesh);

    const beamGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.65, 11, 12, 1, true));
    const beamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: b.color,
        transparent: true,
        opacity: isHeroCenter ? 0.09 : 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.set(b.x, by + 5.7, b.z);
    group.add(beamMesh);

    const crystalMat = trackMat(
      new THREE.MeshStandardMaterial({ color: b.color, emissive: b.color, emissiveIntensity: 0.55, roughness: 0.16, metalness: 0.22 }),
    );
    const crystalMesh = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(isHeroCenter ? 0.01 : 0.66, 0)), crystalMat);
    crystalMesh.scale.set(0.75, 1.65, 0.75);
    crystalMesh.position.set(b.x, by + 1.65, b.z);
    crystalMesh.visible = !isHeroCenter;
    if (!isHeroCenter) {
      const miniBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.75, 0.95, 0.42, 7)), stoneMat);
      miniBase.position.set(b.x, by + 0.16, b.z);
      group.add(miniBase);
      crystalMesh.castShadow = true;
    }
    group.add(crystalMesh);

    beacons.push({ id: b.id, crystalMesh, ringMesh, beamMesh, discovered: false, baseY: by + 1.65, phase: idx * 1.3 });
  });

  // --- 11. COZY GREENHAVEN COTTAGES ---
  const wallCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F5EFE2', roughness: 0.88 }));
  const windowGlowMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFE599', emissive: '#FFC95E', emissiveIntensity: 0.7, roughness: 0.25 }));
  layout.cottages.forEach((c) => {
    const cy = groundHeightAt(c.x, c.z);
    const cg = new THREE.Group();
    cg.position.set(c.x, cy - 0.15, c.z);
    cg.rotation.y = c.rotY;
    const foundation = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.85, 4.1)), stoneMat);
    foundation.position.y = 0.25;
    cg.add(foundation);
    const walls = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.3, 2.55, 3.6)), wallCreamMat);
    walls.position.y = 1.85;
    walls.castShadow = true;
    cg.add(walls);
    for (const sx of [-2.12, 2.12]) {
      for (const sz of [-1.77, 1.77]) {
        const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 2.65, 0.24)), darkWoodMat);
        beam.position.set(sx, 1.88, sz);
        cg.add(beam);
      }
    }
    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(3.85, 2.3, 4)),
      trackMat(new THREE.MeshStandardMaterial({ color: c.roofColor, roughness: 0.68 })),
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.15;
    roof.scale.set(1.08, 1.0, 0.94);
    roof.castShadow = true;
    cg.add(roof);
    const chimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 1.7, 0.62)), stoneMat);
    chimney.position.set(1.15, 4.3, -0.75);
    cg.add(chimney);
    const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 1.55, 0.16)), darkWoodMat);
    door.position.set(0, 1.4, 1.82);
    cg.add(door);
    for (const wx of [-1.25, 1.25]) {
      const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.72, 0.14)), windowGlowMat);
      win.position.set(wx, 2.1, 1.82);
      cg.add(win);
    }
    group.add(cg);
  });

  // --- 12. INSTANCED BIOME TREES (Oak, Pine, Frost Pine, Mystic Tree) ---
  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#70462F', roughness: 0.9 }));
  const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.78 }));

  const buildRoundTrees = (
    list: WorldLayoutData['trees'],
    colorA: string,
    colorB: string,
  ) => {
    if (list.length === 0) return;
    const trG = trackGeo(new THREE.CylinderGeometry(0.28, 0.44, 2.6, 7));
    const cpG = trackGeo(new THREE.IcosahedronGeometry(1.95, 1));
    const tr = new THREE.InstancedMesh(trG, trunkMat, list.length);
    const c1 = new THREE.InstancedMesh(cpG, leafMat, list.length);
    const c2 = new THREE.InstancedMesh(cpG, leafMat, list.length);
    tr.castShadow = true;
    c1.castShadow = true;
    list.forEach((t, i) => {
      const y = rawTerrainHeightAt(t.x, t.z);
      dummy.position.set(t.x, y + 1.15 * t.scale, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      tr.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, y + 3.4 * t.scale, t.z);
      dummy.scale.set(1.05 * t.scale, 0.88 * t.scale, 1.05 * t.scale);
      dummy.updateMatrix();
      c1.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x + Math.cos(t.rotY) * 0.45 * t.scale, y + 4.45 * t.scale, t.z + Math.sin(t.rotY) * 0.45 * t.scale);
      dummy.scale.set(0.72 * t.scale, 0.68 * t.scale, 0.72 * t.scale);
      dummy.updateMatrix();
      c2.setMatrixAt(i, dummy.matrix);

      tintColor.set(colorA).lerp(new THREE.Color(colorB), t.tint * 0.75);
      c1.setColorAt(i, tintColor);
      tintColor.offsetHSL(0.015, 0.05, 0.05);
      c2.setColorAt(i, tintColor);
    });
    tr.computeBoundingSphere();
    c1.computeBoundingSphere();
    c2.computeBoundingSphere();
    group.add(tr, c1, c2);
  };

  const buildConeTrees = (
    list: WorldLayoutData['trees'],
    colorA: string,
    colorB: string,
  ) => {
    if (list.length === 0) return;
    const trG = trackGeo(new THREE.CylinderGeometry(0.24, 0.36, 2.8, 7));
    const lowG = trackGeo(new THREE.ConeGeometry(2.05, 3.1, 7));
    const hiG = trackGeo(new THREE.ConeGeometry(1.48, 2.7, 7));
    const tr = new THREE.InstancedMesh(trG, trunkMat, list.length);
    const l1 = new THREE.InstancedMesh(lowG, leafMat, list.length);
    const l2 = new THREE.InstancedMesh(hiG, leafMat, list.length);
    tr.castShadow = true;
    l1.castShadow = true;
    list.forEach((t, i) => {
      const y = rawTerrainHeightAt(t.x, t.z);
      dummy.position.set(t.x, y + 1.2 * t.scale, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      tr.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, y + 3.25 * t.scale, t.z);
      dummy.updateMatrix();
      l1.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, y + 5.1 * t.scale, t.z);
      dummy.updateMatrix();
      l2.setMatrixAt(i, dummy.matrix);

      tintColor.set(colorA).lerp(new THREE.Color(colorB), t.tint * 0.65);
      l1.setColorAt(i, tintColor);
      tintColor.offsetHSL(0.01, 0.02, 0.06);
      l2.setColorAt(i, tintColor);
    });
    tr.computeBoundingSphere();
    l1.computeBoundingSphere();
    l2.computeBoundingSphere();
    group.add(tr, l1, l2);
  };

  buildRoundTrees(layout.trees.filter((t) => t.kind === 'oak'), '#3E9E35', '#74C64E');
  buildRoundTrees(layout.trees.filter((t) => t.kind === 'mystic'), '#1D8B7E', '#8F63E0');
  buildConeTrees(layout.trees.filter((t) => t.kind === 'pine'), '#1C6A38', '#138A68');
  buildConeTrees(layout.trees.filter((t) => t.kind === 'frost'), '#4C8EB0', '#CBEBFB');

  // --- 13. INSTANCED BOULDERS, CRYSTALS & FLOWERS ---
  if (layout.rocks.length > 0) {
    const rockGeo = trackGeo(new THREE.DodecahedronGeometry(1.0, 0));
    const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9, metalness: 0.04 }));
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, layout.rocks.length);
    rocks.castShadow = true;
    rocks.receiveShadow = true;
    layout.rocks.forEach((rk, i) => {
      const y = rawTerrainHeightAt(rk.x, rk.z);
      dummy.position.set(rk.x, y + 0.3 * rk.scale, rk.z);
      dummy.rotation.set(rk.rotY * 0.3, rk.rotY, 0.2);
      dummy.scale.set(rk.scale * 1.15, rk.scale * 0.72, rk.scale);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
      const baseHex = rk.tint === 'sand' ? '#C99B63' : rk.tint === 'ice' ? '#8EC5E0' : '#8A94A3';
      tintColor.set(baseHex).offsetHSL(0, 0, ((i % 5) - 2) * 0.03);
      rocks.setColorAt(i, tintColor);
    });
    rocks.computeBoundingSphere();
    group.add(rocks);
  }

  if (layout.crystals.length > 0) {
    const dcGeo = trackGeo(new THREE.OctahedronGeometry(0.68, 0));
    const dcMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#65CFFF', emissiveIntensity: 0.32, roughness: 0.16, metalness: 0.25 }));
    const palette = ['#65CFFF', '#985CEB', '#E98BD9', '#FFD36B'];
    const decoCrystals = new THREE.InstancedMesh(dcGeo, dcMat, layout.crystals.length);
    layout.crystals.forEach((c, i) => {
      const y = rawTerrainHeightAt(c.x, c.z);
      dummy.position.set(c.x, y + (c.tall ? 1.15 : 0.65) * c.scale, c.z);
      dummy.rotation.set(0.18, c.rotY, -0.14);
      dummy.scale.set(0.55 * c.scale, (c.tall ? 2.15 : 1.45) * c.scale, 0.55 * c.scale);
      dummy.updateMatrix();
      decoCrystals.setMatrixAt(i, dummy.matrix);
      tintColor.set(palette[c.colorIndex % palette.length]);
      decoCrystals.setColorAt(i, tintColor);
    });
    decoCrystals.computeBoundingSphere();
    group.add(decoCrystals);
  }

  if (layout.flowers.length > 0) {
    const flGeo = trackGeo(new THREE.DodecahedronGeometry(0.22, 0));
    const flMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.68 }));
    const flowers = new THREE.InstancedMesh(flGeo, flMat, layout.flowers.length);
    const flowerPalette = ['#FFD36B', '#E98BD9', '#F4FBFF', '#65CFFF', '#FF9C52'];
    layout.flowers.forEach((f, i) => {
      const y = rawTerrainHeightAt(f.x, f.z);
      dummy.position.set(f.x, y + 0.16 * f.scale, f.z);
      dummy.rotation.set(0, i * 0.8, 0);
      dummy.scale.set(f.scale, f.scale * 0.65, f.scale);
      dummy.updateMatrix();
      flowers.setMatrixAt(i, dummy.matrix);
      tintColor.set(flowerPalette[f.colorIndex % flowerPalette.length]);
      flowers.setColorAt(i, tintColor);
    });
    flowers.computeBoundingSphere();
    group.add(flowers);
  }

  // --- 14. VOLUMETRIC CLOUDS ---
  const clouds: THREE.Group[] = [];
  const cloudMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F4FBFF', roughness: 0.92 }));
  const puffGeo = trackGeo(new THREE.SphereGeometry(1, 10, 8));
  for (let i = 0; i < 16; i++) {
    const cg = new THREE.Group();
    const angle = (i / 16) * Math.PI * 2;
    const dist = 54 + (i % 3) * 34;
    const cy = 34 + (i % 4) * 5;
    cg.position.set(Math.cos(angle) * dist, cy, Math.sin(angle) * dist);
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      const s = 3.6 + ((p + i) % 3) * 1.6;
      m.position.set((p - puffs / 2) * 3.8, Math.sin(p) * 0.9, ((p % 2) - 0.5) * 2.2);
      m.scale.set(s * 1.35, s * 0.68, s);
      cg.add(m);
    }
    group.add(cg);
    clouds.push(cg);
  }

  const updateWorld = (time: number, dt: number, discoveredIds: Set<string>) => {
    waterMaterial.uniforms.uTime.value = time;
    waterfallMaterial.uniforms.uTime.value = time;

    // Shrine & Sky Island crystals levitate
    shrineCrystal.position.y = 3.55 + Math.sin(time * 1.55) * 0.24;
    shrineCrystal.rotation.y = time * 0.55;
    shrineHalo.position.y = shrineCrystal.position.y;
    shrineHalo.rotation.x = Math.PI * 0.36 + Math.sin(time * 0.9) * 0.14;
    shrineHalo.rotation.y = -time * 0.72;

    skyCrystal.position.y = 4.1 + Math.sin(time * 1.3 + 1.0) * 0.28;
    skyCrystal.rotation.y = -time * 0.5;

    // Fluttering butterflies in Mystic Forest
    for (let i = 0; i < butterflies.length; i++) {
      const bf = butterflies[i];
      const ang = time * bf.speed + bf.phase;
      bf.group.position.set(
        bf.centerX + Math.cos(ang) * bf.radius,
        bf.centerY + Math.sin(time * 2.4 + bf.phase) * 0.55,
        bf.centerZ + Math.sin(ang) * bf.radius,
      );
      bf.group.rotation.y = -ang;
      const flap = Math.sin(time * 14 + bf.phase) * 0.9;
      bf.leftWing.rotation.z = flap;
      bf.rightWing.rotation.z = -flap;
    }

    // Drifting sky clouds
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.position.x += (1.1 + (i % 3) * 0.45) * dt;
      if (c.position.x > 165) c.position.x = -165;
    }

    // Discoverable crystal beacons
    for (let i = 0; i < beacons.length; i++) {
      const b = beacons[i];
      const isFound = discoveredIds.has(b.id);
      b.discovered = isFound;
      if (b.crystalMesh.visible) {
        b.crystalMesh.position.y = b.baseY + Math.sin(time * 2.0 + b.phase) * 0.18;
        b.crystalMesh.rotation.y = time * (isFound ? 1.4 : 0.7) + b.phase;
      }
      const bMat = b.beamMesh.material as THREE.MeshBasicMaterial;
      bMat.opacity = isFound ? 0.03 : 0.13 + Math.sin(time * 2.2 + b.phase) * 0.035;
      const rMat = b.ringMesh.material as THREE.MeshBasicMaterial;
      rMat.opacity = isFound ? 0.26 : 0.58 + Math.sin(time * 2.6 + b.phase) * 0.14;
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    group,
    waterMaterial,
    waterfallMaterial,
    skyMaterial,
    shrineCrystal,
    shrineHalo,
    skyCrystal,
    clouds,
    beacons,
    updateWorld,
    dispose,
  };
}
