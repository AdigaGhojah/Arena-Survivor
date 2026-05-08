import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // No assets to load — placeholder shapes only
  }

  create() {
    this.scene.start('StartScene');
  }
}
