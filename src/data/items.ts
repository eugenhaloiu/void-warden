import type { EquippedGear, GearItem, ItemRarity, PlayerProfile } from '../types/game';

export const RARITY_COLORS: Record<ItemRarity, { border: string; bg: string; glow: string; label: string }> = {
  common: {
    border: '#7d8a99',
    bg: 'rgba(42, 48, 58, 0.85)',
    glow: '#9fb0c4',
    label: 'Common',
  },
  rare: {
    border: '#38bdf8',
    bg: 'rgba(15, 42, 68, 0.88)',
    glow: '#38e1ff',
    label: 'Rare',
  },
  epic: {
    border: '#c084fc',
    bg: 'rgba(48, 19, 74, 0.88)',
    glow: '#d946ef',
    label: 'Epic',
  },
  mythic: {
    border: '#f59e0b',
    bg: 'rgba(69, 32, 8, 0.90)',
    glow: '#fbbf24',
    label: 'Mythic',
  },
};

export const ITEMS: GearItem[] = [
  // WEAPONS
  {
    id: 'wpn_ashen_bow',
    name: 'Ashen Recurve',
    slot: 'weapon',
    rarity: 'common',
    levelReq: 1,
    atkBonus: 18,
    hpBonus: 0,
    critBonus: 4,
    cdrBonus: 0,
    description: 'Ironwood longbow strung with pale frost-sinew.',
    glyph: 'bow',
    visual: { primaryColor: '#5c6b7a', glowColor: '#54d2ff' },
  },
  {
    id: 'wpn_glacial_fang',
    name: 'Glacial Fang',
    slot: 'weapon',
    rarity: 'rare',
    levelReq: 1,
    atkBonus: 38,
    hpBonus: 20,
    critBonus: 9,
    cdrBonus: 4,
    description: 'Carved from eternal rift-ice; bolts pierce chilled foes.',
    glyph: 'icebow',
    visual: { primaryColor: '#2563eb', glowColor: '#38f6ff' },
  },
  {
    id: 'wpn_void_weaver',
    name: 'Riftweaver Arc',
    slot: 'weapon',
    rarity: 'epic',
    levelReq: 2,
    atkBonus: 66,
    hpBonus: 45,
    critBonus: 16,
    cdrBonus: 10,
    description: 'Bends astral starlight into volatile void-tipped shafts.',
    glyph: 'voidbow',
    visual: { primaryColor: '#7c3aed', glowColor: '#c084fc' },
  },
  {
    id: 'wpn_sovereign_eclipse',
    name: 'Eclipse Sovereign',
    slot: 'weapon',
    rarity: 'mythic',
    levelReq: 3,
    atkBonus: 112,
    hpBonus: 90,
    critBonus: 25,
    cdrBonus: 16,
    description: 'Forged in dragonfire and astral ice. Shatters ancient armor.',
    glyph: 'mythicbow',
    visual: { primaryColor: '#d97706', glowColor: '#38f6ff' },
  },

  // ARMOR
  {
    id: 'arm_warden_shroud',
    name: 'Warden Shroud',
    slot: 'armor',
    rarity: 'common',
    levelReq: 1,
    atkBonus: 4,
    hpBonus: 120,
    critBonus: 2,
    cdrBonus: 0,
    description: 'Weathered obsidian mail and tattered midnight cloak.',
    glyph: 'cloak',
    visual: { primaryColor: '#2a303c', glowColor: '#38bdf8', crownLevel: 1, capeColor: '#1e2948' },
  },
  {
    id: 'arm_frostbone_plate',
    name: 'Frostbone Plate',
    slot: 'armor',
    rarity: 'rare',
    levelReq: 1,
    atkBonus: 14,
    hpBonus: 240,
    critBonus: 5,
    cdrBonus: 5,
    description: 'Rib-forged steel etched with cryogenic wards and spiked crown.',
    glyph: 'plate',
    visual: { primaryColor: '#334155', glowColor: '#38f6ff', crownLevel: 2, capeColor: '#1d4ed8' },
  },
  {
    id: 'arm_dread_monarch',
    name: 'Dread Monarch Mail',
    slot: 'armor',
    rarity: 'epic',
    levelReq: 2,
    atkBonus: 28,
    hpBonus: 410,
    critBonus: 10,
    cdrBonus: 10,
    description: 'Sovereign iron crown and abyssal battle-cloak pulsing with ether.',
    glyph: 'crown',
    visual: { primaryColor: '#2e1065', glowColor: '#a855f7', crownLevel: 3, capeColor: '#4c1d95' },
  },
  {
    id: 'arm_cinder_warden',
    name: 'Ashen Sovereign Regalia',
    slot: 'armor',
    rarity: 'mythic',
    levelReq: 3,
    atkBonus: 48,
    hpBonus: 680,
    critBonus: 14,
    cdrBonus: 15,
    description: 'Gilded dragon-slayer plate crowned with eternal astral horns.',
    glyph: 'regalia',
    visual: { primaryColor: '#451a03', glowColor: '#fbbf24', crownLevel: 4, capeColor: '#7f1d1d' },
  },

  // RELICS
  {
    id: 'rel_frost_shard',
    name: 'Frostheart Shard',
    slot: 'relic',
    rarity: 'common',
    levelReq: 1,
    atkBonus: 10,
    hpBonus: 50,
    critBonus: 5,
    cdrBonus: 4,
    description: 'A humming sliver of glacial prism that sharpens focus.',
    glyph: 'shard',
    visual: { primaryColor: '#0284c7', glowColor: '#7dd3fc' },
  },
  {
    id: 'rel_tome_rime',
    name: 'Codex of the Rift',
    slot: 'relic',
    rarity: 'rare',
    levelReq: 1,
    atkBonus: 24,
    hpBonus: 110,
    critBonus: 8,
    cdrBonus: 10,
    description: 'Gold-bound grimoire accelerating arcane mana regeneration.',
    glyph: 'tome',
    visual: { primaryColor: '#2563eb', glowColor: '#facc15' },
  },
  {
    id: 'rel_chrono_horn',
    name: 'Horn of Vanquishing',
    slot: 'relic',
    rarity: 'epic',
    levelReq: 2,
    atkBonus: 42,
    hpBonus: 190,
    critBonus: 14,
    cdrBonus: 15,
    description: 'Ancient bone warhorn resonating with deadly precision.',
    glyph: 'horn',
    visual: { primaryColor: '#9333ea', glowColor: '#e879f9' },
  },
  {
    id: 'rel_dragon_heart',
    name: 'Cinder Sovereign Core',
    slot: 'relic',
    rarity: 'mythic',
    levelReq: 3,
    atkBonus: 76,
    hpBonus: 320,
    critBonus: 22,
    cdrBonus: 20,
    description: 'Still-beating molten heart torn from the Obsidian Rim.',
    glyph: 'core',
    visual: { primaryColor: '#dc2626', glowColor: '#fbbf24' },
  },

  // FAMILIARS
  {
    id: 'fam_azure_wisp',
    name: 'Azure Wisp',
    slot: 'familiar',
    rarity: 'rare',
    levelReq: 1,
    atkBonus: 16,
    hpBonus: 80,
    critBonus: 5,
    cdrBonus: 4,
    description: 'Orbiting spirit of frostfire that fires seeker bolts at nearby foes.',
    glyph: 'wisp',
    visual: { primaryColor: '#38bdf8', glowColor: '#7dd3fc', familiarStyle: 'wisp' },
  },
  {
    id: 'fam_cinder_imp',
    name: 'Ember Sprite',
    slot: 'familiar',
    rarity: 'epic',
    levelReq: 2,
    atkBonus: 34,
    hpBonus: 150,
    critBonus: 10,
    cdrBonus: 8,
    description: 'Fiery crypt sprite launching scorching cinder sparks every second.',
    glyph: 'imp',
    visual: { primaryColor: '#f97316', glowColor: '#fde047', familiarStyle: 'imp' },
  },
  {
    id: 'fam_void_wyrm',
    name: 'Abyssal Wyrmling',
    slot: 'familiar',
    rarity: 'mythic',
    levelReq: 3,
    atkBonus: 62,
    hpBonus: 260,
    critBonus: 16,
    cdrBonus: 12,
    description: 'Winged miniature astral drake raining twin piercing void-bolts.',
    glyph: 'wyrm',
    visual: { primaryColor: '#a855f7', glowColor: '#38f6ff', familiarStyle: 'wyrm' },
  },
];

