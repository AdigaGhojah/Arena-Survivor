import type Phaser from 'phaser';
import type { PlayerStats } from '../../types';
import type { EnemyManager } from '../EnemyManager';

export interface ProjectileHitResult {
  enemyIndex: number;
  damage: number;
  isCrit: boolean;
}

export abstract class WeaponSystem {
  protected scene: Phaser.Scene;
  protected stats: PlayerStats;

  constructor(scene: Phaser.Scene, stats: PlayerStats) {
    this.scene = scene;
    this.stats = stats;
  }

  abstract update(
    delta: number,
    playerX: number,
    playerY: number,
    enemies: EnemyManager,
    paused: boolean,
    onHit: (result: ProjectileHitResult) => void
  ): void;

  abstract destroy(): void;
}
