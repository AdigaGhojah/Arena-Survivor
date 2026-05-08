import type { CharacterKey, PlayerStats } from '../types';

export interface UnlockCondition {
  description: string;
  check: (elapsed: number, level: number) => boolean;
}

export interface CharacterDef {
  key: CharacterKey;
  name: string;
  label: string;
  description: string;
  color: number;
  accentColor: string;
  symbol: string;
  specialty: string;
  stats: PlayerStats;
  statSummary: Array<{ label: string; value: string }>;
  unlockCondition: UnlockCondition | null;
}

export const CHARACTERS: Record<CharacterKey, CharacterDef> = {
  warrior: {
    key: 'warrior',
    name: 'Warrior',
    label: 'WARRIOR',
    description: 'A seasoned fighter with thick armor and a blade for every foe.',
    color: 0xe05c2a,
    accentColor: '#e05c2a',
    symbol: 'W',
    specialty: 'Regeneration',
    stats: {
      maxHp: 150,
      hp: 150,
      speed: 155,
      damage: 20,
      attackSpeed: 1.5,
      projectileCount: 1,
      piercing: 0,
      projectileSize: 1,
      xpMagnetRange: 80,
      critChance: 0.05,
      regen: 1,
      orbitingBlades: 1,
      areaPulse: false,
      bouncingBolt: false,
      characterKey: 'warrior',
      orbitDamageMultiplier: 1,
      orbitRadius: 1,
      orbitSpeed: 1,
      pulseRadius: 1,
      pulseCooldownMultiplier: 1,
      pulseDamageMultiplier: 1,
      boltExtraBounces: 0,
      boltBounceRange: 1,
      boltDamageMultiplier: 1,
    },
    statSummary: [
      { label: 'HP',     value: '150  ████████' },
      { label: 'DMG',   value: '20   █████' },
      { label: 'Speed', value: '155  █████' },
    ],
    unlockCondition: null,
  },

  mage: {
    key: 'mage',
    name: 'Mage',
    label: 'MAGE',
    description: 'Fragile but devastatingly powerful. Hurls twin bolts from the start.',
    color: 0x7744ee,
    accentColor: '#7744ee',
    symbol: 'M',
    specialty: 'Piercing Bolts',
    stats: {
      maxHp: 70,
      hp: 70,
      speed: 145,
      damage: 35,
      attackSpeed: 1.8,
      projectileCount: 2,
      piercing: 1,
      projectileSize: 1.1,
      xpMagnetRange: 100,
      critChance: 0.1,
      regen: 0,
      orbitingBlades: 0,
      areaPulse: false,
      bouncingBolt: false,
      characterKey: 'mage',
      orbitDamageMultiplier: 1,
      orbitRadius: 1,
      orbitSpeed: 1,
      pulseRadius: 1,
      pulseCooldownMultiplier: 1,
      pulseDamageMultiplier: 1,
      boltExtraBounces: 0,
      boltBounceRange: 1,
      boltDamageMultiplier: 1,
    },
    statSummary: [
      { label: 'HP',     value: '70   ███' },
      { label: 'DMG',   value: '35   ████████' },
      { label: 'Speed', value: '145  ████' },
    ],
    unlockCondition: {
      description: 'Survive 5 minutes in any run',
      check: (elapsed: number) => elapsed >= 300,
    },
  },

  rogue: {
    key: 'rogue',
    name: 'Rogue',
    label: 'ROGUE',
    description: 'Blazing fast with a deadly eye — strikes critically far more often.',
    color: 0x33cc88,
    accentColor: '#33cc88',
    symbol: 'R',
    specialty: 'High Crit Rate',
    stats: {
      maxHp: 100,
      hp: 100,
      speed: 210,
      damage: 22,
      attackSpeed: 2.0,
      projectileCount: 1,
      piercing: 0,
      projectileSize: 0.85,
      xpMagnetRange: 80,
      critChance: 0.25,
      regen: 0,
      orbitingBlades: 0,
      areaPulse: false,
      bouncingBolt: false,
      characterKey: 'rogue',
      orbitDamageMultiplier: 1,
      orbitRadius: 1,
      orbitSpeed: 1,
      pulseRadius: 1,
      pulseCooldownMultiplier: 1,
      pulseDamageMultiplier: 1,
      boltExtraBounces: 0,
      boltBounceRange: 1,
      boltDamageMultiplier: 1,
    },
    statSummary: [
      { label: 'HP',     value: '100  █████' },
      { label: 'DMG',   value: '22   █████' },
      { label: 'Speed', value: '210  ████████' },
    ],
    unlockCondition: {
      description: 'Survive 3 minutes in any run',
      check: (elapsed: number) => elapsed >= 180,
    },
  },
};

export const CHARACTER_ORDER: CharacterKey[] = ['warrior', 'mage', 'rogue'];
