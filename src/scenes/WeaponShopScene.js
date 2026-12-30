// Weapon shop: buy / equip weapons, upgrade each weapon (10 levels) and global weapon upgrades.
import { BALANCE } from '../gameConfig.js';
import { WEAPONS } from '../data/weapons.js';
import { SHOP_UPGRADES } from '../data/upgrades.js';
import { Save } from '../systems/SaveManager.js';
import { Currency, priceText } from '../systems/CurrencySystem.js';
import { Weapons } from '../systems/WeaponSystem.js';
import { Upgrades } from '../systems/UpgradeSystem.js';
import { Audio } from '../systems/AudioManager.js';
import { textureUrl, weaponTexture, weaponTier, TIER_NAMES, WEAPON_TYPE } from '../assets/TextureFactory.js';
import { UI, esc } from '../ui/DomUI.js';
import { GAME } from '../gameConfig.js';
import { playerId, momoPrice, momoDial, requestApproval } from '../systems/MomoUnlock.js';
import { header, pips, upgradeCard, tabs } from '../ui/UpgradeInterface.js';
import { MenuScene } from './MenuScene.js';

export class WeaponShopScene extends MenuScene {
  constructor() {
    super('WeaponShop');
    this.tab = 'weapons';
    const done = (res, okText) => {
      if (res.ok) { Audio.sfx(okText.includes('PURCHASED') ? 'purchase' : 'upgrade'); UI.toast({ title: okText, text: 'Saved to your profile' }); }
      else { Audio.sfx('deny'); UI.toast({ title: 'NOT AVAILABLE', text: res.reason }); }
      this.refresh();
    };
    Object.assign(this.actions, {
      tab: (t) => { this.tab = t; this.show(); },
      buyWeapon: (id) => done(Weapons.buy(id), 'WEAPON PURCHASED'),
      upgradeWeapon: (id) => done(Weapons.upgrade(id), 'WEAPON UPGRADED'),
      equip: (id) => { Weapons.equip(id); Audio.sfx('equip'); this.refresh(); },
      momo: (id) => { this.momoId = id; Audio.sfx('equip'); this.show(); },
      momoBack: () => { this.momoId = null; this.show(); },
      momoPaid: async (id) => {
        const w = WEAPONS.find((x) => x.id === id), phone = (document.getElementById('momoPhone') || {}).value || '';
        try { await requestApproval(id, w.name, phone); Audio.sfx('upgrade'); UI.toast({ title: 'SENT FOR APPROVAL', text: 'The weapon unlocks as soon as your payment is approved' }); }
        catch (e) { Audio.sfx('deny'); UI.toast({ title: 'NOT SENT', text: e.message }); }
        if (this.scene.isActive()) this.show();
      },
      momoCheck: async () => { const got = await Weapons.collectApproved(); if (!got.length) UI.toast({ title: 'STILL WAITING', text: 'Your payment is not approved yet' }); if (this.scene.isActive()) this.show(); },
      momoRedeem: (id) => {
        const res = Weapons.redeem(id, (document.getElementById('momoCode') || {}).value || '');
        if (res.ok) this.momoId = null;
        done(res, 'WEAPON PURCHASED');
        if (res.ok) this.show();
      },
      buyUpgrade: (id) => done(Upgrades.buy(id), 'UPGRADE INSTALLED'),
    });
  }

  onCreate() {            // pick up weapons whose payment was approved while the player was away
    Weapons.collectApproved().then((got) => { if (got.length && this.scene.isActive()) this.show(); });
    this.pollTimer = this.time.addEvent({ delay: 20000, loop: true, callback: () => Weapons.collectApproved().then((got) => { if (got.length && this.scene.isActive()) this.show(); }) });
  }

  weaponCard(w) {
    const owned = Weapons.owned(w.id), lvl = Weapons.level(w.id), equipped = Save.data.weapons.equipped === w.id;
    const lock = Weapons.lockReason(w.id);
    const shots = { single: 1, double: 2, triple: 3, fan5: 5, ultimate: 7 }[w.pattern];
    const dmgNow = Weapons.damageAt(w.id, Math.max(1, lvl));
    const stats = `<div class="specs"><span>DMG <b>${dmgNow}${shots > 1 ? ' ×' + shots : ''}</b></span><span>RATE <b>${(1000 / w.fireMs).toFixed(1)}/s</b></span><span>SPEED <b>${w.speed}</b></span><span>RANGE <b>${w.range}</b></span></div>`;
    let action;
    if (!owned) {
      action = lock
        ? `<div class="row"><span class="tag">🔒 ${lock}</span>${momoPrice(w.id) ? `<button class="btn buy momo" data-act="momo" data-arg="${w.id}">${Save.data.momo.pending[w.id] ? '⏳ WAITING APPROVAL' : `${w.legend ? 'BUY' : 'GET NOW'} · ${momoPrice(w.id)} RWF`}</button>` : `<span class="muted">${priceText(w.price)}</span>`}</div>`
        : `<div class="row"><span class="muted small">${Currency.canAfford(w.price) ? 'Unlock requirement met' : 'Not enough coins?'}</span><button class="btn buy ${Currency.canAfford(w.price) ? '' : 'disabled'}" data-act="buyWeapon" data-arg="${w.id}">BUY ${priceText(w.price)}</button></div>
           ${!Currency.canAfford(w.price) && momoPrice(w.id) ? `<div class="row"><span class="muted small">Get it now with mobile money</span><button class="btn buy momo" data-act="momo" data-arg="${w.id}">GET NOW · ${momoPrice(w.id)} RWF</button></div>` : ''}`;
    } else {
      const price = Weapons.upgradeCost(w.id);
      const up = price
        ? `<div class="row"><span class="vals">LV ${lvl} → ${lvl + 1} · DMG ${dmgNow} <u>→ ${Weapons.damageAt(w.id, lvl + 1)}</u></span>
           <button class="btn buy ${Currency.canAfford(price) ? '' : 'disabled'}" data-act="upgradeWeapon" data-arg="${w.id}">${priceText(price)}</button></div>`
        : `<div class="row"><span class="vals">LV ${BALANCE.maxUpgradeLevel} · DMG ${dmgNow}</span><span class="tag ok">MAXED</span></div>`;
      action = `${pips(lvl)}${up}`;
    }
    const shown = Math.max(1, lvl), tier = weaponTier(shown);
    const nextLook = [4, 7, 10].find((l) => l > shown);
    return `<div class="card weapon ${equipped ? 'active' : ''} ${!owned && lock ? 'locked' : ''}">
      <div class="wimg t${tier}"><img src="${textureUrl(this, weaponTexture(this, w.id, shown))}" alt="${w.name}">
        <span>${TIER_NAMES[tier]}</span>${owned && nextLook ? `<small>new model at LV ${nextLook}</small>` : ''}</div>
      <div class="body">
        <div class="row"><b>${w.legend ? '<i class="legend">LEGENDARY</i> ' : ''}${w.name}</b>${equipped ? '<span class="tag ok">EQUIPPED</span>' : owned ? `<button class="btn small" data-act="equip" data-arg="${w.id}">EQUIP</button>` : ''}</div>
        <div class="desc"><span class="wtype">${WEAPON_TYPE[w.id]}</span> ${w.effect}</div>
        ${stats}${action}
      </div></div>`;
  }

