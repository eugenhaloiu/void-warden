import * as THREE from 'three';
import { getItemById } from '../data/items';
import type { EquippedGear } from '../types/game';
import { ART_ASSETS, SPRITE_ASPECTS } from './artAssets';
import { createGlowSpriteTexture, createRuneRingTexture } from './textures';

export interface ArtTextureBundle {
  heroCombat: THREE.Texture;
  heroShowcase: THREE.Texture;
  bossDragon: THREE.Texture;
  enemySkeleton: THREE.Texture;
  enemyEmber: THREE.Texture;
  enemyReaver: THREE.Texture;
  propChest: THREE.Texture;
  propBrazier: THREE.Texture;
  dungeonFloor: THREE.Texture;
  dungeonFloorBump: THREE.Texture;
  shadowDisc: THREE.Texture;
  glow: THREE.Texture;
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

function loadTex(dataUri: string, isColor = true): THREE.Texture {
  const tex = new THREE.TextureLoader().load(dataUri);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  return tex;
}

export function loadArtTextures(): ArtTextureBundle {
  const dungeonFloor = loadTex(ART_ASSETS.dungeonFloor, true);
  dungeonFloor.wrapS = THREE.RepeatWrapping;
  dungeonFloor.wrapT = THREE.RepeatWrapping;
  dungeonFloor.repeat.set(5, 5);

  const dungeonFloorBump = loadTex(ART_ASSETS.dungeonFloorBump, false);
  dungeonFloorBump.wrapS = THREE.RepeatWrapping;
  dungeonFloorBump.wrapT = THREE.RepeatWrapping;
  dungeonFloorBump.repeat.set(5, 5);

  return {
    heroCombat: loadTex(ART_ASSETS.heroCombat, true),
    heroShowcase: loadTex(ART_ASSETS.heroShowcase, true),
    bossDragon: loadTex(ART_ASSETS.bossDragon, true),
    enemySkeleton: loadTex(ART_ASSETS.enemySkeleton, true),
    enemyEmber: loadTex(ART_ASSETS.enemyEmber, true),
    enemyReaver: loadTex(ART_ASSETS.enemyReaver, true),
    propChest: loadTex(ART_ASSETS.propChest, true),
    propBrazier: loadTex(ART_ASSETS.propBrazier, true),
    dungeonFloor,
    dungeonFloorBump,
    shadowDisc: createSoftShadowTexture(),
    glow: createGlowSpriteTexture(),
  };
}

function createGroundedShadow(shadowTex: THREE.Texture, rx: number, rz: number): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx, rz),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.03;
  return m;
}

function createBillboardPlane(
  tex: THREE.Texture,
  height: number,
  aspect: number,
  tintHex = 0xffffff
): { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial } {
  const width = height * aspect;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color: tintHex,
    transparent: true,
    alphaTest: 0.06,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.position.y = height * 0.48;
  return { mesh, mat };
}

export interface HeroRig {
  root: THREE.Group;
  visualHolder: THREE.Group;
  spriteMesh: THREE.Mesh;
  spriteMat: THREE.MeshBasicMaterial;
  auraRing: THREE.Mesh;
  weaponGlow: THREE.Sprite;
  familiarAnchor: THREE.Group;
  familiarMesh: THREE.Group | null;
  facingSign: number;
  baseScaleX: number;
}

export interface EnemyRig {
  root: THREE.Group;
  visualHolder: THREE.Group;
  spriteMesh: THREE.Mesh;
  spriteMat: THREE.MeshBasicMaterial;
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  baseTint: number;
}

export interface BossRig {
  root: THREE.Group;
  visualHolder: THREE.Group;
  spriteMesh: THREE.Mesh;
  spriteMat: THREE.MeshBasicMaterial;
  coreGlow: THREE.Sprite;
  auraRing: THREE.Mesh;
  baseTint: number;
}

export interface ChestRig {
  root: THREE.Group;
  visualHolder: THREE.Group;
  spriteMesh: THREE.Mesh;
  ring: THREE.Mesh;
  glow: THREE.Sprite;
  light: THREE.PointLight;
}

export interface TorchProp {
  holder: THREE.Group;
  glow: THREE.Sprite;
  light?: THREE.PointLight;
  phase: number;
}

