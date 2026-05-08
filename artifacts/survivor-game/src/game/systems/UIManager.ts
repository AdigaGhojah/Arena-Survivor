import Phaser from 'phaser';
import type { PlayerStats } from '../types';
import { CHARACTERS } from '../data/characters';
import { SoundManager } from './SoundManager';

const WEAPONS = [
  { key: 'magicBolt',     label: 'BOLT',   symbol: '★', color: 0x4488ff, isActive: (_s: PlayerStats) => true },
  { key: 'orbitingBlade', label: 'BLADE',  symbol: '◈', color: 0xffaa22, isActive: (s: PlayerStats) => s.orbitingBlades > 0 },
  { key: 'areaPulse',     label: 'PULSE',  symbol: '◎', color: 0xff44aa, isActive: (s: PlayerStats) => s.areaPulse },
  { key: 'bouncingBolt',  label: 'CHAIN',  symbol: '↯', color: 0x44ffaa, isActive: (s: PlayerStats) => s.bouncingBolt },
] as const;

const WEAPON_UPGRADE_IDS: Record<string, string[]> = {
  magicBolt:     ['damage', 'attackSpeed', 'extraProjectile', 'piercing', 'projectileSize'],
  orbitingBlade: ['sharpenedBlades', 'widerOrbit', 'swiftBlades'],
  areaPulse:     ['biggerPulse', 'fasterPulse', 'chainPulse'],
  bouncingBolt:  ['extraBounce', 'chainLightning', 'overcharge'],
};

