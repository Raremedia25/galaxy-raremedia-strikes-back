// Spaceship hangar: preview, buy, equip fighters and upgrade ship statistics.
import { SHIPS, SHIP_BY_ID } from '../data/spaceships.js';
import { SHIP_UPGRADES } from '../data/upgrades.js';
import { Save } from '../systems/SaveManager.js';
import { Currency, priceText } from '../systems/CurrencySystem.js';
import { Hangar, Upgrades, computeStats } from '../systems/UpgradeSystem.js';
import { Audio } from '../systems/AudioManager.js';
import { textureUrl } from '../assets/TextureFactory.js';
import { UI } from '../ui/DomUI.js';
import { header, statBar, upgradeCard, tabs } from '../ui/UpgradeInterface.js';
import { MenuScene } from './MenuScene.js';

export class HangarScene extends MenuScene {
  constructor() {
    super('Hangar');
    this.tab = 'ships';
    const done = (res, okText) => {
      if (res.ok) { Audio.sfx(okText.includes('PURCHASED') ? 'purchase' : 'upgrade'); UI.toast({ title: okText, text: 'Saved to your profile' }); }
      else { Audio.sfx('deny'); UI.toast({ title: 'NOT AVAILABLE', text: res.reason }); }
      this.refresh();
    };
    Object.assign(this.actions, {
      tab: (t) => { this.tab = t; this.show(); },
      view: (id) => { this.viewing = id; this.refresh(); },
      buyShip: (id) => done(Hangar.buy(id), 'SPACESHIP PURCHASED'),
      equipShip: (id) => { if (Hangar.select(id)) Audio.sfx('equip'); this.refresh(); },
      buyUpgrade: (id) => done(Upgrades.buy(id), 'UPGRADE INSTALLED'),
    });
  }

  onCreate() { this.viewing = Save.data.ships.selected; this.tab = 'ships'; }

  shipsTab() {
    const ship = SHIP_BY_ID[this.viewing] || SHIPS[0];
    const st = computeStats(ship.id);
    const owned = Hangar.owned(ship.id), selected = Save.data.ships.selected === ship.id;
    const lock = Hangar.lockReason(ship.id), price = Hangar.price(ship.id);
    let action;
    if (selected) action = '<span class="tag ok big">EQUIPPED</span>';
    else if (owned) action = `<button class="btn big primary" data-act="equipShip" data-arg="${ship.id}">EQUIP THIS SHIP</button>`;
    else if (lock) action = `<span class="tag big">🔒 ${lock}</span><div class="muted small">then ${priceText(price)}</div>`;
    else action = `<button class="btn big buy ${Currency.canAfford(price) ? '' : 'disabled'}" data-act="buyShip" data-arg="${ship.id}">BUY ${priceText(price)}</button>`;

    const thumbs = SHIPS.map((s) => {
      const o = Hangar.owned(s.id);
      return `<button class="thumb ${s.id === ship.id ? 'on' : ''} ${o ? '' : 'locked'}" data-act="view" data-arg="${s.id}" data-quiet="1">
        <img src="${textureUrl(this, 'ship_' + s.id)}" alt="${s.name}">${Save.data.ships.selected === s.id ? '<i>✔</i>' : o ? '' : '<i>🔒</i>'}</button>`;
    }).join('');

    return `<div class="showcase" style="--accent:${ship.art.accent}">
        <div class="pad"></div>
        <img class="float" src="${textureUrl(this, 'ship_' + ship.id)}" alt="${ship.name}">
      </div>
      <h3 class="center">${ship.name}</h3>
      <div class="card">
        <div class="body">
          ${statBar('HEALTH', st.maxHealth, 400, st.maxHealth)}
          ${statBar('SPEED', st.speed, 760, Math.round(st.speed))}
          ${statBar('DAMAGE', st.damageMul, 3.4, 'x' + st.damageMul.toFixed(2))}
          ${statBar('SHIELD', st.shieldCap, 480, st.shieldCap)}
          <div class="ability"><b>★ ${ship.ability.name}</b> — ${ship.ability.desc}</div>
        </div>
      </div>
      <div class="center action">${action}</div>
      <div class="thumbs">${thumbs}</div>`;
  }

  render() {
    const body = this.tab === 'ships'
      ? this.shipsTab()
      : `<p class="muted small center">Ship upgrades are permanent and apply to every fighter you own.</p>${SHIP_UPGRADES.map(upgradeCard).join('')}`;
    return `<div class="screen">${header('SPACESHIP HANGAR')}
      ${tabs([['ships', 'FIGHTERS'], ['upgrades', 'SHIP UPGRADES']], this.tab)}
      <div class="scroll">${body}</div>
      <div class="foot"><button class="btn big primary" data-act="launch">▶ LAUNCH MISSION</button></div>
    </div>`;
  }
}
