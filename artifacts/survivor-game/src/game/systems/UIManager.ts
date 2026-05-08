import Phaser from 'phaser';
import type { PlayerStats } from '../types';
import { CHARACTERS } from '../data/characters';

export class UIManager {
  private scene: Phaser.Scene;
  private hpBarBg: Phaser.GameObjects.Rectangle;
  private hpBar: Phaser.GameObjects.Rectangle;
  private xpBarBg: Phaser.GameObjects.Rectangle;
  private xpBar: Phaser.GameObjects.Rectangle;
  private hpText: Phaser.GameObjects.Text;
  private levelText: Phaser.GameObjects.Text;
  private scoreText: Phaser.GameObjects.Text;
  private timerText: Phaser.GameObjects.Text;
  private xpLabel: Phaser.GameObjects.Text;
  private portraitBg: Phaser.GameObjects.Arc;
  private portraitSymbol: Phaser.GameObjects.Text;
  private charNameText: Phaser.GameObjects.Text;

  private readonly BAR_W = 180;
  private readonly BAR_H = 14;
  private readonly XP_W = 300;
  private readonly PAD = 12;
  private readonly PORTRAIT_R = 18;

  constructor(scene: Phaser.Scene, stats: PlayerStats) {
    this.scene = scene;
    const cam = scene.cameras.main;
    const W = cam.width;
    const charDef = CHARACTERS[stats.characterKey] ?? CHARACTERS['warrior'];

    // ——— Character portrait (top-left circle) ———
    const px = this.PAD + this.PORTRAIT_R;
    const py = this.PAD + this.PORTRAIT_R;
    this.portraitBg = scene.add
      .circle(px, py, this.PORTRAIT_R, charDef.color)
      .setScrollFactor(0)
      .setDepth(100);
    this.portraitSymbol = scene.add
      .text(px, py, charDef.symbol, {
        fontSize: '16px', color: '#ffffff', fontFamily: 'monospace', fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(101);
    this.charNameText = scene.add
      .text(px, py + this.PORTRAIT_R + 4, charDef.name.toUpperCase(), {
        fontSize: '8px', color: charDef.accentColor, fontFamily: 'monospace',
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(101);

    // ——— HP bar (to the right of portrait) ———
    const barX = this.PAD + this.PORTRAIT_R * 2 + 8;
    const barY = this.PAD;
    this.hpBarBg = scene.add
      .rectangle(barX, barY, this.BAR_W, this.BAR_H, 0x440000)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(100);
    this.hpBar = scene.add
      .rectangle(barX, barY, this.BAR_W, this.BAR_H, 0xff4444)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(101);
    this.hpText = scene.add
      .text(barX + this.BAR_W / 2, barY + this.BAR_H / 2, '', {
        fontSize: '10px', color: '#ffffff', fontFamily: 'monospace',
      })
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(102);

    // ——— XP bar (bottom of screen) ———
    const xpY = cam.height - 10;
    this.xpBarBg = scene.add
      .rectangle(W / 2 - this.XP_W / 2, xpY, this.XP_W, 8, 0x222222)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(100);
    this.xpBar = scene.add
      .rectangle(W / 2 - this.XP_W / 2, xpY, 0, 8, 0x44ddff)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(101);
    this.xpLabel = scene.add
      .text(W / 2, xpY - 4, '', { fontSize: '10px', color: '#aaddff', fontFamily: 'monospace' })
      .setOrigin(0.5, 1)
      .setScrollFactor(0)
      .setDepth(102);

    // ——— Top right stats ———
    this.levelText = scene.add
      .text(W - this.PAD, this.PAD, 'LV 1', {
        fontSize: '16px', color: '#ffffff', fontFamily: 'monospace', fontStyle: 'bold',
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(100);
    this.scoreText = scene.add
      .text(W - this.PAD, this.PAD + 24, 'Score: 0', {
        fontSize: '12px', color: '#ffdd88', fontFamily: 'monospace',
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(100);
    this.timerText = scene.add
      .text(W - this.PAD, this.PAD + 42, '0:00', {
        fontSize: '12px', color: '#aaaaaa', fontFamily: 'monospace',
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(100);
  }

  update(stats: PlayerStats, level: number, score: number, elapsed: number, xp: number, xpToNext: number) {
    const hpPct = Math.max(0, stats.hp / stats.maxHp);
    this.hpBar.width = this.BAR_W * hpPct;
    this.hpText.setText(`${Math.ceil(stats.hp)} / ${stats.maxHp}`);

    const xpPct = Math.min(1, xp / xpToNext);
    this.xpBar.width = this.XP_W * xpPct;
    this.xpLabel.setText(`XP ${xp} / ${xpToNext}`);

    this.levelText.setText(`LV ${level}`);
    this.scoreText.setText(`Score: ${score}`);
    const mins = Math.floor(elapsed / 60);
    const secs = Math.floor(elapsed % 60).toString().padStart(2, '0');
    this.timerText.setText(`${mins}:${secs}`);
  }

  destroy() {
    this.portraitBg.destroy();
    this.portraitSymbol.destroy();
    this.charNameText.destroy();
    this.hpBarBg.destroy();
    this.hpBar.destroy();
    this.hpText.destroy();
    this.xpBarBg.destroy();
    this.xpBar.destroy();
    this.xpLabel.destroy();
    this.levelText.destroy();
    this.scoreText.destroy();
    this.timerText.destroy();
  }
}
