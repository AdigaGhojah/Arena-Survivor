import type { PlayerStats, UpgradeDef } from '../types';

export const ALL_UPGRADES: UpgradeDef[] = [
  {
    id: 'damage',
    label: 'Power Surge',
    description: '+25% damage',
    dynamicDescription: (s) => `+25% damage (${s.damage} → ${Math.round(s.damage * 1.25)})`,
    apply: (s) => { s.damage = Math.round(s.damage * 1.25); },
  },
  {
    id: 'attackSpeed',
    label: 'Rapid Fire',
    description: '+20% attack speed',
    dynamicDescription: (s) => `+20% attack speed (${s.attackSpeed.toFixed(2)} → ${(s.attackSpeed * 1.2).toFixed(2)} atk/s)`,
    apply: (s) => { s.attackSpeed = parseFloat((s.attackSpeed * 1.2).toFixed(3)); },
  },
  {
    id: 'extraProjectile',
    label: 'Split Shot',
    description: '+1 projectile per attack',
    dynamicDescription: (s) => `+1 projectile (${s.projectileCount} → ${s.projectileCount + 1})`,
    apply: (s) => { s.projectileCount += 1; },
    maxLevel: 4,
  },
  {
    id: 'piercing',
    label: 'Piercing Shot',
    description: 'Projectiles pierce +1 enemy',
    dynamicDescription: (s) => `+1 pierce (${s.piercing} → ${s.piercing + 1} enemies pierced)`,
    apply: (s) => { s.piercing += 1; },
    maxLevel: 5,
  },
  {
    id: 'projectileSize',
    label: 'Big Bang',
    description: '+30% projectile size',
    dynamicDescription: (s) => `+30% projectile size (${s.projectileSize.toFixed(2)}× → ${(s.projectileSize * 1.3).toFixed(2)}×)`,
    apply: (s) => { s.projectileSize = parseFloat((s.projectileSize * 1.3).toFixed(3)); },
  },
  {
    id: 'moveSpeed',
    label: 'Fleet Feet',
    description: '+15% movement speed',
    dynamicDescription: (s) => `+15% move speed (${s.speed} → ${Math.round(s.speed * 1.15)})`,
    apply: (s) => { s.speed = Math.round(s.speed * 1.15); },
  },
  {
    id: 'maxHp',
    label: 'Fortitude',
    description: '+30 max HP',
    dynamicDescription: (s) => `+30 max HP (${s.maxHp} → ${s.maxHp + 30})`,
    apply: (s) => { s.maxHp += 30; s.hp = Math.min(s.hp + 30, s.maxHp); },
  },
  {
    id: 'regen',
    label: 'Regeneration',
    description: '+2 HP regen per second',
    dynamicDescription: (s) => `+2 HP/s regen (${s.regen} → ${s.regen + 2} HP/s)`,
    apply: (s) => { s.regen += 2; },
  },
  {
    id: 'xpMagnet',
    label: 'Attractor',
    description: '+50 XP magnet range',
    dynamicDescription: (s) => `+50 magnet range (${s.xpMagnetRange} → ${s.xpMagnetRange + 50})`,
    apply: (s) => { s.xpMagnetRange += 50; },
  },
  {
    id: 'critChance',
    label: 'Lucky Strike',
    description: '+15% critical hit chance',
    dynamicDescription: (s) => {
      const cur = Math.round(s.critChance * 100);
      const next = Math.min(100, Math.round((s.critChance + 0.15) * 100));
      return `+15% crit chance (${cur}% → ${next}%)`;
    },
    apply: (s) => { s.critChance = Math.min(1, parseFloat((s.critChance + 0.15).toFixed(2))); },
  },
  {
    id: 'orbitingBlade',
    label: 'Orbiting Blade',
    description: 'Gain a blade that orbits and slices nearby enemies',
    dynamicDescription: (s) => `Gain 1 orbiting blade (have ${s.orbitingBlades})`,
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

  // ── Orbiting Blade upgrades ───────────────────────────────────────────────
  {
    id: 'sharpenedBlades',
    label: 'Sharpened Blades',
    description: 'Orbiting Blade deals +40% damage',
    dynamicDescription: (s) => `+40% blade damage (${s.orbitDamageMultiplier.toFixed(2)}× → ${(s.orbitDamageMultiplier * 1.4).toFixed(2)}×)`,
    apply: (s) => { s.orbitDamageMultiplier = parseFloat((s.orbitDamageMultiplier * 1.4).toFixed(3)); },
    requires: (s) => s.orbitingBlades > 0,
  },
  {
    id: 'widerOrbit',
    label: 'Wider Orbit',
    description: 'Orbiting Blade radius +35%',
    dynamicDescription: (s) => `+35% orbit radius (${s.orbitRadius.toFixed(2)}× → ${(s.orbitRadius * 1.35).toFixed(2)}×)`,
    apply: (s) => { s.orbitRadius = parseFloat((s.orbitRadius * 1.35).toFixed(3)); },
    maxLevel: 3,
    requires: (s) => s.orbitingBlades > 0,
  },
  {
    id: 'swiftBlades',
    label: 'Swift Blades',
    description: 'Orbiting Blade spins +40% faster',
    dynamicDescription: (s) => `+40% spin speed (${s.orbitSpeed.toFixed(2)}× → ${(s.orbitSpeed * 1.4).toFixed(2)}×)`,
    apply: (s) => { s.orbitSpeed = parseFloat((s.orbitSpeed * 1.4).toFixed(3)); },
    maxLevel: 3,
    requires: (s) => s.orbitingBlades > 0,
  },

  // ── Area Pulse upgrades ───────────────────────────────────────────────────
  {
    id: 'biggerPulse',
    label: 'Bigger Pulse',
    description: 'Area Pulse radius +40%',
    dynamicDescription: (s) => `+40% pulse radius (${s.pulseRadius.toFixed(2)}× → ${(s.pulseRadius * 1.4).toFixed(2)}×)`,
    apply: (s) => { s.pulseRadius = parseFloat((s.pulseRadius * 1.4).toFixed(3)); },
    maxLevel: 3,
    requires: (s) => s.areaPulse,
  },
  {
    id: 'fasterPulse',
    label: 'Faster Pulse',
    description: 'Area Pulse fires 30% more often',
    dynamicDescription: (s) => `+30% pulse frequency (cooldown ${s.pulseCooldownMultiplier.toFixed(2)}× → ${(s.pulseCooldownMultiplier * 0.7).toFixed(2)}×)`,
    apply: (s) => { s.pulseCooldownMultiplier = parseFloat((s.pulseCooldownMultiplier * 0.7).toFixed(3)); },
    maxLevel: 3,
    requires: (s) => s.areaPulse,
  },
  {
    id: 'chainPulse',
    label: 'Chain Pulse',
    description: 'Area Pulse deals +50% damage',
    dynamicDescription: (s) => `+50% pulse damage (${s.pulseDamageMultiplier.toFixed(2)}× → ${(s.pulseDamageMultiplier * 1.5).toFixed(2)}×)`,
    apply: (s) => { s.pulseDamageMultiplier = parseFloat((s.pulseDamageMultiplier * 1.5).toFixed(3)); },
    requires: (s) => s.areaPulse,
  },

  // ── Bouncing Bolt upgrades ────────────────────────────────────────────────
  {
    id: 'extraBounce',
    label: 'Extra Bounce',
    description: 'Bouncing Bolt gains +1 bounce',
    dynamicDescription: (s) => `+1 bounce (${s.boltExtraBounces} → ${s.boltExtraBounces + 1} extra)`,
    apply: (s) => { s.boltExtraBounces += 1; },
    maxLevel: 4,
    requires: (s) => s.bouncingBolt,
  },
  {
    id: 'chainLightning',
    label: 'Chain Lightning',
    description: 'Bouncing Bolt searches +50% further for targets',
    dynamicDescription: (s) => `+50% bolt range (${s.boltBounceRange.toFixed(2)}× → ${(s.boltBounceRange * 1.5).toFixed(2)}×)`,
    apply: (s) => { s.boltBounceRange = parseFloat((s.boltBounceRange * 1.5).toFixed(3)); },
    maxLevel: 3,
    requires: (s) => s.bouncingBolt,
  },
  {
    id: 'overcharge',
    label: 'Overcharge',
    description: 'Bouncing Bolt deals +50% damage',
    dynamicDescription: (s) => `+50% bolt damage (${s.boltDamageMultiplier.toFixed(2)}× → ${(s.boltDamageMultiplier * 1.5).toFixed(2)}×)`,
    apply: (s) => { s.boltDamageMultiplier = parseFloat((s.boltDamageMultiplier * 1.5).toFixed(3)); },
    requires: (s) => s.bouncingBolt,
  },
];

export function getRandomUpgrades(
  count: number,
  excludeIds: Set<string> = new Set(),
  stats?: PlayerStats,
): UpgradeDef[] {
  const pool = ALL_UPGRADES.filter(u => {
    if (excludeIds.has(u.id)) return false;
    if (u.requires) {
      if (!stats || !u.requires(stats)) return false;
    }
    return true;
  });
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
