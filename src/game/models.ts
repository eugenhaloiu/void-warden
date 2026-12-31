import * as THREE from 'three';
import { getItemById } from '../data/items';
import type { EquippedGear } from '../types/game';
import { createDungeonFloorTextures, createGlowSpriteTexture, createRuneRingTexture } from './textures';

export interface HeroRig {
  root: THREE.Group;
  body: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  bowArm: THREE.Group;
  capeMid: THREE.Mesh;
  capeLower: THREE.Mesh;
  crownGroup: THREE.Group;
  bowCoreMat: THREE.MeshStandardMaterial;
  bowGlowSprite: THREE.Sprite;
  armorMat: THREE.MeshStandardMaterial;
  capeMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshBasicMaterial;
  auraRing: THREE.Mesh;
  familiarAnchor: THREE.Group;
  familiarMesh: THREE.Group | null;
}

export interface EnemyRig {
  root: THREE.Group;
  body: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  weaponArm: THREE.Group;
  hitMats: THREE.MeshStandardMaterial[];
  baseColors: number[];
}

export interface BossRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Mesh;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  tailSegs: THREE.Group[];
  coreGlow: THREE.Sprite;
  hitMats: THREE.MeshStandardMaterial[];
  baseColors: number[];
}

export interface ChestRig {
  root: THREE.Group;
  lid: THREE.Group;
  ring: THREE.Mesh;
  glow: THREE.Sprite;
  light: THREE.PointLight;
}

export interface TorchProp {
  flame: THREE.Mesh;
  innerFlame: THREE.Mesh;
  glow: THREE.Sprite;
  light?: THREE.PointLight;
  phase: number;
}

export interface DungeonRig {
  root: THREE.Group;
  torches: TorchProp[];
  lavaRim: THREE.Mesh;
  abyssRings: THREE.Mesh[];
  arenaRadius: number;
}

