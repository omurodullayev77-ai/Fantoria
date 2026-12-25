import * as THREE from 'three';
import {
  ENEMY_ARCHETYPES,
  type EnemyActorState,
  type ProjectileState,
} from './combatMath';

export interface EnemyRig {
  state: EnemyActorState;
  group: THREE.Group;
  body: THREE.Group;
  telegraphRing: THREE.Mesh;
  hpBarGroup: THREE.Group;
  hpFill: THREE.Mesh;
  primaryMat: THREE.MeshStandardMaterial;
  baseColor: THREE.Color;
  baseEmissive: THREE.Color;
  baseEmissiveIntensity: number;
  updateVisual: (time: number, camPos: THREE.Vector3) => void;
}

export interface CombatVisualHandles {
  enemies: EnemyRig[];
  slashArc: THREE.Mesh;
  projectileGroup: THREE.Group;
  syncProjectiles: (pool: ProjectileState[]) => void;
  showSlash: (x: number, y: number, z: number, yaw: number, comboStep: number) => void;
  updateSlash: (dt: number) => void;
  dispose: () => void;
}

const MAX_PROJECTILE_MESHES = 28;

export function buildCombatVisuals(
  initialEnemies: EnemyActorState[],
  contactShadowTex: THREE.CanvasTexture,
): CombatVisualHandles {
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
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  const shadowGeo = trackGeo(new THREE.CircleGeometry(0.9, 16));
  shadowGeo.rotateX(-Math.PI / 2);

  const eyeDarkMat = trackMat(new THREE.MeshBasicMaterial({ color: '#172A45' }));
  const eyeGlowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: '#FF4B5C' }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#FFD36B', roughness: 0.25, metalness: 0.8 }),
  );
  const hpBgMat = trackMat(
    new THREE.MeshBasicMaterial({ color: '#101B3C', side: THREE.DoubleSide }),
  );
  const hpBgGeo = trackGeo(new THREE.PlaneGeometry(1.5, 0.16));
  const hpFillGeo = trackGeo(new THREE.PlaneGeometry(1.42, 0.1));

  const ringGeo = trackGeo(new THREE.RingGeometry(0.75, 1.0, 28));
  ringGeo.rotateX(-Math.PI / 2);

  const enemies: EnemyRig[] = initialEnemies.map((st) => {
    const arch = ENEMY_ARCHETYPES[st.kind];
    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);

    const sh = new THREE.Mesh(shadowGeo, shadowMat);
    sh.position.y = st.kind === 'forest_wisp' ? -arch.hoverAlt + 0.04 : 0.04;
    sh.scale.setScalar(arch.isBoss ? 2.4 : 0.95);
    group.add(sh);

    // Expanding red/gold attack telegraph danger ring
    const telegraphMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: arch.isBoss ? '#FF4B5C' : '#FF7B54',
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const telegraphRing = new THREE.Mesh(ringGeo, telegraphMat);
    telegraphRing.position.y = st.kind === 'forest_wisp' || st.kind === 'boss_dragon' ? -arch.hoverAlt + 0.08 : 0.08;
    telegraphRing.visible = false;
    group.add(telegraphRing);

    let primaryMat: THREE.MeshStandardMaterial;
    let baseColorHex = arch.color;
    let baseEmissiveHex = '#000000';
    let baseEmissiveInt = 0;

    if (st.kind === 'slime') {
      primaryMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#4CD964',
          emissive: '#16A878',
          emissiveIntensity: 0.22,
          roughness: 0.22,
        }),
      );
      baseColorHex = '#4CD964';
      baseEmissiveHex = '#16A878';
      baseEmissiveInt = 0.22;
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.66, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)),
        primaryMat,
      );
      dome.scale.set(1.08, 0.92, 1.08);
      dome.position.y = 0.14;
      dome.castShadow = true;
      const leaf = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.14, 0.34, 5)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#247A45', roughness: 0.75 })),
      );
      leaf.position.set(0, 0.82, 0);
      leaf.rotation.z = 0.25;
      for (const sx of [-0.22, 0.22]) {
        const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 8, 8)), eyeDarkMat);
        eye.position.set(sx, 0.42, 0.58);
        body.add(eye);
      }
      body.add(dome, leaf);
    } else if (st.kind === 'ice_golem' || st.kind === 'boss_titan') {
      const isBoss = st.kind === 'boss_titan';
      const s = isBoss ? 1.85 : 1.0;
      body.scale.setScalar(s);
      baseColorHex = isBoss ? '#5B4E7C' : '#8AD9F7';
      baseEmissiveHex = isBoss ? '#985CEB' : '#3C88B8';
      baseEmissiveInt = isBoss ? 0.35 : 0.2;
      primaryMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: baseColorHex,
          emissive: baseEmissiveHex,
          emissiveIntensity: baseEmissiveInt,
          roughness: 0.35,
          metalness: 0.25,
        }),
      );
      const torso = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.72, 0)), primaryMat);
      torso.position.y = 1.15;
      torso.scale.set(1.05, 1.15, 0.88);
      torso.castShadow = true;
      const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.5, 0.56)), primaryMat);
      head.position.set(0, 1.98, 0.12);
      for (const sx of [-0.92, 0.92]) {
        const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.96, 0.44)), primaryMat);
        arm.position.set(sx, 1.08, 0.18);
        arm.castShadow = true;
        body.add(arm);
      }
      for (const sx of [-0.15, 0.15]) {
        const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 6, 6)), eyeGlowMat);
        eye.position.set(sx, 2.0, 0.41);
        body.add(eye);
      }
      if (isBoss) {
        const crown = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 0)), goldMat);
        crown.position.set(0, 2.52, 0.1);
        body.add(crown);
      }
      body.add(torso, head);
    } else if (st.kind === 'sand_scorpion') {
      baseColorHex = '#D98A3C';
      baseEmissiveHex = '#7A3E10';
      baseEmissiveInt = 0.12;
      primaryMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: baseColorHex,
          emissive: baseEmissiveHex,
          emissiveIntensity: baseEmissiveInt,
          roughness: 0.48,
        }),
      );
      const shell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.42, 1.25)), primaryMat);
      shell.position.y = 0.42;
      shell.castShadow = true;
      const tail1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.2, 0.85, 6)), primaryMat);
      tail1.position.set(0, 0.82, -0.68);
      tail1.rotation.x = -0.45;
      const stinger = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.12, 0.42, 6)), eyeGlowMat);
      stinger.position.set(0, 1.28, -0.45);
      stinger.rotation.x = 1.2;
      for (const sx of [-0.52, 0.52]) {
        const claw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.22, 0.62)), primaryMat);
        claw.position.set(sx, 0.42, 0.78);
        const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 6, 6)), eyeGlowMat);
        eye.position.set(sx * 0.45, 0.58, 0.62);
        body.add(claw, eye);
      }
      body.add(shell, tail1, stinger);
    } else if (st.kind === 'forest_wisp') {
      baseColorHex = '#E98BD9';
      baseEmissiveHex = '#985CEB';
      baseEmissiveInt = 0.65;
      primaryMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: baseColorHex,
          emissive: baseEmissiveHex,
          emissiveIntensity: baseEmissiveInt,
          roughness: 0.2,
        }),
      );
      const core = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.55, 1)), primaryMat);
      const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.78, 0.055, 6, 20)), goldMat);
      halo.rotation.x = Math.PI * 0.38;
      for (const sx of [-0.18, 0.18]) {
        const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 6, 6)), eyeDarkMat);
        eye.position.set(sx, 0.08, 0.48);
        body.add(eye);
      }
      body.add(core, halo);
    } else {
      // Sky Islands Boss Dragon King
      baseColorHex = '#FF9C38';
      baseEmissiveHex = '#D94B2B';
      baseEmissiveInt = 0.28;
      primaryMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: baseColorHex,
          emissive: baseEmissiveHex,
          emissiveIntensity: baseEmissiveInt,
          roughness: 0.32,
          metalness: 0.35,
        }),
      );
      const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.82, 1.5, 8, 10)), primaryMat);
      torso.rotation.x = Math.PI / 2;
      torso.castShadow = true;
      const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.82, 1.3)), primaryMat);
      head.position.set(0, 0.52, 1.38);
      const wg = trackGeo(new THREE.PlaneGeometry(2.6, 1.35));
      wg.rotateX(Math.PI / 2);
      const wingMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#FFD36B',
          emissive: '#D97B1E',
          emissiveIntensity: 0.2,
          side: THREE.DoubleSide,
          roughness: 0.4,
        }),
      );
      const wL = new THREE.Mesh(wg, wingMat);
      wL.position.set(-1.65, 0.35, 0);
      wL.name = 'wingL';
      const wR = new THREE.Mesh(wg, wingMat);
      wR.position.set(1.65, 0.35, 0);
      wR.name = 'wingR';
      const hornG = trackGeo(new THREE.ConeGeometry(0.16, 0.72, 6));
      for (const sx of [-0.36, 0.36]) {
        const horn = new THREE.Mesh(hornG, goldMat);
        horn.position.set(sx, 1.05, 1.15);
        horn.rotation.x = -0.35;
        const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 6, 6)), eyeGlowMat);
        eye.position.set(sx * 0.85, 0.65, 2.02);
        body.add(horn, eye);
      }
      body.add(torso, head, wL, wR);
    }

    // Floating overhead miniature HP bar for non-boss damaged enemies
    const hpBarGroup = new THREE.Group();
    hpBarGroup.position.y = arch.isBoss ? 5.2 : st.kind === 'ice_golem' ? 2.85 : 1.7;
    const hpBg = new THREE.Mesh(hpBgGeo, hpBgMat);
    const hpFillMat = trackMat(
      new THREE.MeshBasicMaterial({ color: '#FF5B6E', side: THREE.DoubleSide }),
    );
    const hpFill = new THREE.Mesh(hpFillGeo, hpFillMat);
    hpFill.position.z = 0.01;
    hpBarGroup.add(hpBg, hpFill);
    hpBarGroup.visible = false;
    group.add(hpBarGroup);

    const baseColor = new THREE.Color(baseColorHex);
    const baseEmissive = new THREE.Color(baseEmissiveHex);

    group.position.set(st.x, st.y, st.z);
    group.rotation.y = st.yaw;

    return {
      state: st,
      group,
      body,
      telegraphRing,
      hpBarGroup,
      hpFill,
      primaryMat,
      baseColor,
      baseEmissive,
      baseEmissiveIntensity: baseEmissiveInt,
      updateVisual: (time: number, camPos: THREE.Vector3) => {
        if (st.state === 'dead') {
          group.visible = false;
          return;
        }
        group.visible = true;
        group.position.set(st.x, st.y, st.z);
        group.rotation.y = st.yaw;

        // Species motion flavor
        if (st.kind === 'slime') {
          const hop = Math.abs(Math.sin(st.phase * 1.15)) * (st.state === 'chase' ? 0.35 : 0.14);
          body.position.y = hop;
          const sq = st.state === 'windup' ? 0.72 : 1 + Math.sin(st.phase * 2.2) * 0.08;
          body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
        } else if (st.kind === 'boss_dragon') {
          const flap = Math.sin(time * 6.5 + st.phase * 0.2) * 0.48;
          const wL = body.getObjectByName('wingL');
          const wR = body.getObjectByName('wingR');
          if (wL && wR) {
            wL.rotation.z = flap;
            wR.rotation.z = -flap;
          }
        } else if (st.kind === 'forest_wisp') {
          body.rotation.y = time * 1.8;
        } else {
          body.position.y = st.state === 'chase' ? Math.abs(Math.sin(st.phase * 1.3)) * 0.14 : 0;
        }

        // Hit flash white/red feedback
        if (st.hitFlash > 0) {
          primaryMat.emissive.setHex(0xffffff);
          primaryMat.emissiveIntensity = 0.85;
        } else if (st.state === 'windup') {
          primaryMat.emissive.setHex(0xff3b5c);
          primaryMat.emissiveIntensity = 0.48 + Math.sin(time * 24) * 0.2;
        } else {
          primaryMat.emissive.copy(baseEmissive);
          primaryMat.emissiveIntensity = baseEmissiveInt;
        }

        // Telegraph danger ring during windup
        if (st.state === 'windup') {
          const pct = Math.max(0.15, 1 - st.stateTimer / Math.max(0.1, st.windupDuration));
          const maxR = arch.attackRange + (arch.isBoss ? 1.1 : 0.45);
          telegraphRing.visible = true;
          telegraphRing.scale.setScalar(0.5 + maxR * pct);
        } else {
          telegraphRing.visible = false;
        }

        // Non-boss mini HP bar faces camera when injured
        if (!arch.isBoss && st.hp < st.maxHp) {
          hpBarGroup.visible = true;
          hpBarGroup.lookAt(camPos);
          const ratio = Math.max(0.02, st.hp / st.maxHp);
          hpFill.scale.x = ratio;
          hpFill.position.x = -(1 - ratio) * 0.71;
        } else {
          hpBarGroup.visible = false;
        }
      },
    };
  });

  // Reusable bright melee slash arc VFX
  const slashGeo = trackGeo(new THREE.RingGeometry(1.15, 2.55, 20, 1, -1.15, 2.3));
  slashGeo.rotateX(-Math.PI / 2);
  const slashMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#65CFFF',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const slashArc = new THREE.Mesh(slashGeo, slashMat);
  slashArc.visible = false;
  let slashTimer = 0;

  // Pooled 3D projectile meshes
  const projectileGroup = new THREE.Group();
  const arrowGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.78, 6));
  arrowGeo.rotateX(Math.PI / 2);
  const orbGeo = trackGeo(new THREE.SphereGeometry(0.26, 10, 8));
  const projMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_PROJECTILE_MESHES; i++) {
    const m = new THREE.Mesh(
      orbGeo,
      trackMat(new THREE.MeshBasicMaterial({ color: '#FFD36B' })),
    );
    m.visible = false;
    projectileGroup.add(m);
    projMeshes.push(m);
  }

  const showSlash = (x: number, y: number, z: number, yaw: number, comboStep: number) => {
    slashArc.position.set(x, y + 1.05, z);
    slashArc.rotation.y = yaw - Math.PI / 2;
    slashArc.scale.setScalar(comboStep === 2 ? 1.38 : 1.05);
    slashMat.color.set(comboStep === 2 ? '#FFD36B' : '#65CFFF');
    slashMat.opacity = 0.92;
    slashArc.visible = true;
    slashTimer = 0.22;
  };

  const updateSlash = (dt: number) => {
    if (slashTimer <= 0) return;
    slashTimer -= dt;
    if (slashTimer <= 0) {
      slashArc.visible = false;
    } else {
      slashMat.opacity = (slashTimer / 0.22) * 0.92;
    }
  };

  const syncProjectiles = (pool: ProjectileState[]) => {
    for (let i = 0; i < MAX_PROJECTILE_MESHES; i++) {
      const m = projMeshes[i];
      const p = pool[i];
      if (!p || !p.active) {
        m.visible = false;
        continue;
      }
      m.visible = true;
      m.position.set(p.x, p.y, p.z);
      const targetGeo = p.kind === 'arrow' ? arrowGeo : orbGeo;
      if (m.geometry !== targetGeo) m.geometry = targetGeo;
      (m.material as THREE.MeshBasicMaterial).color.set(p.color);
      if (p.kind === 'arrow') {
        m.rotation.set(0, Math.atan2(p.vx, p.vz), 0);
      } else {
        m.scale.setScalar(p.fromPlayer ? 1.15 : 1.0);
      }
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    enemies,
    slashArc,
    projectileGroup,
    syncProjectiles,
    showSlash,
    updateSlash,
    dispose,
  };
}
