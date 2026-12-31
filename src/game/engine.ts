import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { computeHeroStats, getItemById, RARITY_COLORS, rollLootDrop } from '../data/items';
import type {
  BossHudState,
  DamagePopup,
  GameMode,
  GearItem,
  HapticKind,
  HudSnapshot,
  MinimapEntity,
  PlayerProfile,
  SkillHudState,
  SkillId,
} from '../types/game';
import {
  ArtTextureBundle,
  BossRig,
  ChestRig,
  createBossDragonRig,
  createChestRig,
  createDungeonEnvironment,
  createEnemyRig,
  createHeroRig,
  createLootPillarMesh,
  DungeonRig,
  EnemyRig,
  HeroRig,
  loadArtTextures,
  updateHeroAppearance,
} from './models';
import { soundEngine } from './sound';
import { createTelegraphBeamTexture, createTelegraphCircleTexture } from './textures';

interface Projectile {
  mesh: THREE.Group;
  x: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  isCrit: boolean;
  pierce: number;
  hitIds: Set<number>;
  life: number;
  radius: number;
  color: number;
}

interface EnemyEntity {
  id: number;
  kind: 'skeleton' | 'ember' | 'reaver';
  rig: EnemyRig;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  attackCd: number;
  hitFlash: number;
  slowTimer: number;
  walkPhase: number;
  facingLeft: boolean;
}

interface BossEntity {
  rig: BossRig;
  name: string;
  subtitle: string;
  level: number;
  x: number;
  z: number;
  angle: number;
  hp: number;
  maxHp: number;
  radius: number;
  attackTimer: number;
  attackPattern: number;
  hitFlash: number;
  phase: number;
}

interface TelegraphZone {
  kind: 'circle' | 'beam';
  mesh: THREE.Mesh;
  innerMesh?: THREE.Mesh;
  x: number;
  z: number;
  angle: number;
  radius: number;
  length: number;
  width: number;
  elapsed: number;
  duration: number;
  damage: number;
  triggered: boolean;
}

interface IceSpikeEffect {
  group: THREE.Group;
  age: number;
  delay: number;
  duration: number;
  targetScaleY: number;
  x: number;
  z: number;
  damage: number;
  damaged: boolean;
}

interface Particle {
  sprite: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
  gravity: number;
}

interface RingWave {
  mesh: THREE.Mesh;
  age: number;
  life: number;
  maxScale: number;
}

interface LootDropEntity {
  id: string;
  item: GearItem;
  mesh: THREE.Group;
  x: number;
  z: number;
  age: number;
}

interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onProfileChange: (profile: PlayerProfile) => void;
  onHaptic: (kind: HapticKind) => void;
}

const STAGE_META = [
  { title: 'PROLOGUE · ASHEN NAVE', subtitle: 'Shattered Obsidian Sanctum' },
  { title: 'ACT II · CINDER VAULT', subtitle: 'Reavers & The Relic Altar' },
  { title: 'ACT III · OBSIDIAN RIM', subtitle: 'Lair of the Cinder Sovereign' },
];

export class VoidWardenEngine {
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private art: ArtTextureBundle;
  private circleTelegraphTex: THREE.Texture;
  private beamTelegraphTex: THREE.Texture;

  private dungeon: DungeonRig;
  private hero: HeroRig;
  private spellLight: THREE.PointLight;
  private heroLight: THREE.PointLight;
  private chest: ChestRig | null = null;
  private chestOpened = false;

  private profile: PlayerProfile;
  private mode: GameMode = 'title';
  private riftTier = 1;
  private stage = 1;
  private waveIndex = 0;
  private stageClearDelay = 0;

  // Player state
  private px = 0;
  private pz = 6.5;
  private pAngle = Math.PI;
  private heroFacingRight = true;
  private joyX = 0;
  private joyY = 0;
  private hp = 400;
  private maxHp = 400;
  private mana = 100;
  private maxMana = 100;
  private kills = 0;
  private attackCd = 0;
  private familiarCd = 0;
  private invulnTimer = 0;
  private dashTimer = 0;
  private dashDirX = 0;
  private dashDirZ = -1;
  private surgeTimer = 0;
  private walkPhase = 0;
  private bowRecoil = 0;

  private skills: SkillHudState[] = [
    { id: 'volley', name: 'Star Volley', manaCost: 18, cooldown: 0, maxCooldown: 3.2, hotkey: '1', accent: '#38e1ff' },
    { id: 'frost', name: 'Glacial Rupture', manaCost: 28, cooldown: 0, maxCooldown: 5.5, hotkey: '2', accent: '#60a5fa' },
    { id: 'nova', name: 'Void Singularity', manaCost: 34, cooldown: 0, maxCooldown: 7.0, hotkey: '3', accent: '#a855f7' },
    { id: 'dash', name: 'Phantom Blink', manaCost: 10, cooldown: 0, maxCooldown: 2.4, hotkey: 'Space', accent: '#2dd4bf' },
    { id: 'potion', name: 'Crimson Vial', manaCost: 0, cooldown: 0, maxCooldown: 11.0, hotkey: '4', accent: '#ef4444' },
  ];

  private nextEntityId = 1;
  private nextPopupId = 1;
  private enemies: EnemyEntity[] = [];
  private boss: BossEntity | null = null;
  private projectiles: Projectile[] = [];
  private telegraphs: TelegraphZone[] = [];
  private iceSpikes: IceSpikeEffect[] = [];
  private particles: Particle[] = [];
  private ringWaves: RingWave[] = [];
  private lootDrops: LootDropEntity[] = [];
  private popups: DamagePopup[] = [];

  private camPos = new THREE.Vector3(0, 16, 17);
  private camLook = new THREE.Vector3(0, 1, 4);
  private shakeTime = 0;
  private shakeStrength = 0;
  private banner: HudSnapshot['banner'] = null;
  private bannerTimer = 0;
  private recentLoot: HudSnapshot['recentLoot'] = null;
  private recentLootTimer = 0;
  private hasNewLoot = false;