export interface DungeonRig {
  root: THREE.Group;
  torches: TorchProp[];
  lavaRim: THREE.Mesh;
  emberSprites: { sprite: THREE.Sprite; speed: number; phase: number; baseX: number; baseZ: number }[];
  arenaRadius: number;
}

export function createHeroRig(equipped: EquippedGear, art: ArtTextureBundle): HeroRig {
  const root = new THREE.Group();
  const visualHolder = new THREE.Group();
  root.add(visualHolder);

  // Soft dark contact shadow
  root.add(createGroundedShadow(art.shadowDisc, 2.35, 1.85));

  // Arcane ground aura ring
  const auraTex = createRuneRingTexture('#38e1ff');
  const auraRing = new THREE.Mesh(
    new THREE.PlaneGeometry(2.45, 2.45),
    new THREE.MeshBasicMaterial({
      map: auraTex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.04;
  root.add(auraRing);

  // High-detail HD-2.5D Void Warden character render
  const { mesh: spriteMesh, mat: spriteMat } = createBillboardPlane(
    art.heroCombat,
    3.15,
    SPRITE_ASPECTS.heroCombat,
    0xfafcff
  );
  visualHolder.add(spriteMesh);

  // Soft additive frost-energy aura blooming around the hero's bow
  const weaponGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: art.glow,
      color: 0x38e1ff,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  weaponGlow.scale.set(2.3, 2.3, 1);
  weaponGlow.position.set(0.65, 1.55, 0.25);
  visualHolder.add(weaponGlow);

  // Orbiting 3D Familiar
  const familiarAnchor = new THREE.Group();
  familiarAnchor.position.set(0, 2.2, 0);
  root.add(familiarAnchor);

  const rig: HeroRig = {
    root,
    visualHolder,
    spriteMesh,
    spriteMat,
    auraRing,
    weaponGlow,
    familiarAnchor,
    familiarMesh: null,
    facingSign: 1,
    baseScaleX: 1,
  };

  updateHeroAppearance(rig, equipped, art.glow);
  return rig;
}

export function updateHeroAppearance(rig: HeroRig, equipped: EquippedGear, glowTex: THREE.Texture) {
  const weapon = getItemById(equipped.weapon);
  const armor = getItemById(equipped.armor);
  const familiar = getItemById(equipped.familiar);

  const bowGlow = weapon?.visual.glowColor || '#38e1ff';
  const armorGlow = armor?.visual.glowColor || '#38bdf8';

  (rig.weaponGlow.material as THREE.SpriteMaterial).color.set(bowGlow);
  (rig.auraRing.material as THREE.MeshBasicMaterial).color.set(armorGlow);

  // Rebuild orbiting 3D Familiar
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
      new THREE.MeshBasicMaterial({ color: fGlow })
    );
    fam.add(core);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.025, 6, 18),
      new THREE.MeshBasicMaterial({ color: fCol })
    );
    halo.rotation.x = Math.PI / 3;
    fam.add(halo);

    const haloSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: fGlow,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    haloSprite.scale.set(1.2, 1.2, 1);
    fam.add(haloSprite);

    fam.position.set(1.25, 0.15, -0.2);
    rig.familiarAnchor.add(fam);
    rig.familiarMesh = fam;
  }
}