export function createHeroRig(equipped: EquippedGear, glowTex: THREE.Texture): HeroRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x2a303c,
    roughness: 0.42,
    metalness: 0.68,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x161a24,
    roughness: 0.48,
    metalness: 0.78,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.55,
    metalness: 0.12,
  });
  const capeMat = new THREE.MeshStandardMaterial({
    color: 0x1e2948,
    roughness: 0.82,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const bowCoreMat = new THREE.MeshStandardMaterial({
    color: 0x54d2ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.6,
    roughness: 0.2,
    metalness: 0.5,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x54f0ff });

  // Ground arcane aura ring
  const auraTex = createRuneRingTexture('#38e1ff');
  const auraRing = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.1),
    new THREE.MeshBasicMaterial({
      map: auraTex,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  root.add(auraRing);

  // Legs
  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.72, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.42, 8), darkMetal);
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.42, 8), armorMat);
    shin.position.y = -0.54;
    shin.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.3), darkMetal);
    boot.position.set(0, -0.68, 0.06);
    leg.add(thigh, shin, boot);
    return leg;
  };
  const leftLeg = makeLeg(-0.18);
  const rightLeg = makeLeg(0.18);
  body.add(leftLeg, rightLeg);

  // Armored Torso + Glowing Rune Core + Skeletal Rib Trim
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.76, 8), armorMat);
  torso.position.y = 1.12;
  torso.castShadow = true;
  body.add(torso);

  // Subtle bone/steel ribcage chest straps (nod to dark undead ranger vibe)
  for (let i = 0; i < 3; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.27 - i * 0.02, 0.022, 6, 12, Math.PI), boneMat);
    rib.position.set(0, 1.24 - i * 0.12, 0.08);
    rib.rotation.x = Math.PI / 2;
    body.add(rib);
  }

  // Chest rune crystal
  const chestRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), bowCoreMat);
  chestRune.position.set(0, 1.22, 0.29);
  body.add(chestRune);

  // Waist belt + war-skirt flaps
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.14, 8), darkMetal);
  belt.position.y = 0.76;
  body.add(belt);

  // Spiked Shoulder Pauldrons
  [-1, 1].forEach((side) => {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.65), armorMat);
    pauldron.position.set(side * 0.42, 1.44, 0);
    pauldron.rotation.z = -side * 0.35;
    pauldron.castShadow = true;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 5), boneMat);
    spike.position.set(side * 0.54, 1.56, 0);
    spike.rotation.z = -side * 0.65;
    body.add(pauldron, spike);
  });

  // Flowing Cape (two hinged cloth plates)
  const capeMid = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.65), capeMat);
  capeMid.position.set(0, 1.12, -0.3);
  capeMid.rotation.x = 0.28;
  capeMid.castShadow = true;
  body.add(capeMid);

  const capeLower = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.62), capeMat);
  capeLower.position.set(0, 0.58, -0.46);
  capeLower.rotation.x = 0.36;
  body.add(capeLower);

  // Hooded Head + Glowing Eyes
  const head = new THREE.Group();
  head.position.set(0, 1.68, 0.02);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), darkMetal);
  skull.castShadow = true;
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.44, 8), capeMat);
  hood.position.set(0, 0.08, -0.05);
  hood.rotation.x = -0.22;
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
  leftEye.position.set(-0.075, 0.01, 0.19);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
  rightEye.position.set(0.075, 0.01, 0.19);
  head.add(skull, hood, leftEye, rightEye);

  // Tiered Spiked Dark-Iron Crown
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 0.18, 0);
  head.add(crownGroup);
  body.add(head);

  // Bow Arm + Sculpted Crystalline Rune Bow
  const bowArm = new THREE.Group();
  bowArm.position.set(0.36, 1.32, 0.18);

  const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.52, 7), armorMat);
  armMesh.rotation.x = Math.PI / 2;
  armMesh.position.set(0, 0, 0.24);
  bowArm.add(armMesh);

  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 0.02, 0.56);

  // Curved bow limbs
  const upperArc = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.048, 6, 14, Math.PI * 0.48), bowCoreMat);
  upperArc.rotation.y = Math.PI / 2;
  upperArc.rotation.z = -0.1;
  upperArc.position.set(0, 0.04, -0.34);

  const lowerArc = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.048, 6, 14, Math.PI * 0.48), bowCoreMat);
  lowerArc.rotation.y = Math.PI / 2;
  lowerArc.rotation.z = -Math.PI * 0.48 + 0.1;
  lowerArc.position.set(0, -0.04, -0.34);

  // Bow grip + string + glowing nocked arrow
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 6), darkMetal);
  const bowString = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.01, 1.08, 4),
    new THREE.MeshBasicMaterial({ color: 0xa5f3fc })
  );
  bowString.position.set(0, 0, -0.22);

  const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 5), bowCoreMat);
  arrowShaft.rotation.x = Math.PI / 2;
  arrowShaft.position.set(0, 0, 0.16);
  const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 4), bowCoreMat);
  arrowTip.rotation.x = Math.PI / 2;
  arrowTip.position.set(0, 0, 0.62);

  const bowGlowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x38e1ff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  bowGlowSprite.scale.set(0.95, 0.95, 1);
  bowGlowSprite.position.set(0, 0, 0.2);

  bowGroup.add(upperArc, lowerArc, grip, bowString, arrowShaft, arrowTip, bowGlowSprite);
  bowArm.add(bowGroup);
  body.add(bowArm);

  // Familiar Orbit Anchor
  const familiarAnchor = new THREE.Group();
  familiarAnchor.position.set(0, 1.85, 0);
  root.add(familiarAnchor);

  const rig: HeroRig = {
    root,
    body,
    leftLeg,
    rightLeg,
    bowArm,
    capeMid,
    capeLower,
    crownGroup,
    bowCoreMat,
    bowGlowSprite,
    armorMat,
    capeMat,
    eyeMat,
    auraRing,
    familiarAnchor,
    familiarMesh: null,
  };

  updateHeroAppearance(rig, equipped, glowTex);
  return rig;
}