  private rafId = 0;
  private lastTime = 0;
  private elapsedTotal = 0;
  private hudEmitAccum = 0;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, initialProfile: PlayerProfile, callbacks: EngineCallbacks) {
    this.profile = {
      ...initialProfile,
      equipped: { ...initialProfile.equipped },
      ownedItems: [...initialProfile.ownedItems],
    };
    this.callbacks = callbacks;
    soundEngine.setMuted(this.profile.muted);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x06201b);
    this.scene.fog = new THREE.FogExp2(0x06241f, 0.018);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.5, 110);

    // Rich torchlit dark-fantasy lighting rig
    const hemi = new THREE.HemisphereLight(0x9bdce6, 0x5c341d, 1.05);
    this.scene.add(hemi);

    const keyDir = new THREE.DirectionalLight(0xffd296, 1.55);
    keyDir.position.set(10, 22, 12);
    this.scene.add(keyDir);

    const rimDir = new THREE.DirectionalLight(0x10b981, 0.72);
    rimDir.position.set(-14, 6, -16);
    this.scene.add(rimDir);

    // Post-processing WebGL2 Bloom pipeline
    const initW = canvas.clientWidth || window.innerWidth || 390;
    const initH = canvas.clientHeight || window.innerHeight || 844;
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(initW, initH),
      0.58, // rich selective glow strength
      0.48, // soft halo radius
      0.72 // threshold so only spells, flames, loot beams, and ice crystals bloom
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.art = loadArtTextures();
    this.circleTelegraphTex = createTelegraphCircleTexture();
    this.beamTelegraphTex = createTelegraphBeamTexture();

    this.dungeon = createDungeonEnvironment(this.art);
    this.scene.add(this.dungeon.root);

    this.hero = createHeroRig(this.profile.equipped, this.art);
    this.hero.root.position.set(this.px, 0, this.pz);
    this.scene.add(this.hero.root);

    this.heroLight = new THREE.PointLight(0x38bdf8, 12, 10, 1.6);
    this.heroLight.position.set(0, 2.4, 0);
    this.hero.root.add(this.heroLight);

    this.spellLight = new THREE.PointLight(0x38e1ff, 0, 18, 1.4);
    this.spellLight.position.set(0, 2.6, 0);
    this.scene.add(this.spellLight);

    this.syncStats(true);
    this.resize(initW, initH);

    this.spawnTitlePreviewMobs();
    this.emitHud();

    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public resize(width: number, height: number) {
    if (width <= 0 || height <= 0) return;
    this.renderer.setSize(width, height, false);
    this.composer.setSize(width, height);
    this.bloomPass.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  public setJoystick(x: number, y: number) {
    this.joyX = x;
    this.joyY = y;
  }

  public setMuted(muted: boolean) {
    this.profile.muted = muted;
    soundEngine.setMuted(muted);
    this.persistProfile();
  }

  public getProfile(): PlayerProfile {
    return this.profile;
  }

  public setMode(nextMode: GameMode) {
    soundEngine.unlock();
    if (nextMode === 'inventory') {
      this.hasNewLoot = false;
    }
    this.mode = nextMode;
    this.emitHud();
  }

  public equipItem(itemId: string) {
    const item = getItemById(itemId);
    if (!item || !this.profile.ownedItems.includes(itemId)) return;
    this.profile.equipped = { ...this.profile.equipped, [item.slot]: itemId };
    updateHeroAppearance(this.hero, this.profile.equipped, this.art.glow);
    this.syncStats(false);
    soundEngine.playEquip();
    this.callbacks.onHaptic('medium');
    this.spawnBurst(this.px, 1.4, this.pz, new THREE.Color(item.visual.glowColor).getHex(), 20, 4.2);
    this.persistProfile();
    this.emitHud();
  }

  public startRun(tier?: number) {
    soundEngine.unlock();
    this.riftTier = tier ?? this.profile.highestRift;
    this.stage = 1;
    this.waveIndex = 0;
    this.kills = 0;
    this.stageClearDelay = 0;
    this.clearCombatWorld();

    this.px = 0;
    this.pz = 6.5;
    this.pAngle = Math.PI;
    this.hero.root.position.set(this.px, 0, this.pz);

    this.syncStats(true);
    this.mana = this.maxMana;
    this.skills.forEach((s) => {
      s.cooldown = 0;
    });
    this.mode = 'playing';
    this.beginStage(1);
    this.callbacks.onHaptic('medium');
    this.emitHud();
  }

  public startBossRush(tier?: number) {
    soundEngine.unlock();
    this.riftTier = tier ?? this.profile.highestRift;
    this.stage = 3;
    this.waveIndex = 0;
    this.kills = 0;
    this.stageClearDelay = 0;
    this.clearCombatWorld();

    this.px = 0;
    this.pz = 7.2;
    this.pAngle = Math.PI;
    this.hero.root.position.set(this.px, 0, this.pz);

    this.syncStats(true);
    this.mana = this.maxMana;
    this.skills.forEach((s) => {
      s.cooldown = 0;
    });
    this.mode = 'playing';
    this.beginStage(3);
    this.callbacks.onHaptic('heavy');
    this.emitHud();
  }

  public triggerSkill(id: SkillId) {
    if (this.mode !== 'playing') return;
    soundEngine.unlock();
    const skill = this.skills.find((s) => s.id === id);
    if (!skill || skill.cooldown > 0 || this.mana < skill.manaCost) return;

    const stats = computeHeroStats(this.profile.level, this.profile.equipped);
    const cdrScale = 1 - stats.cdr / 100;
    skill.cooldown = skill.maxCooldown * cdrScale;
    this.mana = Math.max(0, this.mana - skill.manaCost);

    const aimAngle = this.getAimAngle();
    this.pAngle = aimAngle;
    if (Math.abs(Math.sin(aimAngle)) > 0.08) {
      this.heroFacingRight = Math.sin(aimAngle) >= 0;
    }

    if (id === 'volley') {
      soundEngine.playVolley();
      this.callbacks.onHaptic('medium');
      this.bowRecoil = 1;
      const spread = 0.62;
      const count = 5;
      for (let i = 0; i < count; i++) {
        const a = aimAngle + (i / (count - 1) - 0.5) * spread;
        const isCrit = Math.random() * 100 < stats.critChance + 12;
        const dmg = Math.round(stats.atk * 1.55 * (isCrit ? 1.85 : 1));
        this.spawnProjectile(this.px, this.pz, a, 26, dmg, isCrit, 3, 0x38f6ff, true);
      }
      this.flashSpellLight(this.px, this.pz, 0x38f6ff, 22);
      this.spawnBurst(this.px + Math.sin(aimAngle) * 1.1, 1.5, this.pz + Math.cos(aimAngle) * 1.1, 0x38f6ff, 18, 5.2);
    } else if (id === 'frost') {
      soundEngine.playFrostSpikes();
      this.callbacks.onHaptic('heavy');
      this.triggerShake(0.28, 0.36);
      this.flashSpellLight(this.px + Math.sin(aimAngle) * 4.5, this.pz + Math.cos(aimAngle) * 4.5, 0x60efff, 32);
      const count = 10;
      for (let i = 0; i < count; i++) {
        const dist = 2.1 + i * 1.35;
        const sx = this.px + Math.sin(aimAngle) * dist;
        const sz = this.pz + Math.cos(aimAngle) * dist;
        this.spawnIceSpike(sx, sz, i * 0.038, stats.atk * 2.25, 1.3 + (i % 3) * 0.42);
      }
    } else if (id === 'nova') {
      soundEngine.playVoidNova();
      this.callbacks.onHaptic('heavy');
      this.triggerShake(0.36, 0.52);
      const center = this.findClusterCenter();
      this.flashSpellLight(center.x, center.z, 0x38e1ff, 42);
      this.spawnRingWave(center.x, center.z, 0x38f6ff, 6.8, 0.52);
      this.spawnRingWave(center.x, center.z, 0x4f46e5, 5.4, 0.44);
      this.spawnRingWave(center.x, center.z, 0xffffff, 3.6, 0.32);
      this.spawnBurst(center.x, 1.1, center.z, 0x38f6ff, 38, 9.2);
      this.spawnBurst(center.x, 1.3, center.z, 0x6366f1, 28, 7.2);

      const radius = 5.8;
      for (const e of [...this.enemies]) {
        const dx = center.x - e.x;
        const dz = center.z - e.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= radius) {
          e.x += dx * 0.44;
          e.z += dz * 0.44;
          const isCrit = Math.random() * 100 < stats.critChance + 16;
          const dmg = Math.round(stats.atk * 2.95 * (isCrit ? 1.85 : 1));
          this.damageEnemy(e, dmg, isCrit);
          e.slowTimer = Math.max(e.slowTimer, 2.5);
        }
      }
      if (this.boss) {
        const dist = Math.hypot(center.x - this.boss.x, center.z - this.boss.z);
        if (dist <= radius + this.boss.radius) {
          const isCrit = Math.random() * 100 < stats.critChance + 16;
          const dmg = Math.round(stats.atk * 3.15 * (isCrit ? 1.85 : 1));
          this.damageBoss(dmg, isCrit);
        }
      }
    } else if (id === 'dash') {
      soundEngine.playDash();
      this.callbacks.onHaptic('light');
      const mag = Math.hypot(this.joyX, this.joyY);
      if (mag > 0.15) {
        this.dashDirX = this.joyX / mag;
        this.dashDirZ = this.joyY / mag;
      } else {
        this.dashDirX = Math.sin(aimAngle);
        this.dashDirZ = Math.cos(aimAngle);
      }
      if (Math.abs(this.dashDirX) > 0.08) this.heroFacingRight = this.dashDirX >= 0;
      this.pAngle = Math.atan2(this.dashDirX, this.dashDirZ);
      this.dashTimer = 0.22;
      this.invulnTimer = 0.45;
      this.spawnRingWave(this.px, this.pz, 0x2dd4bf, 3.0, 0.35);
      this.spawnBurst(this.px, 1.2, this.pz, 0x2dd4bf, 20, 5.5);
    } else if (id === 'potion') {
      soundEngine.playLevelUp();
      this.callbacks.onHaptic('medium');
      const healAmt = Math.round(this.maxHp * 0.5);
      this.hp = Math.min(this.maxHp, this.hp + healAmt);
      this.mana = Math.min(this.maxMana, this.mana + 45);
      this.surgeTimer = 6.0;
      this.spawnRingWave(this.px, this.pz, 0xef4444, 3.6, 0.48);
      this.spawnBurst(this.px, 1.3, this.pz, 0xf87171, 22, 4.8);
      this.addPopup(this.px, 2.8, this.pz, `+${healAmt}`, 'heal');
    }

    this.emitHud();
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.composer.dispose();
    this.renderer.dispose();
  }

  private syncStats(refillHp: boolean) {
    const stats = computeHeroStats(this.profile.level, this.profile.equipped);
    const ratio = this.maxHp > 0 ? this.hp / this.maxHp : 1;
    this.maxHp = stats.maxHp;
    this.hp = refillHp ? this.maxHp : Math.min(this.maxHp, Math.max(1, Math.round(this.maxHp * ratio)));
  }

  private persistProfile() {
    this.callbacks.onProfileChange({
      ...this.profile,
      equipped: { ...this.profile.equipped },
      ownedItems: [...this.profile.ownedItems],
    });
  }

  private spawnTitlePreviewMobs() {
    this.clearCombatWorld();
    const spots: [number, number, 'skeleton' | 'ember' | 'reaver'][] = [
      [-4.2, -2.5, 'skeleton'],
      [4.4, -2.0, 'ember'],
      [0.2, -5.8, 'reaver'],
      [-5.2, 2.2, 'ember'],
      [5.1, 2.6, 'skeleton'],
    ];
    for (const [x, z, kind] of spots) {
      this.spawnEnemy(kind, x, z);
    }
  }

  private clearCombatWorld() {
    for (const e of this.enemies) this.scene.remove(e.rig.root);
    this.enemies = [];
    if (this.boss) {
      this.scene.remove(this.boss.rig.root);
      this.boss = null;
    }
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    this.projectiles = [];
    for (const t of this.telegraphs) {
      this.scene.remove(t.mesh);
      if (t.innerMesh) this.scene.remove(t.innerMesh);
    }
    this.telegraphs = [];
    for (const s of this.iceSpikes) this.scene.remove(s.group);
    this.iceSpikes = [];
    for (const l of this.lootDrops) this.scene.remove(l.mesh);
    this.lootDrops = [];
    if (this.chest) {
      this.scene.remove(this.chest.root);
      this.chest = null;
      this.chestOpened = false;
    }
    this.popups = [];
  }

  private beginStage(stage: number) {
    this.stage = stage;
    this.waveIndex = 0;
    const meta = STAGE_META[stage - 1] || STAGE_META[0];
    this.showBanner(meta.title, `Rift Tier ${this.riftTier} · ${meta.subtitle}`, 'stage', 2.4);

    if (stage === 1) {
      this.spawnWave(1, 0);
    } else if (stage === 2) {
      this.spawnWave(2, 0);
      this.spawnChest(0, -1.5);
    } else if (stage === 3) {
      this.spawnBoss();
    }
  }

  private spawnWave(stage: number, wave: number) {
    const scale = 1 + (this.riftTier - 1) * 0.45;
    const count = stage === 1 ? (wave === 0 ? 6 : 8) : wave === 0 ? 7 : 6;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 7.8 + Math.random() * 5.0;
      const ex = Math.cos(a) * dist;
      const ez = Math.sin(a) * dist;
      let kind: 'skeleton' | 'ember' | 'reaver' = 'skeleton';
      if (stage === 1 && i % 2 === 1) kind = 'ember';
      if (stage === 2) {
        if (i < 2) kind = 'reaver';
        else kind = i % 2 === 0 ? 'ember' : 'skeleton';
      }
      this.spawnEnemy(kind, ex, ez, scale);
    }
  }

  private spawnEnemy(kind: 'skeleton' | 'ember' | 'reaver', x: number, z: number, tierScale = 1) {
    const rig = createEnemyRig(kind, this.art);
    rig.root.position.set(x, 0, z);
    this.scene.add(rig.root);

    const maxHp =
      kind === 'reaver'
        ? Math.round(320 * tierScale)
        : kind === 'ember'
          ? Math.round(135 * tierScale)
          : Math.round(105 * tierScale);

    this.enemies.push({
      id: this.nextEntityId++,
      kind,
      rig,
      x,
      z,
      hp: maxHp,
      maxHp,
      speed: kind === 'ember' ? 4.3 : kind === 'reaver' ? 2.85 : 3.4,
      damage: Math.round((kind === 'reaver' ? 36 : kind === 'ember' ? 24 : 18) * tierScale),
      radius: kind === 'reaver' ? 1.2 : 0.85,
      attackCd: 0.8 + Math.random() * 0.5,
      hitFlash: 0,
      slowTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      facingLeft: x >= this.px,
    });
  }

  private spawnChest(x: number, z: number) {
    if (this.chest) this.scene.remove(this.chest.root);
    this.chest = createChestRig(this.art);
    this.chest.root.position.set(x, 0, z);
    this.chestOpened = false;
    this.scene.add(this.chest.root);
  }

  private spawnBoss() {
    const rig = createBossDragonRig(this.art);
    rig.root.position.set(0, 0, -5.5);
    this.scene.add(rig.root);

    const scale = 1 + (this.riftTier - 1) * 0.55;
    const maxHp = Math.round(2800 * scale);
    this.boss = {
      rig,
      name: 'Vaelgor, Cinder Sovereign',
      subtitle: 'Imprisoned Lord of the Obsidian Rim',
      level: 10 + this.riftTier * 10,
      x: 0,
      z: -5.5,
      angle: 0,
      hp: maxHp,
      maxHp,
      radius: 2.55,
      attackTimer: 1.7,
      attackPattern: 0,
      hitFlash: 0,
      phase: 1,
    };

    soundEngine.playBossRoar();
    this.callbacks.onHaptic('heavy');
    this.triggerShake(0.45, 0.55);
    this.spawnRingWave(0, -5.5, 0xef4444, 10, 0.72);
    this.spawnBurst(0, 2.2, -5.5, 0xff5500, 40, 10);
  }

  private spawnProjectile(
    x: number,
    z: number,
    angle: number,
    speed: number,
    damage: number,
    isCrit: boolean,
    pierce: number,
    color: number,
    heavyBeam = false
  ) {
    const g = new THREE.Group();
    const len = heavyBeam ? 2.4 : 1.65;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(heavyBeam ? 0.08 : 0.055, 0.03, len, 6),
      new THREE.MeshBasicMaterial({ color: isCrit ? 0xfef08a : 0xffffff })
    );
    shaft.rotation.x = Math.PI / 2;

    const haloMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(heavyBeam ? 0.22 : 0.14, 0.04, len * 1.15, 6),
      new THREE.MeshBasicMaterial({
        color: isCrit ? 0xf59e0b : color,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    haloMesh.rotation.x = Math.PI / 2;

    const trail = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.art.glow,
        color: isCrit ? 0xfbbf24 : color,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    trail.scale.set(heavyBeam ? 2.1 : 1.45, heavyBeam ? 2.1 : 1.45, 1);

    g.add(shaft, haloMesh, trail);
    g.position.set(x, 1.45, z);
    g.rotation.y = angle;
    this.scene.add(g);

    this.projectiles.push({
      mesh: g,
      x,
      z,
      vx: Math.sin(angle) * speed,
      vz: Math.cos(angle) * speed,
      damage,
      isCrit,
      pierce,
      hitIds: new Set<number>(),
      life: 1.15,
      radius: heavyBeam ? 0.92 : 0.75,
      color,
    });
  }

  private spawnIceSpike(x: number, z: number, delay: number, damage: number, targetScaleY: number) {
    const group = new THREE.Group();
    // Blooming translucent sapphire-ice crystal geometry
    const iceMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.92,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });

    const main = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.75, 5), iceMat);
    main.position.y = 1.3;
    main.rotation.set((Math.random() - 0.5) * 0.3, Math.random() * Math.PI, (Math.random() - 0.5) * 0.3);
    group.add(main);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.2, 5), coreMat);
    inner.position.y = 1.2;
    group.add(inner);

    for (let j = 0; j < 3; j++) {
      const a = (j / 3) * Math.PI * 2 + Math.random() * 0.6;
      const sub = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.65, 5), iceMat);
      sub.position.set(Math.cos(a) * 0.42, 0.75, Math.sin(a) * 0.42);
      sub.rotation.z = -Math.cos(a) * 0.48;
      sub.rotation.x = Math.sin(a) * 0.48;
      group.add(sub);
    }

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.art.glow,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.set(3.2, 3.2, 1);
    glow.position.y = 0.85;
    group.add(glow);

    group.position.set(x, 0, z);
    group.scale.set(0.01, 0.01, 0.01);
    this.scene.add(group);

    this.iceSpikes.push({
      group,
      age: 0,
      delay,
      duration: 1.0,
      targetScaleY,
      x,
      z,
      damage,
      damaged: false,
    });
  }

  private spawnTelegraphCircle(x: number, z: number, radius: number, duration: number, damage: number) {
    const outer = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 2, radius * 2),
      new THREE.MeshBasicMaterial({
        map: this.circleTelegraphTex,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
      })
    );
    outer.rotation.x = -Math.PI / 2;
    outer.position.set(x, 0.07, z);
    this.scene.add(outer);

    const inner = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 28),
      new THREE.MeshBasicMaterial({
        color: 0xff2a1f,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      })
    );
    inner.rotation.x = -Math.PI / 2;
    inner.position.set(x, 0.08, z);
    inner.scale.set(0.05, 0.05, 1);
    this.scene.add(inner);

    this.telegraphs.push({
      kind: 'circle',
      mesh: outer,
      innerMesh: inner,
      x,
      z,
      angle: 0,
      radius,
      length: 0,
      width: 0,
      elapsed: 0,
      duration,
      damage,
      triggered: false,
    });
  }

  private spawnTelegraphBeam(
    x: number,
    z: number,
    angle: number,
    length: number,
    width: number,
    duration: number,
    damage: number
  ) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, length),
      new THREE.MeshBasicMaterial({
        map: this.beamTelegraphTex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = -angle;
    mesh.position.set(
      x + Math.sin(angle) * (length * 0.5),
      0.075,
      z + Math.cos(angle) * (length * 0.5)
    );
    this.scene.add(mesh);

    this.telegraphs.push({
      kind: 'beam',
      mesh,
      x,
      z,
      angle,
      radius: 0,
      length,
      width,
      elapsed: 0,
      duration,
      damage,
      triggered: false,
    });
  }

  private spawnRingWave(x: number, z: number, color: number, maxScale: number, life: number) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.64, 1.0, 32),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.16, z);
    mesh.scale.set(0.15, 0.15, 1);
    this.scene.add(mesh);
    this.ringWaves.push({ mesh, age: 0, life, maxScale });
  }

  private spawnBurst(x: number, y: number, z: number, color: number, count: number, speed: number) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 220) break;
      const mat = new THREE.SpriteMaterial({
        map: this.art.glow,
        color,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const startScale = 0.45 + Math.random() * 0.78;
      sprite.scale.set(startScale, startScale, 1);
      sprite.position.set(x, y, z);
      this.scene.add(sprite);

      const theta = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.9) * speed;
      this.particles.push({
        sprite,
        vx: Math.cos(theta) * spd,
        vy: 1.5 + Math.random() * speed * 0.75,
        vz: Math.sin(theta) * spd,
        age: 0,
        life: 0.34 + Math.random() * 0.38,
        startScale,
        endScale: 0.05,
        gravity: 9.2,
      });
    }
  }

  private spawnLootDrop(x: number, z: number, isBoss: boolean) {
    const item = rollLootDrop(this.riftTier, isBoss, this.profile.ownedItems);
    const colHex = RARITY_COLORS[item.rarity].glow;
    const mesh = createLootPillarMesh(colHex, this.art.glow);
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);

    this.lootDrops.push({
      id: `drop_${this.nextEntityId++}`,
      item,
      mesh,
      x,
      z,
      age: 0,
    });
  }

  private flashSpellLight(x: number, z: number, color: number, intensity: number) {
    this.spellLight.color.setHex(color);
    this.spellLight.position.set(x, 2.5, z);
    this.spellLight.intensity = intensity;
  }

  private triggerShake(duration: number, strength: number) {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeStrength = Math.max(this.shakeStrength, strength);
  }

  private showBanner(
    title: string,
    subtitle: string,
    tone: 'stage' | 'levelup' | 'victory' | 'defeat',
    duration: number
  ) {
    this.banner = { title, subtitle, tone };
    this.bannerTimer = duration;
  }

  private addPopup(
    wx: number,
    wy: number,
    wz: number,
    text: string,
    kind: DamagePopup['kind']
  ) {
    const v = new THREE.Vector3(wx, wy, wz);
    v.project(this.camera);
    const sx = (v.x + 1) * 0.5;
    const sy = (1 - v.y) * 0.5;
    if (sx < -0.1 || sx > 1.1 || sy < -0.1 || sy > 1.1) return;

    this.popups.push({
      id: this.nextPopupId++,
      x: sx + (Math.random() - 0.5) * 0.045,
      y: sy,
      text,
      kind,
      age: 0,
      duration: kind === 'levelup' || kind === 'loot' ? 1.45 : 0.88,
    });
    if (this.popups.length > 28) {
      this.popups.shift();
    }
  }

  private getAimAngle(): number {
    let bestDist = 15.0;
    let tx: number | null = null;
    let tz: number | null = null;

    if (this.boss) {
      const d = Math.hypot(this.boss.x - this.px, this.boss.z - this.pz);
      if (d < bestDist + 4) {
        bestDist = d;
        tx = this.boss.x;
        tz = this.boss.z;
      }
    }
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - this.px, e.z - this.pz);
      if (d < bestDist) {
        bestDist = d;
        tx = e.x;
        tz = e.z;
      }
    }
    if (tx !== null && tz !== null) {
      return Math.atan2(tx - this.px, tz - this.pz);
    }
    if (Math.hypot(this.joyX, this.joyY) > 0.15) {
      return Math.atan2(this.joyX, this.joyY);
    }
    return this.pAngle;
  }

  private findClusterCenter(): { x: number; z: number } {
    if (this.boss && Math.hypot(this.boss.x - this.px, this.boss.z - this.pz) < 12) {
      return { x: this.boss.x, z: this.boss.z };
    }
    let nearest: EnemyEntity | null = null;
    let minD = 10.5;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - this.px, e.z - this.pz);
      if (d < minD) {
        minD = d;
        nearest = e;
      }
    }
    if (nearest) return { x: nearest.x, z: nearest.z };
    return { x: this.px, z: this.pz };
  }

  private damageEnemy(e: EnemyEntity, dmg: number, isCrit: boolean) {
    e.hp -= dmg;
    e.hitFlash = 0.12;
    this.addPopup(e.x, 2.6, e.z, `-${dmg}`, isCrit ? 'crit' : 'normal');
    this.spawnBurst(e.x, 1.4, e.z, isCrit ? 0xfbbf24 : 0x38e1ff, isCrit ? 12 : 6, 4.2);
    soundEngine.playHit(isCrit);
    if (isCrit) this.callbacks.onHaptic('crit');

    const ratio = Math.max(0, e.hp / e.maxHp);
    e.rig.hpBarFill.scale.x = Math.max(0.001, ratio);

    if (e.hp <= 0) {
      this.scene.remove(e.rig.root);
      this.enemies = this.enemies.filter((x) => x.id !== e.id);
      this.kills += 1;
      this.profile.totalKills += 1;
      this.profile.gold += e.kind === 'reaver' ? 55 : 18;
      this.grantXp(e.kind === 'reaver' ? 65 : 22);
      this.spawnBurst(e.x, 1.1, e.z, e.kind === 'ember' ? 0xff6b00 : 0x38e1ff, 20, 6.2);

      if (e.kind === 'reaver' || Math.random() < 0.15) {
        this.spawnLootDrop(e.x, e.z, false);
      }
    }
  }

  private damageBoss(dmg: number, isCrit: boolean) {
    if (!this.boss) return;
    this.boss.hp = Math.max(0, this.boss.hp - dmg);
    this.boss.hitFlash = 0.12;
    this.addPopup(this.boss.x, 4.6, this.boss.z, `-${dmg}`, isCrit ? 'crit' : 'normal');
    this.spawnBurst(this.boss.x, 2.5, this.boss.z, isCrit ? 0xfde047 : 0x38f6ff, isCrit ? 16 : 8, 5.8);
    soundEngine.playHit(isCrit);
    if (isCrit) this.callbacks.onHaptic('crit');

    if (this.boss.hp < this.boss.maxHp * 0.5 && this.boss.phase === 1) {
      this.boss.phase = 2;
      soundEngine.playBossRoar();
      this.triggerShake(0.35, 0.45);
      this.spawnRingWave(this.boss.x, this.boss.z, 0xff3b00, 11, 0.65);
    }

    if (this.boss.hp <= 0) {
      const bx = this.boss.x;
      const bz = this.boss.z;
      this.scene.remove(this.boss.rig.root);
      this.boss = null;
      for (const t of this.telegraphs) {
        this.scene.remove(t.mesh);
        if (t.innerMesh) this.scene.remove(t.innerMesh);
      }
      this.telegraphs = [];

      soundEngine.playLevelUp();
      this.callbacks.onHaptic('levelup');
      this.triggerShake(0.55, 0.65);
      this.spawnRingWave(bx, bz, 0xf59e0b, 13, 0.85);
      this.spawnBurst(bx, 2.2, bz, 0xff6b00, 52, 12);
      this.spawnBurst(bx, 2.6, bz, 0x38e1ff, 38, 10);

      this.spawnChest(bx, bz);
      this.spawnLootDrop(bx - 2.3, bz + 1.6, true);
      this.spawnLootDrop(bx + 2.3, bz + 1.4, true);
      this.spawnLootDrop(bx, bz + 2.9, false);

      this.profile.gold += 350 * this.riftTier;
      this.profile.bossesSlain += 1;
      this.profile.highestRift = Math.max(this.profile.highestRift, this.riftTier + 1);
      this.grantXp(190);
      this.persistProfile();

      this.mode = 'victory';
      this.showBanner('SOVEREIGN VANQUISHED', `Rift Tier ${this.riftTier} Cleared · Mythic Loot Dropped!`, 'victory', 99);
      this.emitHud();
    }
  }

  private damagePlayer(dmg: number) {
    if (this.invulnTimer > 0 || this.mode !== 'playing') return;
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.45;
    this.triggerShake(0.24, 0.38);
    this.callbacks.onHaptic('damage');
    soundEngine.playHit(true);
    this.addPopup(this.px, 2.8, this.pz, `-${dmg}`, 'playerHit');
    this.spawnBurst(this.px, 1.4, this.pz, 0xef4444, 16, 4.6);

    if (this.hp <= 0) {
      this.mode = 'defeat';
      this.persistProfile();
      this.showBanner('FALLEN IN THE RIFT', 'Upgrade your relics and return stronger', 'defeat', 99);
      this.emitHud();
    }
  }

  private grantXp(amount: number) {
    this.profile.xp += amount;
    let leveled = false;
    while (this.profile.xp >= this.profile.xpToNext) {
      this.profile.xp -= this.profile.xpToNext;
      this.profile.level += 1;
      this.profile.xpToNext = Math.round(120 * Math.pow(1.28, this.profile.level - 1));
      leveled = true;
    }
    if (leveled) {
      this.syncStats(true);
      soundEngine.playLevelUp();
      this.callbacks.onHaptic('levelup');
      this.spawnRingWave(this.px, this.pz, 0xfbbf24, 5.8, 0.68);
      this.spawnBurst(this.px, 1.8, this.pz, 0xfde047, 30, 7.2);
      this.addPopup(this.px, 3.2, this.pz, `LEVEL UP! LV.${this.profile.level}`, 'levelup');
      this.persistProfile();
    }
  }

  private alignBillboardsToCamera() {
    const q = this.camera.quaternion;
    this.hero.visualHolder.quaternion.copy(q);
    for (const e of this.enemies) {
      e.rig.visualHolder.quaternion.copy(q);
    }
    if (this.boss) {
      this.boss.rig.visualHolder.quaternion.copy(q);
    }
    if (this.chest) {
      this.chest.visualHolder.quaternion.copy(q);
    }
    for (const t of this.dungeon.torches) {
      t.holder.quaternion.copy(q);
    }
  }

  private loop = (now: number) => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsedTotal += dt;

    this.updateEnvironment(dt);
    if (this.mode === 'playing') {
      this.updatePlaying(dt);
    } else if (this.mode === 'title') {
      this.updateTitleAmbient(dt);
    } else if (this.mode === 'inventory') {
      this.updateInventoryBackdrop(dt);
    } else {
      this.updateParticles(dt);
      this.updateLootDrops(dt);
      this.updateCameraGameplay(dt);
    }

    this.alignBillboardsToCamera();
    this.composer.render();

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private updateEnvironment(dt: number) {
    const t = this.elapsedTotal;
    for (const torch of this.dungeon.torches) {
      const f = Math.sin(t * 9.5 + torch.phase) * 0.14 + Math.cos(t * 17.2 + torch.phase) * 0.07;
      torch.glow.scale.set(4.2 + f * 2.4, 4.2 + f * 2.4, 1);
      if (torch.light) {
        torch.light.intensity = 34 + f * 32;
      }
    }

    // Floating atmospheric embers
    for (const emb of this.dungeon.emberSprites) {
      emb.sprite.position.y += emb.speed * dt;
      emb.sprite.position.x = emb.baseX + Math.sin(t * 1.4 + emb.phase) * 0.65;
      if (emb.sprite.position.y > 6.5) {
        emb.sprite.position.y = 0.2;
      }
    }

    (this.dungeon.lavaRim.material as THREE.MeshBasicMaterial).opacity = 0.72 + Math.sin(t * 2.8) * 0.22;

    if (this.spellLight.intensity > 0.05) {
      this.spellLight.intensity = Math.max(0, this.spellLight.intensity - dt * 58);
    }

    this.hero.auraRing.rotation.z += dt * 0.65;
    this.hero.familiarAnchor.rotation.y += dt * 1.95;
    if (this.hero.familiarMesh) {
      this.hero.familiarMesh.position.y = 0.2 + Math.sin(t * 4.2) * 0.18;
    }

    if (this.bannerTimer > 0 && this.bannerTimer < 50) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.banner = null;
    }
    if (this.recentLootTimer > 0) {
      this.recentLootTimer -= dt;
      if (this.recentLootTimer <= 0) this.recentLoot = null;
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].age += dt;
      this.popups[i].y -= dt * 0.078;
      if (this.popups[i].age >= this.popups[i].duration) {
        this.popups.splice(i, 1);
      }
    }
  }

  private updateTitleAmbient(dt: number) {
    const t = this.elapsedTotal;
    this.hero.root.visible = true;
    this.hero.root.position.set(0, 0, 2.2);
    this.hero.spriteMesh.position.y = 1.52 + Math.sin(t * 2.6) * 0.07;
    this.hero.spriteMesh.scale.set(1, 1, 1);

    for (const e of this.enemies) {
      e.walkPhase += dt * 3.2;
      e.rig.spriteMesh.position.y = (e.kind === 'reaver' ? 1.9 : 1.32) + Math.abs(Math.sin(e.walkPhase)) * 0.08;
      e.rig.spriteMesh.scale.x = e.x < 0 ? -1 : 1;
    }

    this.camPos.set(Math.sin(t * 0.2) * 8.2, 12.2, 13.8 + Math.cos(t * 0.2) * 2.0);
    this.camLook.set(0, 1.4, 0.2);
    this.camera.position.lerp(this.camPos, dt * 4);
    this.camera.lookAt(this.camLook);
  }

  private updateInventoryBackdrop(dt: number) {
    // Rich emerald subterranean dungeon backdrop while full-res heroShowcase renders cleanly in UI
    this.hero.root.visible = false;
    this.scene.background = new THREE.Color(0x053d2c);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(0x065f46);
      this.scene.fog.density = 0.036;
    }
    const t = this.elapsedTotal;
    this.camPos.set(Math.sin(t * 0.16) * 6, 4.5, 11);
    this.camLook.set(0, 2.5, -8);
    this.camera.position.lerp(this.camPos, Math.min(1, dt * 5));
    this.camera.lookAt(this.camLook);
    this.updateParticles(dt);
  }

  private updatePlaying(dt: number) {
    this.hero.root.visible = true;
    this.scene.background = new THREE.Color(0x06201b);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(0x06241f);
      this.scene.fog.density = 0.018;
    }

    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.surgeTimer = Math.max(0, this.surgeTimer - dt);
    this.mana = Math.min(this.maxMana, this.mana + dt * (this.surgeTimer > 0 ? 18 : 11.5));
    for (const s of this.skills) {
      if (s.cooldown > 0) s.cooldown = Math.max(0, s.cooldown - dt);
    }

    let moveMag = 0;
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const dashSpeed = 24;
      this.px += this.dashDirX * dashSpeed * dt;
      this.pz += this.dashDirZ * dashSpeed * dt;
      moveMag = 1;
      if (Math.random() < 0.7) {
        this.spawnBurst(this.px, 1.2, this.pz, 0x2dd4bf, 2, 2.2);
      }
    } else {
      const mag = Math.hypot(this.joyX, this.joyY);
      if (mag > 0.08) {
        const clamped = Math.min(1, mag);
        const speed = (this.surgeTimer > 0 ? 8.6 : 7.1) * clamped;
        const nx = this.joyX / mag;
        const nz = this.joyY / mag;
        this.px += nx * speed * dt;
        this.pz += nz * speed * dt;
        this.pAngle = Math.atan2(nx, nz);
        if (Math.abs(nx) > 0.1) this.heroFacingRight = nx >= 0;
        moveMag = clamped;
      }
    }

    const maxR = this.dungeon.arenaRadius - 1.3;
    const distFromCenter = Math.hypot(this.px, this.pz);
    if (distFromCenter > maxR) {
      this.px = (this.px / distFromCenter) * maxR;
      this.pz = (this.pz / distFromCenter) * maxR;
    }

    // Auto-attack nearest enemy
    const stats = computeHeroStats(this.profile.level, this.profile.equipped);
    this.attackCd -= dt;
    const hasTarget = this.enemies.length > 0 || this.boss !== null;
    if (hasTarget && this.attackCd <= 0) {
      const aim = this.getAimAngle();
      this.pAngle = aim;
      if (Math.abs(Math.sin(aim)) > 0.12) {
        this.heroFacingRight = Math.sin(aim) >= 0;
      }
      const isCrit = Math.random() * 100 < stats.critChance;
      const dmg = Math.round(stats.atk * (isCrit ? 1.85 : 1));
      const weapon = getItemById(this.profile.equipped.weapon);
      const col = new THREE.Color(weapon?.visual.glowColor || '#38e1ff').getHex();
      this.spawnProjectile(this.px, this.pz, aim, 24, dmg, isCrit, 1, col, false);
      soundEngine.playArrow(isCrit);
      this.bowRecoil = 1;
      this.attackCd = this.surgeTimer > 0 ? 0.24 : 0.36;
    }

    // Orbiting Familiar auto-bolt
    if (this.profile.equipped.familiar && hasTarget) {
      this.familiarCd -= dt;
      if (this.familiarCd <= 0) {
        const famItem = getItemById(this.profile.equipped.familiar);
        const col = new THREE.Color(famItem?.visual.glowColor || '#7dd3fc').getHex();
        const aim = this.getAimAngle();
        this.spawnProjectile(
          this.px + Math.cos(this.elapsedTotal * 1.95) * 1.2,
          this.pz + Math.sin(this.elapsedTotal * 1.95) * 1.2,
          aim,
          21,
          Math.round(stats.atk * 0.55),
          false,
          1,
          col,
          false
        );
        this.familiarCd = 1.25;
      }
    }

    // Hero HD-2.5D stride bounce, directional flip, bow kickback & surge tint
    this.hero.root.position.set(this.px, 0, this.pz);
    this.bowRecoil = Math.max(0, this.bowRecoil - dt * 6.5);
    const faceSign = this.heroFacingRight ? 1 : -1;
    if (moveMag > 0.08) {
      this.walkPhase += dt * 13.5 * moveMag;
      const hop = Math.abs(Math.sin(this.walkPhase));
      this.hero.spriteMesh.position.y = 1.52 + hop * 0.22;
      this.hero.spriteMesh.rotation.z = Math.sin(this.walkPhase) * 0.055;
      this.hero.spriteMesh.scale.set(
        faceSign * (1 + this.bowRecoil * 0.08),
        1 + hop * 0.05 - this.bowRecoil * 0.04,
        1
      );
    } else {
      const breath = Math.sin(this.elapsedTotal * 2.8) * 0.03;
      this.hero.spriteMesh.position.y = 1.52 + breath;
      this.hero.spriteMesh.rotation.z *= 0.85;
      this.hero.spriteMesh.scale.set(faceSign * (1 + this.bowRecoil * 0.08), 1 + breath, 1);
    }
    this.hero.weaponGlow.position.x = faceSign * 0.72;
    this.hero.spriteMat.color.setHex(
      this.invulnTimer > 0.2 ? 0xffb4b4 : this.surgeTimer > 0 ? 0xfff3c4 : 0xfafcff
    );

    this.updateProjectiles(dt);
    this.updateIceSpikes(dt);
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateTelegraphs(dt);
    this.updateChest(dt);
    this.updateLootDrops(dt);
    this.updateParticles(dt);
    this.updateStageFlow(dt);
    this.updateCameraGameplay(dt);
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, 1.45, p.z);

      let remove = p.life <= 0 || Math.hypot(p.x, p.z) > this.dungeon.arenaRadius + 4;

      if (!remove) {
        for (const e of [...this.enemies]) {
          if (p.hitIds.has(e.id)) continue;
          if (Math.hypot(p.x - e.x, p.z - e.z) <= e.radius + p.radius) {
            p.hitIds.add(e.id);
            this.damageEnemy(e, p.damage, p.isCrit);
            p.pierce -= 1;
            if (p.pierce <= 0) {
              remove = true;
              break;
            }
          }
        }
      }

      if (!remove && this.boss && !p.hitIds.has(-999)) {
        if (Math.hypot(p.x - this.boss.x, p.z - this.boss.z) <= this.boss.radius + p.radius) {
          p.hitIds.add(-999);
          this.damageBoss(p.damage, p.isCrit);
          p.pierce -= 1;
          if (p.pierce <= 0) remove = true;
        }
      }

      if (remove) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateIceSpikes(dt: number) {
    for (let i = this.iceSpikes.length - 1; i >= 0; i--) {
      const s = this.iceSpikes[i];
      s.age += dt;
      if (s.age < s.delay) continue;
      const localAge = s.age - s.delay;
      const t = localAge / s.duration;

      if (!s.damaged) {
        s.damaged = true;
        this.spawnBurst(s.x, 0.9, s.z, 0x7dd3fc, 9, 4.4);
        const stats = computeHeroStats(this.profile.level, this.profile.equipped);
        for (const e of [...this.enemies]) {
          if (Math.hypot(s.x - e.x, s.z - e.z) <= e.radius + 1.95) {
            const isCrit = Math.random() * 100 < stats.critChance + 14;
            this.damageEnemy(e, Math.round(s.damage * (isCrit ? 1.8 : 1)), isCrit);
            e.slowTimer = Math.max(e.slowTimer, 2.3);
          }
        }
        if (this.boss && Math.hypot(s.x - this.boss.x, s.z - this.boss.z) <= this.boss.radius + 1.95) {
          const isCrit = Math.random() * 100 < stats.critChance + 14;
          this.damageBoss(Math.round(s.damage * (isCrit ? 1.8 : 1)), isCrit);
        }
      }

      if (t < 0.18) {
        const k = t / 0.18;
        s.group.scale.set(k, k * s.targetScaleY, k);
      } else if (t > 0.72) {
        const k = Math.max(0.01, (1 - t) / 0.28);
        s.group.scale.set(k, k * s.targetScaleY, k);
      } else {
        s.group.scale.set(1, s.targetScaleY, 1);
      }

      if (t >= 1) {
        this.scene.remove(s.group);
        this.iceSpikes.splice(i, 1);
      }
    }
  }

  private updateEnemies(dt: number) {
    for (const e of this.enemies) {
      e.slowTimer = Math.max(0, e.slowTimer - dt);
      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        e.rig.spriteMat.color.setHex(0xffffff);
      } else if (e.slowTimer > 0) {
        e.rig.spriteMat.color.setHex(0x7dd3fc);
      } else {
        e.rig.spriteMat.color.setHex(e.rig.baseTint);
      }

      const dx = this.px - e.x;
      const dz = this.pz - e.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const spd = e.speed * (e.slowTimer > 0 ? 0.45 : 1);

      let sepX = 0;
      let sepZ = 0;
      for (const other of this.enemies) {
        if (other.id === e.id) continue;
        const ox = e.x - other.x;
        const oz = e.z - other.z;
        const od = Math.hypot(ox, oz);
        if (od > 0.001 && od < e.radius + other.radius + 0.5) {
          sepX += (ox / od) * 2.4;
          sepZ += (oz / od) * 2.4;
        }
      }

      if (dist > e.radius + 0.85) {
        e.x += ((dx / dist) * spd + sepX) * dt;
        e.z += ((dz / dist) * spd + sepZ) * dt;
      }

      e.rig.root.position.set(e.x, 0, e.z);
      if (Math.abs(dx) > 0.12) e.facingLeft = dx < 0;

      // Enemy sprites face LEFT naturally -> positive scale.x faces left, negative faces right
      e.walkPhase += dt * (e.slowTimer > 0 ? 4.2 : 10.2);
      const baseH = e.kind === 'reaver' ? 1.85 : e.kind === 'ember' ? 1.28 : 1.32;
      const hop = Math.abs(Math.sin(e.walkPhase));
      e.rig.spriteMesh.position.y = baseH + hop * 0.16;
      e.rig.spriteMesh.rotation.z = Math.sin(e.walkPhase) * 0.065;
      e.rig.spriteMesh.scale.set(e.facingLeft ? 1 : -1, 1 + hop * 0.04, 1);

      e.attackCd -= dt;
      if (e.kind === 'reaver' && dist < 5.8 && e.attackCd <= 0) {
        this.spawnTelegraphCircle(this.px, this.pz, 2.8, 1.05, e.damage);
        e.attackCd = 3.4;
      } else if (dist <= e.radius + 1.1 && e.attackCd <= 0) {
        this.damagePlayer(e.damage);
        e.attackCd = 1.15;
      }
    }
  }

  private updateBoss(dt: number) {
    const b = this.boss;
    if (!b) return;

    if (b.hitFlash > 0) {
      b.hitFlash -= dt;
      b.rig.spriteMat.color.setHex(0xffffff);
    } else if (b.phase === 2) {
      b.rig.spriteMat.color.setHex(0xffd2c2);
    } else {
      b.rig.spriteMat.color.setHex(b.rig.baseTint);
    }

    const dx = this.px - b.x;
    const dz = this.pz - b.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    b.angle = Math.atan2(dx, dz);

    if (dist > 5.4) {
      const spd = b.phase === 2 ? 3.25 : 2.4;
      b.x += (dx / dist) * spd * dt;
      b.z += (dz / dist) * spd * dt;
    }

    const maxR = this.dungeon.arenaRadius - 3.4;
    const rDist = Math.hypot(b.x, b.z);
    if (rDist > maxR) {
      b.x = (b.x / rDist) * maxR;
      b.z = (b.z / rDist) * maxR;
    }

    b.rig.root.position.set(b.x, 0, b.z);
    b.rig.auraRing.rotation.z -= dt * 0.55;

    // Breathing wing heave + menacing boss hover pulse
    const t = this.elapsedTotal;
    const heave = Math.sin(t * (b.phase === 2 ? 4.8 : 3.2));
    const faceSign = dx < 0 ? 1 : -1; // Boss dragon faces LEFT naturally
    b.rig.spriteMesh.position.y = 3.05 + heave * 0.24;
    b.rig.spriteMesh.scale.set(faceSign * (1 + heave * 0.035), 1 - heave * 0.03, 1);
    b.rig.coreGlow.scale.set(6.5 + heave * 0.8, 5.2 + heave * 0.6, 1);

    b.attackTimer -= dt;
    if (b.attackTimer <= 0) {
      const baseDmg = Math.round(42 * (1 + (this.riftTier - 1) * 0.35));
      if (b.attackPattern === 0) {
        this.spawnTelegraphCircle(this.px, this.pz, 3.7, 1.15, baseDmg);
        if (b.phase === 2) {
          this.spawnTelegraphCircle(
            this.px + (Math.random() - 0.5) * 6,
            this.pz + (Math.random() - 0.5) * 6,
            3.2,
            1.35,
            baseDmg
          );
        }
      } else if (b.attackPattern === 1) {
        soundEngine.playBossRoar();
        this.spawnTelegraphBeam(b.x, b.z, b.angle, 16, 3.5, 1.1, Math.round(baseDmg * 1.2));
      } else {
        this.spawnTelegraphCircle(b.x, b.z, 6.4, 1.25, Math.round(baseDmg * 1.15));
      }
      b.attackPattern = (b.attackPattern + 1) % 3;
      b.attackTimer = b.phase === 2 ? 2.15 : 2.85;
    }
  }

  private updateTelegraphs(dt: number) {
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      tg.elapsed += dt;
      const ratio = Math.min(1, tg.elapsed / tg.duration);

      if (tg.kind === 'circle' && tg.innerMesh) {
        tg.innerMesh.scale.set(ratio, ratio, 1);
      } else if (tg.kind === 'beam') {
        (tg.mesh.material as THREE.MeshBasicMaterial).opacity =
          0.52 + Math.sin(tg.elapsed * 18) * 0.24 + ratio * 0.24;
      }

      if (tg.elapsed >= tg.duration && !tg.triggered) {
        tg.triggered = true;
        this.triggerShake(0.28, 0.45);

        if (tg.kind === 'circle') {
          this.spawnRingWave(tg.x, tg.z, 0xff4500, tg.radius * 1.15, 0.45);
          this.spawnBurst(tg.x, 1.0, tg.z, 0xff5500, 28, 8.2);
          this.flashSpellLight(tg.x, tg.z, 0xff3b00, 34);
          if (Math.hypot(this.px - tg.x, this.pz - tg.z) <= tg.radius) {
            this.damagePlayer(tg.damage);
          }
        } else {
          for (let k = 1; k <= 7; k++) {
            const bx = tg.x + Math.sin(tg.angle) * (k * (tg.length / 7));
            const bz = tg.z + Math.cos(tg.angle) * (k * (tg.length / 7));
            this.spawnBurst(bx, 1.2, bz, 0xff4500, 10, 6.2);
          }
          this.flashSpellLight(
            tg.x + Math.sin(tg.angle) * 6,
            tg.z + Math.cos(tg.angle) * 6,
            0xff4500,
            34
          );
          const relX = this.px - tg.x;
          const relZ = this.pz - tg.z;
          const forward = relX * Math.sin(tg.angle) + relZ * Math.cos(tg.angle);
          const side = Math.abs(relX * Math.cos(tg.angle) - relZ * Math.sin(tg.angle));
          if (forward >= 0 && forward <= tg.length && side <= tg.width * 0.52) {
            this.damagePlayer(tg.damage);
          }
        }

        this.scene.remove(tg.mesh);
        if (tg.innerMesh) this.scene.remove(tg.innerMesh);
        this.telegraphs.splice(i, 1);
      }
    }
  }

  private updateChest(dt: number) {
    if (!this.chest) return;
    this.chest.ring.rotation.z -= dt * 0.9;
    this.chest.glow.scale.setScalar(2.8 + Math.sin(this.elapsedTotal * 4.5) * 0.4);

    if (!this.chestOpened) {
      const dist = Math.hypot(
        this.px - this.chest.root.position.x,
        this.pz - this.chest.root.position.z
      );
      if (dist < 2.3) {
        this.chestOpened = true;
        this.chest.ring.visible = false;
        this.chest.spriteMesh.scale.set(1.12, 0.88, 1);
        soundEngine.playLevelUp();
        this.callbacks.onHaptic('levelup');
        const cx = this.chest.root.position.x;
        const cz = this.chest.root.position.z;
        this.spawnRingWave(cx, cz, 0xfbbf24, 6.0, 0.65);
        this.spawnBurst(cx, 1.3, cz, 0xfde047, 34, 7.8);
        this.profile.gold += 140 * this.riftTier;
        this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.35));
        this.grantXp(this.profile.xpToNext - this.profile.xp);
        this.spawnLootDrop(cx + 1.5, cz + 1.2, false);
        this.persistProfile();
      }
    }
  }

  private updateLootDrops(dt: number) {
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const drop = this.lootDrops[i];
      drop.age += dt;
      drop.mesh.rotation.y += dt * 2.2;

      const dist = Math.hypot(this.px - drop.x, this.pz - drop.z);
      if (dist < 3.8 && this.mode === 'playing') {
        drop.x += (this.px - drop.x) * Math.min(1, dt * 7);
        drop.z += (this.pz - drop.z) * Math.min(1, dt * 7);
        drop.mesh.position.set(drop.x, 0, drop.z);
      }

      if (dist < 1.3 && this.mode === 'playing') {
        const isNew = !this.profile.ownedItems.includes(drop.item.id);
        if (isNew) {
          this.profile.ownedItems.push(drop.item.id);
          this.hasNewLoot = true;
        } else {
          this.profile.gold += 85;
        }
        this.recentLoot = {
          id: drop.id,
          itemId: drop.item.id,
          name: isNew ? drop.item.name : `${drop.item.name} (+85g)`,
          rarity: drop.item.rarity,
        };
        this.recentLootTimer = 3.4;
        soundEngine.playLoot();
        this.callbacks.onHaptic('loot');
        this.addPopup(this.px, 2.9, this.pz, drop.item.name, 'loot');
        this.persistProfile();

        this.scene.remove(drop.mesh);
        this.lootDrops.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.scene.remove(p.sprite);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y = Math.max(0.08, p.sprite.position.y + p.vy * dt);
      p.sprite.position.z += p.vz * dt;
      const t = p.age / p.life;
      const sc = p.startScale * (1 - t) + p.endScale * t;
      p.sprite.scale.set(sc, sc, 1);
      (p.sprite.material as THREE.SpriteMaterial).opacity = 1 - t;
    }

    for (let i = this.ringWaves.length - 1; i >= 0; i--) {
      const rw = this.ringWaves[i];
      rw.age += dt;
      if (rw.age >= rw.life) {
        this.scene.remove(rw.mesh);
        this.ringWaves.splice(i, 1);
        continue;
      }
      const t = rw.age / rw.life;
      const sc = 0.25 + rw.maxScale * t;
      rw.mesh.scale.set(sc, sc, 1);
      (rw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.94;
    }
  }

  private updateStageFlow(dt: number) {
    if (this.stage === 3) return;
    if (this.enemies.length > 0) return;

    this.stageClearDelay += dt;
    if (this.stageClearDelay < 1.05) return;
    this.stageClearDelay = 0;

    if (this.waveIndex === 0) {
      this.waveIndex = 1;
      this.spawnWave(this.stage, 1);
    } else {
      if (this.chest) {
        this.scene.remove(this.chest.root);
        this.chest = null;
      }
      this.beginStage(this.stage + 1);
    }
  }

  private updateCameraGameplay(dt: number) {
    const desiredPos = new THREE.Vector3(this.px * 0.78, 15.8, this.pz * 0.78 + 13.0);
    const desiredLook = new THREE.Vector3(this.px * 0.85, 0.9, this.pz * 0.85 - 0.6);

    if (this.boss && this.mode === 'playing') {
      desiredLook.x = this.px * 0.62 + this.boss.x * 0.38;
      desiredLook.z = this.pz * 0.62 + this.boss.z * 0.38;
      desiredPos.x = desiredLook.x;
      desiredPos.z = desiredLook.z + 15.2;
      desiredPos.y = 17.8;
    }

    this.camPos.lerp(desiredPos, Math.min(1, dt * 6));
    this.camLook.lerp(desiredLook, Math.min(1, dt * 7));

    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      sx = (Math.random() - 0.5) * this.shakeStrength;
      sy = (Math.random() - 0.5) * this.shakeStrength;
      this.shakeStrength *= 0.9;
    }

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook);
  }

  private emitHud() {
    const stats = computeHeroStats(this.profile.level, this.profile.equipped);
    const meta = STAGE_META[this.stage - 1] || STAGE_META[0];
    const normR = this.dungeon.arenaRadius;

    const minimap: MinimapEntity[] = [
      { x: this.px / normR, z: this.pz / normR, kind: 'player' },
      ...this.enemies.map((e) => ({
        x: e.x / normR,
        z: e.z / normR,
        kind: (e.kind === 'reaver' ? 'elite' : 'enemy') as MinimapEntity['kind'],
      })),
    ];
    if (this.boss) {
      minimap.push({ x: this.boss.x / normR, z: this.boss.z / normR, kind: 'boss' });
    }
    if (this.chest && !this.chestOpened) {
      minimap.push({
        x: this.chest.root.position.x / normR,
        z: this.chest.root.position.z / normR,
        kind: 'chest',
      });
    }
    for (const l of this.lootDrops) {
      minimap.push({ x: l.x / normR, z: l.z / normR, kind: 'loot' });
    }

    const bossHud: BossHudState | null = this.boss
      ? {
          name: this.boss.name,
          subtitle: this.boss.subtitle,
          level: this.boss.level,
          hp: this.boss.hp,
          maxHp: this.boss.maxHp,
          phase: this.boss.phase,
        }
      : null;

    let stageObjective = '';
    if (this.boss) {
      stageObjective = 'Vanquish Vaelgor · Dodge crimson zones';
    } else if (this.stage === 2 && this.chest && !this.chestOpened) {
      stageObjective = `Purge Vault (${this.enemies.length} left) · Open Relic Chest`;
    } else {
      stageObjective = `Wave ${this.waveIndex + 1}/2 · ${this.enemies.length} Hostiles`;
    }

    const chestNearby = Boolean(
      this.chest &&
        !this.chestOpened &&
        Math.hypot(this.px - this.chest.root.position.x, this.pz - this.chest.root.position.z) < 4.5
    );

    this.callbacks.onHudUpdate({
      mode: this.mode,
      riftTier: this.riftTier,
      stage: this.stage,
      stageTitle: meta.title,
      stageSubtitle: meta.subtitle,
      stageObjective,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      mana: Math.round(this.mana),
      maxMana: this.maxMana,
      level: this.profile.level,
      xp: this.profile.xp,
      xpToNext: this.profile.xpToNext,
      gold: this.profile.gold,
      kills: this.kills,
      atk: stats.atk,
      critChance: stats.critChance,
      skills: this.skills.map((s) => ({ ...s })),
      boss: bossHud,
      banner: this.banner,
      minimap,
      playerAngle: this.pAngle,
      popups: this.popups.map((p) => ({ ...p })),
      recentLoot: this.recentLoot,
      hasNewLoot: this.hasNewLoot,
      chestNearby,
    });
  }
}
