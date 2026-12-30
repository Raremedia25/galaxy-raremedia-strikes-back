// Achievements unlock automatically; the reward is paid once and the unlock is saved.
import { Save, Bus } from './SaveManager.js';
import { Currency } from './CurrencySystem.js';
import { ACHIEVEMENTS } from '../data/missions.js';

export const Achievements = {
  list() {
    const s = Save.data;
    return ACHIEVEMENTS.map((a) => {
      const [cur, target] = a.check(s);
      return { ...a, current: Math.min(cur || 0, target), target, unlocked: s.achievements.unlocked.includes(a.id) };
    });
  },

  check() {
    const s = Save.data;
    for (const a of ACHIEVEMENTS) {
      if (s.achievements.unlocked.includes(a.id)) continue;
      const [cur, target] = a.check(s);
      if ((cur || 0) >= target) {
        s.achievements.unlocked.push(a.id);
        Save.save(true);
        Currency.grant(a.reward);
        Bus.emit('toast', { title: 'ACHIEVEMENT UNLOCKED', text: `${a.icon} ${a.name}`, sfx: 'upgrade' });
      }
    }
  },
};
