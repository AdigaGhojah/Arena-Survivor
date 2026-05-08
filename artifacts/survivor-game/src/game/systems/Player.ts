import Phaser from 'phaser';
import type { PlayerStats } from '../types';
import { CHARACTERS } from '../data/characters';

export const DEFAULT_STATS: PlayerStats = {
  maxHp: 100,
  hp: 100,
  speed: 160,
  damage: 20,
  attackSpeed: 1.5,
  projectileCount: 1,
  piercing: 0,
  projectileSize: 1,
  xpMagnetRange: 80,
  critChance: 0.05,
  regen: 0,
  orbitingBlades: 0,
  areaPulse: false,
  bouncingBolt: false,
  characterKey: 'warrior',
  orbitDamageMultiplier: 1,
  orbitRadius: 1,
  orbitSpeed: 1,
  pulseRadius: 1,
  pulseCooldownMultiplier: 1,
  pulseDamageMultiplier: 1,
  boltExtraBounces: 0,
  boltBounceRange: 1,
  boltDamageMultiplier: 1,
};

export class Player {
  public sprite: Phaser.GameObjects.Rectangle;
  public stats: PlayerStats;
  private scene: Phaser.Scene;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasd: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  } | null = null;
  private regenTimer = 0;
  private baseColor: number;
  public dead = false;

  constructor(scene: Phaser.Scene, x: number, y: number, characterKey?: string) {
    this.scene = scene;
    const charDef = characterKey && CHARACTERS[characterKey as keyof typeof CHARACTERS]
      ? CHARACTERS[characterKey as keyof typeof CHARACTERS]
      : null;
    this.stats = charDef ? { ...charDef.stats } : { ...DEFAULT_STATS };
    this.baseColor = charDef ? charDef.color : 0x44aaff;
    this.sprite = scene.add.rectangle(x, y, 24, 24, this.baseColor).setDepth(10);

    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      this.wasd = {
        up:    scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        down:  scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        left:  scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        right: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
    }
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }

  update(delta: number, paused: boolean) {
    if (paused || this.dead) return;

    const dt = delta / 1000;
    let vx = 0;
    let vy = 0;

    const up    = this.wasd?.up.isDown    || this.cursors?.up.isDown;
    const down  = this.wasd?.down.isDown  || this.cursors?.down.isDown;
    const left  = this.wasd?.left.isDown  || this.cursors?.left.isDown;
    const right = this.wasd?.right.isDown || this.cursors?.right.isDown;

    if (up)    vy -= 1;
    if (down)  vy += 1;
    if (left)  vx -= 1;
    if (right) vx += 1;

    const len = Math.sqrt(vx * vx + vy * vy);
    if (len > 0) {
      vx = (vx / len) * this.stats.speed;
      vy = (vy / len) * this.stats.speed;
    }

    this.sprite.x += vx * dt;
    this.sprite.y += vy * dt;

    // Regen
    if (this.stats.regen > 0) {
      this.regenTimer += dt;
      if (this.regenTimer >= 1) {
        this.regenTimer -= 1;
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + this.stats.regen);
      }
    }
  }

  takeDamage(amount: number): boolean {
    this.stats.hp = Math.max(0, this.stats.hp - amount);
    // Flash red
    this.scene.tweens.add({
      targets: this.sprite,
      fillColor: 0xff4444,
      duration: 80,
      yoyo: true,
      onComplete: () => { this.sprite.setFillStyle(this.baseColor); },
    });
    if (this.stats.hp <= 0) {
      this.dead = true;
      return true;
    }
    return false;
  }

  destroy() {
    this.sprite.destroy();
  }
}
