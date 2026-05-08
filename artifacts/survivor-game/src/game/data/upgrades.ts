import type { UpgradeDef } from '../types';

export const ALL_UPGRADES: UpgradeDef[] = [
  {
    id: 'damage',
    label: 'Power Surge',
    description: '+25% damage',
    apply: (s) => { s.damage = Math.round(s.damage * 1.25); },
  },
  {
    id: 'attackSpeed',
    label: 'Rapid Fire',
    description: '+20% attack speed',
    apply: (s) => { s.attackSpeed = parseFloat((s.attackSpeed * 1.2).toFixed(3)); },
  },
  {
    id: 'extraProjectile',
    label: 'Split Shot',
    description: '+1 projectile per attack',
    apply: (s) => { s.projectileCount += 1; },
    maxLevel: 4,
  },
  {
    id: 'piercing',
    label: 'Piercing Shot',
    description: 'Projectiles pierce +1 enemy',
    apply: (s) => { s.piercing += 1; },
    maxLevel: 5,
  },
  {
    id: 'projectileSize',
    label: 'Big Bang',
    description: '+30% projectile size',
    apply: (s) => { s.projectileSize = parseFloat((s.projectileSize * 1.3).toFixed(3)); },
  },
  {
    id: 'moveSpeed',
    label: 'Fleet Feet',
    description: '+15% movement speed',
    apply: (s) => { s.speed = Math.round(s.speed * 1.15); },
  },
  {
    id: 'maxHp',
    label: 'Fortitude',
    description: '+30 max HP',
    apply: (s) => { s.maxHp += 30; s.hp = Math.min(s.hp + 30, s.maxHp); },
  },
  {
    id: 'regen',
    label: 'Regeneration',
    description: '+2 HP regen per second',
    apply: (s) => { s.regen += 2; },
  },
  {
    id: 'xpMagnet',
    label: 'Attractor',
    description: '+50 XP magnet range',
    apply: (s) => { s.xpMagnetRange += 50; },
  },
  {
    id: 'critChance',
    label: 'Lucky Strike',
    description: '+15% critical hit chance',
    apply: (s) => { s.critChance = Math.min(1, parseFloat((s.critChance + 0.15).toFixed(2))); },
  },
  {
    id: 'orbitingBlade',
    label: 'Orbiting Blade',
    description: 'Gain a blade that orbits and slices nearby enemies',
    apply: (s) => { s.orbitingBlades += 1; },
    maxLevel: 3,
  },
  {
    id: 'areaPulse',
    label: 'Area Pulse',
    description: 'Emit a damaging shockwave every few seconds',
    apply: (s) => { s.areaPulse = true; },
    maxLevel: 1,
  },
  {
    id: 'bouncingBolt',
    label: 'Bouncing Bolt',
    description: 'Fire a bolt that chains between nearby enemies',
    apply: (s) => { s.bouncingBolt = true; },
    maxLevel: 1,
  },
];

export function getRandomUpgrades(count: number, excludeIds: Set<string> = new Set()): UpgradeDef[] {
  const pool = ALL_UPGRADES.filter(u => !excludeIds.has(u.id));
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
