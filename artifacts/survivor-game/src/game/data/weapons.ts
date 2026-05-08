import type { WeaponConfig } from '../types';

export const WEAPON_CONFIGS: Record<string, WeaponConfig> = {
  magicBolt: {
    id: 'magicBolt',
    label: 'Magic Bolt',
  },
  // Future weapons — not yet implemented:
  // orbitingBlade: { id: 'orbitingBlade', label: 'Orbiting Blade' },
  // areaPulse:     { id: 'areaPulse',     label: 'Area Pulse' },
  // bouncingBolt:  { id: 'bouncingBolt',  label: 'Bouncing Bolt' },
  // flameTrail:    { id: 'flameTrail',    label: 'Flame Trail' },
};
