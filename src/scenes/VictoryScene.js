// "GALAXY SAVED!" — shown after the commander is destroyed.
import { GAME } from '../gameConfig.js';
import { Save } from '../systems/SaveManager.js';
import { fmt } from '../systems/CurrencySystem.js';
import { Audio } from '../systems/AudioManager.js';
import { Effects } from '../ui/Effects.js';
import { MenuScene } from './MenuScene.js';

export class VictoryScene extends MenuScene {
  constructor() {
    super('Victory');
    this.music = 'victory';
    this.customFade = true;
    Object.assign(this.actions, {
      next: () => this.go('Gameplay', { level: Math.min(this.data_.level + 1, Save.data.unlockedLevel), episode: 1 }),
      shop: () => this.go('WeaponShop'),
      hangar: () => this.go('Hangar'),
    });
  }

  onCreate(data) {
    this.themeLevel = undefined;
    this.quality = 1;
    this.fx = new Effects(this);
    this.cameras.main.fadeIn(500, 255, 255, 255);
    // victory fireworks behind the panel
    const colors = [0xffc233, 0x3fe0ff, 0xff4fd8, 0x5dff9b];
    this.time.addEvent({ delay: 520, loop: true, callback: () => {
      this.fx.explosion(60 + Math.random() * (GAME.WIDTH - 120), 80 + Math.random() * 300, 1.4 + Math.random(), colors[Math.floor(Math.random() * colors.length)]);
    } });
    Audio.sfx('victory');
    for (let i = 0; i < (data.stars || 1); i++) this.time.delayedCall(450 + i * 250, () => Audio.sfx('star'));
  }

  onUpdate(time, delta) { this.fx.update(delta); }

  render() {
    const d = this.data_, r = d.run || {}, w = d.rewards || {};
    const mins = Math.floor((r.time || 0) / 60000), secs = Math.floor(((r.time || 0) % 60000) / 1000);
    const rank = ['', 'SURVIVOR', 'VETERAN PILOT', 'ACE PILOT'][d.stars || 1];
    const line = (a, b, cls = '') => `<div class="line"><span>${a}</span><b class="${cls}">${b}</b></div>`;
    return `<div class="screen result">
      <div class="title small"><b>GALAXY SAVED!</b><span>LEVEL ${d.level} COMPLETED</span></div>
      <div class="stars">${[1, 2, 3].map((i) => `<i class="${i <= d.stars ? 'on' : ''}" style="animation-delay:${i * 0.25}s">★</i>`).join('')}</div>
      <div class="center rank">${rank}</div>
      <div class="card"><div class="body">
        ${line('Boss defeated', `☠ ${d.bossName}`)}
        ${line('Galaxy', d.levelName)}
        ${line('Episodes completed', `${GAME.EPISODES_PER_LEVEL}/${GAME.EPISODES_PER_LEVEL}`)}
        ${line('Enemies destroyed', fmt(r.kills || 0))}
        ${line('Hull remaining', `${d.hpLeft}/${d.maxHp}`)}
        ${line('Time', `${mins}:${String(secs).padStart(2, '0')}`)}
        ${line('Score', fmt(r.score || 0))}
      </div></div>
      <div class="card active"><div class="body">
        <h3>REWARDS</h3>
        ${line('Commander bounty', `◉ ${fmt(w.bossCoins)}  ◆ ${fmt(w.bossMoney)}`, 'c-coin')}
        ${line('Level completion bonus', `◉ ${fmt(w.levelCoins)}  ◆ ${fmt(w.levelMoney)}`, 'c-coin')}
        ${line('Episode bonuses', `◉ ${fmt(r.bonus || 0)}`, 'c-coin')}
        ${line('Total coins earned', `◉ ${fmt(r.coins || 0)}`, 'c-coin')}
        ${line('Total money earned', `◆ ${fmt(r.money || 0)}`, 'c-money')}
        ${d.flawless ? line('Flawless run', '✔ No ship lost', 'c-money') : ''}
        ${d.levelGift ? line('🎁 Level reward (first win)', `◉ ${fmt(d.levelGift.coins)}  ◆ ${fmt(d.levelGift.money)}`, 'c-coin') : ''}
        ${d.firstTime ? `<div class="unlock">🔓 LEVEL ${d.level + 1} UNLOCKED</div>` : ''}
      </div></div>
      <div class="menu">
        <button class="btn big primary" data-act="next">▶ NEXT LEVEL</button>
        <div class="grid2">
          <button class="btn menu" data-act="shop">UPGRADE WEAPONS</button>
          <button class="btn menu" data-act="hangar">RETURN TO HANGAR</button>
        </div>
      </div>
    </div>`;
  }
}
