import Phaser from 'phaser';
import { Player } from '../systems/Player';
import { EnemyManager } from '../systems/EnemyManager';
import { MagicBolt } from '../systems/weapons/MagicBolt';
import { OrbitingBlade } from '../systems/weapons/OrbitingBlade';
import { AreaPulse } from '../systems/weapons/AreaPulse';
import { BouncingBolt } from '../systems/weapons/BouncingBolt';
import { XPSystem } from '../systems/XPSystem';
import { UIManager } from '../systems/UIManager';
import { GameStateManager } from '../systems/GameStateManager';
import { UpgradeSystem } from '../systems/UpgradeSystem';
import { SoundManager } from '../systems/SoundManager';
import { EVENTS } from '../types';
import { PAUSE_EVENTS } from './PauseScene';

export class GameScene extends Phaser.Scene {
  private player!: Player;
  private enemyManager!: EnemyManager;
  private magicBolt!: MagicBolt;
  private orbitingBlade!: OrbitingBlade | null;
  private areaPulse!: AreaPulse | null;
  private bouncingBolt!: BouncingBolt | null;
  private xpSystem!: XPSystem;
  private ui!: UIManager;
  private gsm!: GameStateManager;
  private upgradeSystem!: UpgradeSystem;

  private gridGraphics!: Phaser.GameObjects.Graphics;
  private escKey: Phaser.Input.Keyboard.Key | null = null;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(data?: { characterKey?: string }) {
    const W = this.scale.width;
    const H = this.scale.height;

    this.cameras.main.setBackgroundColor(0x111118);
    this.cameras.main.fadeIn(300, 0, 0, 0);

    this.gridGraphics = this.add.graphics().setDepth(0);
    this.drawGrid(W, H);

    this.gsm = new GameStateManager();
    this.upgradeSystem = new UpgradeSystem();
    this.player = new Player(this, W / 2, H / 2, data?.characterKey);
    this.enemyManager = new EnemyManager(this);
    this.magicBolt = new MagicBolt(this, this.player.stats);
    this.magicBolt.onFire = () => SoundManager.instance.playAttack();
    this.orbitingBlade = null;
    this.areaPulse = null;
    this.bouncingBolt = null;
    this.xpSystem = new XPSystem(this);
    this.ui = new UIManager(this, this.player.stats, () => {
      if (!this.gsm.state.gameOver && !this.gsm.state.paused) {
        this._openPause();
      }
    });
    this.syncWeapons();

    // Start background music — fades in over 2 s
    SoundManager.instance.startMusic();

    this.events.on(EVENTS.UPGRADE_CHOSEN, (upgradeId: string) => {
      this.upgradeSystem.applyChoice(upgradeId, this.player.stats);
      this.syncWeapons();
      this.ui.updateHistory(this.upgradeSystem.getHistory());
      this.gsm.setPaused(false);
      this.scene.stop('LevelUpScene');
      // Resume music after the upgrade card is dismissed
      SoundManager.instance.resumeMusic();
    });

    // ESC → open pause overlay (only when actively playing)
    this.escKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ESC) ?? null;
    this.escKey?.on('down', () => {
      if (this.gsm.state.gameOver) return;
      if (this.gsm.state.paused) return;      // level-up screen is open — ignore
      this._openPause();
    });

