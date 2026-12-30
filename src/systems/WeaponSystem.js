// Weapon ownership / upgrades (shop side) and firing (gameplay side).
import { BALANCE, GAME } from '../gameConfig.js';
import { Save, Bus } from './SaveManager.js';
import { Currency } from './CurrencySystem.js';
import { Achievements } from './AchievementManager.js';
import { Missions } from './MissionManager.js';
import { Audio } from './AudioManager.js';
import { WEAPONS, WEAPON_BY_ID } from '../data/weapons.js';
import { playerId, unlockCode, approvalStatus } from './MomoUnlock.js';
import { Rewards } from './RewardSystem.js';
import { weaponTexture, faceBadge, weaponTier, weaponColor } from '../assets/TextureFactory.js';
const GUN_SIZE = [70, 78, 86, 96];   // the mounted weapon grows with its upgrade model: MK I, II, III, IV
import { Pilot } from './Pilot.js';

const DEG = Math.PI / 180;
// [x offset, angle in degrees from straight up]
const PATTERNS = {
  single: [[0, 0]],
  double: [[-13, 0], [13, 0]],
  triple: [[0, 0], [-10, -11], [10, 11]],
  fan5: [[0, 0], [-8, -7], [8, 7], [-16, -14], [16, 14]],
  ultimate: [[0, 0], [-8, -6], [8, 6], [-16, -12], [16, 12], [-24, -18], [24, 18]],
};

