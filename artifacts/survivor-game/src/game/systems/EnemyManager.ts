import Phaser from 'phaser';
import type { EnemyData } from '../types';

export interface Enemy {
  sprite: Phaser.GameObjects.Ellipse;
  hpBar: Phaser.GameObjects.Rectangle;
  hpBarBg: Phaser.GameObjects.Rectangle;
  data: EnemyData;
  id: number;
}

let _idCounter = 0;

export class EnemyManager {
  private scene: Phaser.Scene;
  private enemies: Enemy[] = [];
  private spawnTimer = 0;
  private difficultyTimer = 0;
  private wave = 0;
  private spawnInterval = 1.5;   // seconds
  private baseHp = 30;
  private baseSpeed = 55;
  private baseDamage = 8;
  private spawnCount = 1;        // enemies per spawn tick

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  get all(): Enemy[] { return this.enemies; }

  update(delta: number, playerX: number, playerY: number, paused: boolean) {
    if (paused) return;

    const dt = delta / 1000;
    this.spawnTimer += dt;
    this.difficultyTimer += dt;

    // Scale difficulty every 30 seconds
    if (this.difficultyTimer >= 30) {
      this.difficultyTimer -= 30;
      this.wave += 1;
      this.baseHp    = Math.round(this.baseHp * 1.2);
      this.baseSpeed = Math.min(130, Math.round(this.baseSpeed * 1.08));
      this.baseDamage = Math.round(this.baseDamage * 1.15);
      this.spawnCount = Math.min(5, this.spawnCount + 1);
      this.spawnInterval = Math.max(0.4, this.spawnInterval * 0.85);
    }

    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer -= this.spawnInterval;
      for (let i = 0; i < this.spawnCount; i++) {
        this.spawnEnemy();
      }
    }

    const { width, height } = this.scene.scale;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const dx = playerX - e.sprite.x;
      const dy = playerY - e.sprite.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0) {
        e.sprite.x += (dx / dist) * e.data.speed * dt;
        e.sprite.y += (dy / dist) * e.data.speed * dt;
      }

      // Cull if too far off screen
      if (
        e.sprite.x < -200 || e.sprite.x > width + 200 ||
        e.sprite.y < -200 || e.sprite.y > height + 200
      ) {
        this.destroyEnemy(i);
        continue;
      }

      // Sync HP bar and its background track
      const barWidth = 28;
      const pct = e.data.hp / e.data.maxHp;
      const barY = e.sprite.y - 22;
      e.hpBarBg.setPosition(e.sprite.x, barY);
      e.hpBar.setPosition(e.sprite.x - barWidth / 2 + (barWidth * pct) / 2, barY);
      e.hpBar.width = barWidth * pct;
    }
  }

  private spawnEnemy() {
    const { width, height } = this.scene.scale;
    const margin = 60;
    const side = Phaser.Math.Between(0, 3);
    let sx = 0, sy = 0;
    switch (side) {
      case 0: sx = Phaser.Math.Between(0, width);  sy = -margin; break;
      case 1: sx = Phaser.Math.Between(0, width);  sy = height + margin; break;
      case 2: sx = -margin;                         sy = Phaser.Math.Between(0, height); break;
      case 3: sx = width + margin;                  sy = Phaser.Math.Between(0, height); break;
    }

    // Slight HP/speed variance
    const hpMult = 0.8 + Math.random() * 0.4;
    const hp = Math.round(this.baseHp * hpMult);
    const speedMult = 0.85 + Math.random() * 0.3;
    const color = this.wave < 3 ? 0xff5555 : this.wave < 6 ? 0xff8800 : 0xdd00ff;

    const data: EnemyData = {
      hp,
      maxHp: hp,
      speed: Math.round(this.baseSpeed * speedMult),
      damage: this.baseDamage,
      xp: Math.max(1, Math.round(hp / 15)),
      color,
    };

    const sprite = this.scene.add.ellipse(sx, sy, 26, 26, color).setDepth(5);

    const hpBarBg = this.scene.add.rectangle(sx, sy - 22, 28, 4, 0x333333).setDepth(5.5);
    const hpBar = this.scene.add.rectangle(sx, sy - 22, 28, 4, 0x00ff44).setDepth(6);

    this.enemies.push({ sprite, hpBar, hpBarBg, data, id: _idCounter++ });
  }

  hitEnemy(enemyIdx: number, damage: number): { died: boolean; xp: number; x: number; y: number } {
    const e = this.enemies[enemyIdx];
    e.data.hp -= damage;
    if (e.data.hp <= 0) {
      const { xp, color: _c } = e.data;
      const { x, y } = e.sprite;
      this.destroyEnemy(enemyIdx);
      return { died: true, xp, x, y };
    }
    return { died: false, xp: 0, x: 0, y: 0 };
  }

  private destroyEnemy(idx: number) {
    const e = this.enemies[idx];
    e.sprite.destroy();
    e.hpBar.destroy();
    e.hpBarBg.destroy();
    this.enemies.splice(idx, 1);
  }

  destroyAll() {
    for (const e of this.enemies) {
      e.sprite.destroy();
      e.hpBar.destroy();
      e.hpBarBg.destroy();
    }
    this.enemies = [];
  }
}
