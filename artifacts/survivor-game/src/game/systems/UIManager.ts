import Phaser from 'phaser';
import type { PlayerStats } from '../types';
import { CHARACTERS } from '../data/characters';
import { SoundManager } from './SoundManager';
import type { UpgradeHistoryEntry } from './UpgradeSystem';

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

  private historyBg: Phaser.GameObjects.Rectangle;
  private historyTitle: Phaser.GameObjects.Text;
  private historyBody: Phaser.GameObjects.Text;

  private sfxBtn: Phaser.GameObjects.Text;
  private sfxBtnBg: Phaser.GameObjects.Rectangle;
  private musBtn: Phaser.GameObjects.Text;
  private musBtnBg: Phaser.GameObjects.Rectangle;
  private pauseBtn: Phaser.GameObjects.Text;
  private pauseBtnBg: Phaser.GameObjects.Rectangle;
  private _onMKey: (() => void) | null = null;
  private _onNKey: (() => void) | null = null;

  private readonly BAR_W = 180;
  private readonly BAR_H = 14;
  private readonly XP_W = 300;
  private readonly PAD = 12;
  private readonly PORTRAIT_R = 18;

  constructor(scene: Phaser.Scene, stats: PlayerStats, onPause?: () => void) {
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

    // ——— SFX + Music toggles (top-right, below timer) ———
    const btnW = 56;
    const btnH = 18;
    const btnX = W - this.PAD - btnW / 2;
    const sfxY = this.PAD + 68;
    const musY = sfxY + btnH + 6;

    // SFX toggle — independent channel, key [N]
    this.sfxBtnBg = scene.add
      .rectangle(btnX, sfxY, btnW, btnH, 0x1a1a30)
      .setStrokeStyle(1, 0x4444aa)
      .setInteractive({ useHandCursor: true })
      .setScrollFactor(0)
      .setDepth(100);
    this.sfxBtn = scene.add
      .text(btnX, sfxY, '🔊 SFX [N]', {
        fontSize: '9px', color: '#8888ff', fontFamily: 'monospace',
      })
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(101);

    this.sfxBtnBg.on('pointerdown', () => this._toggleSfx());
    this.sfxBtnBg.on('pointerover', () => this.sfxBtnBg.setFillStyle(0x2a2a50));
    this.sfxBtnBg.on('pointerout',  () => this.sfxBtnBg.setFillStyle(0x1a1a30));

    // Music toggle — independent channel, key [M]
    this.musBtnBg = scene.add
      .rectangle(btnX, musY, btnW, btnH, 0x1a1a30)
      .setStrokeStyle(1, 0x4444aa)
      .setInteractive({ useHandCursor: true })
      .setScrollFactor(0)
      .setDepth(100);
    this.musBtn = scene.add
      .text(btnX, musY, '🎵 MUS [M]', {
        fontSize: '9px', color: '#8888ff', fontFamily: 'monospace',
      })
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(101);

    this.musBtnBg.on('pointerdown', () => this._toggleMusic());
    this.musBtnBg.on('pointerover', () => this.musBtnBg.setFillStyle(0x2a2a50));
    this.musBtnBg.on('pointerout',  () => this.musBtnBg.setFillStyle(0x1a1a30));

    // Pause button
    const pauseY = musY + btnH + 8;
    this.pauseBtnBg = scene.add
      .rectangle(btnX, pauseY, btnW, btnH, 0x1a1a30)
      .setStrokeStyle(1, 0x5555aa)
      .setInteractive({ useHandCursor: true })
      .setScrollFactor(0)
      .setDepth(100);
    this.pauseBtn = scene.add
      .text(btnX, pauseY, '⏸ [ESC]', {
        fontSize: '10px', color: '#aaaacc', fontFamily: 'monospace',
      })
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(101);

    if (onPause) {
      this.pauseBtnBg.on('pointerdown', onPause);
    }
    this.pauseBtnBg.on('pointerover', () => this.pauseBtnBg.setFillStyle(0x2a2a50));
    this.pauseBtnBg.on('pointerout',  () => this.pauseBtnBg.setFillStyle(0x1a1a30));

    // N key → toggle SFX, M key → toggle music
    this._onNKey = () => this._toggleSfx();
    this._onMKey = () => this._toggleMusic();
    scene.input.keyboard?.on('keydown-N', this._onNKey);
    scene.input.keyboard?.on('keydown-M', this._onMKey);

    this._refreshAudioBtns();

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

    // ——— Upgrade history panel (bottom-right, above XP bar) ———
    const HIST_W = 154;
    const HIST_PAD = 6;
    const HIST_TITLE_H = 16;
    const HIST_MAX_LINES = 12;
    const HIST_LINE_H = 13;
    const HIST_BODY_H = HIST_MAX_LINES * HIST_LINE_H;
    const HIST_H = HIST_TITLE_H + HIST_BODY_H + HIST_PAD * 2;

    const histRight = W - this.PAD;
    const histBottom = H - 10 - 8 - 6;
    const histTop = histBottom - HIST_H;
    const histCx = histRight - HIST_W / 2;
    const histCy = histTop + HIST_H / 2;

    this.historyBg = scene.add
      .rectangle(histCx, histCy, HIST_W, HIST_H, 0x0a0a18, 0.82)
      .setStrokeStyle(1, 0x2a2a55)
      .setScrollFactor(0)
      .setDepth(100)
      .setVisible(false);

    this.historyTitle = scene.add
      .text(histRight - HIST_W / 2 + HIST_PAD, histTop + HIST_PAD, 'BUILD', {
        fontSize: '9px',
        color: '#5555aa',
        fontFamily: 'monospace',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(101)
      .setVisible(false);

    this.historyBody = scene.add
      .text(histRight - HIST_W / 2 + HIST_PAD, histTop + HIST_PAD + HIST_TITLE_H, '', {
        fontSize: '10px',
        color: '#aaaacc',
        fontFamily: 'monospace',
        lineSpacing: 3,
      })
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(101)
      .setVisible(false);
  }

  /** Refresh the compact build history panel in the HUD */
  updateHistory(entries: UpgradeHistoryEntry[]) {
    if (entries.length === 0) {
      this.historyBg.setVisible(false);
      this.historyTitle.setVisible(false);
      this.historyBody.setVisible(false);
      return;
    }
    const MAX_HUD_LINES = 10;
    const visible = entries.slice(0, MAX_HUD_LINES);
    const overflow = entries.length - MAX_HUD_LINES;
    const lines = visible.map(e => e.count > 1 ? `${e.label} ×${e.count}` : e.label);
    if (overflow > 0) {
      lines.push(`+${overflow} more…`);
    }
    this.historyBody.setText(lines.join('\n'));
    this.historyBg.setVisible(true);
    this.historyTitle.setVisible(true);
    this.historyBody.setVisible(true);
  }

  private _toggleSfx() {
    SoundManager.instance.muted = !SoundManager.instance.muted;
    this._refreshAudioBtns();
  }

  private _toggleMusic() {
    SoundManager.instance.musicMuted = !SoundManager.instance.musicMuted;
    this._refreshAudioBtns();
  }

  private _refreshAudioBtns() {
    const sfxMuted = SoundManager.instance.muted;
    this.sfxBtn.setText(sfxMuted ? '🔇 SFX [N]' : '🔊 SFX [N]');
    this.sfxBtn.setStyle({ color: sfxMuted ? '#555577' : '#8888ff' });
    this.sfxBtnBg.setStrokeStyle(1, sfxMuted ? 0x333355 : 0x4444aa);

    const musMuted = SoundManager.instance.musicMuted;
    this.musBtn.setText(musMuted ? '🔇 MUS [M]' : '🎵 MUS [M]');
    this.musBtn.setStyle({ color: musMuted ? '#555577' : '#8888ff' });
    this.musBtnBg.setStrokeStyle(1, musMuted ? 0x333355 : 0x4444aa);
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
    // Remove keyboard listeners before destroying so repeated runs
    // don't accumulate stale handlers on the scene's keyboard plugin.
    if (this._onMKey) {
      this.scene.input.keyboard?.off('keydown-M', this._onMKey);
      this._onMKey = null;
    }
    if (this._onNKey) {
      this.scene.input.keyboard?.off('keydown-N', this._onNKey);
      this._onNKey = null;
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
    this.sfxBtnBg.destroy();
    this.sfxBtn.destroy();
    this.musBtnBg.destroy();
    this.musBtn.destroy();
    this.pauseBtnBg.destroy();
    this.pauseBtn.destroy();

    this.weaponSlotBorders.forEach(o => o.destroy());
    this.weaponSlotBgs.forEach(o => o.destroy());
    this.weaponSymbols.forEach(o => o.destroy());
    this.weaponLabels.forEach(o => o.destroy());
    this.weaponUpgradeBadges.forEach(o => o.destroy());

    this.historyBg.destroy();
    this.historyTitle.destroy();
    this.historyBody.destroy();
  }
}