  /** Pay-by-MoMo screen for a weapon above the player's level. */
  momoScreen(w) {
    const M = GAME.MOMO, pid = playerId(), price = momoPrice(w.id), dial = momoDial(w.id), waiting = !!Save.data.momo.pending[w.id];
    const msg = encodeURIComponent(`Hello, I paid ${price} RWF to MoMo code ${M.code} for the weapon "${w.name}". My Player ID is ${pid}. Please send my unlock code.`);
    return `<div class="screen">${header('GET WEAPON NOW')}
      <div class="scroll"><div class="card momo-card">
        <div class="wimg t3"><img src="${textureUrl(this, weaponTexture(this, w.id, 1))}" alt="${w.name}"></div>
        <h3>${w.name}</h3><p class="muted small center">${WEAPON_TYPE[w.id]} · ${w.effect}</p>
        <ol class="momo-steps">
          <li>Pay <b>${price} RWF</b> with MTN MoMo to pay code <b class="big">${M.code}</b> (${M.name}).<br><a class="btn small" data-quiet href="tel:${dial.replace('#', '%23')}">DIAL ${dial}</a></li>
          ${waiting ? `<li><b class="wait">⏳ PAYMENT SENT — WAITING FOR APPROVAL</b><br>Your weapon unlocks by itself when the payment is approved.<br><button class="btn small" data-act="momoCheck">↻ CHECK NOW</button></li>`
            : `<li>Type the phone number you paid with, then send it for approval:<br><input id="momoPhone" class="momo-input phone" inputmode="tel" maxlength="15" placeholder="07XXXXXXXX" value="${esc(Save.data.momo.phone || '')}"><br><button class="btn big primary" data-act="momoPaid" data-arg="${w.id}">✔ I HAVE PAID</button></li>`}
        </ol>
        <details class="momo-alt"><summary>No internet approval? Use a WhatsApp code</summary>
          <p class="small">Send the payment message and your Player ID <b>${pid}</b> on WhatsApp ${GAME.CONTACT.phone}, then type the code you receive.</p>
          <a class="btn small" data-quiet target="_blank" rel="noopener" href="https://wa.me/${M.whatsapp}?text=${msg}">OPEN WHATSAPP</a>
          <input id="momoCode" class="momo-input" inputmode="numeric" maxlength="6" placeholder="000000">
          <button class="btn" data-act="momoRedeem" data-arg="${w.id}">UNLOCK WITH CODE</button>
        </details>
        <button class="btn" data-act="momoBack">◀ BACK TO SHOP</button>
        <p class="muted small center">${w.legend ? 'This legendary weapon can only be bought with MoMo Pay.' : Weapons.lockReason(w.id) ? `Or keep playing: you can buy this weapon with coins when you ${Weapons.lockReason(w.id).toLowerCase()}.` : `Or keep playing and buy it with coins: ${priceText(w.price)}.`}</p>
      </div></div></div>`;
  }

  render() {
    const mw = this.momoId && WEAPONS.find((x) => x.id === this.momoId);
    if (mw && !Weapons.owned(mw.id)) return this.momoScreen(mw);
    const body = this.tab === 'weapons'
      ? WEAPONS.map((w) => this.weaponCard(w)).join('')
      : `<p class="muted small center">These upgrades apply to every weapon and are saved permanently.</p>${SHOP_UPGRADES.map(upgradeCard).join('')}`;
    return `<div class="screen">${header('WEAPON SHOP')}
      ${tabs([['weapons', 'WEAPONS'], ['upgrades', 'UPGRADES']], this.tab)}
      <div class="scroll">${body}</div>
      <div class="foot"><button class="btn big primary" data-act="launch">▶ LAUNCH MISSION</button></div>
    </div>`;
  }
}
