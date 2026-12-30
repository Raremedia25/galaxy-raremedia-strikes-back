// Persistent, versioned save data in LocalStorage (with an in-memory fallback).
import { GAME } from '../gameConfig.js';

export const Bus = new Phaser.Events.EventEmitter(); // 'currency', 'toast'

const defaults = () => ({
  version: GAME.SAVE_VERSION,
  profile: { name: 'PILOT', created: Date.now() },
  coins: 0,
  money: 0,
  unlockedLevel: 1,
  currentLevel: 1,
  episodes: {},            // level -> episodes completed (0-5)
  bestScores: {},          // level -> best score
  bossesDefeated: {},      // boss id -> times defeated
  weapons: { owned: { laser: 1 }, equipped: 'laser' },   // id -> upgrade level
  upgrades: {},            // upgrade id -> level (shop + ship upgrades)
  ships: { owned: ['falcon'], selected: 'falcon' },
  stats: {
    kills: 0, eliteKills: 0, miniBosses: 0, bosses: 0, episodes: 0, levels: 0,
    coinsEarned: 0, moneyEarned: 0, pickups: 0, specials: 0, flawlessLevels: 0, deaths: 0, runs: 0, playSec: 0,
  },
  missions: { claimed: [] },
  daily: { date: '', progress: {}, claimed: [] },
  achievements: { unlocked: [] },
  rewards: { daily: '', streak: 0, weekly: '', monthly: '' },
  momo: { pending: {}, phone: '' },      // weapon id -> time a payment was sent for approval   // last day / week / month a free gift was taken
  settings: { music: true, sfx: true, musicVol: 0.55, sfxVol: 0.8, quality: 'high', sensitivity: 1, autoFire: null },
});

// Fill anything missing in `target` from `base` (keeps unknown keys the player already has).
function merge(base, target) {
  if (base === null) return target === undefined ? null : target;   // e.g. settings.autoFire: null = "decide by device", else the player's choice
  if (Array.isArray(base)) return Array.isArray(target) ? target : base;
  if (base && typeof base === 'object') {
    const out = { ...(target && typeof target === 'object' ? target : {}) };
    for (const k of Object.keys(base)) out[k] = merge(base[k], out[k]);
    return out;
  }
  return target === undefined || target === null || typeof target !== typeof base ? base : target;
}

function sanitize(d) {
  const num = (v, min = 0) => (Number.isFinite(v) ? Math.max(min, Math.floor(v)) : min);
  d.coins = num(d.coins);
  d.money = num(d.money);
  d.unlockedLevel = num(d.unlockedLevel, 1);
  d.currentLevel = Math.min(num(d.currentLevel, 1), d.unlockedLevel);
  if (!d.weapons.owned.laser) d.weapons.owned.laser = 1;
  if (!d.weapons.owned[d.weapons.equipped]) d.weapons.equipped = 'laser';
  if (!d.ships.owned.includes('falcon')) d.ships.owned.unshift('falcon');
  if (!d.ships.owned.includes(d.ships.selected)) d.ships.selected = 'falcon';
  return d;
}

class SaveManagerClass {
  constructor() { this.data = defaults(); this.storageOk = true; this._timer = null; }

  load() {
    try {
      const raw = localStorage.getItem(GAME.SAVE_KEY);
      if (raw) {
        let parsed = JSON.parse(raw);
        parsed = this.migrate(parsed);
        this.data = sanitize(merge(defaults(), parsed));
      }
    } catch (err) {
      console.warn('Save could not be read, starting fresh.', err);
      try { // keep the unreadable save so nothing is lost silently
        const raw = localStorage.getItem(GAME.SAVE_KEY);
        if (raw) localStorage.setItem(GAME.SAVE_KEY + '.corrupt', raw);
      } catch (e) { this.storageOk = false; }
      this.data = defaults();
    }
    this.data.version = GAME.SAVE_VERSION;
    return this.data;
  }

  migrate(d) {
    if (!d || typeof d !== 'object') return {};
    if (!d.version || d.version < 2) {
      // v1 stored ship/shop upgrades separately
      d.upgrades = { ...(d.shopUpgrades || {}), ...(d.shipUpgrades || {}), ...(d.upgrades || {}) };
      delete d.shopUpgrades; delete d.shipUpgrades;
    }
    return d;
  }

  /** Debounced write; pass true for purchases / rewards that must hit disk now. */
  save(now = false) {
    if (now) { clearTimeout(this._timer); this._timer = null; this.flush(); return; }
    if (this._timer) return;
    this._timer = setTimeout(() => { this._timer = null; this.flush(); }, 800);
  }

  flush() {
    try {
      localStorage.setItem(GAME.SAVE_KEY, JSON.stringify(this.data));
      this.storageOk = true;
    } catch (err) {
      if (this.storageOk) console.warn('Progress could not be saved (storage unavailable).', err);
      this.storageOk = false;
    }
  }

  reset() {
    const settings = this.data.settings;
    this.data = defaults();
    this.data.settings = settings;   // keep audio/graphics preferences
    this.save(true);
    Bus.emit('currency');
  }
}

export const Save = new SaveManagerClass();
window.addEventListener('pagehide', () => Save.flush());
