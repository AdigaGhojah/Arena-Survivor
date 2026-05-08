import Phaser from 'phaser';

interface GameOverData {
  score: number;
  elapsed: number;
  level: number;
}

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  create(data: GameOverData) {
    const W = this.scale.width;
    const H = this.scale.height;
    const { score, elapsed, level } = data;

    this.cameras.main.setBackgroundColor(0x08080f);

    const mins = Math.floor(elapsed / 60);
    const secs = Math.floor(elapsed % 60).toString().padStart(2, '0');

    // Title
    this.add
      .text(W / 2, H * 0.2, 'GAME OVER', {
        fontSize: '48px', color: '#ff4444', fontFamily: 'monospace', fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // Stats panel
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

    // Restart button
    const btnY = H * 0.72;
    const btnBg = this.add
      .rectangle(W / 2, btnY, 200, 50, 0x4422aa)
      .setInteractive({ useHandCursor: true });
    const btnText = this.add
      .text(W / 2, btnY, 'PLAY AGAIN', {
        fontSize: '18px', color: '#ffffff', fontFamily: 'monospace', fontStyle: 'bold',
      })
      .setOrigin(0.5);

    btnBg.on('pointerover', () => { btnBg.setFillStyle(0x6633cc); });
    btnBg.on('pointerout',  () => { btnBg.setFillStyle(0x4422aa); });
    btnBg.on('pointerdown', () => { this.restartGame(); });

    // Also allow Enter / Space to restart
    this.input.keyboard?.once('keydown-ENTER', () => this.restartGame());
    this.input.keyboard?.once('keydown-SPACE', () => this.restartGame());

    // Subtle hint
    this.add
      .text(W / 2, btnY + 40, 'or press ENTER / SPACE', {
        fontSize: '11px', color: '#555577', fontFamily: 'monospace',
      })
      .setOrigin(0.5);

    // Animate score counting effect (just a subtle pulse on score text)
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
