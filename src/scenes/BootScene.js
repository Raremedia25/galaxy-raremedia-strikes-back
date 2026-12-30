// Loads the save, wires the HTML overlay, then hands over to PreloadScene.
import { Save } from '../systems/SaveManager.js';
import { Audio } from '../systems/AudioManager.js';
import { Missions } from '../systems/MissionManager.js';
import { UI } from '../ui/DomUI.js';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    Save.load();
    Missions.ensureDaily();
    Audio.applySettings();
    UI.init(this.game);
    this.scene.start('Preload');
  }
}
