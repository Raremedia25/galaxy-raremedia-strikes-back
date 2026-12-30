// Base class for every menu screen: animated galaxy behind an HTML panel.
// Subclasses implement render() (returns HTML) and fill this.actions.
import { getLevel } from '../data/levels.js';
import { Save } from '../systems/SaveManager.js';
import { Audio } from '../systems/AudioManager.js';
import { LevelManager } from '../systems/LevelManager.js';
import { Background } from '../ui/Background.js';
import { UI } from '../ui/DomUI.js';

export class MenuScene extends Phaser.Scene {
  constructor(key) {
    super(key);
    this.music = 'menu';
    this.actions = {
      back: () => this.go('MainMenu'),
      esc: () => { if (this.scene.key !== 'MainMenu') this.go('MainMenu'); },
      launch: () => this.go('Gameplay', LevelManager.continuePoint()),
    };
  }

  create(data) {
    this.data_ = data || {};
    this.bg = new Background(this, getLevel(this.themeLevel || Save.data.currentLevel), { speed: 0.6 });
    if (!this.customFade) this.cameras.main.fadeIn(220);
    Audio.playMusic(this.music);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => UI.hide(this));
    if (this.onCreate) this.onCreate(this.data_);
    this.show();
  }

  show(keepScroll = false) { UI.show(this.render(), this, { keepScroll }); }
  refresh() { this.show(true); }
  update(time, delta) { this.bg.update(Math.min(delta, 50)); if (this.onUpdate) this.onUpdate(time, delta); }
  go(key, data) { this.scene.start(key, data); }
}
