import Phaser from 'phaser';
import { CHARACTERS } from '../data/characters';
import { checkAndGrantUnlocks } from '../data/unlocks';
import { saveRunResult } from '../data/highscores';
import type { CharacterKey } from '../types';

interface GameOverData {
  score: number;
  elapsed: number;
  level: number;
  characterKey?: CharacterKey;
}

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  create(data: GameOverData) {
    const W = this.scale.width;
    const H = this.scale.height;
    const { score, elapsed, level, characterKey } = data;

    this.cameras.main.setBackgroundColor(0x08080f);

    const newlyUnlocked = checkAndGrantUnlocks(elapsed, level);

    const { newBestScore, newBestTime } = characterKey
      ? saveRunResult(characterKey, score, elapsed)
      : { newBestScore: false, newBestTime: false };
    const isNewBest = newBestScore || newBestTime;

    const mins = Math.floor(elapsed / 60);
    const secs = Math.floor(elapsed % 60).toString().padStart(2, '0');

    this.add
      .text(W / 2, H * 0.2, 'GAME OVER', {
        fontSize: '48px', color: '#ff4444', fontFamily: 'monospace', fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const panelW = 320;
    const panelH = 180;
    const panelY = H * 0.47;
    this.add.rectangle(W / 2, panelY, panelW, panelH, 0x1a1a2e).setOrigin(0.5);
    this.add.rectangle(W / 2, panelY, panelW, panelH).setStrokeStyle(2, 0x6644cc).setOrigin(0.5);

    const stats = [
      { label: 'Score',    value: `${score}` },
      { label: 'Survived', value: `${mins}:${secs}` },
      { label: 'Level',    value: `${level}` },
    ];
    stats.forEach((s, i) => {
      const y = panelY - 50 + i * 46;
      this.add.text(W / 2 - 100, y, s.label, {
        fontSize: '16px', color: '#aaaaaa', fontFamily: 'monospace',
      }).setOrigin(0, 0.5);
      this.add.text(W / 2 + 100, y, s.value, {
        fontSize: '18px', color: '#ffffff', fontFamily: 'monospace', fontStyle: 'bold',
      }).setOrigin(1, 0.5);
    });

    if (isNewBest) {
      this.buildNewBestBadge(W, panelY);
    }

    if (newlyUnlocked.length > 0) {
      this.buildUnlockBanner(W, H, newlyUnlocked);
    } else {
      this.buildRestartButton(W, H * 0.72);
      this.buildScoreDisplay(W, H, score);
    }
  }

  private buildNewBestBadge(W: number, panelY: number) {
    const badge = this.add.text(W / 2 + 172, panelY - 74, '★ NEW BEST!', {
      fontSize: '11px', color: '#ffdd44', fontFamily: 'monospace', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(10);

    this.tweens.add({
      targets: badge,
      alpha: { from: 0.5, to: 1 },
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private buildUnlockBanner(W: number, H: number, keys: CharacterKey[]) {
    const bannerY = H * 0.70;
    const bannerW = 340;
    const bannerH = keys.length > 1 ? 110 + (keys.length - 1) * 36 : 110;

    const bannerBg = this.add.rectangle(W / 2, bannerY, bannerW, bannerH, 0x0a1a0a).setOrigin(0.5).setDepth(10);
    this.add.rectangle(W / 2, bannerY, bannerW, bannerH).setStrokeStyle(2, 0x44ee88).setOrigin(0.5).setDepth(11);

    this.tweens.add({
      targets: bannerBg,
      alpha: { from: 0.7, to: 1 },
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add.text(W / 2, bannerY - bannerH / 2 + 18, '★  CHARACTER UNLOCKED  ★', {
      fontSize: '13px', color: '#44ee88', fontFamily: 'monospace', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(12);

    keys.forEach((key, idx) => {
      const def = CHARACTERS[key];
      const rowY = bannerY - bannerH / 2 + 52 + idx * 36;

      this.add.circle(W / 2 - 50, rowY, 14, def.color).setDepth(12);
      this.add.text(W / 2 - 50, rowY, def.symbol, {
        fontSize: '13px', color: '#ffffff', fontFamily: 'monospace', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(13);

      this.add.text(W / 2 - 28, rowY, def.name, {
        fontSize: '14px', color: def.accentColor, fontFamily: 'monospace', fontStyle: 'bold',
      }).setOrigin(0, 0.5).setDepth(12);
    });

    this.buildRestartButton(W, bannerY + bannerH / 2 + 36);
  }

  private buildRestartButton(W: number, btnY: number) {
    const btnBg = this.add
      .rectangle(W / 2, btnY, 200, 50, 0x4422aa)
      .setInteractive({ useHandCursor: true })
      .setDepth(5);
    this.add
      .text(W / 2, btnY, 'PLAY AGAIN', {
        fontSize: '18px', color: '#ffffff', fontFamily: 'monospace', fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(6);

    btnBg.on('pointerover', () => { btnBg.setFillStyle(0x6633cc); });
    btnBg.on('pointerout',  () => { btnBg.setFillStyle(0x4422aa); });
    btnBg.on('pointerdown', () => { this.restartGame(); });

    this.input.keyboard?.once('keydown-ENTER', () => this.restartGame());
    this.input.keyboard?.once('keydown-SPACE', () => this.restartGame());

    this.add
      .text(W / 2, btnY + 36, 'or press ENTER / SPACE', {
        fontSize: '11px', color: '#555577', fontFamily: 'monospace',
      })
      .setOrigin(0.5)
      .setDepth(5);
  }

  private buildScoreDisplay(W: number, H: number, score: number) {
    const scoreDisplay = this.add
      .text(W / 2, H * 0.88, `Final Score: ${score}`, {
        fontSize: '14px', color: '#ffdd44', fontFamily: 'monospace',
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: scoreDisplay,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private restartGame() {
    this.scene.start('StartScene');
  }
}