export function updateHeroAppearance(rig: HeroRig, equipped: EquippedGear, glowTex: THREE.Texture) {
  const weapon = getItemById(equipped.weapon);
  const armor = getItemById(equipped.armor);
  const familiar = getItemById(equipped.familiar);

  // Update Weapon glow & bow crystal colors
  const bowPrimary = weapon?.visual.primaryColor || '#5c6b7a';
  const bowGlow = weapon?.visual.glowColor || '#54d2ff';
  rig.bowCoreMat.color.set(bowPrimary);
  rig.bowCoreMat.emissive.set(bowGlow);
  (rig.bowGlowSprite.material as THREE.SpriteMaterial).color.set(bowGlow);
  rig.eyeMat.color.set(bowGlow);

  // Update Armor & Cape colors
  const armorColor = armor?.visual.primaryColor || '#2a303c';
  const capeColor = armor?.visual.capeColor || '#1e2948';
  const armorGlow = armor?.visual.glowColor || '#38bdf8';
  rig.armorMat.color.set(armorColor);
  rig.capeMat.color.set(capeColor);
  (rig.auraRing.material as THREE.MeshBasicMaterial).color.set(armorGlow);

  // Rebuild Spiked Crown according to Armor tier (1..4)
  while (rig.crownGroup.children.length > 0) {
    rig.crownGroup.remove(rig.crownGroup.children[0]);
  }
  const tier = armor?.visual.crownLevel || 1;
  const crownMat = new THREE.MeshStandardMaterial({
    color: tier >= 4 ? 0xf59e0b : tier === 3 ? 0x6d28d9 : 0x475569,
    emissive: armorGlow,
    emissiveIntensity: 0.25 + tier * 0.12,
    metalness: 0.85,
    roughness: 0.25,
  });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 6, 14), crownMat);
  band.rotation.x = Math.PI / 2;
  rig.crownGroup.add(band);

  const spikeCount = 3 + tier * 2;
  for (let i = 0; i < spikeCount; i++) {
    const a = (i / spikeCount) * Math.PI * 2;
    const isFront = Math.sin(a) > 0.65;
    const h = (isFront ? 0.26 : 0.15) + tier * 0.035;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.036, h, 4), crownMat);
    spike.position.set(Math.cos(a) * 0.2, h * 0.5, Math.sin(a) * 0.2);
    spike.rotation.z = -Math.cos(a) * 0.22;
    spike.rotation.x = Math.sin(a) * 0.22;
    rig.crownGroup.add(spike);
  }

  // Rebuild 3D Familiar
  if (rig.familiarMesh) {
    rig.familiarAnchor.remove(rig.familiarMesh);
    rig.familiarMesh = null;
  }
  if (familiar) {
    const fam = new THREE.Group();
    const fCol = familiar.visual.primaryColor;
    const fGlow = familiar.visual.glowColor;
    const style = familiar.visual.familiarStyle || 'wisp';

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(style === 'wyrm' ? 0.22 : 0.17, 1),
      new THREE.MeshStandardMaterial({
        color: fCol,
        emissive: fGlow,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      })
    );
    fam.add(core);

    if (style === 'wyrm' || style === 'imp') {
      const wingMat = new THREE.MeshStandardMaterial({
        color: fCol,
        emissive: fGlow,
        emissiveIntensity: 0.7,
        side: THREE.DoubleSide,
      });
      [-1, 1].forEach((side) => {
        const w = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 3), wingMat);
        w.position.set(side * 0.26, 0.06, -0.04);
        w.rotation.z = -side * 1.15;
        fam.add(w);
      });
    } else {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.27, 0.02, 6, 16),
        new THREE.MeshBasicMaterial({ color: fGlow })
      );
      halo.rotation.x = Math.PI / 3;
      fam.add(halo);
    }

    const haloSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: fGlow,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    haloSprite.scale.set(0.9, 0.9, 1);
    fam.add(haloSprite);

    fam.position.set(1.05, 0.15, -0.35);
    rig.familiarAnchor.add(fam);
    rig.familiarMesh = fam;
  }
}