export const Weapons = {
  owned(id) { return !!Save.data.weapons.owned[id]; },
  level(id) { return Save.data.weapons.owned[id] || 0; },
  equipped() { return WEAPON_BY_ID[Save.data.weapons.equipped] || WEAPONS[0]; },

  damageAt(id, level) {
    const w = WEAPON_BY_ID[id];
    return Math.round(w.damage * (1 + BALANCE.weaponLevelDamage * (Math.max(1, level) - 1)));
  },

  lockReason(id) {
    const w = WEAPON_BY_ID[id];
    if (w.legend) return 'MoMo Pay only';          // legendary weapons cannot be earned, only bought with mobile money
    return Save.data.unlockedLevel < w.reqLevel ? `Reach Level ${w.reqLevel}` : '';
  },

  buy(id) {
    const w = WEAPON_BY_ID[id];
    if (!w || this.owned(id)) return { ok: false, reason: 'Already owned' };
    if (w.legend) return { ok: false, reason: 'Legendary weapons are bought with MoMo Pay only' };
    const lock = this.lockReason(id);
    if (lock) return { ok: false, reason: lock };
    if (!Currency.spend(w.price)) return { ok: false, reason: 'Not enough currency' };
    Save.data.weapons.owned[id] = 1;
    Save.data.weapons.equipped = id;
    Rewards.purchaseGift();
    Save.save(true);
    Achievements.check();
    return { ok: true };
  },

  /** Early unlock with a MoMo code: gives the weapon whatever the player's level is. */
  redeem(id, code) {
    if (!WEAPON_BY_ID[id] || this.owned(id)) return { ok: false, reason: 'Already owned' };
    if (String(code).replace(/\D/g, '') !== unlockCode(playerId(), id)) return { ok: false, reason: 'Wrong code for this weapon and Player ID' };
    Save.data.weapons.owned[id] = 1;
    Save.data.weapons.equipped = id;
    Rewards.purchaseGift();
    Save.save(true);
    Achievements.check();
    return { ok: true };
  },

  /** Admin play (switched on from the admin dashboard on this device): every weapon, fully upgraded. */
  isAdmin() { try { return localStorage.getItem('gaafAdminPlay') === '1'; } catch (e) { return false; } },
  grantAllForAdmin() {
    if (!this.isAdmin()) return false;
    let changed = false;
    for (const w of WEAPONS) if ((Save.data.weapons.owned[w.id] || 0) < BALANCE.maxUpgradeLevel) { Save.data.weapons.owned[w.id] = BALANCE.maxUpgradeLevel; changed = true; }
    if (changed) Save.save(true);
    return changed;
  },

  /** Collect weapons whose MoMo payment the owner has approved. Returns the names of new weapons. */
  async collectApproved() {
    if (!Object.keys(Save.data.momo.pending).length) return [];
    let st;
    try { st = await approvalStatus(); } catch (e) { return []; }
    const got = [];
    for (const id of Object.keys(Save.data.momo.pending)) {
      if (st[id] === 'approved') {
        delete Save.data.momo.pending[id];
        if (WEAPON_BY_ID[id] && !this.owned(id)) { Save.data.weapons.owned[id] = 1; Save.data.weapons.equipped = id; Rewards.purchaseGift(); got.push(WEAPON_BY_ID[id].name); }
      } else if (st[id] === 'rejected') { delete Save.data.momo.pending[id]; Bus.emit('toast', { title: 'PAYMENT NOT APPROVED', text: `${WEAPON_BY_ID[id] ? WEAPON_BY_ID[id].name : id}: contact ${GAME.CONTACT.phone}` }); }
    }
    Save.save(true);
    for (const name of got) Bus.emit('toast', { title: 'PAYMENT APPROVED', text: `${name} is yours!`, sfx: 'purchase' });
    if (got.length) Achievements.check();
    return got;
  },

  upgradeCost(id) {
    const lvl = this.level(id);
    if (!lvl || lvl >= BALANCE.maxUpgradeLevel) return null;
    return { coins: Math.round(BALANCE.upgradeCosts[lvl - 1] * WEAPON_BY_ID[id].costMul) };
  },

  upgrade(id) {
    const price = this.upgradeCost(id);
    if (!price) return { ok: false, reason: this.owned(id) ? 'Already at maximum level' : 'Buy the weapon first' };
    if (!Currency.spend(price)) return { ok: false, reason: 'Not enough coins' };
    Save.data.weapons.owned[id] += 1;
    Rewards.upgradeGift(Save.data.weapons.owned[id]);
    Save.save(true);
    Achievements.check();
    return { ok: true };
  },

  equip(id) {
    if (!this.owned(id)) return false;
    Save.data.weapons.equipped = id;
    Save.save();
    return true;
  },

  /** Cycle through owned weapons (HUD weapon button, Q / E keys). */
  cycle(dir = 1) {
    const owned = WEAPONS.filter((w) => this.owned(w.id));
    const i = owned.findIndex((w) => w.id === Save.data.weapons.equipped);
    const next = owned[(i + dir + owned.length) % owned.length];
    this.equip(next.id);
    return next;
  },

  /** Weapon in use right now: a weapon crate picked up this run beats the equipped one. */
  current(player) { return (player && player.runWeapon) || this.equipped(); },

  /** The weapon one step above the current one (what the next crate gives), or null at the top. */
  nextTier(player) {
    const i = WEAPONS.findIndex((w) => w.id === this.current(player).id);
    const top = WEAPONS.findIndex((w) => w.id === 'ultimate');   // crates never hand out the legendary weapons
    return i < top ? WEAPONS[i + 1] : null;
  },

  // ---------------------------------------------------------------- firing
  fire(scene, player, now) {
    if (now < player.nextShot) return;
    const w = this.current(player), st = player.stats;
    const boosted = now < player.powerUntil;
    player.nextShot = now + w.fireMs / (st.fireRateMul * (boosted ? 1.2 : 1));

    // a crate weapon you do not own yet fires at the level of your equipped weapon
    const lvl = this.level(w.id) || this.level(this.equipped().id) || 1;
    let dmg = w.damage * (1 + BALANCE.weaponLevelDamage * (lvl - 1)) * st.damageMul;
    if (w.beam || w.chain || w.pattern === 'fan5') dmg *= st.beamMul;
    if (boosted) dmg *= 1.5;

    player.shotCount = (player.shotCount || 0) + 1;
    const shots = PATTERNS[w.pattern].map(([dx, deg]) => [dx, deg, 1]);
    if (boosted || Math.random() < st.multishot) shots.push([-26, -5, 1], [26, 5, 1]);
    // extra guns from "bullets" pickups: alternate right / left, fanning outward
    for (let i = 1; i <= (player.bulletLevel || 0); i++) {
      const k = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
      shots.push([side * (20 + k * 12), side * (2 + k * 4), BALANCE.drops.extraBulletDamage]);
    }

    const speed = w.speed * st.projSpeedMul;
    for (const [dx, deg, mul] of shots) {
      const crit = Math.random() < st.critChance;
      scene.firePlayerBullet(player.x + dx, player.y - 30, (deg - 90) * DEG, speed, w.tex, {
        damage: (crit ? dmg * st.critMul : dmg) * mul, crit,
        pierce: w.pierce || 0, splash: w.splash || 0, homing: !!w.homing, chain: w.chain || 0,
        range: w.range, trail: !!w.trail, hit: w.splash ? 9 : 7,
        scale: w.scale || 1, burn: w.burn ? dmg * w.burn : 0, slow: w.slow || 0, cluster: w.cluster || 0,
      });
    }
    // the weapon's own extra ability: fire, water, seekers, overcharge ...
    for (const ex of w.extra || []) {
      if (ex.every && player.shotCount % ex.every) continue;
      const o = { ...ex.opts, damage: dmg * ex.dmg };
      if (o.burnMul) o.burn = dmg * o.burnMul;
      for (const [dx, deg] of ex.at) scene.firePlayerBullet(player.x + dx, player.y - 28, (deg - 90) * DEG, ex.speed, ex.tex, o);
    }
    scene.fx.muzzle(player.x, player.y - 34);
    Audio.sfx(w.sfx, w.beam ? 0.25 : 0.5);
  },

  /** Helper drones that belong to the current weapon: they fly beside the ship and shoot on their own. */
  tickDrones(scene, player, time, delta) {
    let list = scene.droneSprites;
    if (!list || (list[0] && !list[0].scene)) list = scene.droneSprites = [];
    const w = this.current(player), want = player.alive ? (w.drones || 0) : 0;
    while (list.length < want) { const d = scene.add.image(player.x, player.y, 'drone').setDepth(19); d.fireT = 300 + list.length * 170; list.push(d); }
    const lvl = this.level(w.id) || this.level(this.equipped().id) || 1;
    const dmg = w.damage * (1 + BALANCE.weaponLevelDamage * (lvl - 1)) * player.stats.damageMul * 0.45;
    // the weapon you bought in the shop is mounted on the ship, same shape and same upgrade model
    let gun = scene.gunSprite;
    if (!gun || !gun.scene) gun = scene.gunSprite = scene.add.image(player.x, player.y, 'px').setDepth(player.depth + 1);
    const look = `${w.id}:${lvl}`;
    if (gun.look !== look) { gun.look = look; gun.setTexture(weaponTexture(scene, w.id, lvl)); gun.setScale(GUN_SIZE[weaponTier(lvl)] / gun.height).setRotation(-Math.PI / 2); }
    gun.setVisible(player.alive && player.visible).setAlpha(player.alpha).setPosition(player.x, player.y - 36 + Math.max(0, player.nextShot - time > 0 && player.nextShot - time < 60 ? 3 : 0));
    // power glow behind the mounted weapon, in the weapon's own colour: bigger and brighter with each upgrade model
    let aura = scene.gunAura;
    if (!aura || !aura.scene) aura = scene.gunAura = scene.add.image(player.x, player.y, 'flare').setDepth(gun.depth - 1).setBlendMode(Phaser.BlendModes.ADD);
    const tier = weaponTier(lvl), beat = 0.5 + 0.5 * Math.sin(time / (220 - tier * 30));
    aura.setTint(weaponColor(w.id)).setVisible(gun.visible).setPosition(gun.x, gun.y)
      .setScale((1.5 + tier * 0.35) * (0.9 + 0.18 * beat)).setAlpha(player.alpha * (0.5 + tier * 0.1 + 0.2 * beat));
    // the owner's portrait, big and upright, on top of the mounted weapon
    let face = scene.gunFace;
    if (face && face.scene && face.pilotVer !== Pilot.ver) { face.destroy(); face = null; }
    if (!face || !face.scene) { const key = faceBadge(scene); face = scene.gunFace = key ? scene.add.image(player.x, player.y, key).setDepth(gun.depth + 1).setDisplaySize(40, 40) : null; }
    if (face) face.pilotVer = Pilot.ver;
    if (face) face.setVisible(gun.visible).setAlpha(player.alpha).setPosition(player.x, player.y + 8);   // on the ship's body, so the weapon above it stays visible
    list.forEach((d, i) => {
      d.setVisible(i < want);
      if (i >= want) return;
      const [ox, oy] = [[-62, 8], [62, 8], [0, -78], [-104, 34], [104, 34]][i % 5];
      const tx = player.x + ox, ty = player.y + oy + Math.sin(time / 260 + i * 2) * 7;
      d.x += (tx - d.x) * Math.min(1, delta / 110); d.y += (ty - d.y) * Math.min(1, delta / 110);
      d.rotation = Math.sin(time / 300 + i) * 0.12;
      d.fireT -= delta;
      if (d.fireT > 0) return;
      const t = scene.nearestTarget(d.x, d.y);
      if (!t) { d.fireT = 150; return; }
      d.fireT = 520;
      scene.firePlayerBullet(d.x, d.y - 12, Math.atan2(t.y - d.y, t.x - d.x), 820, 'b_drone', { damage: dmg, range: 900, hit: 6 });
    });
  },

  /** X key / special button: a salvo of homing missiles. Uses missile ammo. */
  fireSpecial(scene, player, now) {
    if (now < player.nextSpecial || player.missiles <= 0) {
      if (player.missiles <= 0 && now >= player.nextSpecial) { Audio.sfx('deny'); player.nextSpecial = now + 300; }
      return false;
    }
    player.missiles -= 1;
    player.nextSpecial = now + BALANCE.player.specialCooldownMs;
    const st = player.stats;
    const n = 4 * st.salvoMul;
    for (let i = 0; i < n; i++) {
      const spread = (i - (n - 1) / 2) * (110 / n);
      scene.firePlayerBullet(player.x + spread * 0.4, player.y - 10, (-90 + spread) * DEG, 480, 'b_homing', {
        damage: st.missileDamage, homing: true, splash: 80, range: 1600, trail: true, hit: 9, scale: 1.25,
      });
    }
    Audio.sfx('missile', 0.9);
    scene.fx.shake(0.25);
    Missions.record('specials', 1);
    return true;
  },
};