const SLOT_SIZE = 40;
const SLOT_GAP = 6;
const LOCKED_BG   = 0x222228;
const LOCKED_TEXT = '#555566';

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

  private weaponSlotBgs: Phaser.GameObjects.Rectangle[] = [];
  private weaponSlotBorders: Phaser.GameObjects.Rectangle[] = [];
  private weaponSymbols: Phaser.GameObjects.Text[] = [];
  private weaponLabels: Phaser.GameObjects.Text[] = [];
  private weaponUpgradeBadges: Phaser.GameObjects.Text[] = [];

  private musicBtn: Phaser.GameObjects.Text;
  private musicBtnBg: Phaser.GameObjects.Rectangle;
  private _onMKey: (() => void) | null = null;

  private readonly BAR_W = 180;
  private readonly BAR_H = 14;
  private readonly XP_W = 300;
  private readonly PAD = 12;
  private readonly PORTRAIT_R = 18;

  constructor(scene: Phaser.Scene, stats: PlayerStats) {
    this.scene = scene;
    const cam = scene.cameras.main;
    const W = cam.width;
    const H = cam.height;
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
    const xpY = H - 10;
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

    // ——— Mute toggle (top-right, below timer) ———
    const btnW = 52;
    const btnH = 20;
    const btnX = W - this.PAD - btnW / 2;
    const btnY = this.PAD + 68;
    this.musicBtnBg = scene.add
      .rectangle(btnX, btnY, btnW, btnH, 0x1a1a30)
      .setStrokeStyle(1, 0x4444aa)
      .setInteractive({ useHandCursor: true })
      .setScrollFactor(0)
      .setDepth(100);
    this.musicBtn = scene.add
      .text(btnX, btnY, '🔊 ON', {
        fontSize: '10px', color: '#8888ff', fontFamily: 'monospace',
      })
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(101);

    this.musicBtnBg.on('pointerdown', () => this._toggleMute());
    this.musicBtnBg.on('pointerover', () => this.musicBtnBg.setFillStyle(0x2a2a50));
    this.musicBtnBg.on('pointerout',  () => this.musicBtnBg.setFillStyle(0x1a1a30));

    // M key shortcut — stored so we can remove it in destroy()
    this._onMKey = () => this._toggleMute();
    scene.input.keyboard?.on('keydown-M', this._onMKey);

    this._refreshMuteBtn();

    // ——— Weapon bar (bottom-left, above XP bar) ———
    const slotBaseX = this.PAD;
    const slotBaseY = H - 10 - SLOT_SIZE - 18;

    WEAPONS.forEach((wDef, i) => {
      const sx = slotBaseX + i * (SLOT_SIZE + SLOT_GAP);
      const sy = slotBaseY;

      const active = wDef.isActive(stats);

      const border = scene.add
        .rectangle(sx - 1, sy - 1, SLOT_SIZE + 2, SLOT_SIZE + 2, active ? wDef.color : 0x333340)
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setDepth(100);

      const bg = scene.add
        .rectangle(sx, sy, SLOT_SIZE, SLOT_SIZE, active ? 0x111122 : LOCKED_BG)
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setDepth(101);

      const sym = scene.add
        .text(sx + SLOT_SIZE / 2, sy + SLOT_SIZE / 2 - 4, wDef.symbol, {
          fontSize: '16px',
          color: active ? '#ffffff' : LOCKED_TEXT,
          fontFamily: 'monospace',
          fontStyle: active ? 'bold' : 'normal',
        })
        .setOrigin(0.5, 0.5)
        .setScrollFactor(0)
        .setDepth(102);

      const lbl = scene.add
        .text(sx + SLOT_SIZE / 2, sy + SLOT_SIZE - 6, wDef.label, {
          fontSize: '7px',
          color: active ? '#aaaacc' : LOCKED_TEXT,
          fontFamily: 'monospace',
        })
        .setOrigin(0.5, 1)
        .setScrollFactor(0)
        .setDepth(102);

      const badge = scene.add
        .text(sx + SLOT_SIZE - 2, sy + 2, '', {
          fontSize: '8px',
          color: '#ffdd44',
          fontFamily: 'monospace',
          fontStyle: 'bold',
        })
        .setOrigin(1, 0)
        .setScrollFactor(0)
        .setDepth(103)
        .setVisible(false);

      this.weaponSlotBorders.push(border);
      this.weaponSlotBgs.push(bg);
      this.weaponSymbols.push(sym);
      this.weaponLabels.push(lbl);
      this.weaponUpgradeBadges.push(badge);
    });

  }

  private _toggleMute() {
    SoundManager.instance.muted = !SoundManager.instance.muted;
    this._refreshMuteBtn();
  }

  private _refreshMuteBtn() {
    const muted = SoundManager.instance.muted;
    this.musicBtn.setText(muted ? '🔇 OFF' : '🔊 ON');
    this.musicBtn.setStyle({ color: muted ? '#555577' : '#8888ff' });
    this.musicBtnBg.setStrokeStyle(1, muted ? 0x333355 : 0x4444aa);
  }

  update(stats: PlayerStats, level: number, score: number, elapsed: number, xp: number, xpToNext: number, getUpgradeCount?: (id: string) => number) {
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

    // Update weapon slot visuals
    WEAPONS.forEach((wDef, i) => {
      const active = wDef.isActive(stats);
      const borderColor = active ? wDef.color : 0x333340;
      const bgColor     = active ? 0x111122 : LOCKED_BG;
      const symColor    = active ? '#ffffff' : LOCKED_TEXT;
      const lblColor    = active ? '#aaaacc' : LOCKED_TEXT;

      this.weaponSlotBorders[i].setFillStyle(borderColor);
      this.weaponSlotBgs[i].setFillStyle(bgColor);
      this.weaponSymbols[i].setStyle({ color: symColor, fontStyle: active ? 'bold' : 'normal' });
      this.weaponLabels[i].setStyle({ color: lblColor });

      // Update upgrade count badge
      const badge = this.weaponUpgradeBadges[i];
      if (active && getUpgradeCount) {
        const upgradeIds = WEAPON_UPGRADE_IDS[wDef.key] ?? [];
        const total = upgradeIds.reduce((sum, id) => sum + getUpgradeCount(id), 0);
        if (total > 0) {
          badge.setText(`+${total}`).setVisible(true);
        } else {
          badge.setVisible(false);
        }
      } else {
        badge.setVisible(false);
      }
    });
  }

  destroy() {
    // Remove the keyboard listener before destroying so repeated runs
    // don't accumulate stale handlers on the scene's keyboard plugin.
    if (this._onMKey) {
      this.scene.input.keyboard?.off('keydown-M', this._onMKey);
      this._onMKey = null;
    }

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
    this.musicBtnBg.destroy();
    this.musicBtn.destroy();

    this.weaponSlotBorders.forEach(o => o.destroy());
    this.weaponSlotBgs.forEach(o => o.destroy());
    this.weaponSymbols.forEach(o => o.destroy());
    this.weaponLabels.forEach(o => o.destroy());
    this.weaponUpgradeBadges.forEach(o => o.destroy());
  }
}
