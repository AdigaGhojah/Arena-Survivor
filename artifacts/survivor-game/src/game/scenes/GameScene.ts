import Phaser from 'phaser';
import { Player } from '../systems/Player';
import { EnemyManager } from '../systems/EnemyManager';
import { MagicBolt } from '../systems/weapons/MagicBolt';
import { XPSystem } from '../systems/XPSystem';
import { UIManager } from '../systems/UIManager';
import { GameStateManager } from '../systems/GameStateManager';
import { getRandomUpgrades, ALL_UPGRADES } from '../data/upgrades';
import { EVENTS } from '../types';
import type { UpgradeDef } from '../types';

export class GameScene extends Phaser.Scene {
  private player!: Player;
  private enemyManager!: EnemyManager;
  private weapon!: MagicBolt;
  private xpSystem!: XPSystem;
  private ui!: UIManager;
  private gsm!: GameStateManager;

  // Tracks the upgrade choices currently on offer — set before launching LevelUpScene
  private pendingUpgradeChoices: UpgradeDef[] = [];

  // Arena tile grid
  private gridGraphics!: Phaser.GameObjects.Graphics;

  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    const W = this.scale.width;
    const H = this.scale.height;

    // Dark background
    this.cameras.main.setBackgroundColor(0x111118);

    // Draw subtle grid
    this.gridGraphics = this.add.graphics().setDepth(0);
    this.drawGrid(W, H);

    // Systems
    this.gsm = new GameStateManager();
    this.player = new Player(this, W / 2, H / 2);
    this.enemyManager = new EnemyManager(this);
    this.weapon = new MagicBolt(this, this.player.stats);
    this.xpSystem = new XPSystem(this);
    this.ui = new UIManager(this);

    // Listen for upgrade choice coming back from LevelUpScene
    this.events.on(EVENTS.UPGRADE_CHOSEN, (upgradeId: string) => {
      // Use the actual offered choices, not a fresh random draw
      const def = this.pendingUpgradeChoices.find(u => u.id === upgradeId);
      if (def) {
        def.apply(this.player.stats);
        this.gsm.recordUpgrade(upgradeId);
      }
      this.pendingUpgradeChoices = [];
      this.gsm.setPaused(false);
      this.scene.stop('LevelUpScene');
    });
  }

  private drawGrid(W: number, H: number) {
    this.gridGraphics.clear();
    this.gridGraphics.lineStyle(1, 0x222233, 0.4);
    const step = 48;
    for (let x = 0; x <= W; x += step) {
      this.gridGraphics.moveTo(x, 0);
      this.gridGraphics.lineTo(x, H);
    }
    for (let y = 0; y <= H; y += step) {
      this.gridGraphics.moveTo(0, y);
      this.gridGraphics.lineTo(W, y);
    }
    this.gridGraphics.strokePath();
  }

  update(_time: number, delta: number) {
    const { paused, gameOver } = this.gsm.state;

    if (gameOver) return;

    this.gsm.update(delta);

    this.player.update(delta, paused);
    this.enemyManager.update(delta, this.player.x, this.player.y, paused);

    if (!paused) {
      // Weapon fires & checks hits
      this.weapon.update(
        delta,
        this.player.x,
        this.player.y,
        this.enemyManager,
        paused,
        ({ enemyIndex, damage, isCrit }) => {
          const result = this.enemyManager.hitEnemy(enemyIndex, damage);
          if (result.died) {
            this.gsm.addScore(isCrit ? 20 : 10);
            this.xpSystem.spawnGem(result.x, result.y, result.xp);
            this.spawnDamageNumber(result.x, result.y, damage, isCrit);
          } else {
            this.spawnDamageNumber(
              this.enemyManager.all[enemyIndex]?.sprite.x ?? result.x,
              this.enemyManager.all[enemyIndex]?.sprite.y ?? result.y,
              damage,
              isCrit
            );
          }
        }
      );

      // XP collection
      const xpGained = this.xpSystem.update(
        delta,
        this.player.x,
        this.player.y,
        this.player.stats.xpMagnetRange,
        paused
      );
      if (xpGained > 0) {
        const leveledUp = this.gsm.addXP(xpGained);
        if (leveledUp) {
          this.triggerLevelUp();
        }
      }

      // Enemy contact damage
      for (const e of this.enemyManager.all) {
        const dx = this.player.x - e.sprite.x;
        const dy = this.player.y - e.sprite.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 22) {
          const dead = this.player.takeDamage(e.data.damage * (delta / 1000));
          if (dead) {
            this.handleGameOver();
            return;
          }
        }
      }
    }

    // Update HUD
    this.ui.update(
      this.player.stats,
      this.gsm.state.level,
      this.gsm.state.score,
      this.gsm.state.elapsed,
      this.gsm.state.xp,
      this.gsm.state.xpToNextLevel
    );
  }

  private triggerLevelUp() {
    this.gsm.setPaused(true);
    // Exclude upgrades at maxLevel, then pick 3 random valid ones
    const excludeIds = new Set<string>(
      ALL_UPGRADES
        .filter(u => u.maxLevel !== undefined && this.gsm.getUpgradeCount(u.id) >= u.maxLevel)
        .map(u => u.id)
    );
    const choices = getRandomUpgrades(3, excludeIds);
    // Store the choices so the UPGRADE_CHOSEN handler can look them up correctly
    this.pendingUpgradeChoices = choices;
    this.scene.launch('LevelUpScene', {
      choices,
      level: this.gsm.state.level,
      gameScene: this,
    });
  }

  private handleGameOver() {
    this.gsm.setGameOver();
    this.enemyManager.destroyAll();
    this.weapon.destroy();
    this.xpSystem.destroyAll();
    this.ui.destroy();
    this.scene.start('GameOverScene', {
      score: this.gsm.state.score,
      elapsed: this.gsm.state.elapsed,
      level: this.gsm.state.level,
    });
  }

  private spawnDamageNumber(x: number, y: number, damage: number, isCrit: boolean) {
    const color = isCrit ? '#ffff44' : '#ffffff';
    const size = isCrit ? '14px' : '11px';
    const txt = this.add.text(x, y - 10, isCrit ? `${damage}!` : `${damage}`, {
      fontSize: size, color, fontFamily: 'monospace', fontStyle: isCrit ? 'bold' : 'normal',
    }).setDepth(20).setOrigin(0.5, 1);

    this.tweens.add({
      targets: txt,
      y: y - 45,
      alpha: 0,
      duration: 700,
      ease: 'Power2',
      onComplete: () => txt.destroy(),
    });
  }
}