export function createEnemyRig(
  kind: 'skeleton' | 'ember' | 'reaver',
  art: ArtTextureBundle
): EnemyRig {
  const root = new THREE.Group();
  const visualHolder = new THREE.Group();
  root.add(visualHolder);

  const shadowSize = kind === 'reaver' ? 2.8 : kind === 'ember' ? 2.1 : 1.95;
  root.add(createGroundedShadow(art.shadowDisc, shadowSize, shadowSize * 0.72));

  const tex =
    kind === 'reaver' ? art.enemyReaver : kind === 'ember' ? art.enemyEmber : art.enemySkeleton;
  const aspect =
    kind === 'reaver'
      ? SPRITE_ASPECTS.enemyReaver
      : kind === 'ember'
        ? SPRITE_ASPECTS.enemyEmber
        : SPRITE_ASPECTS.enemySkeleton;
  const height = kind === 'reaver' ? 3.85 : kind === 'ember' ? 2.65 : 2.75;
  const baseTint = kind === 'ember' ? 0xfff4ea : 0xf5efe8;

  const { mesh: spriteMesh, mat: spriteMat } = createBillboardPlane(tex, height, aspect, baseTint);
  visualHolder.add(spriteMesh);

  if (kind === 'ember' || kind === 'reaver') {
    const aura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: art.glow,
        color: kind === 'ember' ? 0xff6b00 : 0xef4444,
        transparent: true,
        opacity: kind === 'ember' ? 0.55 : 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    aura.scale.set(kind === 'reaver' ? 3.4 : 2.5, kind === 'reaver' ? 3.4 : 2.5, 1);
    aura.position.y = height * 0.5;
    visualHolder.add(aura);
  }

  // Overhead sleek ARPG health bar
  const barW = kind === 'reaver' ? 1.85 : 1.15;
  const hpBarBg = new THREE.Mesh(
    new THREE.PlaneGeometry(barW, 0.14),
    new THREE.MeshBasicMaterial({ color: 0x0f0909, transparent: true, opacity: 0.85, depthTest: false })
  );
  hpBarBg.position.set(0, height + 0.28, 0.1);
  hpBarBg.renderOrder = 20;

  const hpBarFill = new THREE.Mesh(
    new THREE.PlaneGeometry(barW - 0.06, 0.09),
    new THREE.MeshBasicMaterial({
      color: kind === 'reaver' ? 0xf97316 : 0xef4444,
      depthTest: false,
    })
  );
  hpBarFill.position.set(0, height + 0.28, 0.12);
  hpBarFill.renderOrder = 21;
  visualHolder.add(hpBarBg, hpBarFill);

  return { root, visualHolder, spriteMesh, spriteMat, hpBarBg, hpBarFill, baseTint };
}

export function createBossDragonRig(art: ArtTextureBundle): BossRig {
  const root = new THREE.Group();
  const visualHolder = new THREE.Group();
  root.add(visualHolder);

  root.add(createGroundedShadow(art.shadowDisc, 6.8, 4.4));

  const auraTex = createRuneRingTexture('#ef4444');
  const auraRing = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 7.2),
    new THREE.MeshBasicMaterial({
      map: auraTex,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.05;
  root.add(auraRing);

  const { mesh: spriteMesh, mat: spriteMat } = createBillboardPlane(
    art.bossDragon,
    6.4,
    SPRITE_ASPECTS.bossDragon,
    0xffffff
  );
  spriteMesh.position.y = 3.05;
  visualHolder.add(spriteMesh);

  const coreGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: art.glow,
      color: 0xff4500,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  coreGlow.scale.set(6.5, 5.2, 1);
  coreGlow.position.set(0, 2.8, -0.35);
  visualHolder.add(coreGlow);

  return {
    root,
    visualHolder,
    spriteMesh,
    spriteMat,
    coreGlow,
    auraRing,
    baseTint: 0xffffff,
  };
}

export function createChestRig(art: ArtTextureBundle): ChestRig {
  const root = new THREE.Group();
  const visualHolder = new THREE.Group();
  root.add(visualHolder);

  root.add(createGroundedShadow(art.shadowDisc, 2.8, 2.1));

  const { mesh: spriteMesh } = createBillboardPlane(
    art.propChest,
    2.15,
    SPRITE_ASPECTS.propChest,
    0xffffff
  );
  spriteMesh.position.y = 0.98;
  visualHolder.add(spriteMesh);

  const ringTex = createRuneRingTexture('#ef4444');
  const ring = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 4.8),
    new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  root.add(ring);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: art.glow,
      color: 0x38f6ff,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.scale.set(2.8, 2.8, 1);
  glow.position.y = 1.1;
  root.add(glow);

  const light = new THREE.PointLight(0xf59e0b, 14, 12, 1.5);
  light.position.set(0, 1.8, 0);
  root.add(light);

  return { root, visualHolder, spriteMesh, ring, glow, light };
}

