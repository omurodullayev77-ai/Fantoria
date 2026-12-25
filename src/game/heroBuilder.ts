import * as THREE from 'three';
import type { HeroAppearance, WeaponId } from './types';

export interface HeroRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  capePivot: THREE.Group;
  shadowDisc: THREE.Mesh;
  applyAppearance: (appearance: HeroAppearance) => void;
  applyWeapon: (weapon: WeaponId) => void;
  updateAnimation: (
    dt: number,
    time: number,
    walkPhase: number,
    speed: number,
    isGrounded: boolean,
    isSprinting: boolean,
    squashY: number,
    attackProgress?: number,
    comboStep?: number,
    isDodging?: boolean,
    dodgeProgress?: number,
    hurtFlash?: number,
  ) => void;
  dispose: () => void;
}

export function createHeroRig(
  initial: HeroAppearance,
  contactShadowTex: THREE.CanvasTexture,
): HeroRig {
  const root = new THREE.Group();
  root.name = 'FantoriaHero';

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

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

  // Shared materials updated dynamically when customizing
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: initial.skinColor, roughness: 0.62, metalness: 0.02 }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({ color: initial.hairColor, roughness: 0.58, metalness: 0.05 }),
  );
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: initial.eyeColor,
      roughness: 0.16,
      metalness: 0.1,
    }),
  );
  const eyeWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.2, metalness: 0 }),
  );
  const tunicMat = trackMat(
    new THREE.MeshStandardMaterial({ color: initial.tunicColor, roughness: 0.72, metalness: 0.04 }),
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: initial.accentColor,
      roughness: 0.34,
      metalness: 0.55,
    }),
  );
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#5F3B26', roughness: 0.78, metalness: 0.05 }),
  );
  const darkPantsMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#2B3B54', roughness: 0.85, metalness: 0.02 }),
  );
  const shirtTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F4FBFF', roughness: 0.74, metalness: 0.02 }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#FFD36B', roughness: 0.28, metalness: 0.82 }),
  );
  const bedrollMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#E8C991', roughness: 0.84, metalness: 0 }),
  );

  // Soft radial ground contact shadow
  const shadowGeo = trackGeo(new THREE.CircleGeometry(0.68, 24));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  // --- LEGS (pivoted at hip y = 0.68) ---
  const createLeg = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.16, 0.68, 0);

    const thigh = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.115, 0.28, 6, 12)), darkPantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    pivot.add(thigh);

    // Boot lower
    const boot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.115, 0.125, 0.28, 12)), leatherMat);
    boot.position.y = -0.5;
    boot.castShadow = true;
    pivot.add(boot);

    // Boot cuff
    const cuff = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.118, 0.028, 6, 14)), accentMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.37;
    pivot.add(cuff);

    // Boot toe rounded
    const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.21, 0.12, 0.31)), leatherMat);
    foot.position.set(0, -0.62, 0.055);
    foot.castShadow = true;
    pivot.add(foot);

    return pivot;
  };
  const leftLegPivot = createLeg(-1);
  const rightLegPivot = createLeg(1);
  bodyPivot.add(leftLegPivot, rightLegPivot);

  // --- TORSO (starts at y = 0.68 up to y = 1.28) ---
  const tunicBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.23, 0.29, 0.56, 14)),
    tunicMat,
  );
  tunicBody.position.y = 0.96;
  tunicBody.castShadow = true;
  tunicBody.receiveShadow = true;
  bodyPivot.add(tunicBody);

  // Tunic skirt / flared hem
  const skirtHem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.27, 0.37, 0.24, 14)),
    tunicMat,
  );
  skirtHem.position.y = 0.69;
  skirtHem.castShadow = true;
  bodyPivot.add(skirtHem);

  // Gold lower trim ring
  const hemTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.365, 0.022, 8, 20)),
    accentMat,
  );
  hemTrim.rotation.x = Math.PI / 2;
  hemTrim.position.y = 0.58;
  bodyPivot.add(hemTrim);

  // Leather belt & gold buckle
  const belt = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.285, 0.29, 0.095, 16)),
    leatherMat,
  );
  belt.position.y = 0.78;
  belt.castShadow = true;
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.11, 0.06)), goldMat);
  buckle.position.set(0, 0.78, 0.27);
  bodyPivot.add(buckle);

  // White collar & adventurer scarf
  const collar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.19, 0.055, 8, 16)),
    shirtTrimMat,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.24;
  bodyPivot.add(collar);

  const chestGem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.062, 0)), accentMat);
  chestGem.position.set(0, 1.12, 0.23);
  chestGem.scale.set(0.85, 1.1, 0.55);
  bodyPivot.add(chestGem);

  // Pauldrons (stylized shoulder pads)
  const shoulderGeo = trackGeo(new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.65));
  const leftPauldron = new THREE.Mesh(shoulderGeo, accentMat);
  leftPauldron.position.set(-0.27, 1.22, 0);
  leftPauldron.rotation.z = 0.38;
  leftPauldron.castShadow = true;
  const rightPauldron = new THREE.Mesh(shoulderGeo, accentMat);
  rightPauldron.position.set(0.27, 1.22, 0);
  rightPauldron.rotation.z = -0.38;
  rightPauldron.castShadow = true;
  bodyPivot.add(leftPauldron, rightPauldron);

  // --- SWAYING CAPE / SCARF (back) ---
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 1.22, -0.2);
  const capeShape = new THREE.Shape();
  capeShape.moveTo(-0.2, 0);
  capeShape.lineTo(0.2, 0);
  capeShape.lineTo(0.32, -0.68);
  capeShape.quadraticCurveTo(0, -0.78, -0.32, -0.68);
  capeShape.closePath();
  const capeGeo = trackGeo(
    new THREE.ExtrudeGeometry(capeShape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 }),
  );
  const capeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: initial.accentColor,
      roughness: 0.78,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );
  const capeMesh = new THREE.Mesh(capeGeo, capeMat);
  capeMesh.position.z = -0.02;
  capeMesh.castShadow = true;
  capePivot.add(capeMesh);
  bodyPivot.add(capePivot);

  // --- ADVENTURE BACKPACK ---
  const packGroup = new THREE.Group();
  packGroup.position.set(0, 0.99, -0.25);
  const packBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.36, 0.19)), leatherMat);
  packBody.castShadow = true;
  packGroup.add(packBody);

  const packFlap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.14, 0.21)), accentMat);
  packFlap.position.set(0, 0.12, -0.01);
  packGroup.add(packFlap);

  const bedroll = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.42, 10)), bedrollMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.23, -0.03);
  bedroll.castShadow = true;
  packGroup.add(bedroll);

  // Gold latch on pack
  const packLatch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.09, 0.04)), goldMat);
  packLatch.position.set(0, 0.04, -0.11);
  packGroup.add(packLatch);
  bodyPivot.add(packGroup);

  // --- ARMS (pivoted at shoulders) ---
  const createArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.31, 1.18, 0);

    const sleeve = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.088, 0.22, 6, 10)), tunicMat);
    sleeve.position.y = -0.16;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const bracer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.082, 0.076, 0.16, 10)), leatherMat);
    bracer.position.y = -0.34;
    bracer.castShadow = true;
    pivot.add(bracer);

    const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.082, 10, 10)), skinMat);
    hand.position.y = -0.46;
    hand.castShadow = true;
    pivot.add(hand);

    return pivot;
  };
  const leftArmPivot = createArm(-1);
  const rightArmPivot = createArm(1);
  bodyPivot.add(leftArmPivot, rightArmPivot);

  // --- STAGE 4: WEAPON & SHIELD ATTACHMENTS ---
  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#D8F1FF',
      emissive: '#3CA4DB',
      emissiveIntensity: 0.14,
      roughness: 0.18,
      metalness: 0.85,
    }),
  );
  const shieldFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1E5B88',
      roughness: 0.35,
      metalness: 0.42,
    }),
  );
  const staffOrbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#C78BFF',
      emissive: '#985CEB',
      emissiveIntensity: 0.85,
      roughness: 0.12,
      metalness: 0.2,
    }),
  );

  // 1) Sword (Right Hand) + Shield (Left Hand)
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, -0.46, 0.08);
  swordGroup.rotation.x = Math.PI * 0.42;
  const hilt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.22, 8)), leatherMat);
  const pommel = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 8, 8)), goldMat);
  pommel.position.y = -0.13;
  const guard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.055, 0.085)), goldMat);
  guard.position.y = 0.12;
  const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.86, 0.028)), steelMat);
  blade.position.y = 0.56;
  blade.castShadow = true;
  const bladeTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.068, 0.2, 4)), steelMat);
  bladeTip.position.y = 1.09;
  bladeTip.rotation.y = Math.PI / 4;
  bladeTip.scale.set(1, 1, 0.42);
  swordGroup.add(hilt, pommel, guard, blade, bladeTip);
  rightArmPivot.add(swordGroup);

  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(-0.08, -0.34, 0.12);
  shieldGroup.rotation.y = -0.42;
  const shieldRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.24, 0.06, 8)), goldMat);
  shieldRim.rotation.x = Math.PI / 2;
  const shieldFace = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.075, 8)), shieldFaceMat);
  shieldFace.rotation.x = Math.PI / 2;
  const shieldGem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.07, 0)), goldMat);
  shieldGem.position.z = 0.05;
  shieldGroup.add(shieldRim, shieldFace, shieldGem);
  leftArmPivot.add(shieldGroup);

  // 2) Hunter Bow (Left Hand)
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0.02, -0.42, 0.18);
  const bowArc = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.42, 0.032, 6, 16, Math.PI * 0.92)),
    leatherMat,
  );
  bowArc.rotation.z = -Math.PI * 0.46;
  bowArc.rotation.y = Math.PI / 2;
  const bowString = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.8, 4)),
    goldMat,
  );
  bowString.position.set(0, 0, -0.05);
  bowGroup.add(bowArc, bowString);
  leftArmPivot.add(bowGroup);

  // 3) Magic Staff (Right Hand)
  const staffGroup = new THREE.Group();
  staffGroup.position.set(0, -0.46, 0.08);
  staffGroup.rotation.x = Math.PI * 0.36;
  const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.04, 1.38, 8)), leatherMat);
  shaft.position.y = 0.34;
  shaft.castShadow = true;
  const orb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.145, 0)), staffOrbMat);
  orb.position.y = 1.12;
  const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.21, 0.022, 6, 16)), goldMat);
  halo.position.y = 1.12;
  halo.rotation.x = Math.PI * 0.35;
  staffGroup.add(shaft, orb, halo);
  rightArmPivot.add(staffGroup);

  // --- HEAD & FACE (stylized slightly heroic proportions) ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0);
  bodyPivot.add(headGroup);

  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.11, 0.16, 10)), skinMat);
  neck.position.y = -0.25;
  headGroup.add(neck);

  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.285, 18, 16)), skinMat);
  head.scale.set(1.0, 0.96, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  // Ears
  const earGeo = trackGeo(new THREE.SphereGeometry(0.062, 8, 8));
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-0.27, -0.02, -0.01);
  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.position.set(0.27, -0.02, -0.01);
  headGroup.add(leftEar, rightEar);

  // Expressive stylized eyes (+Z is forward facing)
  const createEye = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.1, 0.02, 0.245);
    const sclera = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 10, 10)), eyeWhiteMat);
    sclera.scale.set(1, 1.15, 0.45);
    const iris = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 10, 10)), eyeMat);
    iris.scale.set(0.95, 1.12, 0.4);
    iris.position.set(0, -0.005, 0.02);
    const glint = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 6, 6)), eyeWhiteMat);
    glint.position.set(side * 0.015, 0.02, 0.038);
    g.add(sclera, iris, glint);
    return g;
  };
  headGroup.add(createEye(-1), createEye(1));

  // Eyebrows
  const browGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.022, 0.028));
  const leftBrow = new THREE.Mesh(browGeo, hairMat);
  leftBrow.position.set(-0.105, 0.105, 0.25);
  leftBrow.rotation.z = -0.08;
  const rightBrow = new THREE.Mesh(browGeo, hairMat);
  rightBrow.position.set(0.105, 0.105, 0.25);
  rightBrow.rotation.z = 0.08;
  headGroup.add(leftBrow, rightBrow);

  // Subtle rosy cheeks
  const cheekMat = trackMat(
    new THREE.MeshBasicMaterial({ color: '#F29CA3', transparent: true, opacity: 0.36 }),
  );
  const cheekGeo = trackGeo(new THREE.CircleGeometry(0.045, 10));
  const leftCheek = new THREE.Mesh(cheekGeo, cheekMat);
  leftCheek.position.set(-0.155, -0.065, 0.242);
  leftCheek.rotation.y = -0.45;
  const rightCheek = new THREE.Mesh(cheekGeo, cheekMat);
  rightCheek.position.set(0.155, -0.065, 0.242);
  rightCheek.rotation.y = 0.45;
  headGroup.add(leftCheek, rightCheek);

  // --- 3 SCULPTED HAIRSTYLE GROUPS ---
  const hairCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.305, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    hairMat,
  );
  hairCap.position.set(0, 0.04, -0.02);
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  // Style 0: Adventurer Spiky Swoop
  const hairStyle0 = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.105, 0.28, 7)), hairMat);
    const angle = (i / 6) * Math.PI * 2;
    spike.position.set(Math.sin(angle) * 0.16, 0.22, Math.cos(angle) * 0.15 - 0.05);
    spike.rotation.x = Math.cos(angle) * 0.72 - 0.25;
    spike.rotation.z = -Math.sin(angle) * 0.68;
    spike.castShadow = true;
    hairStyle0.add(spike);
  }
  const frontBang0 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.22, 6)), hairMat);
  frontBang0.position.set(0.06, 0.19, 0.24);
  frontBang0.rotation.set(1.35, 0.2, -0.35);
  hairStyle0.add(frontBang0);
  headGroup.add(hairStyle0);

  // Style 1: Flowing Heroic Ponytail
  const hairStyle1 = new THREE.Group();
  const sideLockL = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.065, 0.26, 6, 8)), hairMat);
  sideLockL.position.set(-0.24, -0.04, 0.1);
  sideLockL.rotation.z = 0.2;
  const sideLockR = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.065, 0.26, 6, 8)), hairMat);
  sideLockR.position.set(0.24, -0.04, 0.1);
  sideLockR.rotation.z = -0.2;
  const hairBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.09, 0.025, 6, 12)), goldMat);
  hairBand.position.set(0, 0.06, -0.3);
  const ponytail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.125, 0.56, 8)), hairMat);
  ponytail.position.set(0, -0.14, -0.4);
  ponytail.rotation.x = -2.65;
  ponytail.castShadow = true;
  hairStyle1.add(sideLockL, sideLockR, hairBand, ponytail);
  headGroup.add(hairStyle1);

  // Style 2: Stylized Bob & Headband
  const hairStyle2 = new THREE.Group();
  const backCurtain = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.29, 0.34, 0.34, 14, 1, false, Math.PI * 0.55, Math.PI * 1.9)),
    hairMat,
  );
  backCurtain.position.set(0, -0.06, -0.03);
  backCurtain.castShadow = true;
  const headband = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.295, 0.03, 6, 20)), accentMat);
  headband.rotation.x = Math.PI / 2 - 0.12;
  headband.position.set(0, 0.15, -0.01);
  const bandGem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.048, 0)), goldMat);
  bandGem.position.set(0, 0.175, 0.29);
  hairStyle2.add(backCurtain, headband, bandGem);
  headGroup.add(hairStyle2);

  // Decorative adventurer headband / gold circlet accent on style 0
  const crownTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.29, 0.022, 6, 20)), goldMat);
  crownTrim.rotation.x = Math.PI / 2 - 0.08;
  crownTrim.position.set(0, 0.17, 0);
  hairStyle0.add(crownTrim);

  const applyAppearance = (appearance: HeroAppearance) => {
    skinMat.color.set(appearance.skinColor);
    hairMat.color.set(appearance.hairColor);
    eyeMat.color.set(appearance.eyeColor);
    tunicMat.color.set(appearance.tunicColor);
    accentMat.color.set(appearance.accentColor);
    capeMat.color.set(appearance.accentColor);

    hairStyle0.visible = appearance.hairStyle === 0;
    hairStyle1.visible = appearance.hairStyle === 1;
    hairStyle2.visible = appearance.hairStyle === 2;

    if (appearance.gender === 'female') {
      skirtHem.scale.set(1.16, 1.18, 1.16);
      tunicBody.scale.set(0.92, 1.0, 0.92);
      leftPauldron.scale.setScalar(0.86);
      rightPauldron.scale.setScalar(0.86);
    } else {
      skirtHem.scale.set(0.98, 0.95, 0.98);
      tunicBody.scale.set(1.04, 1.02, 1.0);
      leftPauldron.scale.setScalar(1.04);
      rightPauldron.scale.setScalar(1.04);
    }
  };

  let activeWeapon: WeaponId = 'sword';
  const applyWeapon = (weapon: WeaponId) => {
    activeWeapon = weapon;
    swordGroup.visible = weapon === 'sword';
    shieldGroup.visible = weapon === 'sword';
    bowGroup.visible = weapon === 'bow';
    staffGroup.visible = weapon === 'staff';
  };
  applyWeapon('sword');

  applyAppearance(initial);

  let smoothedSpeed = 0;

  const updateAnimation = (
    dt: number,
    time: number,
    walkPhase: number,
    speed: number,
    isGrounded: boolean,
    isSprinting: boolean,
    squashY: number,
    attackProgress = 0,
    comboStep = 0,
    isDodging = false,
    dodgeProgress = 0,
    hurtFlash = 0,
  ) => {
    smoothedSpeed += (speed - smoothedSpeed) * (1 - Math.exp(-12 * dt));
    const moveBlend = Math.min(1, smoothedSpeed / 4.2);

    // Apply squash & stretch preserving volume
    const invXZ = 1 / Math.sqrt(Math.max(0.55, squashY));
    bodyPivot.scale.set(invXZ, squashY, invXZ);

    // Subtle hurt blink emissive tint on tunic
    if (hurtFlash > 0) {
      tunicMat.emissive.setHex(0xff3b5c);
      tunicMat.emissiveIntensity = Math.min(0.9, hurtFlash * 2.2);
    } else if (tunicMat.emissiveIntensity > 0) {
      tunicMat.emissiveIntensity = 0;
    }

    // Idle breathing + walk/sprint bob
    const breath = Math.sin(time * 2.6) * 0.024;
    const bob = isGrounded ? Math.abs(Math.sin(walkPhase)) * (isSprinting ? 0.13 : 0.075) * moveBlend : 0;
    bodyPivot.position.y = bob + breath * (1 - moveBlend);

    // Dodge roll forward tuck
    if (isDodging) {
      bodyPivot.rotation.x = dodgeProgress * Math.PI * 2;
      bodyPivot.position.y = Math.sin(dodgeProgress * Math.PI) * 0.52;
    } else {
      const targetLean = isGrounded ? (isSprinting ? 0.24 : 0.1) * moveBlend : -0.06;
      bodyPivot.rotation.x += (targetLean - bodyPivot.rotation.x) * (1 - Math.exp(-10 * dt));
    }

    if (isGrounded) {
      const swingAmp = (isSprinting ? 0.92 : 0.62) * moveBlend;
      const legSwing = Math.sin(walkPhase) * swingAmp;
      leftLegPivot.rotation.x = legSwing;
      rightLegPivot.rotation.x = -legSwing;
      leftArmPivot.rotation.x = -legSwing * 0.85;
      rightArmPivot.rotation.x = legSwing * 0.85;
      leftArmPivot.rotation.z = 0.08 + moveBlend * 0.06;
      rightArmPivot.rotation.z = -(0.08 + moveBlend * 0.06);
    } else {
      // Airborne heroic jump pose
      leftLegPivot.rotation.x = -0.35;
      rightLegPivot.rotation.x = 0.48;
      leftArmPivot.rotation.x = -0.82;
      rightArmPivot.rotation.x = -0.42;
      leftArmPivot.rotation.z = 0.28;
      rightArmPivot.rotation.z = -0.28;
    }

    // Attack swing / draw / cast animation overlay
    if (attackProgress > 0) {
      const p = 1 - attackProgress; // 0 -> 1
      if (activeWeapon === 'sword') {
        const swing = Math.sin(p * Math.PI);
        if (comboStep === 2) {
          rightArmPivot.rotation.x = -2.2 + p * 3.1;
          rightArmPivot.rotation.z = -0.35;
        } else {
          rightArmPivot.rotation.x = -1.25;
          rightArmPivot.rotation.z = (comboStep === 0 ? -1 : 1) * (1.2 - p * 2.4) * swing;
        }
        leftArmPivot.rotation.x = -0.65;
      } else if (activeWeapon === 'bow') {
        leftArmPivot.rotation.x = -1.45;
        rightArmPivot.rotation.x = -1.35 + Math.sin(p * Math.PI) * 0.45;
      } else {
        rightArmPivot.rotation.x = -1.85 + Math.sin(p * Math.PI) * 0.95;
        halo.rotation.z = time * 6;
      }
    } else if (activeWeapon === 'staff') {
      orb.rotation.y = time * 2.4;
      halo.rotation.z = time * 1.4;
    }

    // Gentle head counter-bob & idle curiosity
    headGroup.rotation.y = Math.sin(time * 0.9) * 0.06 * (1 - moveBlend);
    headGroup.rotation.x = -bodyPivot.rotation.x * 0.3 + Math.sin(time * 2.6) * 0.02 * (1 - moveBlend);

    // Cape trails dynamically behind motion
    const capeTargetX = 0.14 + Math.min(0.68, smoothedSpeed * 0.062) + Math.sin(time * (4.5 + smoothedSpeed * 0.7)) * 0.08;
    capePivot.rotation.x += (capeTargetX - capePivot.rotation.x) * (1 - Math.exp(-9 * dt));
    capePivot.rotation.z = Math.sin(time * 3.1) * 0.06 * (0.3 + moveBlend);
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    root,
    bodyPivot,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    capePivot,
    shadowDisc,
    applyAppearance,
    applyWeapon,
    updateAnimation,
    dispose,
  };
}
