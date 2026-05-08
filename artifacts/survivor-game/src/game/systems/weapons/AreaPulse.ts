import Phaser from 'phaser';
import type { PlayerStats } from '../../types';
import type { EnemyManager } from '../EnemyManager';
import { WeaponSystem, type ProjectileHitResult } from './WeaponSystem';

const BASE_INTERVAL = 3.0;
const BASE_MAX_RADIUS = 170;
const PULSE_DURATION = 0.45;

interface PulseRing {
  circle: Phaser.GameObjects.Arc;
  age: number;
  hitEnemyIds: Set<number>;
}

export class AreaPulse extends WeaponSystem {
  private timer: number;
  private rings: PulseRing[] = [];

  constructor(scene: Phaser.Scene, stats: PlayerStats) {
    super(scene, stats);
    this.timer = BASE_INTERVAL * 0.75;
  }

  update(
    delta: number,
    playerX: number,
    playerY: number,
    enemies: EnemyManager,
    paused: boolean,
    onHit: (result: ProjectileHitResult) => void
  ) {
    if (paused) return;

    const dt = delta / 1000;
    const interval = (BASE_INTERVAL * this.stats.pulseCooldownMultiplier) / this.stats.attackSpeed;
    this.timer += dt;

    if (this.timer >= interval) {
      this.timer -= interval;
      this.spawnRing(playerX, playerY);
    }

    const enemyList = enemies.all;

    for (let ri = this.rings.length - 1; ri >= 0; ri--) {
      const ring = this.rings[ri];
      ring.age += dt;
      const t = ring.age / PULSE_DURATION;
      const maxR = BASE_MAX_RADIUS * this.stats.pulseRadius;
      const r = maxR * t;

      ring.circle.setRadius(r);
      ring.circle.setAlpha(1 - t * 0.85);

      for (let ei = enemyList.length - 1; ei >= 0; ei--) {
        const e = enemyList[ei];
        if (ring.hitEnemyIds.has(e.id)) continue;
        const dx = ring.circle.x - e.sprite.x;
        const dy = ring.circle.y - e.sprite.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= r + 13) {
          ring.hitEnemyIds.add(e.id);
          const isCrit = Math.random() < this.stats.critChance;
          const baseDmg = Math.round(this.stats.damage * this.stats.pulseDamageMultiplier);
          const damage = isCrit ? Math.round(baseDmg * 2) : baseDmg;
          onHit({ enemyIndex: ei, damage, isCrit });
        }
      }

      if (ring.age >= PULSE_DURATION) {
        ring.circle.destroy();
        this.rings.splice(ri, 1);
      }
    }
  }

  private spawnRing(px: number, py: number) {
    const circle = this.scene.add
      .arc(px, py, 1, 0, 360, false, 0x00aaff, 0.15)
      .setDepth(7)
      .setStrokeStyle(3, 0x44ccff, 1);
    this.rings.push({ circle, age: 0, hitEnemyIds: new Set() });
  }

  destroy() {
    for (const r of this.rings) r.circle.destroy();
    this.rings = [];
  }
}
