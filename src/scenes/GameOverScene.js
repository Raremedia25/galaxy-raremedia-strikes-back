// Game over: run summary. Permanent purchases and earned currency are kept.
import { GAME } from '../gameConfig.js';
import { fmt } from '../systems/CurrencySystem.js';
import { MenuScene } from './MenuScene.js';

export class GameOverScene extends MenuScene {
  constructor() {
    super('GameOver');
    this.music = 'gameover';
    Object.assign(this.actions, {
      retry: () => this.go('Gameplay', { level: this.data_.level, episode: this.data_.episode }),
      shop: () => this.go('WeaponShop'),
      menu: () => this.go('MainMenu'),
      esc: () => this.go('MainMenu'),
    });
  }

  render() {
    const d = this.data_, r = d.run || {};
    const line = (a, b, cls = '') => `<div class="line"><span>${a}</span><b class="${cls}">${b}</b></div>`;
    return `<div class="screen result">
      <div class="title small over"><b>GAME OVER</b><span>YOUR FIGHTER WAS DESTROYED</span></div>
      <div class="card"><div class="body">
        ${line('Current level', `${d.level} · ${d.levelName}`)}
        ${line('Episode reached', `${d.episode}/${GAME.EPISODES_PER_LEVEL}`)}
        ${line('Enemies destroyed', fmt(r.kills || 0))}
        ${line('Coins collected', `◉ ${fmt(r.coins || 0)}`, 'c-coin')}
        ${line('Money earned', `◆ ${fmt(r.money || 0)}`, 'c-money')}
        ${line('Score', fmt(r.score || 0))}
      </div></div>
      <p class="muted center">Everything you earned is saved. Upgrade your weapons and strike back!</p>
      <div class="menu">
        <button class="btn big primary" data-act="retry">↻ TRY AGAIN<small>Restart Episode ${d.episode}</small></button>
        <div class="grid2">
          <button class="btn menu" data-act="shop">UPGRADE WEAPONS</button>
          <button class="btn menu" data-act="menu">MAIN MENU</button>
        </div>
      </div>
    </div>`;
  }
}
