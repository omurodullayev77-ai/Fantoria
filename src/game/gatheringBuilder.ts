import * as THREE from 'three';
import type { GatheringNodeState } from './lifeMath';

export interface GatheringNodeVisual {
  state: GatheringNodeState;
  group: THREE.Group;
  body: THREE.Group;
  glowRing: THREE.Mesh;
  updateVisual: (time: number) => void;
}

export interface GatheringWorldHandles {
  nodes: GatheringNodeVisual[];
  dispose: () => void;
}

export function buildGatheringWorld(
  nodeStates: GatheringNodeState[],
  shadowTex: THREE.CanvasTexture,
): GatheringWorldHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
  );
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(2.2, 2.2));
  shadowGeo.rotateX(-Math.PI / 2);

  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#7D4E2D', roughness: 0.9 }));
  const oakLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: '#39A84C', roughness: 0.78 }));
  const mysticLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: '#8C5CEB', roughness: 0.7, emissive: '#3D1E78', emissiveIntensity: 0.25 }));
  const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: '#7C8794', roughness: 0.9, flatShading: true }));
  const ironMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D6DEE8', roughness: 0.32, metalness: 0.75 }));
  const crystalMat = trackMat(new THREE.MeshStandardMaterial({ color: '#65CFFF', emissive: '#28A6E8', emissiveIntensity: 0.55, roughness: 0.2 }));
  const soilMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6E4528', roughness: 0.95 }));
  const borderWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: '#8C5A35', roughness: 0.85 }));
  const wheatMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFD36B', emissive: '#B37A14', emissiveIntensity: 0.16, roughness: 0.68 }));
  const wheatStemMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9CC84D', roughness: 0.8 }));
  const buoyWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F4FBFF', roughness: 0.5 }));
  const buoyRedMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F05D6C', roughness: 0.5 }));
  const herbMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4AD988', roughness: 0.65 }));
  const blossomMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E98BD9', emissive: '#B03C9E', emissiveIntensity: 0.45, roughness: 0.4 }));

  const ringGeo = trackGeo(new THREE.RingGeometry(0.95, 1.18, 22));
  ringGeo.rotateX(-Math.PI / 2);

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.38, 1.35, 8));
  const crownGeo = trackGeo(new THREE.DodecahedronGeometry(0.95, 0));
  const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.82, 0));
  const nuggetGeo = trackGeo(new THREE.OctahedronGeometry(0.28, 0));
  const shardGeo = trackGeo(new THREE.OctahedronGeometry(0.42, 0));
  const soilGeo = trackGeo(new THREE.BoxGeometry(2.05, 0.18, 1.45));
  const rimHGeo = trackGeo(new THREE.BoxGeometry(2.2, 0.24, 0.14));
  const rimVGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.24, 1.56));
  const stalkGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.045, 0.58, 6));
  const wheatHeadGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.38, 6));
  wheatHeadGeo.rotateX(Math.PI);
  const buoyGeo = trackGeo(new THREE.SphereGeometry(0.24, 10, 8));
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 6));
  const bushGeo = trackGeo(new THREE.DodecahedronGeometry(0.46, 0));
  const flowerGeo = trackGeo(new THREE.OctahedronGeometry(0.19, 0));

  const visuals: GatheringNodeVisual[] = [];

  for (let i = 0; i < nodeStates.length; i++) {
    const state = nodeStates[i];
    const group = new THREE.Group();
    group.position.set(state.x, state.y, state.z);

    const body = new THREE.Group();
    group.add(body);

    const ringColor =
      state.kind === 'ore_crystal'
        ? '#65CFFF'
        : state.kind === 'ore_iron'
          ? '#DCE6F2'
          : state.kind === 'fishing_spot'
            ? '#28C9C1'
            : state.kind === 'farm_plot'
              ? '#FFD36B'
              : state.kind === 'herb_bush'
                ? '#E98BD9'
                : '#A5D96B';

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const glowRing = new THREE.Mesh(ringGeo, ringMat);
    glowRing.position.y = state.kind === 'fishing_spot' ? 0.06 : 0.08;
    group.add(glowRing);

    if (state.kind !== 'fishing_spot') {
      const sh = new THREE.Mesh(shadowGeo, shadowMat);
      sh.position.y = 0.03;
      group.add(sh);
    }

    if (state.kind === 'tree_oak') {
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 0.68;
      trunk.castShadow = true;
      body.add(trunk);

      const leafMat = state.biome === 'forest' ? mysticLeafMat : oakLeafMat;
      const c1 = new THREE.Mesh(crownGeo, leafMat);
      c1.position.set(0, 1.72, 0);
      c1.scale.set(1.05, 0.92, 1.05);
      body.add(c1);

      const c2 = new THREE.Mesh(crownGeo, leafMat);
      c2.position.set(0.45, 1.48, 0.25);
      c2.scale.setScalar(0.62);
      body.add(c2);
    } else if (state.kind === 'ore_iron') {
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.y = 0.55;
      rock.scale.set(1.12, 0.85, 0.95);
      body.add(rock);

      const nPositions = [
        [0.42, 0.72, 0.35],
        [-0.36, 0.85, 0.18],
        [0.12, 0.96, -0.35],
      ];
      for (const [nx, ny, nz] of nPositions) {
        const nug = new THREE.Mesh(nuggetGeo, ironMat);
        nug.position.set(nx, ny, nz);
        body.add(nug);
      }
    } else if (state.kind === 'ore_crystal') {
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.y = 0.42;
      rock.scale.set(1.15, 0.68, 1.0);
      body.add(rock);

      const s1 = new THREE.Mesh(shardGeo, crystalMat);
      s1.position.set(0, 1.05, 0);
      s1.scale.set(0.85, 1.65, 0.85);
      body.add(s1);

      const s2 = new THREE.Mesh(shardGeo, crystalMat);
      s2.position.set(0.42, 0.78, 0.24);
      s2.rotation.set(0.25, 0, -0.45);
      s2.scale.set(0.55, 1.15, 0.55);
      body.add(s2);

      const s3 = new THREE.Mesh(shardGeo, crystalMat);
      s3.position.set(-0.38, 0.72, -0.2);
      s3.rotation.set(-0.2, 0, 0.4);
      s3.scale.set(0.48, 0.95, 0.48);
      body.add(s3);
    } else if (state.kind === 'fishing_spot') {
      const base = new THREE.Mesh(buoyGeo, buoyWhiteMat);
      base.position.y = 0.12;
      body.add(base);
      const top = new THREE.Mesh(buoyGeo, buoyRedMat);
      top.position.y = 0.24;
      top.scale.setScalar(0.68);
      body.add(top);
      const pole = new THREE.Mesh(poleGeo, buoyWhiteMat);
      pole.position.y = 0.5;
      body.add(pole);
      glowRing.scale.setScalar(1.35);
    } else if (state.kind === 'farm_plot') {
      const soil = new THREE.Mesh(soilGeo, soilMat);
      soil.position.y = 0.09;
      group.add(soil);
      const r1 = new THREE.Mesh(rimHGeo, borderWoodMat);
      r1.position.set(0, 0.12, 0.76);
      group.add(r1);
      const r2 = new THREE.Mesh(rimHGeo, borderWoodMat);
      r2.position.set(0, 0.12, -0.76);
      group.add(r2);
      const r3 = new THREE.Mesh(rimVGeo, borderWoodMat);
      r3.position.set(1.06, 0.12, 0);
      group.add(r3);
      const r4 = new THREE.Mesh(rimVGeo, borderWoodMat);
      r4.position.set(-1.06, 0.12, 0);
      group.add(r4);

      for (let gx = -2; gx <= 2; gx++) {
        for (let gz = -1; gz <= 1; gz += 2) {
          const clump = new THREE.Group();
          clump.position.set(gx * 0.36, 0.16, gz * 0.3);
          const stem = new THREE.Mesh(stalkGeo, wheatStemMat);
          stem.position.y = 0.28;
          stem.rotation.z = (gx % 2 === 0 ? 1 : -1) * 0.12;
          clump.add(stem);

          const head = new THREE.Mesh(wheatHeadGeo, wheatMat);
          head.position.set((gx % 2 === 0 ? -0.05 : 0.05), 0.62, 0);
          head.rotation.z = (gx % 2 === 0 ? 1 : -1) * 0.24;
          clump.add(head);

          const leaf2 = new THREE.Mesh(wheatHeadGeo, wheatMat);
          leaf2.position.set(0.06, 0.48, 0.08);
          leaf2.scale.set(0.75, 0.7, 0.75);
          leaf2.rotation.x = 0.35;
          clump.add(leaf2);

          body.add(clump);
        }
      }
      glowRing.scale.setScalar(1.18);
    } else {
      // herb_bush
      const b1 = new THREE.Mesh(bushGeo, herbMat);
      b1.position.set(0, 0.38, 0);
      body.add(b1);
      const b2 = new THREE.Mesh(bushGeo, herbMat);
      b2.position.set(0.32, 0.28, 0.2);
      b2.scale.setScalar(0.72);
      body.add(b2);
      const fCoords = [
        [0, 0.76, 0.12],
        [0.34, 0.56, 0.25],
        [-0.28, 0.62, -0.1],
      ];
      for (const [fx, fy, fz] of fCoords) {
        const fl = new THREE.Mesh(flowerGeo, blossomMat);
        fl.position.set(fx, fy, fz);
        body.add(fl);
      }
    }

    const phase = i * 1.17;
    const updateVisual = (time: number) => {
      const ready = state.cooldown <= 0;
      body.visible = ready;
      glowRing.visible = ready;
      if (!ready) return;

      if (state.kind === 'fishing_spot') {
        body.position.y = Math.sin(time * 2.6 + phase) * 0.08;
        const pulse = 1.15 + ((time * 0.6 + phase) % 1) * 0.75;
        glowRing.scale.setScalar(pulse);
        ringMat.opacity = Math.max(0.08, 0.55 - (pulse - 1.15) * 0.6);
      } else {
        const s = 1 + state.hitPulse * 0.18;
        body.scale.setScalar(s);
        glowRing.scale.setScalar((state.kind === 'farm_plot' ? 1.18 : 1.0) + Math.sin(time * 2.2 + phase) * 0.06);
        ringMat.opacity = 0.36 + Math.sin(time * 2.6 + phase) * 0.16;
      }
    };

    visuals.push({ state, group, body, glowRing, updateVisual });
  }

  return {
    nodes: visuals,
    dispose: () => {
      for (let i = 0; i < disposables.length; i++) {
        disposables[i].dispose();
      }
    },
  };
}
