import Phaser from 'phaser';
import type { PlayerStats, UpgradeDef } from '../types';
import { EVENTS } from '../types';
import { SoundManager } from '../systems/SoundManager';

function getRecommendedIndex(choices: UpgradeDef[], stats: PlayerStats): number {
  const scores = choices.map((upgrade) => {
    // Weapon-specific upgrades: highest priority when the player already has that weapon
    const isOrbitUpgrade = ['sharpenedBlades', 'widerOrbit', 'swiftBlades'].includes(upgrade.id);
    const isPulseUpgrade = ['biggerPulse', 'fasterPulse', 'chainPulse'].includes(upgrade.id);
    const isBoltUpgrade  = ['extraBounce', 'chainLightning', 'overcharge'].includes(upgrade.id);

    if (isOrbitUpgrade && stats.orbitingBlades > 0) return 90;
    if (isPulseUpgrade && stats.areaPulse)           return 90;
    if (isBoltUpgrade  && stats.bouncingBolt)        return 90;

    // Unlock a new weapon — high priority if player has NO special weapons at all yet
    const hasNoWeapons = stats.orbitingBlades === 0 && !stats.areaPulse && !stats.bouncingBolt;
    if (hasNoWeapons && (upgrade.id === 'orbitingBlade' || upgrade.id === 'areaPulse' || upgrade.id === 'bouncingBolt')) return 80;

    // Defensive priority if low HP (below 40 % of max)
    if (stats.hp < stats.maxHp * 0.4) {
      if (upgrade.id === 'maxHp') return 70;
      if (upgrade.id === 'regen') return 65;
    }

    // Core offensive stats — score inversely proportional to current value
    // so whichever is relatively lowest gets recommended
    if (upgrade.id === 'damage')          return 50 + 200 / stats.damage;
    if (upgrade.id === 'attackSpeed')     return 50 + 50  / stats.attackSpeed;
    if (upgrade.id === 'extraProjectile') return 50 + 30  / stats.projectileCount;
    if (upgrade.id === 'critChance')      return 50 + 30  * (1 - stats.critChance);
    if (upgrade.id === 'piercing')        return 50 + 20  / (stats.piercing + 1);

    // Utility
    if (upgrade.id === 'projectileSize') return 40;
    if (upgrade.id === 'moveSpeed')      return 38;
    if (upgrade.id === 'maxHp')          return 35;
    if (upgrade.id === 'regen')          return 32;
    if (upgrade.id === 'xpMagnet')       return 28;

    return 10;
  });

  let best = 0;
  for (let i = 1; i < scores.length; i++) {
    if (scores[i] > scores[best]) best = i;
  }
  return best;
}

interface LevelUpData {
  choices: UpgradeDef[];
  level: number;
  gameScene: Phaser.Scene;
  playerStats: PlayerStats;
  getUpgradeCount?: (id: string) => number;
}

export class LevelUpScene extends Phaser.Scene {
  private cardObjects: Phaser.GameObjects.GameObject[] = [];
  private keyListeners: Array<{ key: Phaser.Input.Keyboard.Key; handler: () => void }> = [];

  constructor() {
    super({ key: 'LevelUpScene' });
  }

