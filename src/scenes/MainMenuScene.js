// Animated main menu with the pilot profile and all nine menu entries.
import { GAME } from '../gameConfig.js';
import { getLevel } from '../data/levels.js';
import { SHIPS, SHIP_BY_ID } from '../data/spaceships.js';
import { Save } from '../systems/SaveManager.js';
import { fmt } from '../systems/CurrencySystem.js';
import { Missions } from '../systems/MissionManager.js';
import { Rewards } from '../systems/RewardSystem.js';
import { Weapons } from '../systems/WeaponSystem.js';
import { priceText } from '../systems/CurrencySystem.js';
import { Audio } from '../systems/AudioManager.js';
import { UI } from '../ui/DomUI.js';
import { LevelManager } from '../systems/LevelManager.js';
import { textureUrl } from '../assets/TextureFactory.js';
import { esc } from '../ui/DomUI.js';
import { MenuScene } from './MenuScene.js';
import { trackVisit, IS_APP, ON_NETLIFY } from '../systems/MomoUnlock.js';
import { Pilot } from '../systems/Pilot.js';
import { faceBadge } from '../assets/TextureFactory.js';

export class MainMenuScene extends MenuScene {
  constructor() {
    super('MainMenu');
    Object.assign(this.actions, {
      start: () => this.go('Gameplay', { level: Save.data.currentLevel, episode: 1 }),
      continue: () => this.go('Gameplay', LevelManager.continuePoint()),
      open: (key) => this.go(key),
      gift: (kind) => {
        const got = Rewards.claim(kind);
        if (got) { Audio.sfx('purchase'); UI.toast({ title: `${kind.toUpperCase()} REWARD`, text: `You received ${priceText(got.reward)}` }); }
        else Audio.sfx('deny');
        this.refresh();
      },
      pilot: () => {                                   // the player picks their own pilot photo from the phone or computer
        const pick = document.createElement('input');
        pick.type = 'file'; pick.accept = 'image/*';
        pick.onchange = () => Pilot.choose(this, pick.files[0])
          .then(() => { Audio.sfx('purchase'); UI.toast({ title: 'PILOT PHOTO', text: 'Your photo is now on your ship and weapons' }); if (this.scene.isActive()) this.refresh(); })
          .catch((e) => { Audio.sfx('deny'); UI.toast({ title: 'PILOT PHOTO', text: e.message }); });
        pick.click();
      },
      pilotReset: () => { Pilot.reset(this); this.refresh(); },
      nameDraft: (value) => { this.nameDraft = value; },
      nameDone: () => {                                 // first screen: the player's name
        const name = String(this.nameDraft || '').replace(/[^\w \-]/g, '').trim().slice(0, 12).toUpperCase();
        if (name.length < 2) { Audio.sfx('deny'); UI.toast({ title: 'YOUR NAME', text: 'Type your name first (at least 2 letters)' }); return; }
        Save.data.profile.name = name; Save.data.profile.named = true; Save.save(true);
        Audio.sfx('purchase'); trackVisit(); this.refresh();
      },
      rename: (value) => {
        Save.data.profile.name = value.replace(/[^\w \-]/g, '').slice(0, 12).toUpperCase() || 'PILOT';
        Save.save();
      },
    });
  }

  onCreate() {
    if (Weapons.grantAllForAdmin()) UI.toast({ title: 'ADMIN PLAY', text: 'All weapons unlocked at maximum level' });
    trackVisit();
    Weapons.collectApproved().then((got) => { if (got.length && this.scene.isActive()) this.refresh(); });
    // fighters cruising through the background
    this.flyTimer = this.time.addEvent({ delay: 2600, loop: true, callback: () => this.flyBy() });
    this.flyBy();
  }

  flyBy() {
    const ship = SHIPS[Math.floor(Math.random() * SHIPS.length)];
    const fromLeft = Math.random() < 0.5, far = Math.random() < 0.5;
    const y = 200 + Math.random() * 600;
    const img = this.add.image(fromLeft ? -60 : GAME.WIDTH + 60, y, 'ship_' + ship.id)
      .setScale(far ? 0.16 : 0.3).setAlpha(far ? 0.35 : 0.6).setDepth(far ? -70 : -60)
      .setRotation(fromLeft ? Math.PI / 2 - 0.25 : -Math.PI / 2 + 0.25);
    this.tweens.add({
      targets: img, x: fromLeft ? GAME.WIDTH + 80 : -80, y: y - 160, duration: far ? 9000 : 5200,
      onComplete: () => img.destroy(),
    });
  }