export function getItemById(id: string | null | undefined): GearItem | undefined {
  if (!id) return undefined;
  return ITEMS.find((it) => it.id === id);
}

export function computeHeroStats(level: number, equipped: EquippedGear) {
  const baseAtk = 26 + (level - 1) * 9;
  const baseHp = 320 + (level - 1) * 48;
  const baseCrit = 12;
  const baseCdr = 0;

  const slots = [
    getItemById(equipped.weapon),
    getItemById(equipped.armor),
    getItemById(equipped.relic),
    getItemById(equipped.familiar),
  ];

  let atk = baseAtk;
  let maxHp = baseHp;
  let critChance = baseCrit;
  let cdr = baseCdr;

  for (const item of slots) {
    if (!item) continue;
    atk += item.atkBonus;
    maxHp += item.hpBonus;
    critChance += item.critBonus;
    cdr += item.cdrBonus;
  }

  return {
    atk,
    maxHp,
    critChance: Math.min(75, critChance),
    cdr: Math.min(45, cdr),
  };
}

export function rollLootDrop(riftTier: number, isBoss: boolean, owned: string[]): GearItem {
  const roll = Math.random();
  let targetRarity: ItemRarity = 'rare';
  if (isBoss) {
    targetRarity = roll < 0.45 + riftTier * 0.12 ? 'mythic' : 'epic';
  } else {
    const mythicChance = Math.min(0.22, 0.05 + (riftTier - 1) * 0.06);
    const epicChance = Math.min(0.45, 0.22 + (riftTier - 1) * 0.08);
    if (roll < mythicChance) targetRarity = 'mythic';
    else if (roll < mythicChance + epicChance) targetRarity = 'epic';
    else if (roll < 0.88) targetRarity = 'rare';
    else targetRarity = 'common';
  }

  const unownedOfRarity = ITEMS.filter((i) => i.rarity === targetRarity && !owned.includes(i.id));
  if (unownedOfRarity.length > 0) {
    return unownedOfRarity[Math.floor(Math.random() * unownedOfRarity.length)];
  }
  const anyUnowned = ITEMS.filter((i) => !owned.includes(i.id));
  if (anyUnowned.length > 0) {
    return anyUnowned[Math.floor(Math.random() * anyUnowned.length)];
  }
  const pool = ITEMS.filter((i) => i.rarity === targetRarity);
  return pool[Math.floor(Math.random() * pool.length)] || ITEMS[0];
}

export const DEFAULT_PROFILE: PlayerProfile = {
  level: 1,
  xp: 0,
  xpToNext: 120,
  gold: 150,
  highestRift: 1,
  totalKills: 0,
  bossesSlain: 0,
  ownedItems: ['wpn_ashen_bow', 'arm_warden_shroud', 'rel_frost_shard', 'fam_azure_wisp'],
  equipped: {
    weapon: 'wpn_ashen_bow',
    armor: 'arm_warden_shroud',
    relic: 'rel_frost_shard',
    familiar: 'fam_azure_wisp',
  },
  muted: false,
};
