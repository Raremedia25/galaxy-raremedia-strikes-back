// Upgrade purchases (shop + ship), ship ownership and the derived player stats.
import { BALANCE } from '../gameConfig.js';
import { Save } from './SaveManager.js';
import { Currency } from './CurrencySystem.js';
import { Achievements } from './AchievementManager.js';
import { Rewards } from './RewardSystem.js';
import { UPGRADE_BY_ID } from '../data/upgrades.js';
import { SHIPS, SHIP_BY_ID } from '../data/spaceships.js';

export const Upgrades = {
  level(id) { return Save.data.upgrades[id] || 0; },

  /** { coins } or { money } for the next level, or null when maxed. */
  cost(id) {
    const def = UPGRADE_BY_ID[id], lvl = this.level(id);
    if (!def || lvl >= BALANCE.maxUpgradeLevel) return null;
    const amount = Math.max(1, Math.round(BALANCE.upgradeCosts[lvl] * def.costMul));
    return { [def.currency]: amount };
  },

  buy(id) {
    const price = this.cost(id);
    if (!price) return { ok: false, reason: 'Already at maximum level' };
    if (!Currency.spend(price)) return { ok: false, reason: 'Not enough currency' };
    Save.data.upgrades[id] = this.level(id) + 1;
    Save.save(true);
    Achievements.check();
    return { ok: true };
  },
};

export const Hangar = {
  owned(id) { return Save.data.ships.owned.includes(id); },

  /** Returns a text reason if the ship cannot be bought yet, else ''. */
  lockReason(id) {
    const u = SHIP_BY_ID[id].unlock, s = Save.data;
    if (u.reqLevel && s.unlockedLevel < u.reqLevel) return `Reach Level ${u.reqLevel}`;
    if (u.reqBoss && s.stats.bosses < u.reqBoss) return `Defeat ${u.reqBoss} commanders (${s.stats.bosses}/${u.reqBoss})`;
    return '';
  },

  price(id) { const u = SHIP_BY_ID[id].unlock; return { coins: u.coins || 0, money: u.money || 0 }; },

  buy(id) {
    if (this.owned(id)) return { ok: false, reason: 'Already owned' };
    const lock = this.lockReason(id);
    if (lock) return { ok: false, reason: lock };
    if (!Currency.spend(this.price(id))) return { ok: false, reason: 'Not enough currency' };
    Save.data.ships.owned.push(id);
    Save.data.ships.selected = id;
    Rewards.purchaseGift();
    Save.save(true);
    Achievements.check();
    return { ok: true };
  },

  select(id) {
    if (!this.owned(id)) return false;
    Save.data.ships.selected = id;
    Save.save(true);
    return true;
  },
};

/** Everything the Player entity needs, derived from the selected ship + upgrades. */
export function computeStats(shipId = Save.data.ships.selected) {
  const ship = SHIP_BY_ID[shipId] || SHIPS[0];
  const L = (id) => Upgrades.level(id);
  const P = BALANCE.player;
  const ap = 1 + 0.08 * L('ability');
  const ab = ship.ability.id;

  const st = {
    ship,
    maxHealth: Math.round(ship.health * (1 + 0.1 * L('health'))),
    speed: P.baseSpeed * ship.speed * (1 + 0.04 * L('speed')),
    damageTakenMul: 1 - 0.04 * L('armor'),
    shieldCap: Math.round(ship.shield * (1 + 0.12 * L('shield'))),
    shieldRecharge: P.shieldRechargePerSec * (1 + 0.15 * L('recharge')),
    damageMul: ship.damage * (1 + 0.06 * L('damage')),
    fireRateMul: 1 + 0.045 * L('fireRate'),
    projSpeedMul: 1 + 0.05 * L('projSpeed'),
    multishot: 0.1 * L('multishot'),
    missileDamage: P.baseMissileDamage * (1 + 0.25 * L('missileDmg')) * ship.damage,
    missileCap: P.baseMissileCap + L('missileCap'),
    beamMul: 1 + 0.12 * L('beam'),
    critChance: 0.05 + 0.03 * L('crit'),
    critMul: 2 + 0.15 * L('crit'),
    evade: 0, enemyBulletMul: 1, revives: 0, reviveHealth: 0.5, salvoMul: 1,
  };
  if (ab === 'recovery') st.shieldRecharge *= 1 + 0.3 * ap;
  if (ab === 'overdrive') st.fireRateMul *= 1 + 0.15 * ap;
  if (ab === 'phase') st.evade = Math.min(0.5, 0.15 * ap);
  if (ab === 'crit') st.critChance += 0.15 * ap;
  if (ab === 'fortress') st.damageTakenMul *= 1 - Math.min(0.6, 0.25 * ap);
  if (ab === 'warp') st.enemyBulletMul = 1 - Math.min(0.5, 0.2 * ap);
  if (ab === 'rebirth') { st.revives = 1; st.reviveHealth = Math.min(1, 0.5 * ap); }
  if (ab === 'nova') { st.salvoMul = 2; st.missileDamage *= ap; }
  st.critChance = Math.min(0.8, st.critChance);
  return st;
}