  render() {
    const d = Save.data, cont = LevelManager.continuePoint();
    if (!d.profile.named) return `<div class="screen menu-screen">
      <div class="title"><span>GALAXY</span><b>RAREMEDIA</b><span>STRIKES BACK</span></div>
      <div class="card name-gate">
        <h2>WELCOME, PILOT!</h2>
        <p class="muted">Type your name to start playing.</p>
        <input class="name big" data-input="nameDraft" maxlength="12" placeholder="YOUR NAME" value="${esc(this.nameDraft || (d.profile.name !== 'PILOT' ? d.profile.name : ''))}" aria-label="Your name" autocomplete="off">
        <button class="btn big primary" data-act="nameDone">▶ ENTER THE GAME</button>
      </div>
      <div class="foot muted"><b>${GAME.CONTACT.phone}</b> · ${GAME.CONTACT.email}</div>
    </div>`;
    const ship = SHIP_BY_ID[d.ships.selected];
    const hasProgress = d.stats.runs > 0;
    const claim = Missions.claimableCount();
    const item = (act, arg, label, badge = '') =>
      `<button class="btn menu" data-act="${act}" data-arg="${arg}">${label}${badge}</button>`;
    return `<div class="screen menu-screen">
      ${IS_APP ? '' : `<a class="btn menu getapp" href="${ON_NETLIFY ? '/api/download' : 'Galaxy-RAREMEDIA.apk'}" download>📱 DOWNLOAD ANDROID APP</a>`}
      <div class="title"><span>GALAXY</span><b>RAREMEDIA</b><span>STRIKES BACK</span></div>
      <div class="card profile">
        <img class="ship-ico float" src="${textureUrl(this, 'ship_' + ship.id)}" alt="">
        <div class="body">
          <div class="row"><input class="name" data-input="rename" maxlength="12" value="${esc(d.profile.name)}" aria-label="Pilot name">
            <span class="wallet"><span class="c-coin">◉ ${fmt(d.coins)}</span><span class="c-money">◆ ${fmt(d.money)}</span></span></div>
          <div class="pilot-row">${faceBadge(this) ? `<img class="pilot-ico" src="${textureUrl(this, faceBadge(this))}" alt="">` : ''}<button class="btn mini" data-act="pilot">📷 CHOOSE MY PILOT PHOTO</button>${Pilot.isCustom(this) ? '<button class="btn mini ghost" data-act="pilotReset">DEFAULT</button>' : ''}</div>
          <div class="grid2 muted">
            <span>Ship <b>${ship.name}</b>${Weapons.isAdmin() ? ' <b style="color:#ffc233">· ADMIN</b>' : ''}</span><span>Current level <b>${d.currentLevel}</b></span>
            <span>Enemies defeated <b>${fmt(d.stats.kills)}</b></span><span>Highest level <b>${d.unlockedLevel}</b></span>
          </div>
        </div>
      </div>
      <div class="gifts">${Rewards.KINDS.map((k) => { const g = Rewards.status(k); return `<button class="btn gift ${g.ready ? 'ready' : 'disabled'}" data-act="gift" data-arg="${k}"><b>🎁 ${k.toUpperCase()}${k === 'daily' ? ` · DAY ${g.day}` : ''}</b><span>${priceText(g.reward)}</span><small>${g.ready ? 'TAP TO CLAIM' : 'next in ' + g.wait}</small></button>`; }).join('')}</div>
      <div class="menu">
        <button class="btn big primary" data-act="start">▶ START GAME<small>Level ${d.currentLevel} · ${getLevel(d.currentLevel).name}</small></button>
        <button class="btn big ${hasProgress ? '' : 'disabled'}" data-act="continue">↻ CONTINUE GAME<small>${hasProgress ? `Level ${cont.level} · Episode ${cont.episode}` : 'No mission in progress yet'}</small></button>
        <div class="grid2">
          ${item('open', 'LevelSelect', 'SELECT LEVEL')}
          ${item('open', 'Hangar', 'SPACESHIP HANGAR')}
          ${item('open', 'WeaponShop', 'WEAPON SHOP')}
          ${item('open', 'Missions', 'MISSIONS', claim ? `<i class="badge">${claim}</i>` : '')}
          ${item('open', 'Achievements', 'ACHIEVEMENTS')}
          ${item('open', 'Settings', 'SETTINGS')}
        </div>
        ${item('open', 'HowToPlay', 'HOW TO PLAY')}
      </div>
      <div class="foot muted">Progress saves automatically on this device<br><b>${GAME.CONTACT.phone}</b> · ${GAME.CONTACT.email}</div>
    </div>`;
  }
}
