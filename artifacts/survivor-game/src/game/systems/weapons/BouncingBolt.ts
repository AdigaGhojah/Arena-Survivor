import Phaser from 'phaser';
import type { PlayerStats } from '../../types';
import type { EnemyManager, Enemy } from '../EnemyManager';
import { WeaponSystem, type ProjectileHitResult } from './WeaponSystem';

const BOLT_SPEED = 400;
const MAX_LIFETIME = 3.0;
const BASE_BOUNCE_RANGE = 240;
const BASE_BOUNCES = 3;
const FIRE_RATE_MULTIPLIER = 1.6;

interface BoltProjectile {
  sprite: Phaser.GameObjects.Ellipse;
  trail: Phaser.GameObjects.Ellipse[];
  vx: number;
  vy: number;
  bouncesLeft: number;
  hitEnemyIds: Set<number>;
  lifetime: number;
}

export class BouncingBolt extends WeaponSystem {
  private projectiles: BoltProjectile[] = [];
  private fireTimer = 0;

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
    const interval = FIRE_RATE_MULTIPLIER / this.stats.attackSpeed;
    this.fireTimer += dt;

    if (this.fireTimer >= interval) {
      this.fireTimer -= interval;
      this.fire(playerX, playerY, enemies);
    }

    const enemyList = enemies.all;

    for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
      const p = this.projectiles[pi];
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      p.lifetime += dt;

      for (let ti = p.trail.length - 1; ti > 0; ti--) {
        p.trail[ti].x = p.trail[ti - 1].x;
        p.trail[ti].y = p.trail[ti - 1].y;
      }
      if (p.trail.length > 0) {
        p.trail[0].x = p.sprite.x;
        p.trail[0].y = p.sprite.y;
      }

      const projR = 7 * this.stats.projectileSize;
      let destroyed = false;

      for (let ei = enemyList.length - 1; ei >= 0; ei--) {
        const e = enemyList[ei];
        if (p.hitEnemyIds.has(e.id)) continue;
        const dx = p.sprite.x - e.sprite.x;
        const dy = p.sprite.y - e.sprite.y;
        if (Math.sqrt(dx * dx + dy * dy) >= projR + 13) continue;

        const isCrit = Math.random() < this.stats.critChance;
        const baseDmg = Math.round(this.stats.damage * this.stats.boltDamageMultiplier);
        const damage = isCrit ? Math.round(baseDmg * 2) : baseDmg;
        p.hitEnemyIds.add(e.id);
        onHit({ enemyIndex: ei, damage, isCrit });

        if (p.bouncesLeft > 0) {
          const next = this.findBounceTarget(
            p.sprite.x,
            p.sprite.y,
            enemyList,
            p.hitEnemyIds,
            this.stats.boltBounceRange
          );
          if (next) {
            const bdx = next.sprite.x - p.sprite.x;
            const bdy = next.sprite.y - p.sprite.y;
            const blen = Math.sqrt(bdx * bdx + bdy * bdy);
            p.vx = (bdx / blen) * BOLT_SPEED;
            p.vy = (bdy / blen) * BOLT_SPEED;
            p.bouncesLeft--;
            p.sprite.setFillStyle(0xffff44);
          } else {
            this.destroyProjectile(pi);
            destroyed = true;
          }
        } else {
          this.destroyProjectile(pi);
          destroyed = true;
        }
        break;
      }

      if (!destroyed && p.lifetime >= MAX_LIFETIME) {
        this.destroyProjectile(pi);
      }
    }
  }

  private findBounceTarget(
    x: number,
    y: number,
    enemies: Enemy[],
    exclude: Set<number>,
    rangeMultiplier = 1,
  ): Enemy | null {
    let best: Enemy | null = null;
    let bestDist = BASE_BOUNCE_RANGE * rangeMultiplier;
    for (const e of enemies) {
      if (exclude.has(e.id)) continue;
      const dx = e.sprite.x - x;
      const dy = e.sprite.y - y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  private fire(px: number, py: number, enemies: EnemyManager) {
    const enemyList = enemies.all;
    if (enemyList.length === 0) return;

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

    const r = 7 * this.stats.projectileSize;
    const sprite = this.scene.add
      .ellipse(px, py, r * 2, r * 2, 0xffee44)
      .setDepth(8);

    const trail: Phaser.GameObjects.Ellipse[] = [];
    for (let t = 0; t < 3; t++) {
      const tr = this.scene.add
        .ellipse(px, py, r * 1.3, r * 1.3, 0xcc9900, 0.4 - t * 0.1)
        .setDepth(7);
      trail.push(tr);
    }

    this.projectiles.push({
      sprite,
      trail,
      vx: (dx / len) * BOLT_SPEED,
      vy: (dy / len) * BOLT_SPEED,
      bouncesLeft: BASE_BOUNCES + this.stats.boltExtraBounces,
      hitEnemyIds: new Set(),
      lifetime: 0,
    });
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
