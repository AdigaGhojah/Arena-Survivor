import Phaser from 'phaser';
import type { PlayerStats, UpgradeDef } from '../types';
import { EVENTS } from '../types';
import { SoundManager } from '../systems/SoundManager';

interface LevelUpData {
  choices: UpgradeDef[];
  level: number;
  gameScene: Phaser.Scene;
  playerStats: PlayerStats;
}

export class LevelUpScene extends Phaser.Scene {
  private cardObjects: Phaser.GameObjects.GameObject[] = [];
  private keyListeners: Array<{ key: Phaser.Input.Keyboard.Key; handler: () => void }> = [];

  constructor() {
    super({ key: 'LevelUpScene' });
  }

  create(data: LevelUpData) {
    const { choices, level, gameScene, playerStats } = data;
    const W = this.scale.width;
    const H = this.scale.height;

    SoundManager.instance.playLevelUp();

    // Semi-transparent backdrop
    this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.75).setDepth(0);

    // Title
    this.add
      .text(W / 2, H * 0.15, `LEVEL UP!`, {
        fontSize: '32px', color: '#ffdd44', fontFamily: 'monospace', fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(1);

    this.add
      .text(W / 2, H * 0.22, `You reached level ${level} — choose an upgrade`, {
        fontSize: '14px', color: '#aaaaaa', fontFamily: 'monospace',
      })
      .setOrigin(0.5)
      .setDepth(1);

    // Cards
    const cardW = Math.min(200, (W - 80) / choices.length - 20);
    const cardH = 160;
    const totalW = choices.length * cardW + (choices.length - 1) * 20;
    const startX = W / 2 - totalW / 2;

    const emitChoice = (upgradeId: string) => {
      gameScene.events.emit(EVENTS.UPGRADE_CHOSEN, upgradeId);
    };

    choices.forEach((upgrade, i) => {
      const cx = startX + i * (cardW + 20) + cardW / 2;
      const cy = H / 2;

      const bg = this.add.rectangle(cx, cy, cardW, cardH, 0x1a1a2e).setDepth(2);
      const border = this.add.rectangle(cx, cy, cardW, cardH).setStrokeStyle(2, 0x6644cc).setDepth(3);

      const icon = this.add
        .text(cx, cy - 45, this.upgradeIcon(upgrade.id), { fontSize: '28px' })
        .setOrigin(0.5)
        .setDepth(4);

      const label = this.add
        .text(cx, cy - 8, upgrade.label, {
          fontSize: '13px', color: '#ffffff', fontFamily: 'monospace', fontStyle: 'bold',
          wordWrap: { width: cardW - 16 },
        })
        .setOrigin(0.5)
        .setDepth(4);

      const descText = upgrade.dynamicDescription
        ? upgrade.dynamicDescription(playerStats)
        : upgrade.description;
      const desc = this.add
        .text(cx, cy + 22, descText, {
          fontSize: '11px', color: '#aaaaff', fontFamily: 'monospace',
          wordWrap: { width: cardW - 12 },
        })
        .setOrigin(0.5)
        .setDepth(4);

      // Keyboard shortcut hint
      this.add
        .text(cx, cy + cardH / 2 - 16, `[${i + 1}]`, {
          fontSize: '11px', color: '#666688', fontFamily: 'monospace',
        })
        .setOrigin(0.5)
        .setDepth(4);

      // Hit zone for clicking
      const hitZone = this.add
        .rectangle(cx, cy, cardW, cardH, 0xffffff, 0)
        .setDepth(5)
        .setInteractive({ useHandCursor: true });

      hitZone.on('pointerover', () => {
        bg.setFillStyle(0x2a2a4e);
        border.setStrokeStyle(2, 0xaa88ff);
        label.setColor('#ffdd44');
      });
      hitZone.on('pointerout', () => {
        bg.setFillStyle(0x1a1a2e);
        border.setStrokeStyle(2, 0x6644cc);
        label.setColor('#ffffff');
      });
      hitZone.on('pointerdown', () => emitChoice(upgrade.id));

      this.cardObjects.push(bg, border, icon, label, desc, hitZone);

      // Register keyboard shortcut — tracked for explicit cleanup on shutdown
      const key = this.input.keyboard?.addKey(49 + i);
      if (key) {
        const handler = () => emitChoice(upgrade.id);
        key.once('down', handler);
        this.keyListeners.push({ key, handler });
      }
    });
  }

  shutdown() {
    // Remove any pending keyboard listeners so they don't fire in subsequent level-ups
    for (const { key, handler } of this.keyListeners) {
      key.off('down', handler);
    }
    this.keyListeners = [];
    this.cardObjects = [];
  }

  private upgradeIcon(id: string): string {
    const icons: Record<string, string> = {
      damage: '⚔️',
      attackSpeed: '⚡',
      extraProjectile: '✨',
      piercing: '🔫',
      projectileSize: '💥',
      moveSpeed: '👟',
      maxHp: '❤️',
      regen: '💚',
      xpMagnet: '🧲',
      critChance: '🎯',
      orbitingBlade: '🌀',
      areaPulse: '💫',
      bouncingBolt: '🔗',
      sharpenedBlades: '🗡️',
      widerOrbit: '🌀',
      swiftBlades: '💨',
      biggerPulse: '🔵',
      fasterPulse: '⏩',
      chainPulse: '💥',
      extraBounce: '↩️',
      chainLightning: '⚡',
      overcharge: '🔋',
    };
    return icons[id] ?? '⭐';
  }
}