export function createDungeonEnvironment(art: ArtTextureBundle): DungeonRig {
  const root = new THREE.Group();
  const arenaRadius = 16.5;

  // High-detail seamless weathered stone flagstones with bump mapping
  const floorMat = new THREE.MeshStandardMaterial({
    map: art.dungeonFloor,
    bumpMap: art.dungeonFloorBump,
    bumpScale: 0.24,
    roughness: 0.78,
    metalness: 0.14,
  });

  const floorSlab = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaRadius, arenaRadius - 0.9, 1.8, 32),
    floorMat
  );
  floorSlab.position.y = -0.9;
  floorSlab.receiveShadow = true;
  root.add(floorSlab);

  // Glowing crimson lava rim fissure circling the dungeon edge (blooms vividly!)
  const lavaRim = new THREE.Mesh(
    new THREE.TorusGeometry(arenaRadius + 0.05, 0.22, 10, 56),
    new THREE.MeshBasicMaterial({
      color: 0xff3b1f,
      transparent: true,
      opacity: 0.92,
    })
  );
  lavaRim.rotation.x = Math.PI / 2;
  lavaRim.position.y = 0.04;
  root.add(lavaRim);

  // Subtle carved center ritual medallion
  const centerRune = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 11.5),
    new THREE.MeshBasicMaterial({
      map: createRuneRingTexture('#d97706'),
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  centerRune.rotation.x = -Math.PI / 2;
  centerRune.position.y = 0.025;
  root.add(centerRune);

  // Eerie subterranean emerald chasm below & distant ruined stone towers
  const abyssPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 150),
    new THREE.MeshBasicMaterial({ color: 0x05382e })
  );
  abyssPlane.rotation.x = -Math.PI / 2;
  abyssPlane.position.y = -11;
  root.add(abyssPlane);

  const ruinMat = new THREE.MeshStandardMaterial({
    color: 0x102824,
    roughness: 0.92,
    metalness: 0.1,
  });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.15;
    const dist = arenaRadius + 6.5 + (i % 3) * 4.2;
    const h = 9 + (i % 4) * 4.8;
    const w = 1.9 + (i % 3) * 0.95;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), ruinMat);
    tower.position.set(Math.cos(a) * dist, -4 + h * 0.35, Math.sin(a) * dist);
    tower.rotation.y = a;
    root.add(tower);
  }

  // 6 High-Detail Gothic Skull Brazier Pillars around the arena rim
  const torches: TorchProp[] = [];
  const pillarCount = 6;
  for (let i = 0; i < pillarCount; i++) {
    const angle = (i / pillarCount) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(angle) * (arenaRadius - 1.6);
    const pz = Math.sin(angle) * (arenaRadius - 1.6);

    const group = new THREE.Group();
    group.position.set(px, 0, pz);
    group.add(createGroundedShadow(art.shadowDisc, 2.5, 2.0));

    const holder = new THREE.Group();
    const { mesh } = createBillboardPlane(art.propBrazier, 4.9, SPRITE_ASPECTS.propBrazier, 0xfff5e8);
    mesh.position.y = 2.35;
    holder.add(mesh);
    group.add(holder);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: art.glow,
        color: 0xff7b1a,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.set(4.2, 4.2, 1);
    glow.position.y = 4.25;
    group.add(glow);

    let light: THREE.PointLight | undefined;
    if (i < 4) {
      light = new THREE.PointLight(0xff8c2b, 38, 22, 1.55);
      light.position.set(0, 4.4, 0);
      group.add(light);
    }

    root.add(group);
    torches.push({ holder, glow, light, phase: i * 1.37 });
  }

  // Ambient floating glowing embers drifting up across the arena
  const emberSprites: DungeonRig['emberSprites'] = [];
  for (let i = 0; i < 28; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 3 + Math.random() * (arenaRadius + 2);
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: art.glow,
        color: i % 3 === 0 ? 0x38e1ff : 0xff7b1a,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const sc = 0.24 + Math.random() * 0.28;
    sprite.scale.set(sc, sc, 1);
    const baseX = Math.cos(a) * r;
    const baseZ = Math.sin(a) * r;
    sprite.position.set(baseX, Math.random() * 5.5, baseZ);
    root.add(sprite);
    emberSprites.push({
      sprite,
      speed: 0.65 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      baseX,
      baseZ,
    });
  }

  return { root, torches, lavaRim, emberSprites, arenaRadius };
}

export function createLootPillarMesh(colorHex: string, glowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.26, 8.5, 8, 1, true), beamMat);
  beam.position.y = 4.25;
  g.add(beam);

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshBasicMaterial({ color: colorHex })
  );
  gem.position.y = 0.7;
  g.add(gem);

  const baseGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  baseGlow.scale.set(2.6, 2.6, 1);
  baseGlow.position.y = 0.45;
  g.add(baseGlow);

  return g;
}
