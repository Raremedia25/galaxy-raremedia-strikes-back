// Generates all artwork (procedural canvas textures) behind a short loading screen.
import { GAME } from '../gameConfig.js';
import { createCoreTextures } from '../assets/TextureFactory.js';
import { Pilot } from '../systems/Pilot.js';

export class PreloadScene extends Phaser.Scene {
  constructor() { super('Preload'); }

  create() {
    const cx = GAME.WIDTH / 2, cy = GAME.HEIGHT / 2;
    this.add.text(cx, cy - 30, GAME.TITLE, { fontFamily: 'Arial Black, Arial', fontSize: '24px', color: '#3fe0ff' }).setOrigin(0.5);
    this.add.text(cx, cy + 14, 'PREPARING HANGAR…', { fontFamily: 'Arial', fontSize: '14px', color: '#9fb4d8' }).setOrigin(0.5);
    // The portrait photo is loaded as a plain <img> (more reliable than the engine's file loader);
    // the game starts as soon as it is there, or after 4 seconds without it.
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      // paint the loading text first, then build textures on the next frame
      Pilot.load(this).then(() => this.time.delayedCall(60, () => {
        createCoreTextures(this);
        const boot = document.getElementById('boot');
        if (boot) boot.remove();
        this.scene.start('MainMenu');
      }));
    };
    const img = new Image();
    img.onload = () => { if (!started && !this.textures.exists('commander_face')) this.textures.addImage('commander_face', img); start(); };
    img.onerror = start;
    img.src = 'src/assets/commander.jpg';
    setTimeout(start, 4000);
  }
}
