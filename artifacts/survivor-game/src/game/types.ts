export type CharacterKey = 'warrior' | 'mage' | 'rogue';

export interface PlayerStats {
  maxHp: number;
  hp: number;
  speed: number;
  damage: number;
  attackSpeed: number;       // attacks per second
  projectileCount: number;
  piercing: number;          // how many enemies a projectile passes through
  projectileSize: number;    // radius multiplier
  xpMagnetRange: number;
  critChance: number;        // 0–1
  regen: number;             // hp per second
  orbitingBlades: number;    // 0 = not unlocked, 1+ = blade count
  areaPulse: boolean;        // whether area pulse is unlocked
  bouncingBolt: boolean;     // whether bouncing bolt is unlocked
  characterKey: CharacterKey;
  // Orbiting Blade upgrades
  orbitDamageMultiplier: number;  // multiplier on blade damage
  orbitRadius: number;            // radius multiplier
  orbitSpeed: number;             // rotation speed multiplier
  // Area Pulse upgrades
  pulseRadius: number;            // max radius multiplier
  pulseCooldownMultiplier: number; // cooldown reduction multiplier (lower = faster)
  pulseDamageMultiplier: number;  // damage multiplier
  // Bouncing Bolt upgrades
  boltExtraBounces: number;       // additional bounces
  boltBounceRange: number;        // bounce search range multiplier
  boltDamageMultiplier: number;   // damage multiplier
}

export interface UpgradeDef {
  id: string;
  label: string;
  description: string;
  dynamicDescription?: (stats: PlayerStats) => string;
  apply: (stats: PlayerStats) => void;
  maxLevel?: number;
  requires?: (stats: PlayerStats) => boolean;
}

export interface WeaponConfig {
  id: string;
  label: string;
}

export interface EnemyData {
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  xp: number;
  color: number;
}

export interface GameSharedData {
  playerStats: PlayerStats;
  score: number;
  elapsed: number;
  level: number;
  xp: number;
  xpToNextLevel: number;
  upgradeChoices: UpgradeDef[];
}

export const EVENTS = {
  LEVEL_UP: 'levelUp',
  GAME_OVER: 'gameOver',
  UPGRADE_CHOSEN: 'upgradeChosen',
  RESTART: 'restart',
} as const;
