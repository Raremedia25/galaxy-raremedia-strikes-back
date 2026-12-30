// Free gifts for coming back: one per day (with a 7-day streak), one per week, one per month.
// Amounts are in gameConfig.js (GAME.GIFTS). Dates use the phone's own clock.
import { GAME } from '../gameConfig.js';
import { Save, Bus } from './SaveManager.js';
import { Currency, priceText } from './CurrencySystem.js';

const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monday = (d) => { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate()); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; };
const keyOf = (kind, d) => (kind === 'daily' ? dayKey(d) : kind === 'weekly' ? dayKey(monday(d)) : `${d.getFullYear()}-${pad(d.getMonth() + 1)}`);

/** Start of the next day / week (Monday) / month. */
function nextStart(kind, d) {
  if (kind === 'daily') return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  if (kind === 'weekly') { const m = monday(d); m.setDate(m.getDate() + 7); return m; }
  return new Date(d.getFullYear(), d.getMonth() + 1, 1);
}

function waitText(ms) {
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
  return h >= 48 ? `${Math.floor(h / 24)} days` : h >= 1 ? `${h}h ${pad(m)}m` : `${Math.max(1, m)} min`;
}

export const Rewards = {
  KINDS: ['daily', 'weekly', 'monthly'],

  /** Streak day (1-7) the next daily gift would be. */
  nextStreak(now = new Date()) {
    const r = Save.data.rewards, y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    return r.daily === dayKey(y) ? (r.streak % GAME.GIFTS.daily.length) + 1 : 1;
  },

  status(kind, now = new Date()) {
    const ready = Save.data.rewards[kind] !== keyOf(kind, now);
    const G = GAME.GIFTS;
    const day = kind === 'daily' ? (ready ? this.nextStreak(now) : Save.data.rewards.streak || 1) : 0;
    const reward = kind === 'daily' ? G.daily[day - 1] : G[kind];
    return { kind, ready, reward, day, wait: ready ? '' : waitText(nextStart(kind, now) - now) };
  },

  /** Give a gift right now and announce it with a toast. */
  bonus(title, reward) {
    Currency.grant(reward);
    Save.save();
    setTimeout(() => Bus.emit('toast', { title, text: `You received ${priceText(reward)}`, sfx: 'coin' }), 900);
    return reward;
  },
  purchaseGift() { return this.bonus('PURCHASE REWARD', GAME.GIFTS.purchase); },
  upgradeGift(newLevel) {
    const big = GAME.GIFTS.upgradeMilestone[newLevel];
    return this.bonus(big ? `LEVEL ${newLevel} UPGRADE REWARD` : 'WEAPON UPGRADE REWARD', big || GAME.GIFTS.upgrade);
  },
  /** First time a level is finished (shown on the victory screen, no toast). */
  levelGift(level) {
    const g = GAME.GIFTS.level, reward = { coins: g.coins * level, money: g.money * level };
    Currency.grant(reward);
    return reward;
  },

  readyCount() { return this.KINDS.filter((k) => this.status(k).ready).length; },

  claim(kind, now = new Date()) {
    const st = this.status(kind, now);
    if (!st.ready) return null;
    const r = Save.data.rewards;
    if (kind === 'daily') r.streak = st.day;
    r[kind] = keyOf(kind, now);
    Currency.grant(st.reward);
    Save.save(true);
    return st;
  },
};
