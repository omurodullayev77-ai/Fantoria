import * as THREE from 'three';
import type { CreatureActorState, NpcActorState } from './entitiesMath';

export interface CreatureRig {
  state: CreatureActorState;
  group: THREE.Group;
  body: THREE.Group;
  wingL?: THREE.Mesh;
  wingR?: THREE.Mesh;
  updateVisual: (time: number) => void;
}

export interface NpcRig {
  state: NpcActorState;
  group: THREE.Group;
  body: THREE.Group;
  marker: THREE.Mesh;
  updateVisual: (time: number) => void;
}

export interface EntityWorldHandles {
  creatures: CreatureRig[];
  npcs: NpcRig[];
  dispose: () => void;
}

export function buildEntitiesWorld(
  initialCreatures: CreatureActorState[],
  initialNpcs: NpcActorState[],
  contactShadowTex: THREE.CanvasTexture,
): EntityWorldHandles {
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

  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  const shadowGeo = trackGeo(new THREE.CircleGeometry(0.55, 16));
  shadowGeo.rotateX(-Math.PI / 2);

  const eyeBlackMat = trackMat(new THREE.MeshBasicMaterial({ color: '#172A45' }));
  const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F4FBFF', roughness: 0.85 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFD36B', roughness: 0.28, metalness: 0.78 }));
  const brownMat = trackMat(new THREE.MeshStandardMaterial({ color: '#7A4E2F', roughness: 0.82 }));
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: '#59361F', roughness: 0.88 }));

  const creatures: CreatureRig[] = initialCreatures.map((st) => {
    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);

    let wingL: THREE.Mesh | undefined;
    let wingR: THREE.Mesh | undefined;

    if (!st.isFlying) {
      const sh = new THREE.Mesh(shadowGeo, shadowMat);
      sh.position.y = 0.03;
      sh.scale.setScalar(st.species === 'rabbit' ? 0.65 : st.species === 'horse' ? 1.35 : 0.95);
      group.add(sh);
    }

    if (st.species === 'rabbit') {
      const fur = trackMat(new THREE.MeshStandardMaterial({ color: '#F4EFE8', roughness: 0.85 }));
      const pink = trackMat(new THREE.MeshStandardMaterial({ color: '#F2A9B8', roughness: 0.8 }));
      const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 10, 8)), fur);
      torso.scale.set(0.9, 0.85, 1.25);
      torso.position.y = 0.28;
      torso.castShadow = true;
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 10, 8)), fur);
      head.position.set(0, 0.48, 0.22);
      const earG = trackGeo(new THREE.CapsuleGeometry(0.05, 0.22, 4, 6));
      for (const sx of [-0.08, 0.08]) {
        const ear = new THREE.Mesh(earG, fur);
        ear.position.set(sx, 0.72, 0.18);
        ear.rotation.x = -0.15;
        body.add(ear);
      }
      const tail = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 6, 6)), whiteMat);
      tail.position.set(0, 0.26, -0.32);
      const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.035, 6, 6)), pink);
      nose.position.set(0, 0.46, 0.41);
      const pawG = trackGeo(new THREE.SphereGeometry(0.075, 6, 6));
      for (const sx of [-0.12, 0.12]) {
        for (const sz of [-0.16, 0.16]) {
          const paw = new THREE.Mesh(pawG, fur);
          paw.scale.set(0.85, 0.55, 1.15);
          paw.position.set(sx, 0.045, sz);
          body.add(paw);
        }
      }
      body.add(torso, head, tail, nose);
    } else if (st.species === 'sheep') {
      const wool = trackMat(new THREE.MeshStandardMaterial({ color: '#F6F4EF', roughness: 0.95 }));
      const face = trackMat(new THREE.MeshStandardMaterial({ color: '#3B3633', roughness: 0.85 }));
      const puff = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.48, 1)), wool);
      puff.scale.set(0.95, 0.88, 1.18);
      puff.position.y = 0.62;
      puff.castShadow = true;
      const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.28, 0.36)), face);
      head.position.set(0, 0.76, 0.56);
      const legG = trackGeo(new THREE.CylinderGeometry(0.06, 0.055, 0.42, 6));
      for (const sx of [-0.22, 0.22]) {
        for (const sz of [-0.28, 0.28]) {
          const leg = new THREE.Mesh(legG, face);
          leg.position.set(sx, 0.22, sz);
          body.add(leg);
        }
      }
      body.add(puff, head);
    } else if (st.species === 'deer' || st.species === 'mystic_deer') {
      const isMystic = st.species === 'mystic_deer';
      const coat = trackMat(
        new THREE.MeshStandardMaterial({
          color: isMystic ? '#A87BFF' : '#C2854E',
          emissive: isMystic ? '#6E3FD1' : '#000000',
          emissiveIntensity: isMystic ? 0.3 : 0,
          roughness: 0.72,
        }),
      );
      const antMat = isMystic
        ? trackMat(new THREE.MeshStandardMaterial({ color: '#E98BD9', emissive: '#E98BD9', emissiveIntensity: 0.55 }))
        : darkWoodMat;
      const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.32, 0.72, 6, 10)), coat);
      torso.rotation.x = Math.PI / 2;
      torso.position.y = 0.92;
      torso.castShadow = true;
      const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.2, 0.56, 8)), coat);
      neck.position.set(0, 1.32, 0.42);
      neck.rotation.x = 0.22;
      const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.25, 0.42)), coat);
      head.position.set(0, 1.62, 0.56);
      const legG = trackGeo(new THREE.CylinderGeometry(0.06, 0.045, 0.85, 6));
      for (const sx of [-0.2, 0.2]) {
        for (const sz of [-0.36, 0.36]) {
          const leg = new THREE.Mesh(legG, coat);
          leg.position.set(sx, 0.42, sz);
          body.add(leg);
        }
        const antler = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.55, 5)), antMat);
        antler.position.set(sx * 0.85, 1.98, 0.46);
        antler.rotation.z = sx > 0 ? -0.42 : 0.42;
        body.add(antler);
      }
      body.add(torso, neck, head);
    } else if (st.species === 'fox' || st.species === 'frost_wolf') {
      const isWolf = st.species === 'frost_wolf';
      const coat = trackMat(
        new THREE.MeshStandardMaterial({
          color: isWolf ? '#CBEBFB' : '#E0752D',
          emissive: isWolf ? '#3C88B8' : '#000000',
          emissiveIntensity: isWolf ? 0.18 : 0,
          roughness: 0.72,
        }),
      );
      const s = isWolf ? 1.25 : 0.85;
      body.scale.setScalar(s);
      const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.24, 0.58, 6, 8)), coat);
      torso.rotation.x = Math.PI / 2;
      torso.position.y = 0.54;
      torso.castShadow = true;
      const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.28, 0.36)), coat);
      head.position.set(0, 0.78, 0.46);
      const earG = trackGeo(new THREE.ConeGeometry(0.08, 0.22, 5));
      for (const sx of [-0.11, 0.11]) {
        const ear = new THREE.Mesh(earG, coat);
        ear.position.set(sx, 0.99, 0.4);
        body.add(ear);
      }
      const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.58, 6)), whiteMat);
      tail.position.set(0, 0.62, -0.56);
      tail.rotation.x = -1.25;
      const legG = trackGeo(new THREE.CylinderGeometry(0.055, 0.045, 0.45, 6));
      for (const sx of [-0.16, 0.16]) {
        for (const sz of [-0.26, 0.26]) {
          const leg = new THREE.Mesh(legG, isWolf ? coat : darkWoodMat);
          leg.position.set(sx, 0.22, sz);
          body.add(leg);
        }
      }
      body.add(torso, head, tail);
    } else if (st.species === 'horse') {
      const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.38, 0.95, 6, 10)), brownMat);
      torso.rotation.x = Math.PI / 2;
      torso.position.y = 1.05;
      torso.castShadow = true;
      const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.72, 8)), brownMat);
      neck.position.set(0, 1.5, 0.58);
      neck.rotation.x = 0.32;
      const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.28, 0.56)), brownMat);
      head.position.set(0, 1.82, 0.86);
      const mane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.55, 0.22)), darkWoodMat);
      mane.position.set(0, 1.56, 0.4);
      const legG = trackGeo(new THREE.CylinderGeometry(0.08, 0.065, 0.98, 6));
      for (const sx of [-0.24, 0.24]) {
        for (const sz of [-0.42, 0.42]) {
          const leg = new THREE.Mesh(legG, darkWoodMat);
          leg.position.set(sx, 0.48, sz);
          body.add(leg);
        }
      }
      body.add(torso, neck, head, mane);
    } else if (st.species === 'crystal_golem') {
      const cryMat = trackMat(
        new THREE.MeshPhysicalMaterial({ color: '#65CFFF', emissive: '#3498DB', emissiveIntensity: 0.45, roughness: 0.14, clearcoat: 1.0 }),
      );
      const core = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.68, 0)), cryMat);
      core.scale.set(0.85, 1.25, 0.85);
      const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.95, 0.06, 6, 20)), goldMat);
      halo.rotation.x = Math.PI * 0.4;
      body.add(core, halo);
    } else if (st.species === 'bird' || st.species === 'mini_dragon') {
      const isDragon = st.species === 'mini_dragon';
      const col = isDragon ? '#28C9C1' : '#FFD36B';
      const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }));
      const wingMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: isDragon ? '#FFD36B' : '#F4FBFF',
          side: THREE.DoubleSide,
          roughness: 0.5,
        }),
      );
      const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(isDragon ? 0.28 : 0.16, isDragon ? 0.55 : 0.28, 6, 8)), bodyMat);
      torso.rotation.x = Math.PI / 2;
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(isDragon ? 0.24 : 0.13, 8, 8)), bodyMat);
      head.position.set(0, 0.14, isDragon ? 0.42 : 0.22);
      const wg = trackGeo(new THREE.PlaneGeometry(isDragon ? 1.15 : 0.52, isDragon ? 0.58 : 0.28));
      wg.rotateX(Math.PI / 2);
      wingL = new THREE.Mesh(wg, wingMat);
      wingL.position.set(isDragon ? -0.68 : -0.3, 0.12, 0);
      wingR = new THREE.Mesh(wg, wingMat);
      wingR.position.set(isDragon ? 0.68 : 0.3, 0.12, 0);
      body.add(torso, head, wingL, wingR);
      if (isDragon) {
        const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.72, 6)), bodyMat);
        tail.position.set(0, 0, -0.68);
        tail.rotation.x = -Math.PI / 2;
        body.add(tail);
      }
    }

    // Add cute glossy eyes for ground non-golem critters
    if (!st.isFlying && st.species !== 'sheep') {
      const eg = trackGeo(new THREE.SphereGeometry(0.032, 6, 6));
      for (const sx of [-0.075, 0.075]) {
        const eye = new THREE.Mesh(eg, eyeBlackMat);
        eye.position.set(sx, st.species === 'rabbit' ? 0.52 : st.species === 'horse' ? 1.88 : st.species === 'deer' || st.species === 'mystic_deer' ? 1.66 : 0.82, st.species === 'horse' ? 1.15 : st.species === 'deer' || st.species === 'mystic_deer' ? 0.78 : st.species === 'rabbit' ? 0.39 : 0.65);
        body.add(eye);
      }
    }

    group.position.set(st.x, st.y, st.z);
    group.rotation.y = st.yaw;

    return {
      state: st,
      group,
      body,
      wingL,
      wingR,
      updateVisual: (time: number) => {
        group.position.set(st.x, st.y, st.z);
        group.rotation.y = st.yaw;

        if (st.isFlying) {
          const flap = Math.sin(time * (st.species === 'mini_dragon' ? 8.5 : 14) + st.phase) * 0.68;
          if (wingL && wingR) {
            wingL.rotation.z = flap;
            wingR.rotation.z = -flap;
          }
          body.rotation.z = Math.sin(time * 2.5 + st.phase) * 0.08;
        } else {
          const isMoving = st.state === 'wander' || st.state === 'flee';
          const hop = st.species === 'rabbit'
            ? (isMoving ? Math.abs(Math.sin(st.phase * 1.4)) * 0.32 : 0)
            : isMoving
              ? Math.abs(Math.sin(st.phase * 1.1)) * 0.08
              : 0;
          const happyJump = st.happyTimer > 0 ? Math.abs(Math.sin(st.happyTimer * 10)) * 0.42 : 0;
          body.position.y = hop + happyJump;
          body.rotation.x = st.state === 'graze' ? 0.24 : 0;
        }
      },
    };
  });

  // --- VILLAGE NPCs ---
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F2CFAF', roughness: 0.65 }));
  const markerGeo = trackGeo(new THREE.OctahedronGeometry(0.18, 0));

  const npcs: NpcRig[] = initialNpcs.map((st, idx) => {
    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);

    const sh = new THREE.Mesh(shadowGeo, shadowMat);
    sh.position.y = 0.03;
    sh.scale.setScalar(1.05);
    group.add(sh);

    const robeMat = trackMat(new THREE.MeshStandardMaterial({ color: st.def.color, roughness: 0.72 }));
    const hatMat = trackMat(new THREE.MeshStandardMaterial({ color: st.def.hatColor, roughness: 0.55 }));
    const hairMat = trackMat(new THREE.MeshStandardMaterial({ color: st.def.hairColor, roughness: 0.75 }));

    const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.95, 12)), robeMat);
    torso.position.y = 0.78;
    torso.castShadow = true;
    const belt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.29, 0.3, 0.09, 12)), darkWoodMat);
    belt.position.y = 0.74;
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.26, 14, 12)), skinMat);
    head.position.y = 1.5;
    head.castShadow = true;
    const hair = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.275, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.46)),
      hairMat,
    );
    hair.position.set(0, 1.56, -0.02);
    const hat = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 0.42, 10)), hatMat);
    hat.position.set(0, 1.88, 0);
    hat.castShadow = true;
    body.add(torso, belt, head, hair, hat);

    for (const sx of [-0.34, 0.34]) {
      const arm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.08, 0.28, 5, 8)), robeMat);
      arm.position.set(sx, 1.02, 0);
      body.add(arm);
    }
    for (const sx of [-0.09, 0.09]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 6, 6)), eyeBlackMat);
      eye.position.set(sx, 1.52, 0.24);
      body.add(eye);
    }

    // Floating overhead diamond quest/talk indicator (gold before meeting, soft emerald after)
    const markerMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: st.met ? '#6EE7B7' : '#FFD36B',
        emissive: st.met ? '#16A878' : '#FFBE4F',
        emissiveIntensity: st.met ? 0.45 : 0.75,
        roughness: 0.2,
      }),
    );
    const marker = new THREE.Mesh(markerGeo, markerMat);
    marker.position.y = 2.48;
    group.add(marker);

    group.position.set(st.x, st.y, st.z);
    group.rotation.y = st.yaw;

    return {
      state: st,
      group,
      body,
      marker,
      updateVisual: (time: number) => {
        group.position.set(st.x, st.y, st.z);
        group.rotation.y = st.yaw;
        body.position.y = Math.sin(time * 2.2 + idx) * 0.025 + Math.abs(Math.sin(st.walkPhase)) * 0.04;
        marker.position.y = 2.46 + Math.sin(time * 3.0 + idx) * 0.1;
        marker.rotation.y = time * 1.4;
        marker.visible = !st.talking;
        const targetColor = st.met ? 0x6ee7b7 : 0xffd36b;
        if (markerMat.color.getHex() !== targetColor) {
          markerMat.color.setHex(targetColor);
          markerMat.emissive.setHex(st.met ? 0x16a878 : 0xffbe4f);
          markerMat.emissiveIntensity = st.met ? 0.45 : 0.75;
        }
      },
    };
  });

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return { creatures, npcs, dispose };
}
