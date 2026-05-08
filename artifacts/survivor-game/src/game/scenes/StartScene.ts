import Phaser from 'phaser';
import { CHARACTERS, CHARACTER_ORDER } from '../data/characters';
import { getUnlockedCharacters } from '../data/unlocks';
import { getPersonalBest } from '../data/highscores';
import type { CharacterKey } from '../types';
import type { CharacterDef } from '../data/characters';

export class StartScene extends Phaser.Scene {
  private selectedKey: CharacterKey = 'warrior';
  private cardBgs: Phaser.GameObjects.Rectangle[] = [];
  private cardBorders: Phaser.GameObjects.Rectangle[] = [];
  private descText!: Phaser.GameObjects.Text;
  private playBtn!: Phaser.GameObjects.Rectangle;
  private playBtnText!: Phaser.GameObjects.Text;
  private unlockedChars!: Set<CharacterKey>;

  constructor() {
    super({ key: 'StartScene' });
  }

  create() {
    const W = this.scale.width;
    const H = this.scale.height;

    this.cameras.main.setBackgroundColor(0x08080f);
    this.unlockedChars = getUnlockedCharacters();
    this.selectedKey = 'warrior';

    this.buildBackground(W, H);
    this.buildTitle(W, H);
    this.buildCharacterCards(W, H);
    this.buildPlayButton(W, H);
    this.buildFooter(W, H);

    this.selectCharacter('warrior');
  }

  private buildBackground(W: number, H: number) {
    const g = this.add.graphics().setDepth(0);
    g.lineStyle(1, 0x1a1a33, 0.5);
    const step = 60;
    for (let x = 0; x <= W; x += step) {
      g.moveTo(x, 0); g.lineTo(x, H);
    }
    for (let y = 0; y <= H; y += step) {
      g.moveTo(0, y); g.lineTo(W, y);
    }
    g.strokePath();

    for (let i = 0; i < 30; i++) {
      const sx = Phaser.Math.Between(0, W);
      const sy = Phaser.Math.Between(0, H);
      const sr = Phaser.Math.FloatBetween(1, 2.5);
      const sa = Phaser.Math.FloatBetween(0.2, 0.7);
      const star = this.add.circle(sx, sy, sr, 0xffffff).setAlpha(sa).setDepth(0);
      this.tweens.add({
        targets: star,
        alpha: { from: sa * 0.3, to: sa },
        duration: Phaser.Math.Between(1200, 2800),
        yoyo: true, repeat: -1,
        ease: 'Sine.easeInOut',
        delay: Phaser.Math.Between(0, 2000),
      });
    }
  }

