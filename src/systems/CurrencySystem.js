// Coins + money. Balances can never go negative: every spend is checked first.
import { Save, Bus } from './SaveManager.js';
import { Missions } from './MissionManager.js';

const clean = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

export const Currency = {
  get coins() { return Save.data.coins; },
  get money() { return Save.data.money; },

  /** Gameplay earnings: counts toward missions and achievements. */
  earn({ coins = 0, money = 0 } = {}) {
    coins = clean(coins); money = clean(money);
    if (!coins && !money) return;
    Save.data.coins += coins;
    Save.data.money += money;
    if (coins) Missions.record('coinsEarned', coins);
    if (money) Missions.record('moneyEarned', money);
    Save.save();
    Bus.emit('currency');
  },

  /** Reward payouts (missions, achievements): do not feed "collect coins" goals. */
  grant({ coins = 0, money = 0 } = {}) {
    coins = clean(coins); money = clean(money);
    Save.data.coins += coins;
    Save.data.money += money;
    Save.save(true);
    Bus.emit('currency');
  },

  canAfford({ coins = 0, money = 0 } = {}) {
    return Save.data.coins >= clean(coins) && Save.data.money >= clean(money);
  },

  /** Returns false (and changes nothing) when the player cannot pay. */
  spend(price = {}) {
    const coins = clean(price.coins), money = clean(price.money);
    if (!this.canAfford({ coins, money })) return false;
    Save.data.coins -= coins;
    Save.data.money -= money;
    Save.save(true);
    Bus.emit('currency');
    return true;
  },
};

export const fmt = (n) => Math.floor(n).toLocaleString('en-US');
export function priceText(p = {}) {
  const parts = [];
  if (p.coins) parts.push(`<span class="c-coin">◉ ${fmt(p.coins)}</span>`);
  if (p.money) parts.push(`<span class="c-money">◆ ${fmt(p.money)}</span>`);
  return parts.join(' ') || 'FREE';
}