export function createEnemyRig(kind: 'skeleton' | 'ember' | 'reaver', glowTex: THREE.Texture): EnemyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const hitMats: THREE.MeshStandardMaterial[] = [];
  const baseColors: number[] = [];

  const regMat = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial(opts);
    hitMats.push(m);
    baseColors.push(typeof opts.color === 'number' ? opts.color : 0xffffff);
    return m;
  };

  let leftLeg: THREE.Mesh;
  let rightLeg: THREE.Mesh;
  const weaponArm = new THREE.Group();

  if (kind === 'skeleton') {
    const boneMat = regMat({ color: 0xd6cfc2, roughness: 0.62, metalness: 0.08 });
    const rustMat = regMat({ color: 0x4b5563, roughness: 0.55, metalness: 0.7 });

    leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.62, 6), boneMat);
    leftLeg.position.set(-0.14, 0.31, 0);
    rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.62, 6), boneMat);
    rightLeg.position.set(0.14, 0.31, 0);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.56, 7), boneMat);
    torso.position.y = 0.88;
    torso.castShadow = true;

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), boneMat);
    skull.position.set(0, 1.36, 0.03);
    skull.castShadow = true;

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 5), eyeMat);
    lEye.position.set(-0.07, 1.37, 0.19);
    const rEye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 5), eyeMat);
    rEye.position.set(0.07, 1.37, 0.19);

    // Shield on left arm
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.06, 8), rustMat);
    shield.rotation.x = Math.PI / 2;
    shield.position.set(-0.34, 0.92, 0.16);

    // Rusted sword on right arm
    weaponArm.position.set(0.3, 1.06, 0.05);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.03), rustMat);
    blade.position.set(0, 0.12, 0.32);
    blade.rotation.x = Math.PI / 3;
    weaponArm.add(blade);

    body.add(leftLeg, rightLeg, torso, skull, lEye, rEye, shield, weaponArm);
  } else if (kind === 'ember') {
    const charMat = regMat({ color: 0x3b1812, emissive: 0x7c1d0c, emissiveIntensity: 0.65, roughness: 0.5 });
    const fireMat = regMat({ color: 0xf97316, emissive: 0xff5500, emissiveIntensity: 1.6, roughness: 0.25 });

    leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.54, 6), charMat);
    leftLeg.position.set(-0.15, 0.27, 0);
    rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.54, 6), charMat);
    rightLeg.position.set(0.15, 0.27, 0);

    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), charMat);
    torso.position.y = 0.82;
    torso.castShadow = true;

    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), fireMat);
    head.position.set(0, 1.24, 0.04);

    // Blazing flame crest spikes
    for (let i = 0; i < 3; i++) {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.38, 5), fireMat);
      crest.position.set((i - 1) * 0.14, 1.44, -0.05);
      crest.rotation.x = -0.25;
      body.add(crest);
    }

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xff6b00,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.set(1.5, 1.5, 1);
    glow.position.y = 1.05;

    weaponArm.position.set(0.32, 0.94, 0.1);
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.52, 5), fireMat);
    claw.rotation.x = Math.PI / 2;
    claw.position.set(0, 0, 0.28);
    weaponArm.add(claw);

    body.add(leftLeg, rightLeg, torso, head, glow, weaponArm);
  } else {
    // Obsidian Reaver (Elite armored knight)
    const plateMat = regMat({ color: 0x1e202c, metalness: 0.8, roughness: 0.32 });
    const trimMat = regMat({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 1.2, roughness: 0.25 });

    leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.82, 7), plateMat);
    leftLeg.position.set(-0.24, 0.41, 0);
    rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.82, 7), plateMat);
    rightLeg.position.set(0.24, 0.41, 0);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.92, 0.56), plateMat);
    torso.position.y = 1.26;
    torso.castShadow = true;

    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.42, 8), plateMat);
    helm.position.set(0, 1.92, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.1), trimMat);
    visor.position.set(0, 1.94, 0.24);

    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.46, 5), trimMat);
      horn.position.set(side * 0.28, 2.15, 0);
      horn.rotation.z = -side * 0.52;
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), plateMat);
      shoulder.position.set(side * 0.56, 1.62, 0);
      body.add(horn, shoulder);
    });

    weaponArm.position.set(0.56, 1.48, 0.12);
    const greatsword = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.65, 0.06), trimMat);
    greatsword.position.set(0, 0.35, 0.55);
    greatsword.rotation.x = Math.PI / 3;
    weaponArm.add(greatsword);

    body.add(leftLeg, rightLeg, torso, helm, visor, weaponArm);
  }

  return { root, body, leftLeg, rightLeg, weaponArm, hitMats, baseColors };
}

/**
 * Vaelgor, Cinder Sovereign — Colossal 3D Obsidian & Magma Dragon Boss
 */
