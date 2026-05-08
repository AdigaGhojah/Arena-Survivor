import Phaser from 'phaser';
import { SoundManager } from '../systems/SoundManager';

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

  create(data: { gameScene: Phaser.Scene }) {
    const { gameScene } = data;
    const W = this.scale.width;
    const H = this.scale.height;

    // Semi-transparent backdrop
    const backdrop = this.add
      .rectangle(W / 2, H / 2, W, H, 0x000000, 0.78)
      .setDepth(0)
      .setInteractive();

    // Panel background
    const panelW = 320;
    const panelH = 320;
    const panelX = W / 2;
    const panelY = H / 2;

    this.add
      .rectangle(panelX, panelY, panelW, panelH, 0x0d0d1a)
      .setStrokeStyle(2, 0x4444aa)
      .setDepth(1);

    // Title
    this.add
      .text(panelX, panelY - panelH / 2 + 32, 'PAUSED', {
        fontSize: '28px',
        color: '#ffffff',
        fontFamily: 'monospace',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(2);

    // Divider
    this.add
      .rectangle(panelX, panelY - panelH / 2 + 58, panelW - 32, 1, 0x333366)
      .setDepth(2);

    // ── Audio section label ──────────────────────────────────────────────────
    this.add
      .text(panelX, panelY - 72, 'AUDIO', {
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
      panelY - 44,
      () => SoundManager.instance.muted,
      () => {
        SoundManager.instance.muted = !SoundManager.instance.muted;
      },
      (muted) => (muted ? '🔇  Sound Effects: OFF' : '🔊  Sound Effects: ON'),
      240,
      32
    );

    // ── Music toggle ─────────────────────────────────────────────────────────
    const musBtn = this._makeToggleBtn(
      panelX,
      panelY,
      () => SoundManager.instance.musicMuted,
      () => {
        SoundManager.instance.musicMuted = !SoundManager.instance.musicMuted;
      },
      (muted) => (muted ? '🔇  Music: OFF' : '🎵  Music: ON'),
      240,
      32
    );

    // Keyboard hints
    this.add
      .text(panelX, panelY + 52, 'N = toggle SFX   M = toggle music', {
        fontSize: '10px',
        color: '#444466',
        fontFamily: 'monospace',
      })
      .setOrigin(0.5)
      .setDepth(2);

    // ── Resume button ────────────────────────────────────────────────────────
    const resumeBtnH = 40;
    const resumeY = panelY + panelH / 2 - 36;

    const resumeBg = this.add
      .rectangle(panelX, resumeY, 200, resumeBtnH, 0x22224a)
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
