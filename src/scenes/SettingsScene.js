// Settings (audio, graphics, controls, fullscreen, reset) and the How To Play screen.
import { Save } from '../systems/SaveManager.js';
import { Audio } from '../systems/AudioManager.js';
import { UI } from '../ui/DomUI.js';
import { header } from '../ui/UpgradeInterface.js';
import { MenuScene } from './MenuScene.js';

export class SettingsScene extends MenuScene {
  constructor() {
    super('Settings');
    const set = (key, value) => { Save.data.settings[key] = value; Save.save(); Audio.applySettings(); };
    Object.assign(this.actions, {
      music: (v) => { set('music', v); },
      sfx: (v) => { set('sfx', v); if (v) Audio.sfx('coin'); },
      musicVol: (v) => set('musicVol', Number(v) / 100),
      sfxVol: (v) => { set('sfxVol', Number(v) / 100); Audio.sfx('laser'); },
      sensitivity: (v, el) => { set('sensitivity', Number(v) / 100); el.nextElementSibling.textContent = (Number(v) / 100).toFixed(1) + 'x'; },
      quality: (v) => { set('quality', v); this.scene.restart(); },
      fullscreen: () => {
        const el = document.documentElement;
        if (document.fullscreenElement) document.exitFullscreen();
        else if (el.requestFullscreen) el.requestFullscreen().catch(() => UI.toast({ title: 'FULLSCREEN', text: 'Not available in this browser' }));
        else UI.toast({ title: 'FULLSCREEN', text: 'Not available in this browser' });
      },
      askReset: () => { this.confirm = true; this.refresh(); },
      cancelReset: () => { this.confirm = false; this.refresh(); },
      doReset: () => {
        Save.reset();
        this.confirm = false;
        UI.toast({ title: 'PROGRESS RESET', text: 'A new campaign begins' });
        this.go('MainMenu');
      },
    });
  }

  onCreate() { this.confirm = false; }

  render() {
    const s = Save.data.settings;
    const toggle = (id, label, on) => `<label class="setting"><span>${label}</span><input type="checkbox" class="switch" data-input="${id}" ${on ? 'checked' : ''}></label>`;
    const slider = (id, label, v, min = 0, max = 100, text = '') => `<label class="setting"><span>${label}</span><input type="range" min="${min}" max="${max}" value="${v}" data-input="${id}">${text ? `<em>${text}</em>` : ''}</label>`;
    const q = (id, label) => `<button class="tab ${s.quality === id ? 'on' : ''}" data-act="quality" data-arg="${id}">${label}</button>`;
    return `<div class="screen">${header('SETTINGS')}
      <div class="scroll">
        <div class="card"><div class="body">
          <h3>AUDIO</h3>
          ${toggle('music', 'Music', s.music)}
          ${slider('musicVol', 'Music volume', Math.round(s.musicVol * 100))}
          ${toggle('sfx', 'Sound effects', s.sfx)}
          ${slider('sfxVol', 'Sound volume', Math.round(s.sfxVol * 100))}
        </div></div>
        <div class="card"><div class="body">
          <h3>GRAPHICS</h3>
          <div class="setting"><span>Quality</span><div class="tabs inline">${q('low', 'LOW')}${q('medium', 'MEDIUM')}${q('high', 'HIGH')}</div></div>
          <div class="setting"><span>Fullscreen mode</span><button class="btn small" data-act="fullscreen">TOGGLE</button></div>
        </div></div>
        <div class="card"><div class="body">
          <h3>CONTROLS</h3>
          ${slider('sensitivity', 'Touch / drag sensitivity', Math.round(s.sensitivity * 100), 50, 200, s.sensitivity.toFixed(1) + 'x')}
        </div></div>
        <div class="card danger"><div class="body">
          <h3>RESET PROGRESS</h3>
          ${this.confirm
            ? `<p>This permanently erases coins, money, weapons, ships, upgrades, missions and unlocked levels. It cannot be undone.</p>
               <div class="row"><button class="btn" data-act="cancelReset">CANCEL</button><button class="btn warn" data-act="doReset">YES, ERASE EVERYTHING</button></div>`
            : `<div class="setting"><span>Start the campaign from zero</span><button class="btn warn small" data-act="askReset">RESET…</button></div>`}
        </div></div>
        ${Save.storageOk ? '' : '<p class="muted center">⚠ This browser is blocking storage — progress will not survive closing the tab.</p>'}
      </div></div>`;
  }
}

export class HowToPlayScene extends MenuScene {
  constructor() { super('HowToPlay'); }

  render() {
    const row = (k, v) => `<div class="setting"><span>${v}</span><kbd>${k}</kbd></div>`;
    return `<div class="screen">${header('HOW TO PLAY')}
      <div class="scroll">
        <div class="card"><div class="body">
          <h3>YOUR MISSION</h3>
          <p>Each galaxy has <b>5 episodes</b>. Clear the enemy waves of episodes 1–4, then destroy the <b>Galaxy Commander</b> in episode 5 to unlock the next galaxy.</p>
        </div></div>
        <div class="card"><div class="body">
          <h3>DESKTOP</h3>
          ${row('← ↑ ↓ →  /  W A S D', 'Move')}${row('SPACE', 'Shoot (hold)')}${row('X', 'Missile salvo (special)')}${row('SHIFT', 'Shield on / off')}${row('Q / E', 'Switch weapon')}${row('P / ESC', 'Pause')}
          <p class="muted small">You can also hold the mouse button and drag to fly.</p>
        </div></div>
        <div class="card"><div class="body">
          <h3>MOBILE</h3>
          ${row('DRAG', 'Fly — drag anywhere on the screen')}${row('AUTO', 'Auto-fire on / off')}${row('🚀', 'Missile salvo')}${row('🛡', 'Shield on / off')}${row('WEAPON', 'Switch weapon')}
        </div></div>
        <div class="card"><div class="body">
          <h3>SURVIVE</h3>
          <p>The <b>shield</b> absorbs shots while it is on but drains energy — switch it on for dangerous moments and let it recharge.</p>
          <p>Collect pickups: <span class="c-coin">◉ coins</span>, <span class="c-money">◆ money</span>, health, shield energy, weapon power, missiles and invincibility.</p>
          <p><b style="color:#3fe0ff">Gun pickups</b> add one extra bullet to every shot (up to 6). <b style="color:#ff4fd8">Weapon crates</b> fall in as the battle goes on — each one moves you up to the next, stronger weapon. Both last until your ship is destroyed.</p>
        </div></div>
        <div class="card"><div class="body">
          <h3>GROW STRONGER</h3>
          <p>Spend <span class="c-coin">◉ coins</span> on weapons and upgrades in the <b>Weapon Shop</b>. <span class="c-money">◆ Money</span> comes from commanders, levels and missions and buys advanced gear and rare ships in the <b>Hangar</b>.</p>
          <p>If a commander is too strong: upgrade, then try again — nothing you bought is ever lost.</p>
        </div></div>
      </div></div>`;
  }
}
