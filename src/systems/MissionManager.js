// Mission + daily challenge progress. Call Missions.record(stat, amount) from gameplay.
import { Save, Bus } from './SaveManager.js';
import { Currency } from './CurrencySystem.js';
import { Achievements } from './AchievementManager.js';
import { MISSIONS, DAILY_POOL, DAILY_COUNT } from '../data/missions.js';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function seeded(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
}

export const Missions = {
  ensureDaily() {
    const d = Save.data.daily, t = today();
    if (d.date !== t) { d.date = t; d.progress = {}; d.claimed = []; Save.save(); }
    return d;
  },

  dailyList() {
    const d = this.ensureDaily();
    const rnd = seeded(d.date);
    const pool = [...DAILY_POOL];
    const picked = [];
    while (picked.length < DAILY_COUNT && pool.length) picked.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    return picked.map((m) => ({
      ...m, daily: true,
      progress: Math.min(m.target, d.progress[m.stat] || 0),
      claimed: d.claimed.includes(m.id),
    }));
  },

  missionList() {
    const s = Save.data;
    return MISSIONS.map((m) => ({
      ...m,
      progress: Math.min(m.target, s.stats[m.stat] || 0),
      claimed: s.missions.claimed.includes(m.id),
    }));
  },

  record(stat, amount = 1) {
    const s = Save.data;
    s.stats[stat] = (s.stats[stat] || 0) + amount;
    const d = this.ensureDaily();
    d.progress[stat] = (d.progress[stat] || 0) + amount;
    Achievements.check();
    Save.save();
  },

  claimableCount() {
    return [...this.dailyList(), ...this.missionList()].filter((m) => !m.claimed && m.progress >= m.target).length;
  },

  /** Pays a reward exactly once. Returns the reward or null. */
  claim(id) {
    const m = [...this.dailyList(), ...this.missionList()].find((x) => x.id === id);
    if (!m || m.claimed || m.progress < m.target) return null;
    const list = m.daily ? Save.data.daily.claimed : Save.data.missions.claimed;
    if (list.includes(id)) return null;
    list.push(id);            // mark first, then pay — a double click cannot pay twice
    Save.save(true);
    Currency.grant(m.reward);
    Bus.emit('toast', { title: 'MISSION COMPLETE', text: m.desc });
    return m.reward;
  },
};
