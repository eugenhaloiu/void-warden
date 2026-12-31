export type ItemSlot = 'weapon' | 'armor' | 'relic' | 'familiar';

export type ItemRarity = 'common' | 'rare' | 'epic' | 'mythic';

export type SkillId = 'volley' | 'frost' | 'nova' | 'dash' | 'potion';

export type HapticKind = 'light' | 'medium' | 'heavy' | 'crit' | 'levelup' | 'loot' | 'damage';

export interface ItemVisualSpec {
  primaryColor: string;
  glowColor: string;
  crownLevel?: number;
  capeColor?: string;
  familiarStyle?: 'wisp' | 'imp' | 'owl' | 'wyrm';
}

export interface GearItem {
  id: string;
  name: string;
  slot: ItemSlot;
  rarity: ItemRarity;
  levelReq: number;
  atkBonus: number;
  hpBonus: number;
  critBonus: number; // percentage points, e.g. 8 = +8%
  cdrBonus: number; // percentage points
  description: string;
  glyph: string;
  visual: ItemVisualSpec;
}

export interface EquippedGear {
  weapon: string;
  armor: string;
  relic: string;
  familiar: string | null;
}

export interface PlayerProfile {
  level: number;
  xp: number;
  xpToNext: number;
  gold: number;
  highestRift: number;
  totalKills: number;
  bossesSlain: number;
  ownedItems: string[];
  equipped: EquippedGear;
  muted: boolean;
}

export interface SkillHudState {
  id: SkillId;
  name: string;
  manaCost: number;
  cooldown: number;
  maxCooldown: number;
  hotkey: string;
  accent: string;
}

export interface BossHudState {
  name: string;
  subtitle: string;
  level: number;
  hp: number;
  maxHp: number;
  phase: number;
}

export interface DamagePopup {
  id: number;
  x: number; // normalized 0..1 screen X
  y: number; // normalized 0..1 screen Y
  text: string;
  kind: 'normal' | 'crit' | 'playerHit' | 'heal' | 'levelup' | 'loot';
  age: number;
  duration: number;
}

export interface MinimapEntity {
  x: number; // -1..1 normalized arena coords
  z: number;
  kind: 'player' | 'enemy' | 'elite' | 'boss' | 'chest' | 'loot';
}

export type GameMode = 'title' | 'playing' | 'inventory' | 'victory' | 'defeat';

export interface HudSnapshot {
  mode: GameMode;
  riftTier: number;
  stage: number; // 1 = Ashen Nave, 2 = Cinder Vault, 3 = Obsidian Rim (Boss)
  stageTitle: string;
  stageSubtitle: string;
  stageObjective: string;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  level: number;
  xp: number;
  xpToNext: number;
  gold: number;
  kills: number;
  atk: number;
  critChance: number;
  skills: SkillHudState[];
  boss: BossHudState | null;
  banner: { title: string; subtitle: string; tone: 'stage' | 'levelup' | 'victory' | 'defeat' } | null;
  minimap: MinimapEntity[];
  playerAngle: number;
  popups: DamagePopup[];
  recentLoot: { id: string; itemId: string; name: string; rarity: ItemRarity } | null;
  hasNewLoot: boolean;
  chestNearby: boolean;
}