  private buildTitle(W: number, H: number) {
    const titleY = H * 0.17;

    this.add.text(W / 2, titleY - 3, 'AUTO-SURVIVOR', {
      fontSize: '44px', color: '#3322aa', fontFamily: 'monospace', fontStyle: 'bold',
    }).setOrigin(0.5).setAlpha(0.4).setDepth(1);

    const title = this.add.text(W / 2, titleY, 'AUTO-SURVIVOR', {
      fontSize: '44px', color: '#ffffff', fontFamily: 'monospace', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(2);

    this.tweens.add({
      targets: title,
      scaleX: 1.02, scaleY: 1.02,
      duration: 2000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });

    this.add.text(W / 2, titleY + 42, 'R O G U E L I K E', {
      fontSize: '13px', color: '#6644cc', fontFamily: 'monospace', letterSpacing: 8,
    }).setOrigin(0.5).setDepth(2);

    this.add.text(W / 2, H * 0.30, 'SELECT YOUR CHARACTER', {
      fontSize: '15px', color: '#aaaacc', fontFamily: 'monospace', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(2);
  }

  private buildCharacterCards(W: number, H: number) {
    const cardW = Math.min(160, (W - 80) / 3 - 16);
    const cardH = 268;
    const spacing = cardW + 20;
    const totalW = spacing * 3 - 20;
    const startX = W / 2 - totalW / 2;
    const cardY = H * 0.50;

    CHARACTER_ORDER.forEach((key, i) => {
      const def = CHARACTERS[key];
      const cx = startX + i * spacing + cardW / 2;
      const isUnlocked = this.unlockedChars.has(key);

      const bg = this.add.rectangle(cx, cardY, cardW, cardH, 0x111122)
        .setOrigin(0.5).setDepth(3).setInteractive({ useHandCursor: isUnlocked });
      const border = this.add.rectangle(cx, cardY, cardW, cardH)
        .setStrokeStyle(2, 0x333355).setOrigin(0.5).setDepth(4);

      this.cardBgs.push(bg);
      this.cardBorders.push(border);

      const cardAlpha = isUnlocked ? 1 : 0.38;

      const portraitY = cardY - cardH / 2 + 56;
      const portrait = this.add.circle(cx, portraitY, 28, isUnlocked ? def.color : 0x444455)
        .setDepth(5).setAlpha(cardAlpha);
      this.add.text(cx, portraitY, isUnlocked ? def.symbol : '?', {
        fontSize: '22px', color: isUnlocked ? '#ffffff' : '#666677', fontFamily: 'monospace', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(6).setAlpha(cardAlpha);

      if (isUnlocked) {
        this.tweens.add({
          targets: portrait,
          scaleX: 1.06, scaleY: 1.06,
          duration: 1400 + i * 200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
          delay: i * 300,
        });
      }

      this.add.text(cx, cardY - cardH / 2 + 102, def.label, {
        fontSize: '14px', color: isUnlocked ? '#ffffff' : '#555566', fontFamily: 'monospace', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(5).setAlpha(cardAlpha);

      def.statSummary.forEach((s, si) => {
        const sy = cardY - cardH / 2 + 126 + si * 26;
        this.add.text(cx - cardW / 2 + 10, sy, s.label, {
          fontSize: '10px', color: isUnlocked ? '#aaaaaa' : '#444455', fontFamily: 'monospace',
        }).setOrigin(0, 0.5).setDepth(5).setAlpha(cardAlpha);
        this.add.text(cx + cardW / 2 - 10, sy, s.value.split(' ')[0], {
          fontSize: '10px', color: isUnlocked ? '#ffffff' : '#555566', fontFamily: 'monospace',
        }).setOrigin(1, 0.5).setDepth(5).setAlpha(cardAlpha);
      });

      const dividerY = cardY - cardH / 2 + 208;
      const divG = this.add.graphics().setDepth(5);
      divG.lineStyle(1, isUnlocked ? def.color : 0x333344, 0.3);
      divG.moveTo(cx - cardW / 2 + 10, dividerY);
      divG.lineTo(cx + cardW / 2 - 10, dividerY);
      divG.strokePath();

      const specialtyY = cardY - cardH / 2 + 222;
      if (isUnlocked) {
        this.add.text(cx, specialtyY, `✦ ${def.specialty}`, {
          fontSize: '10px', color: def.accentColor, fontFamily: 'monospace', fontStyle: 'bold',
        }).setOrigin(0.5, 0.5).setDepth(5);
      } else {
        const lockY = cardY - cardH / 2 + 204;
        this.add.text(cx, lockY, '🔒', {
          fontSize: '14px', fontFamily: 'monospace',
        }).setOrigin(0.5, 0.5).setDepth(5).setAlpha(0.6);

        if (def.unlockCondition) {
          this.add.text(cx, lockY + 22, def.unlockCondition.description, {
            fontSize: '9px', color: '#888899', fontFamily: 'monospace',
            align: 'center', wordWrap: { width: cardW - 12 },
          }).setOrigin(0.5, 0).setDepth(5).setAlpha(0.85);
        }
      }

      const bestDividerY = cardY - cardH / 2 + 232;
      const bestDivG = this.add.graphics().setDepth(5);
      bestDivG.lineStyle(1, isUnlocked ? def.color : 0x333344, 0.2);
      bestDivG.moveTo(cx - cardW / 2 + 10, bestDividerY);
      bestDivG.lineTo(cx + cardW / 2 - 10, bestDividerY);
      bestDivG.strokePath();

      const best = isUnlocked ? getPersonalBest(key) : null;
      const bestY = cardY - cardH / 2 + 248;
      if (best) {
        const bMins = Math.floor(best.bestElapsed / 60);
        const bSecs = Math.floor(best.bestElapsed % 60).toString().padStart(2, '0');
        this.add.text(cx, bestY, `Best  ${best.bestScore}pts  ${bMins}:${bSecs}`, {
          fontSize: '9px', color: def.accentColor, fontFamily: 'monospace',
          align: 'center',
        }).setOrigin(0.5).setDepth(5).setAlpha(0.85);
      } else if (isUnlocked) {
        this.add.text(cx, bestY, 'No run yet', {
          fontSize: '9px', color: '#444466', fontFamily: 'monospace',
          align: 'center',
        }).setOrigin(0.5).setDepth(5);
      }

      if (isUnlocked) {
        bg.on('pointerdown', () => this.selectCharacter(key));
        bg.on('pointerover', () => {
          if (this.selectedKey !== key) bg.setFillStyle(0x1a1a33);
        });
        bg.on('pointerout', () => {
          if (this.selectedKey !== key) bg.setFillStyle(0x111122);
        });
      }
    });

    const descY = H * 0.50 + cardH / 2 + 18;
    this.descText = this.add.text(W / 2, descY, '', {
      fontSize: '12px', color: '#aaaacc', fontFamily: 'monospace',
      align: 'center', wordWrap: { width: totalW },
    }).setOrigin(0.5, 0).setDepth(5);
  }

  private buildPlayButton(W: number, H: number) {
    const btnY = H * 0.88;

    this.playBtn = this.add.rectangle(W / 2, btnY, 200, 52, 0x4422aa)
      .setInteractive({ useHandCursor: true }).setDepth(5);
    this.playBtnText = this.add.text(W / 2, btnY, 'PLAY', {
      fontSize: '22px', color: '#ffffff', fontFamily: 'monospace', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(6);

    this.playBtn.on('pointerover', () => this.playBtn.setFillStyle(0x6633dd));
    this.playBtn.on('pointerout',  () => this.playBtn.setFillStyle(0x4422aa));
    this.playBtn.on('pointerdown', () => this.startGame());

    this.tweens.add({
      targets: [this.playBtn, this.playBtnText],
      scaleX: 1.04, scaleY: 1.04,
      duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });

    this.input.keyboard?.on('keydown-ENTER', () => this.startGame());
    this.input.keyboard?.on('keydown-SPACE', () => this.startGame());

    this.input.keyboard?.on('keydown-LEFT',  () => this.shiftSelection(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.shiftSelection(1));
    this.input.keyboard?.on('keydown-A',     () => this.shiftSelection(-1));
    this.input.keyboard?.on('keydown-D',     () => this.shiftSelection(1));
  }

  private buildFooter(W: number, H: number) {
    this.add.text(W / 2, H * 0.95, '← → to select   ENTER / SPACE to play', {
      fontSize: '10px', color: '#444466', fontFamily: 'monospace',
    }).setOrigin(0.5).setDepth(2);
  }

  private selectCharacter(key: CharacterKey) {
    if (!this.unlockedChars.has(key)) return;

    this.selectedKey = key;
    const def: CharacterDef = CHARACTERS[key];

    CHARACTER_ORDER.forEach((k, i) => {
      const isSelected = k === key;
      this.cardBgs[i].setFillStyle(isSelected ? 0x1e1040 : 0x111122);
      this.cardBorders[i].setStrokeStyle(isSelected ? 2.5 : 2, isSelected ? def.color : 0x333355);
    });

    this.descText.setText(def.description);
    this.descText.setColor(def.accentColor);
  }

  private shiftSelection(dir: -1 | 1) {
    const unlockedInOrder = CHARACTER_ORDER.filter((k) => this.unlockedChars.has(k));
    const idx = unlockedInOrder.indexOf(this.selectedKey);
    if (idx === -1) return;
    const next = (idx + dir + unlockedInOrder.length) % unlockedInOrder.length;
    this.selectCharacter(unlockedInOrder[next]);
  }

  private startGame() {
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('GameScene', { characterKey: this.selectedKey });
    });
  }
}
