// Entry point: Phaser configuration + scene registration.
import { GAME } from './gameConfig.js';
import { Save } from './systems/SaveManager.js';
import { BootScene } from './scenes/BootScene.js';
import { PreloadScene } from './scenes/PreloadScene.js';
import { MainMenuScene } from './scenes/MainMenuScene.js';
import { GameplayScene } from './scenes/GameplayScene.js';
import { VictoryScene } from './scenes/VictoryScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';
import { HangarScene } from './scenes/HangarScene.js';
import { WeaponShopScene } from './scenes/WeaponShopScene.js';
import { LevelSelectionScene } from './scenes/LevelSelectionScene.js';
import { MissionScene, AchievementScene } from './scenes/MissionScene.js';
import { SettingsScene, HowToPlayScene } from './scenes/SettingsScene.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME.WIDTH,
  height: GAME.HEIGHT,
  backgroundColor: '#02040c',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { debug: false } },
  fps: { target: 60 },
  render: { antialias: true, powerPreference: 'high-performance' },
  input: { activePointers: 3 },
  scene: [
    BootScene, PreloadScene, MainMenuScene, GameplayScene, VictoryScene, GameOverScene,
    HangarScene, WeaponShopScene, LevelSelectionScene, MissionScene, AchievementScene,
    SettingsScene, HowToPlayScene,
  ],
});

// handy for debugging from the browser console
window.GAAF = { game, Save };
