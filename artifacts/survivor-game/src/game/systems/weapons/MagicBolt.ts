import Phaser from 'phaser';
import type { PlayerStats } from '../../types';
import type { EnemyManager } from '../EnemyManager';
import { WeaponSystem, type ProjectileHitResult } from './WeaponSystem';

interface Projectile {
  sprite: Phaser.GameObjects.Ellipse;
  trail: Phaser.GameObjects.Ellipse[];
  vx: number;
  vy: number;
  pierceLeft: number;
  hitEnemyIds: Set<number>;
  lifetime: number;
}

const PROJECTILE_SPEED = 420;
const MAX_LIFETIME = 2.5;

export class MagicBolt extends WeaponSystem {
  private projectiles: Projectile[] = [];
  private fireTimer = 0;
  onFire?: () => void;

  constructor(scene: Phaser.Scene, stats: PlayerStats) {
    super(scene, stats);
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
    const interval = 1 / this.stats.attackSpeed;
    this.fireTimer += dt;

    if (this.fireTimer >= interval) {
      this.fireTimer -= interval;
      this.fire(playerX, playerY, enemies);
    }

    // Move projectiles & check collisions
    const enemyList = enemies.all;
    for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
      const p = this.projectiles[pi];
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      p.lifetime += dt;

      // Trail effect — shift trail positions
      for (let ti = p.trail.length - 1; ti > 0; ti--) {
        p.trail[ti].x = p.trail[ti - 1].x;
        p.trail[ti].y = p.trail[ti - 1].y;
      }
      if (p.trail.length > 0) {
        p.trail[0].x = p.sprite.x;
        p.trail[0].y = p.sprite.y;
      }

      // Check each enemy for collision
      const projR = 8 * this.stats.projectileSize;
      let destroyed = false;
      for (let ei = enemyList.length - 1; ei >= 0; ei--) {
        const e = enemyList[ei];
        if (p.hitEnemyIds.has(e.id)) continue;
        const dx = p.sprite.x - e.sprite.x;
        const dy = p.sprite.y - e.sprite.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < projR + 13) {
          const isCrit = Math.random() < this.stats.critChance;
          const damage = isCrit
            ? Math.round(this.stats.damage * 2)
            : this.stats.damage;

          p.hitEnemyIds.add(e.id);
          onHit({ enemyIndex: ei, damage, isCrit });

          if (p.pierceLeft > 0) {
            p.pierceLeft--;
          } else {
            this.destroyProjectile(pi);
            destroyed = true;
            break;
          }
        }
      }

      if (!destroyed && p.lifetime >= MAX_LIFETIME) {
        this.destroyProjectile(pi);
      }
    }
  }

  private fire(px: number, py: number, enemies: EnemyManager) {
    const enemyList = enemies.all;
    if (enemyList.length === 0) return;
    this.onFire?.();

    // Find nearest enemy
    let nearest = enemyList[0];
    let nearestDist = Infinity;
    for (const e of enemyList) {
      const dx = e.sprite.x - px;
      const dy = e.sprite.y - py;
      const d = dx * dx + dy * dy;
      if (d < nearestDist) {
        nearestDist = d;
        nearest = e;
      }
    }

    const dx = nearest.sprite.x - px;
    const dy = nearest.sprite.y - py;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len === 0) return;
    const baseVx = (dx / len) * PROJECTILE_SPEED;
    const baseVy = (dy / len) * PROJECTILE_SPEED;

    // Fire projectileCount bolts with slight spread for extras
    for (let i = 0; i < this.stats.projectileCount; i++) {
      const spreadAngle = this.stats.projectileCount > 1
        ? ((i - (this.stats.projectileCount - 1) / 2) * 0.25)
        : 0;
      const cos = Math.cos(spreadAngle);
      const sin = Math.sin(spreadAngle);
      const vx = baseVx * cos - baseVy * sin;
      const vy = baseVx * sin + baseVy * cos;

      const r = 8 * this.stats.projectileSize;
      const sprite = this.scene.add.ellipse(px, py, r * 2, r * 2, 0xbb88ff).setDepth(8);

      const trail: Phaser.GameObjects.Ellipse[] = [];
      for (let t = 0; t < 4; t++) {
        const alpha = 0.5 - t * 0.1;
        const tr = this.scene.add.ellipse(px, py, r * 1.2, r * 1.2, 0x8844cc, alpha).setDepth(7);
        trail.push(tr);
      }

      this.projectiles.push({
        sprite, trail, vx, vy,
        pierceLeft: this.stats.piercing,
        hitEnemyIds: new Set(),
        lifetime: 0,
      });
    }
  }

  private destroyProjectile(idx: number) {
    const p = this.projectiles[idx];
    p.sprite.destroy();
    for (const t of p.trail) t.destroy();
    this.projectiles.splice(idx, 1);
  }

  destroy() {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      this.destroyProjectile(i);
    }
  }
}
