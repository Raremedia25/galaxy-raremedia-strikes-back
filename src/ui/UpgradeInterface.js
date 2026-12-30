// Shared HTML builders for the shop / hangar screens.
import { BALANCE } from '../gameConfig.js';
import { Save } from '../systems/SaveManager.js';
import { Currency, fmt, priceText } from '../systems/CurrencySystem.js';
import { Upgrades } from '../systems/UpgradeSystem.js';

export function wallet() {
  return `<div class="wallet"><span class="c-coin">◉ ${fmt(Save.data.coins)}</span><span class="c-money">◆ ${fmt(Save.data.money)}</span></div>`;
}

export function header(title) {
  return `<div class="hdr"><button class="btn small" data-act="back">◀ BACK</button><h2>${title}</h2>${wallet()}</div>`;
}

export function pips(level, max = BALANCE.maxUpgradeLevel) {
  let s = '<div class="pips">';
  for (let i = 0; i < max; i++) s += `<i class="${i < level ? 'on' : ''}"></i>`;
  return s + '</div>';
}

export function statBar(label, value, max, text) {
  const pct = Math.max(4, Math.min(100, (value / max) * 100));
  return `<div class="stat"><span>${label}</span><div class="bar"><i style="width:${pct}%"></i></div><em>${text ?? value}</em></div>`;
}

/** Card for a 10-level upgrade: current level → next level, value now → value next, price, buy button. */
export function upgradeCard(def) {
  const lvl = Upgrades.level(def.id), price = Upgrades.cost(def.id);
  const maxed = !price, afford = price && Currency.canAfford(price);
  return `<div class="card up">
    <div class="ico">${def.icon}</div>
    <div class="body">
      <div class="row"><b>${def.name}</b><span class="lvl">${maxed ? 'MAX' : `LV ${lvl} → ${lvl + 1}`}</span></div>
      <div class="desc">${def.desc}</div>
      ${pips(lvl)}
      <div class="row"><span class="vals">${def.fmt(lvl)}${maxed ? '' : ` <u>→ ${def.fmt(lvl + 1)}</u>`}</span>
      ${maxed ? '<span class="tag ok">MAXED</span>' : `<button class="btn buy ${afford ? '' : 'disabled'}" data-act="buyUpgrade" data-arg="${def.id}">${priceText(price)}</button>`}</div>
    </div></div>`;
}

export function tabs(list, active) {
  return `<div class="tabs">${list.map(([id, label]) => `<button class="tab ${id === active ? 'on' : ''}" data-act="tab" data-arg="${id}">${label}</button>`).join('')}</div>`;
}
