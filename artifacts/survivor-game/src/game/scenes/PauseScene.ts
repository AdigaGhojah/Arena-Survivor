import Phaser from 'phaser';
import { SoundManager } from '../systems/SoundManager';
import type { UpgradeHistoryEntry } from '../systems/UpgradeSystem';

export const PAUSE_EVENTS = {
  RESUME: 'pause_resume',
};

export class PauseScene extends Phaser.Scene {
  private escKey: Phaser.Input.Keyboard.Key | null = null;
  private _onEsc: (() => void) | null = null;
  private _onNKey: (() => void) | null = null;
  private _onMKey: (() => void) | null = null;

  constructor() {
    super({ key: 'PauseScene' });
  }

  create(data: { gameScene: Phaser.Scene; upgradeHistory?: UpgradeHistoryEntry[] }) {
    const { gameScene, upgradeHistory = [] } = data;
    const W = this.scale.width;
    const H = this.scale.height;

    // Semi-transparent backdrop
    const backdrop = this.add
      .rectangle(W / 2, H / 2, W, H, 0x000000, 0.78)
      .setDepth(0)
      .setInteractive();

    // Panel layout — taller panel to accommodate upgrade list
    const panelW = 340;
    const panelH = 420;
    const panelX = W / 2;
    const panelY = H / 2;
    const panelTop = panelY - panelH / 2;

    this.add
      .rectangle(panelX, panelY, panelW, panelH, 0x0d0d1a)
      .setStrokeStyle(2, 0x4444aa)
      .setDepth(1);

    // ── Title ────────────────────────────────────────────────────────────────
    this.add
      .text(panelX, panelTop + 28, 'PAUSED', {
        fontSize: '26px',
        color: '#ffffff',
        fontFamily: 'monospace',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(2);

    this.add
      .rectangle(panelX, panelTop + 54, panelW - 32, 1, 0x333366)
      .setDepth(2);

    // ── Upgrades section ─────────────────────────────────────────────────────
    this.add
      .text(panelX - (panelW / 2 - 16), panelTop + 66, 'UPGRADES TAKEN', {
        fontSize: '9px',
        color: '#5555aa',
        fontFamily: 'monospace',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0)
      .setDepth(2);

    const maxVisible = 8;
    const upgradesToShow = upgradeHistory.slice(0, maxVisible);
    const hasMore = upgradeHistory.length > maxVisible;

    if (upgradesToShow.length === 0) {
      this.add
        .text(panelX, panelTop + 92, 'No upgrades yet.', {
          fontSize: '11px',
          color: '#444466',
          fontFamily: 'monospace',
          fontStyle: 'italic',
        })
        .setOrigin(0.5, 0)
        .setDepth(2);
    } else {
      const colW = (panelW - 32) / 2;
      const col0X = panelX - (panelW / 2 - 16);
      const col1X = col0X + colW;
      const rowH = 16;
      const startY = panelTop + 84;

      upgradesToShow.forEach((entry, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const tx = col === 0 ? col0X : col1X;
        const ty = startY + row * rowH;
        const label = entry.count > 1 ? `${entry.label} ×${entry.count}` : entry.label;
        this.add
          .text(tx, ty, label, {
            fontSize: '10px',
            color: '#aaaadd',
            fontFamily: 'monospace',
          })
          .setOrigin(0, 0)
          .setDepth(2);
      });

      if (hasMore) {
        const extraRows = Math.ceil(maxVisible / 2);
        this.add
          .text(panelX, startY + extraRows * rowH, `+${upgradeHistory.length - maxVisible} more…`, {
            fontSize: '9px',
            color: '#555577',
            fontFamily: 'monospace',
            fontStyle: 'italic',
          })
          .setOrigin(0.5, 0)
          .setDepth(2);
      }
    }

    // Divider above audio
    const audioDivY = panelTop + 158;
    this.add
      .rectangle(panelX, audioDivY, panelW - 32, 1, 0x222244)
      .setDepth(2);

    // ── Audio section label ──────────────────────────────────────────────────
    this.add
      .text(panelX, audioDivY + 14, 'AUDIO', {
        fontSize: '11px',
        color: '#666688',
        fontFamily: 'monospace',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(2);

    // ── SFX toggle ───────────────────────────────────────────────────────────
    const sfxBtn = this._makeToggleBtn(
      panelX,
      audioDivY + 44,
      () => SoundManager.instance.muted,
      () => {
        SoundManager.instance.muted = !SoundManager.instance.muted;
      },
      (muted) => (muted ? '🔇  Sound Effects: OFF' : '🔊  Sound Effects: ON'),
      260,
      30
    );

    // ── Music toggle ─────────────────────────────────────────────────────────
    const musBtn = this._makeToggleBtn(
      panelX,
      audioDivY + 82,
      () => SoundManager.instance.musicMuted,
      () => {
        SoundManager.instance.musicMuted = !SoundManager.instance.musicMuted;
      },
      (muted) => (muted ? '🔇  Music: OFF' : '🎵  Music: ON'),
      260,
      30
    );

    // Keyboard hints
    this.add
      .text(panelX, audioDivY + 112, 'N = toggle SFX   M = toggle music', {
        fontSize: '10px',
        color: '#444466',
        fontFamily: 'monospace',
      })
      .setOrigin(0.5)
      .setDepth(2);

    // ── Resume button ────────────────────────────────────────────────────────
    const resumeY = panelTop + panelH - 36;

    const resumeBg = this.add
      .rectangle(panelX, resumeY, 200, 38, 0x22224a)
      .setStrokeStyle(2, 0x6666cc)
      .setDepth(2)
      .setInteractive({ useHandCursor: true });

    const resumeText = this.add
      .text(panelX, resumeY, 'RESUME  [ESC]', {
        fontSize: '14px',
        color: '#aaaaff',
        fontFamily: 'monospace',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(3);

    resumeBg.on('pointerover', () => {
      resumeBg.setFillStyle(0x33336a);
      resumeText.setColor('#ffffff');
    });
    resumeBg.on('pointerout', () => {
      resumeBg.setFillStyle(0x22224a);
      resumeText.setColor('#aaaaff');
    });

    const doResume = () => {
      gameScene.events.emit(PAUSE_EVENTS.RESUME);
      this.scene.stop();
    };

    resumeBg.on('pointerdown', doResume);

    // ESC to resume
    this.escKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ESC) ?? null;
    this._onEsc = doResume;
    this.escKey?.once('down', doResume);

    // N/M hotkeys work in the pause overlay too — tracked for explicit cleanup
    this._onNKey = () => {
      SoundManager.instance.muted = !SoundManager.instance.muted;
      sfxBtn.refresh();
    };
    this._onMKey = () => {
      SoundManager.instance.musicMuted = !SoundManager.instance.musicMuted;
      musBtn.refresh();
    };
    this.input.keyboard?.on('keydown-N', this._onNKey);
    this.input.keyboard?.on('keydown-M', this._onMKey);

    // Suppress backdrop
    backdrop.on('pointerdown', () => {});
  }

  /**
   * Creates a stateful toggle button and returns a refresh handle.
   */
  private _makeToggleBtn(
    x: number,
    y: number,
    getState: () => boolean,
    toggle: () => void,
    label: (state: boolean) => string,
    w: number,
    h: number
  ): { refresh: () => void } {
    const bg = this.add
      .rectangle(x, y, w, h, 0x16162a)
      .setStrokeStyle(1, 0x4444aa)
      .setDepth(2)
      .setInteractive({ useHandCursor: true });

    const txt = this.add
      .text(x, y, label(getState()), {
        fontSize: '12px',
        color: '#8888ff',
        fontFamily: 'monospace',
      })
      .setOrigin(0.5)
      .setDepth(3);

    const refresh = () => {
      const muted = getState();
      txt.setText(label(muted));
      txt.setStyle({ color: muted ? '#555577' : '#8888ff' });
      bg.setStrokeStyle(1, muted ? 0x333355 : 0x4444aa);
    };

    bg.on('pointerover', () => bg.setFillStyle(0x24244a));
    bg.on('pointerout', () => bg.setFillStyle(0x16162a));
    bg.on('pointerdown', () => {
      toggle();
      refresh();
    });

    return { refresh };
  }

  shutdown() {
    if (this._onNKey) {
      this.input.keyboard?.off('keydown-N', this._onNKey);
      this._onNKey = null;
    }
    if (this._onMKey) {
      this.input.keyboard?.off('keydown-M', this._onMKey);
      this._onMKey = null;
    }
    this.escKey = null;
    this._onEsc = null;
  }
}