  create(data: LevelUpData) {
    const { choices, level, gameScene, playerStats, getUpgradeCount } = data;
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

    const recommendedIdx = getRecommendedIndex(choices, playerStats);

    const emitChoice = (upgradeId: string) => {
      gameScene.events.emit(EVENTS.UPGRADE_CHOSEN, upgradeId);
    };

    choices.forEach((upgrade, i) => {
      const cx = startX + i * (cardW + 20) + cardW / 2;
      const cy = H / 2;
      const isRecommended = i === recommendedIdx;

      // Recommended card sits slightly higher for visual separation
      const cardY = isRecommended ? cy - 6 : cy;

      const bg = this.add.rectangle(cx, cardY, cardW, cardH, isRecommended ? 0x1e1a10 : 0x1a1a2e).setDepth(2);

      // Recommended card: gold double border (outer glow + inner stroke)
      if (isRecommended) {
        this.add.rectangle(cx, cardY, cardW + 6, cardH + 6).setStrokeStyle(3, 0xffcc00, 0.5).setDepth(2);
      }
      const borderColor = isRecommended ? 0xffcc00 : 0x6644cc;
      const borderThickness = isRecommended ? 2 : 2;
      const border = this.add.rectangle(cx, cardY, cardW, cardH).setStrokeStyle(borderThickness, borderColor).setDepth(3);

      const icon = this.add
        .text(cx, cardY - 45, this.upgradeIcon(upgrade.id), { fontSize: '28px' })
        .setOrigin(0.5)
        .setDepth(4);

      const label = this.add
        .text(cx, cardY - 8, upgrade.label, {
          fontSize: '13px', color: isRecommended ? '#ffdd44' : '#ffffff', fontFamily: 'monospace', fontStyle: 'bold',
          wordWrap: { width: cardW - 16 },
        })
        .setOrigin(0.5)
        .setDepth(4);

      const descText = upgrade.dynamicDescription
        ? upgrade.dynamicDescription(playerStats)
        : upgrade.description;
      const desc = this.add
        .text(cx, cardY + 22, descText, {
          fontSize: '11px', color: '#aaaaff', fontFamily: 'monospace',
          wordWrap: { width: cardW - 12 },
        })
        .setOrigin(0.5)
        .setDepth(4);

      // Upgrade count badge — shown if this upgrade has been picked at least once
      const count = getUpgradeCount ? getUpgradeCount(upgrade.id) : 0;
      if (count > 0) {
        const badgeX = cx + cardW / 2 - 2;
        const badgeY = cardY - cardH / 2 + 2;
        const badgeBg = this.add
          .rectangle(badgeX, badgeY, 26, 16, 0x5533aa)
          .setOrigin(1, 0)
          .setDepth(5);
        this.add
          .text(badgeX - 13, badgeY + 8, `×${count}`, {
            fontSize: '10px', color: '#ddccff', fontFamily: 'monospace', fontStyle: 'bold',
          })
          .setOrigin(0.5)
          .setDepth(6);
        this.cardObjects.push(badgeBg);
      }

      // Keyboard shortcut hint
      this.add
        .text(cx, cardY + cardH / 2 - 16, `[${i + 1}]`, {
          fontSize: '11px', color: isRecommended ? '#aa8800' : '#666688', fontFamily: 'monospace',
        })
        .setOrigin(0.5)
        .setDepth(4);

      // "★ Best Pick" badge on recommended card
      if (isRecommended) {
        const badgeBg = this.add
          .rectangle(cx, cardY - cardH / 2 - 1, cardW * 0.65, 18, 0xffcc00)
          .setDepth(5);
        this.add
          .text(cx, cardY - cardH / 2 - 1, '★ Best Pick', {
            fontSize: '10px', color: '#1a1000', fontFamily: 'monospace', fontStyle: 'bold',
          })
          .setOrigin(0.5)
          .setDepth(6);
        this.cardObjects.push(badgeBg);
      }

      // Hit zone for clicking
      const hitZone = this.add
        .rectangle(cx, cardY, cardW, cardH, 0xffffff, 0)
        .setDepth(7)
        .setInteractive({ useHandCursor: true });

      hitZone.on('pointerover', () => {
        bg.setFillStyle(isRecommended ? 0x2e2810 : 0x2a2a4e);
        border.setStrokeStyle(2, isRecommended ? 0xffe566 : 0xaa88ff);
        if (!isRecommended) label.setColor('#ffdd44');
      });
      hitZone.on('pointerout', () => {
        bg.setFillStyle(isRecommended ? 0x1e1a10 : 0x1a1a2e);
        border.setStrokeStyle(2, isRecommended ? 0xffcc00 : 0x6644cc);
        if (!isRecommended) label.setColor('#ffffff');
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