export function createBossDragonRig(glowTex: THREE.Texture): BossRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const hitMats: THREE.MeshStandardMaterial[] = [];
  const baseColors: number[] = [];
  const regMat = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial(opts);
    hitMats.push(m);
    baseColors.push(typeof opts.color === 'number' ? opts.color : 0xffffff);
    return m;
  };

  const obsidianMat = regMat({ color: 0x261216, roughness: 0.4, metalness: 0.55 });
  const crimsonScale = regMat({ color: 0x991b1b, emissive: 0x5c0b0b, emissiveIntensity: 0.7, roughness: 0.35 });
  const magmaMat = regMat({ color: 0xf97316, emissive: 0xff3b00, emissiveIntensity: 2.0, roughness: 0.2 });
  const hornMat = regMat({ color: 0xd6d3d1, roughness: 0.45, metalness: 0.2 });

  // Massive draconic torso
  const chest = new THREE.Mesh(new THREE.DodecahedronGeometry(1.38, 1), obsidianMat);
  chest.scale.set(1.05, 0.92, 1.35);
  chest.position.set(0, 1.85, 0);
  chest.castShadow = true;
  body.add(chest);

  // Glowing molten core ribs across chest
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.08 - i * 0.12, 0.08, 6, 12, Math.PI), magmaMat);
    ring.position.set(0, 1.68 - i * 0.22, 0.45 + i * 0.25);
    ring.rotation.x = Math.PI / 2;
    body.add(ring);
  }

  // Dorsal volcanic spine spikes
  for (let i = 0; i < 5; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.78 - i * 0.06, 5), crimsonScale);
    spike.position.set(0, 2.88 - i * 0.08, 0.7 - i * 0.45);
    spike.rotation.x = -0.35;
    body.add(spike);
  }

  // Muscular clawed legs
  [-1, 1].forEach((side) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 1.35, 7), obsidianMat);
    leg.position.set(side * 1.1, 0.85, 0.55);
    leg.castShadow = true;
    body.add(leg);
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 4), hornMat);
      claw.rotation.x = Math.PI / 2.2;
      claw.position.set(side * 1.1 + c * 0.17, 0.18, 0.98);
      body.add(claw);
    }
  });

  // Neck + Articulated Draconic Head & Jaw
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.78, 1.45, 8), crimsonScale);
  neck.position.set(0, 2.65, 1.25);
  neck.rotation.x = 0.52;
  body.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 3.22, 1.92);
  const cranium = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.76, 1.35), crimsonScale);
  cranium.castShadow = true;
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.46, 0.95), obsidianMat);
  snout.position.set(0, -0.05, 0.95);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.98), magmaMat);
  jaw.position.set(0, -0.38, 0.72);

  // Curved obsidian horns + glowing amber eyes
  [-1, 1].forEach((side) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.25, 6), hornMat);
    horn.position.set(side * 0.48, 0.58, -0.38);
    horn.rotation.x = -0.78;
    horn.rotation.z = -side * 0.42;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    eye.position.set(side * 0.44, 0.12, 0.52);
    head.add(horn, eye);
  });

  head.add(cranium, snout, jaw);
  body.add(head);

  // Massive Articulated Flapping Wings
  const makeWing = (side: number) => {
    const wing = new THREE.Group();
    wing.position.set(side * 1.15, 2.52, 0.15);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 2.5, 6), obsidianMat);
    arm.rotation.z = -side * 1.15;
    arm.position.set(side * 1.1, 0.45, -0.2);

    const membrane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 2.1),
      new THREE.MeshStandardMaterial({
        color: 0xb91c1c,
        emissive: 0xef4444,
        emissiveIntensity: 0.65,
        roughness: 0.5,
        side: THREE.DoubleSide,
      })
    );
    membrane.position.set(side * 1.65, 0.15, -0.55);
    membrane.rotation.y = side * 0.35;
    membrane.rotation.z = -side * 0.28;

    const tipClaw = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.58, 5), hornMat);
    tipClaw.position.set(side * 2.35, 1.02, -0.15);
    tipClaw.rotation.z = -side * 0.9;

    wing.add(arm, membrane, tipClaw);
    return wing;
  };
  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);
  body.add(leftWing, rightWing);

  // Articulated 3-segment tail
  const tailSegs: THREE.Group[] = [];
  let prevParent: THREE.Object3D = body;
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Group();
    seg.position.set(0, i === 0 ? 1.45 : -0.12, i === 0 ? -1.45 : -1.05);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36 - i * 0.09, 0.46 - i * 0.1, 1.15, 7),
      i === 2 ? magmaMat : obsidianMat
    );
    mesh.rotation.x = Math.PI / 2;
    mesh.position.z = -0.55;
    seg.add(mesh);
    prevParent.add(seg);
    prevParent = seg;
    tailSegs.push(seg);
  }

  const coreGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff4500,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  coreGlow.scale.set(4.5, 4.5, 1);
  coreGlow.position.set(0, 2.2, 0.6);
  body.add(coreGlow);

  return { root, body, head, jaw, leftWing, rightWing, tailSegs, coreGlow, hitMats, baseColors };
}

