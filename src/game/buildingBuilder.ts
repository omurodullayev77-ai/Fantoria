import * as THREE from 'three';
import { BUILDING_MAP, type BuildingId, type PlacedBuilding } from './buildingMath';

function mat(color: string, roughness = 0.72, metalness = 0.08, emissive?: string, emissiveIntensity = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: emissive ? new THREE.Color(emissive) : new THREE.Color('#000000'),
    emissiveIntensity,
  });
}

function addBox(parent: THREE.Group, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function buildStructureMesh(type: BuildingId, contactShadowTex?: THREE.Texture): {
  group: THREE.Group;
  updateVisual: (t: number) => void;
} {
  const g = new THREE.Group();
  const def = BUILDING_MAP[type];
  let animTarget: THREE.Object3D | null = null;
  let animKind: 'float' | 'pulse' | 'water' | null = null;

  // Soft contact shadow disc
  if (contactShadowTex) {
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(def.radius * 2.45, def.radius * 2.45),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.03;
    g.add(sh);
  }

  const cream = mat('#F3EAD7', 0.85, 0.02);
  const wood = mat('#70462F', 0.86, 0.03);
  const darkWood = mat('#4E3020', 0.88, 0.02);
  const stone = mat('#929AA4', 0.82, 0.08);
  const gold = mat('#FFD36B', 0.35, 0.55, '#FFD36B', 0.12);
  const windowGlow = mat('#FFE89A', 0.25, 0.05, '#FFD36B', 0.65);

  if (type === 'cottage') {
    addBox(g, 3.6, 0.3, 3.2, 0, 0.15, 0, stone);
    addBox(g, 3.2, 2.0, 2.8, 0, 1.3, 0, cream);
    // Corner timber beams
    for (const sx of [-1.58, 1.58]) {
      for (const sz of [-1.38, 1.38]) {
        addBox(g, 0.18, 2.05, 0.18, sx, 1.3, sz, wood);
      }
    }
    // Pitched emerald roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.85, 1.55, 4), mat('#247A45', 0.72, 0.05));
    roof.position.y = 3.0;
    roof.rotation.y = Math.PI * 0.25;
    roof.castShadow = true;
    g.add(roof);
    // Chimney
    addBox(g, 0.52, 1.2, 0.52, 0.95, 3.0, -0.55, stone);
    // Door + warm windows
    addBox(g, 0.72, 1.22, 0.12, 0, 0.9, 1.42, wood);
    addBox(g, 0.58, 0.58, 0.12, -0.92, 1.38, 1.42, windowGlow);
    addBox(g, 0.58, 0.58, 0.12, 0.92, 1.38, 1.42, windowGlow);
  } else if (type === 'shop') {
    addBox(g, 3.7, 0.28, 3.1, 0, 0.14, 0, stone);
    addBox(g, 3.3, 2.0, 2.6, 0, 1.28, -0.1, cream);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.2, 4), mat('#176B9A', 0.65, 0.1));
    roof.position.set(0, 2.8, -0.1);
    roof.rotation.y = Math.PI * 0.25;
    g.add(roof);
    // Striped turquoise & white front awning
    for (let i = -2; i <= 2; i++) {
      const m = i % 2 === 0 ? mat('#28C9C1', 0.65, 0.05) : mat('#F4FBFF', 0.7, 0.02);
      const slat = addBox(g, 0.62, 0.14, 1.25, i * 0.62, 1.72, 1.55, m);
      slat.rotation.x = 0.28;
    }
    // Display counter + goods crates
    addBox(g, 2.9, 0.78, 0.68, 0, 0.65, 1.48, wood);
    addBox(g, 0.45, 0.35, 0.4, -0.8, 1.22, 1.48, mat('#FFD36B', 0.6, 0.2));
    addBox(g, 0.45, 0.35, 0.4, 0.2, 1.22, 1.48, mat('#E98BD9', 0.6, 0.1));
    addBox(g, 0.42, 0.42, 0.42, 0.9, 1.25, 1.48, mat('#65CFFF', 0.4, 0.2));
  } else if (type === 'smithy') {
    addBox(g, 3.8, 0.32, 3.3, 0, 0.16, 0, stone);
    addBox(g, 2.7, 2.1, 2.4, -0.45, 1.35, -0.15, mat('#777F8B', 0.88, 0.12));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.25, 4), mat('#39485C', 0.72, 0.2));
    roof.position.set(-0.45, 2.95, -0.15);
    roof.rotation.y = Math.PI * 0.25;
    g.add(roof);
    // Forge furnace & glowing embers
    addBox(g, 1.0, 2.6, 1.0, -1.25, 1.6, -0.8, stone);
    const embers = addBox(g, 0.72, 0.52, 0.28, -0.45, 0.95, 1.05, mat('#FF7A3D', 0.3, 0.05, '#FF5C26', 1.4));
    animTarget = embers;
    animKind = 'pulse';
    // Anvil outside
    addBox(g, 0.5, 0.55, 0.5, 1.28, 0.56, 0.65, darkWood);
    addBox(g, 0.76, 0.28, 0.36, 1.28, 0.96, 0.65, mat('#444C59', 0.4, 0.75));
  } else if (type === 'kitchen') {
    addBox(g, 3.5, 0.28, 3.0, 0, 0.14, 0, stone);
    addBox(g, 3.1, 1.9, 2.5, 0, 1.22, 0, mat('#FFEBD0', 0.82, 0.02));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.4, 4), mat('#C9643B', 0.72, 0.05));
    roof.position.y = 2.8;
    roof.rotation.y = Math.PI * 0.25;
    g.add(roof);
    addBox(g, 0.68, 1.22, 0.12, 0, 0.9, 1.28, wood);
    addBox(g, 0.62, 0.52, 0.12, -0.95, 1.32, 1.28, windowGlow);
    // Warm chimney + herb window box
    addBox(g, 0.6, 1.35, 0.6, -0.95, 2.85, -0.4, stone);
    addBox(g, 0.95, 0.28, 0.35, 0.95, 0.96, 1.38, darkWood);
    addBox(g, 0.8, 0.22, 0.24, 0.95, 1.15, 1.38, mat('#72C85A', 0.85, 0.02));
  } else if (type === 'farm_bed') {
    addBox(g, 3.1, 0.28, 2.5, 0, 0.14, 0, wood);
    addBox(g, 2.82, 0.18, 2.22, 0, 0.24, 0, mat('#6D472F', 0.95, 0));
    const wheatStem = mat('#8BB84E', 0.85, 0);
    const wheatHead = mat('#FFD36B', 0.65, 0.08);
    for (let rx = -1; rx <= 1; rx++) {
      for (let rz = -1; rz <= 1; rz++) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.45, 5), wheatStem);
        stem.position.set(rx * 0.78, 0.52, rz * 0.6);
        g.add(stem);
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 6), wheatHead);
        head.position.set(rx * 0.78, 0.86, rz * 0.6);
        g.add(head);
      }
    }
  } else if (type === 'fountain') {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.9, 0.56, 8), stone);
    basin.position.y = 0.28;
    basin.receiveShadow = true;
    g.add(basin);
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(1.52, 1.52, 0.14, 8),
      mat('#28C9C1', 0.12, 0.35, '#28C9C1', 0.28),
    );
    water.position.y = 0.54;
    g.add(water);
    // Pedestal + floating crystal spout
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.15, 8), stone);
    col.position.y = 1.05;
    g.add(col);
    const spout = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 0),
      mat('#65CFFF', 0.1, 0.3, '#65CFFF', 0.85),
    );
    spout.position.y = 2.02;
    g.add(spout);
    animTarget = spout;
    animKind = 'water';
  } else if (type === 'garden') {
    const hedge = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 0.36, 8), mat('#247A45', 0.88, 0.02));
    hedge.position.y = 0.18;
    g.add(hedge);
    const flowerColors = ['#E98BD9', '#FFD36B', '#65CFFF', '#F4FBFF', '#FF7B9C'];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const dist = i === 0 ? 0 : 0.92;
      const fl = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.24, 0),
        mat(flowerColors[i % flowerColors.length], 0.55, 0.05),
      );
      fl.position.set(Math.cos(a) * dist, 0.52 + (i % 2) * 0.12, Math.sin(a) * dist);
      g.add(fl);
    }
  } else if (type === 'lantern') {
    addBox(g, 0.52, 0.24, 0.52, 0, 0.12, 0, stone);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.35, 6), darkWood);
    post.position.y = 1.3;
    g.add(post);
    addBox(g, 0.62, 0.1, 0.1, 0.28, 2.42, 0, darkWood);
    const globe = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      mat('#FFE89A', 0.15, 0.1, '#FFD36B', 1.3),
    );
    globe.position.set(0.5, 2.15, 0);
    g.add(globe);
    animTarget = globe;
    animKind = 'pulse';
  } else if (type === 'wall_gate') {
    addBox(g, 3.2, 1.85, 0.85, 0, 0.92, 0, stone);
    addBox(g, 3.4, 0.22, 1.0, 0, 1.88, 0, gold);
    for (const bx of [-1.2, -0.4, 0.4, 1.2]) {
      addBox(g, 0.48, 0.42, 0.92, bx, 2.12, 0, stone);
    }
  } else if (type === 'palace') {
    // Grand stepped marble base
    addBox(g, 6.2, 0.45, 5.2, 0, 0.22, 0, mat('#DCE6F2', 0.68, 0.1));
    // Main royal hall
    addBox(g, 4.6, 3.1, 3.8, 0, 1.98, 0, mat('#F4FBFF', 0.62, 0.08));
    // Arch door & gold trim
    addBox(g, 1.25, 1.95, 0.16, 0, 1.4, 1.92, mat('#172A45', 0.5, 0.3));
    addBox(g, 4.85, 0.22, 4.05, 0, 3.58, 0, gold);
    // Central grand turquoise dome
    const mainDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.7, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mat('#28C9C1', 0.35, 0.35),
    );
    mainDome.position.y = 3.65;
    g.add(mainDome);
    // Twin side turrets with mystic purple cones
    for (const tx of [-2.35, 2.35]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.84, 3.9, 10), mat('#F4FBFF', 0.65, 0.08));
      tower.position.set(tx, 2.38, 1.2);
      g.add(tower);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.85, 10), mat('#985CEB', 0.42, 0.25));
      spire.position.set(tx, 5.25, 1.2);
      g.add(spire);
    }
    // Floating golden crown crystal
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      mat('#FFD36B', 0.15, 0.45, '#FFD36B', 1.1),
    );
    star.position.y = 6.05;
    g.add(star);
    animTarget = star;
    animKind = 'float';
  }

  return {
    group: g,
    updateVisual: (t: number) => {
      if (!animTarget || !animKind) return;
      if (animKind === 'float') {
        animTarget.rotation.y = t * 1.4;
        animTarget.position.y = 6.05 + Math.sin(t * 2.2) * 0.22;
      } else if (animKind === 'water') {
        animTarget.rotation.y = t * 2.0;
        animTarget.position.y = 2.02 + Math.sin(t * 3.0) * 0.12;
      } else if (animKind === 'pulse') {
        const s = 0.94 + Math.sin(t * 4.5) * 0.08;
        animTarget.scale.setScalar(s);
      }
    },
  };
}

