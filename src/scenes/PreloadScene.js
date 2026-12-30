// Generates all artwork (procedural canvas textures) behind a short loading screen.
import { GAME } from '../gameConfig.js';
import { createCoreTextures } from '../assets/TextureFactory.js';

export class PreloadScene extends Phaser.Scene {
  constructor() { super('Preload'); }

  preload() { this.load.image('commander_face', 'src/assets/commander.jpg'); }   // the commander's portrait

  create() {
    const cx = GAME.WIDTH / 2, cy = GAME.HEIGHT / 2;
    this.add.text(cx, cy - 30, GAME.TITLE, { fontFamily: 'Arial Black, Arial', fontSize: '24px', color: '#3fe0ff' }).setOrigin(0.5);
    this.add.text(cx, cy + 14, 'PREPARING HANGAR…', { fontFamily: 'Arial', fontSize: '14px', color: '#9fb4d8' }).setOrigin(0.5);
    // paint the loading text first, then build textures on the next frame
    this.time.delayedCall(60, () => {
      createCoreTextures(this);
      const boot = document.getElementById('boot');
      if (boot) boot.remove();
      this.scene.start('MainMenu');
    });
  }
}
