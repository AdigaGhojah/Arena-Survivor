import Phaser from 'phaser';
import type { PlayerStats } from '../../types';
import type { EnemyManager } from '../EnemyManager';
import { WeaponSystem, type ProjectileHitResult } from './WeaponSystem';

const BASE_ORBIT_RADIUS = 85;
const BASE_ORBIT_SPEED = 2.8;
const HIT_COOLDOWN = 0.5;
const BLADE_LENGTH = 22;
const BLADE_WIDTH = 8;

export class OrbitingBlade extends WeaponSystem {
  private angle = 0;
  private blades: Phaser.GameObjects.Rectangle[] = [];
  private hitCooldowns: Map<number, number> = new Map();

  constructor(scene: Phaser.Scene, stats: PlayerStats) {
    super(scene, stats);
    this.rebuildBlades();
  }

  private rebuildBlades() {
    for (const b of this.blades) b.destroy();
    this.blades = [];
    for (let i = 0; i < this.stats.orbitingBlades; i++) {
      const w = Math.round(BLADE_LENGTH * this.stats.projectileSize);
      const h = Math.round(BLADE_WIDTH * this.stats.projectileSize);
      const blade = this.scene.add
        .rectangle(0, 0, w, h, 0x44ffdd)
        .setDepth(9);
      this.blades.push(blade);
    }
  }

  update(
    delta: number,
    playerX: number,
    playerY: number,
    enemies: EnemyManager,
    paused: boolean,
    onHit: (result: ProjectileHitResult) => void
  ) {
    if (this.blades.length !== this.stats.orbitingBlades) {
      this.rebuildBlades();
    }

    this.positionBlades(playerX, playerY);

    if (paused) return;

    const dt = delta / 1000;
    this.angle += BASE_ORBIT_SPEED * this.stats.orbitSpeed * dt;

    for (const [id, cd] of this.hitCooldowns) {
      const next = cd - dt;
      if (next <= 0) this.hitCooldowns.delete(id);
      else this.hitCooldowns.set(id, next);
    }

    const enemyList = enemies.all;
    const bladeR = (BLADE_LENGTH * this.stats.projectileSize) / 2;

    for (let bi = 0; bi < this.blades.length; bi++) {
      const blade = this.blades[bi];
      for (let ei = enemyList.length - 1; ei >= 0; ei--) {
        const e = enemyList[ei];
        if (this.hitCooldowns.has(e.id)) continue;
        const dx = blade.x - e.sprite.x;
        const dy = blade.y - e.sprite.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < bladeR + 13) {
          this.hitCooldowns.set(e.id, HIT_COOLDOWN);
          const isCrit = Math.random() < this.stats.critChance;
          const baseDmg = Math.round(this.stats.damage * this.stats.orbitDamageMultiplier);
          const damage = isCrit ? Math.round(baseDmg * 2) : baseDmg;
          onHit({ enemyIndex: ei, damage, isCrit });
        }
      }
    }
  }

  private positionBlades(playerX: number, playerY: number) {
    const count = this.blades.length;
    const radius = BASE_ORBIT_RADIUS * this.stats.orbitRadius;
    for (let i = 0; i < count; i++) {
      const a = this.angle + (i / count) * Math.PI * 2;
      this.blades[i].setPosition(
        playerX + Math.cos(a) * radius,
        playerY + Math.sin(a) * radius
      );
      this.blades[i].setRotation(a);
    }
  }

  destroy() {
    for (const b of this.blades) b.destroy();
    this.blades = [];
  }
}