    // Resume event from PauseScene
    this.events.on(PAUSE_EVENTS.RESUME, () => {
      this._closePause();
    });
  }

  private _openPause() {
    this.gsm.setPaused(true);
    SoundManager.instance.pauseMusic();
    this.scene.launch('PauseScene', {
      gameScene: this,
      upgradeHistory: this.upgradeSystem.getHistory(),
    });
  }

  private _closePause() {
    this.gsm.setPaused(false);
    SoundManager.instance.resumeMusic();
    this.scene.stop('PauseScene');
  }

  private syncWeapons() {
    const stats = this.player.stats;

    if (stats.orbitingBlades > 0 && !this.orbitingBlade) {
      this.orbitingBlade = new OrbitingBlade(this, stats);
    }

    if (stats.areaPulse && !this.areaPulse) {
      this.areaPulse = new AreaPulse(this, stats);
    }

    if (stats.bouncingBolt && !this.bouncingBolt) {
      this.bouncingBolt = new BouncingBolt(this, stats);
    }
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
      const onHit = ({ enemyIndex, damage, isCrit }: { enemyIndex: number; damage: number; isCrit: boolean }) => {
        if (enemyIndex < 0 || enemyIndex >= this.enemyManager.all.length) return;
        const result = this.enemyManager.hitEnemy(enemyIndex, damage);
        if (isCrit) {
          SoundManager.instance.playCrit();
        } else {
          SoundManager.instance.playHit();
        }
        if (result.died) {
          this.gsm.addScore(isCrit ? 20 : 10);
          this.xpSystem.spawnGem(result.x, result.y, result.xp);
          this.spawnDamageNumber(result.x, result.y, damage, isCrit);
        } else {
          const e = this.enemyManager.all[enemyIndex];
          this.spawnDamageNumber(
            e?.sprite.x ?? result.x,
            e?.sprite.y ?? result.y,
            damage,
            isCrit
          );
        }
      };

      this.magicBolt.update(delta, this.player.x, this.player.y, this.enemyManager, paused, onHit);
      this.orbitingBlade?.update(delta, this.player.x, this.player.y, this.enemyManager, paused, onHit);
      this.areaPulse?.update(delta, this.player.x, this.player.y, this.enemyManager, paused, onHit);
      this.bouncingBolt?.update(delta, this.player.x, this.player.y, this.enemyManager, paused, onHit);

      // Evolve music tempo/density based on elapsed run time
      SoundManager.instance.updateMusicPhase(this.gsm.state.elapsed);

      const xpGained = this.xpSystem.update(
        delta,
        this.player.x,
        this.player.y,
        this.player.stats.xpMagnetRange,
        paused
      );
      if (xpGained > 0) {
        SoundManager.instance.playXPCollect();
        if (this.gsm.addXP(xpGained)) {
          this.triggerLevelUp();
        }
      }

      // Enemy contact damage
      for (const e of this.enemyManager.all) {
        const dx = this.player.x - e.sprite.x;
        const dy = this.player.y - e.sprite.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 22) {
          if (this.player.takeDamage(e.data.damage * (delta / 1000))) {
            this.handleGameOver();
            return;
          }
        }
      }
    }

    this.ui.update(
      this.player.stats,
      this.gsm.state.level,
      this.gsm.state.score,
      this.gsm.state.elapsed,
      this.gsm.state.xp,
      this.gsm.state.xpToNextLevel,
      (id) => this.upgradeSystem.getCount(id)
    );
  }

  private triggerLevelUp() {
    // Fade music out while the upgrade card is shown
    SoundManager.instance.pauseMusic();
    SoundManager.instance.playLevelUp();
    this.gsm.setPaused(true);
    const choices = this.upgradeSystem.generateChoices(3, this.player.stats);
    this.scene.launch('LevelUpScene', {
      choices,
      level: this.gsm.state.level,
      gameScene: this,
      playerStats: this.player.stats,
      getUpgradeCount: (id: string) => this.upgradeSystem.getCount(id),
    });
  }

  private handleGameOver() {
    // Fade music out before playing the death sting
    SoundManager.instance.stopMusic(1.0);
    SoundManager.instance.playDeath();
    this.gsm.setGameOver();
    this.upgradeSystem.clearPending();
    this.enemyManager.destroyAll();
    this.magicBolt.destroy();
    this.orbitingBlade?.destroy();
    this.areaPulse?.destroy();
    this.bouncingBolt?.destroy();
    this.xpSystem.destroyAll();
    this.ui.destroy();
    this.scene.start('GameOverScene', {
      score: this.gsm.state.score,
      elapsed: this.gsm.state.elapsed,
      level: this.gsm.state.level,
      characterKey: this.player.stats.characterKey,
    });
  }

  private spawnDamageNumber(x: number, y: number, damage: number, isCrit: boolean) {
    const txt = this.add.text(
      x, y - 10,
      isCrit ? `${damage}!` : `${damage}`,
      {
        fontSize: isCrit ? '14px' : '11px',
        color: isCrit ? '#ffff44' : '#ffffff',
        fontFamily: 'monospace',
        fontStyle: isCrit ? 'bold' : 'normal',
      }
    ).setDepth(20).setOrigin(0.5, 1);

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