export interface BuildingWorldHandles {
  root: THREE.Group;
  ghostGroup: THREE.Group;
  ghostRing: THREE.Mesh;
  syncBuildings: (buildings: PlacedBuilding[], contactShadowTex: THREE.Texture) => void;
  setGhost: (type: BuildingId | null, x: number, y: number, z: number, rotY: number, valid: boolean) => void;
  updateVisuals: (t: number) => void;
  dispose: () => void;
}

export function createBuildingWorld(): BuildingWorldHandles {
  const root = new THREE.Group();
  const placedMap = new Map<string, { group: THREE.Group; updateVisual: (t: number) => void }>();

  const ghostGroup = new THREE.Group();
  ghostGroup.visible = false;
  let activeGhostType: BuildingId | null = null;
  let ghostBody: THREE.Group | null = null;

  const ghostRingMat = new THREE.MeshBasicMaterial({
    color: '#16A878',
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ghostRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.85, 24), ghostRingMat);
  ghostRing.rotation.x = -Math.PI / 2;
  ghostRing.position.y = 0.08;
  ghostGroup.add(ghostRing);

  const syncBuildings = (buildings: PlacedBuilding[], contactShadowTex: THREE.Texture) => {
    const aliveIds = new Set(buildings.map((b) => b.uid));
    for (const [uid, entry] of placedMap.entries()) {
      if (!aliveIds.has(uid)) {
        root.remove(entry.group);
        placedMap.delete(uid);
      }
    }
    for (const b of buildings) {
      let entry = placedMap.get(b.uid);
      if (!entry) {
        entry = buildStructureMesh(b.type, contactShadowTex);
        root.add(entry.group);
        placedMap.set(b.uid, entry);
      }
      entry.group.position.set(b.x, b.y, b.z);
      entry.group.rotation.y = b.rotY;
    }
  };

  const setGhost = (
    type: BuildingId | null,
    x: number,
    y: number,
    z: number,
    rotY: number,
    valid: boolean,
  ) => {
    if (!type) {
      ghostGroup.visible = false;
      return;
    }
    if (activeGhostType !== type) {
      if (ghostBody) ghostGroup.remove(ghostBody);
      activeGhostType = type;
      const built = buildStructureMesh(type);
      built.group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = false;
          mesh.receiveShadow = false;
          const orig = mesh.material as THREE.MeshStandardMaterial;
          if (orig) {
            const clone = orig.clone();
            clone.transparent = true;
            clone.opacity = 0.62;
            mesh.material = clone;
          }
        }
      });
      ghostBody = built.group;
      ghostGroup.add(ghostBody);
      const r = BUILDING_MAP[type].radius;
      ghostRing.geometry.dispose();
      ghostRing.geometry = new THREE.RingGeometry(r * 0.92, r * 1.12, 28);
    }
    ghostGroup.visible = true;
    ghostGroup.position.set(x, y, z);
    ghostGroup.rotation.y = rotY;
    ghostRingMat.color.set(valid ? '#16A878' : '#F05D6C');
  };

  const updateVisuals = (t: number) => {
    for (const entry of placedMap.values()) {
      entry.updateVisual(t);
    }
  };

  const dispose = () => {
    root.clear();
    ghostGroup.clear();
    ghostRing.geometry.dispose();
    ghostRingMat.dispose();
  };

  return { root, ghostGroup, ghostRing, syncBuildings, setGhost, updateVisuals, dispose };
}