/**
 * Ornate Gilded Relic Chest with hinged lid and pulsing crimson/gold aura ring
 */
export function createChestRig(glowTex: THREE.Texture): ChestRig {
  const root = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.72, metalness: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0x92400e,
    emissiveIntensity: 0.45,
    metalness: 0.85,
    roughness: 0.25,
  });
  const gemMat = new THREE.MeshBasicMaterial({ color: 0x38f6ff });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.72, 0.92), woodMat);
  base.position.y = 0.36;
  base.castShadow = true;
  root.add(base);

  // Gold straps
  [-0.45, 0.45].forEach((x) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.76, 0.98), goldMat);
    strap.position.set(x, 0.38, 0);
    root.add(strap);
  });

  const lid = new THREE.Group();
  lid.position.set(0, 0.72, -0.46);
  const lidTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.38, 8, 1, false, 0, Math.PI), woodMat);
  lidTop.rotation.z = Math.PI / 2;
  lidTop.position.set(0, 0, 0.46);
  const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 0.98), goldMat);
  lidTrim.position.set(0, 0.04, 0.46);
  const lock = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), gemMat);
  lock.position.set(0, 0.02, 0.95);
  lid.add(lidTop, lidTrim, lock);
  root.add(lid);

  const ringTex = createRuneRingTexture('#ef4444');
  const ring = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 4.4),
    new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  root.add(ring);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.scale.set(2.8, 2.8, 1);
  glow.position.y = 1.05;
  root.add(glow);

  const light = new THREE.PointLight(0xf59e0b, 4.5, 9);
  light.position.set(0, 1.6, 0);
  root.add(light);

  return { root, lid, ring, glow, light };
}

/**
 * Torchlit Obsidian Dungeon Arena suspended above a glowing emerald-and-magma chasm.
 */
