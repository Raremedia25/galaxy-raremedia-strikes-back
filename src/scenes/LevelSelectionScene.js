// Galaxy map: every level, its five episodes, lock state and best score.
import { GAME } from '../gameConfig.js';
import { getLevel, NAMED_LEVELS } from '../data/levels.js';
import { getBoss } from '../data/bosses.js';
import { Save } from '../systems/SaveManager.js';
import { fmt } from '../systems/CurrencySystem.js';
import { header } from '../ui/UpgradeInterface.js';
import { MenuScene } from './MenuScene.js';

export class LevelSelectionScene extends MenuScene {
  constructor() {
    super('LevelSelect');
    Object.assign(this.actions, {
      play: (arg) => {
        const [level, episode] = arg.split(':').map(Number);
        if (level > Save.data.unlockedLevel) return;        // locked levels cannot be started
        this.go('Gameplay', { level, episode });
      },
    });
  }

  render() {
    const d = Save.data;
    const count = Math.max(NAMED_LEVELS, d.unlockedLevel);
    let cards = '';
    for (let n = 1; n <= count; n++) {
      const lvl = getLevel(n), boss = getBoss(n);
      const done = d.episodes[n] || 0, locked = n > d.unlockedLevel, complete = done >= GAME.EPISODES_PER_LEVEL;
      let eps = '';
      for (let e = 1; e <= GAME.EPISODES_PER_LEVEL; e++) eps += `<i class="${e <= done ? 'on' : ''} ${e === GAME.EPISODES_PER_LEVEL ? 'boss' : ''}">${e === GAME.EPISODES_PER_LEVEL ? '☠' : e}</i>`;
      const resume = !locked && done > 0 && !complete
        ? `<button class="btn" data-act="play" data-arg="${n}:${done + 1}">RESUME EP ${done + 1}</button>` : '';
      cards += `<div class="card level ${locked ? 'locked' : ''}" style="--accent:${lvl.nebula[0]};background-image:linear-gradient(120deg,${lvl.top},${lvl.bottom})">
        <div class="num">${n}</div>
        <div class="body">
          <div class="row"><b>${lvl.name}</b>${complete ? '<span class="tag ok">COMPLETED</span>' : locked ? '<span class="tag">🔒 LOCKED</span>' : '<span class="tag hot">OPEN</span>'}</div>
          <div class="desc">Commander: ${locked ? '???' : boss.name}${d.bestScores[n] ? ` · Best ${fmt(d.bestScores[n])}` : ''}</div>
          <div class="row"><div class="eps">${eps}</div>
            <div class="row gap">${resume}${locked ? `<span class="muted small">Defeat Level ${n - 1} commander</span>` : `<button class="btn buy" data-act="play" data-arg="${n}:1">▶ PLAY</button>`}</div></div>
        </div></div>`;
    }
    return `<div class="screen">${header('SELECT LEVEL')}
      <div class="scroll">${cards}
        <p class="muted small center">Beyond Level ${NAMED_LEVELS} the war continues in new sectors with tougher fleets.</p>
      </div></div>`;
  }
}
