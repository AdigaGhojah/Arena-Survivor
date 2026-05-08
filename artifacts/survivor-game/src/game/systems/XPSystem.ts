import Phaser from 'phaser';

interface XPGem {
  sprite: Phaser.GameObjects.Triangle;
  value: number;
}

export class XPSystem {
  private scene: Phaser.Scene;
  private gems: XPGem[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  spawnGem(x: number, y: number, value: number) {
    // Offset slightly so they don't overlap
    const ox = (Math.random() - 0.5) * 20;
    const oy = (Math.random() - 0.5) * 20;
    const sprite = this.scene.add.triangle(
      x + ox, y + oy,
      0, -8,
      7, 5,
      -7, 5,
      0x44ffaa
    ).setDepth(4);
    this.gems.push({ sprite, value });
  }

  update(delta: number, playerX: number, playerY: number, magnetRange: number, paused: boolean): number {
    if (paused) return 0;
    const dt = delta / 1000;
    let collected = 0;

    for (let i = this.gems.length - 1; i >= 0; i--) {
      const g = this.gems[i];
      const dx = playerX - g.sprite.x;
      const dy = playerY - g.sprite.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < magnetRange) {
        // Pull toward player
        const pullSpeed = Math.max(150, 400 - dist * 2);
        g.sprite.x += (dx / dist) * pullSpeed * dt;
        g.sprite.y += (dy / dist) * pullSpeed * dt;
      }

      // Collect if touching player
      if (dist < 20) {
        collected += g.value;
        g.sprite.destroy();
        this.gems.splice(i, 1);
      }
    }

    return collected;
  }

  destroyAll() {
    for (const g of this.gems) g.sprite.destroy();
    this.gems = [];
  }
}