export function createDungeonEnvironment(glowTex: THREE.Texture): DungeonRig {
  const root = new THREE.Group();
  const arenaRadius = 16.5;

  const { map, bumpMap } = createDungeonFloorTextures();
  const floorMat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.14,
    roughness: 0.82,
    metalness: 0.12,
  });

  // Main weathered octagonal stone arena slab
  const floorSlab = new THREE.Mesh(new THREE.CylinderGeometry(arenaRadius, arenaRadius - 0.8, 1.6, 24), floorMat);
  floorSlab.position.y = -0.8;
  floorSlab.receiveShadow = true;
  root.add(floorSlab);

  // Glowing crimson magma fissure rim bordering the arena
  const lavaRim = new THREE.Mesh(
    new THREE.TorusGeometry(arenaRadius + 0.1, 0.24, 8, 48),
    new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.85,
    })
  );
  lavaRim.rotation.x = Math.PI / 2;
  lavaRim.position.y = 0.04;
  root.add(lavaRim);

  // Subtle carved center ritual medallion
  const centerRune = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshBasicMaterial({
      map: createRuneRingTexture('#b45309'),
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  centerRune.rotation.x = -Math.PI / 2;
  centerRune.position.y = 0.02;
  root.add(centerRune);

  // Eerie subterranean abyss backdrop below & behind the arena
  const abyssRings: THREE.Mesh[] = [];
  const abyssPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshBasicMaterial({ color: 0x052e2b })
  );
  abyssPlane.rotation.x = -Math.PI / 2;
  abyssPlane.position.y = -11;
  root.add(abyssPlane);

  // Distant ruined monolith silhouettes rising out of the glowing emerald mist
  const ruinMat = new THREE.MeshStandardMaterial({
    color: 0x0f2523,
    roughness: 0.9,
    metalness: 0.1,
  });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2;
    const dist = arenaRadius + 7 + (i % 3) * 4.5;
    const h = 8 + (i % 4) * 4.5;
    const w = 1.8 + (i % 3) * 0.9;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), ruinMat);
    tower.position.set(Math.cos(a) * dist, -4 + h * 0.35, Math.sin(a) * dist);
    tower.rotation.y = a;
    root.add(tower);
  }

  // Carved Stone Brazier Pillars + Animated Flickering Torches around the rim
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x3b332d, roughness: 0.88, metalness: 0.15 });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xbcb09e, roughness: 0.72 });
  const torches: TorchProp[] = [];

  const pillarCount = 6;
  for (let i = 0; i < pillarCount; i++) {
    const angle = (i / pillarCount) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(angle) * (arenaRadius - 1.45);
    const pz = Math.sin(angle) * (arenaRadius - 1.45);

    const group = new THREE.Group();
    group.position.set(px, 0, pz);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.55, 1.55), pillarMat);
    plinth.position.y = 0.275;
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 2.2, 8), pillarMat);
    column.position.y = 1.55;
    column.castShadow = true;

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.42, 0.45, 8), pillarMat);
    bowl.position.y = 2.75;

    // Decorative skull relief facing arena center
    const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), boneMat);
    skull.position.set(-Math.cos(angle) * 0.55, 1.55, -Math.sin(angle) * 0.55);

    // Animated layered fire
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 1.05, 6),
      new THREE.MeshBasicMaterial({ color: 0xff6b00 })
    );
    flame.position.y = 3.38;

    const innerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.62, 5),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    innerFlame.position.y = 3.25;

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xff7b1a,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.set(3.8, 3.8, 1);
    glow.position.y = 3.45;

    group.add(plinth, column, bowl, skull, flame, innerFlame, glow);

    // Attach dynamic warm PointLights to 4 alternating braziers for crisp mobile 60fps
    let light: THREE.PointLight | undefined;
    if (i < 4) {
      light = new THREE.PointLight(0xff8c2b, 26, 20, 1.6);
      light.position.set(0, 3.8, 0);
      group.add(light);
    }

    root.add(group);
    torches.push({ flame, innerFlame, glow, light, phase: i * 1.37 });
  }

  // Scattered ancient rocks & rib-bones along outer rim for rich environmental detail
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.45;
    const dist = arenaRadius - 1.15;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.55 + (i % 3) * 0.25, 0),
      pillarMat
    );
    rock.position.set(Math.cos(a) * dist, 0.28, Math.sin(a) * dist);
    rock.scale.set(1.2, 0.65, 1);
    rock.rotation.set(i * 0.3, a, i * 0.2);
    rock.castShadow = true;
    root.add(rock);

    if (i % 2 === 0) {
      const bone = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 5, 8, Math.PI * 0.8), boneMat);
      bone.position.set(Math.cos(a) * (dist - 0.55), 0.35, Math.sin(a) * (dist - 0.55));
      bone.rotation.y = a;
      root.add(bone);
    }
  }

  return { root, torches, lavaRim, abyssRings, arenaRadius };
}

/**
 * Creates a vertical Diablo-style glowing loot pillar with floating relic crystal
 */
export function createLootPillarMesh(colorHex: string, glowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.28, 7.5, 8, 1, true), beamMat);
  beam.position.y = 3.75;
  g.add(beam);

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.6,
      roughness: 0.15,
    })
  );
  gem.position.y = 0.65;
  g.add(gem);

  const baseGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  baseGlow.scale.set(2.2, 2.2, 1);
  baseGlow.position.y = 0.45;
  g.add(baseGlow);

  return g;
}

export function createSharedGlowTexture(): THREE.CanvasTexture {
  return createGlowSpriteTexture();
}
