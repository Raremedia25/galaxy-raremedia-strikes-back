// The battle: episodes 1-4 (waves) and the episode 5 commander fight for one level.
import { GAME, BALANCE, difficultyFor, rewardScale, bigRewardScale, round50, festiveOn } from '../gameConfig.js';
import { NAMED_LEVELS } from '../data/levels.js';
import { getLevel } from '../data/levels.js';
import { getBoss } from '../data/bosses.js';
import { Save } from '../systems/SaveManager.js';
import { Currency } from '../systems/CurrencySystem.js';
import { Missions } from '../systems/MissionManager.js';
import { Achievements } from '../systems/AchievementManager.js';
import { computeStats } from '../systems/UpgradeSystem.js';
import { Weapons } from '../systems/WeaponSystem.js';
import { Rewards } from '../systems/RewardSystem.js';
import { LevelManager } from '../systems/LevelManager.js';
import { Audio } from '../systems/AudioManager.js';
import { Player } from '../entities/Player.js';
import { Enemy } from '../entities/Enemy.js';
import { Boss } from '../entities/Boss.js';
import { Projectile } from '../entities/Projectile.js';
import { Collectible, PICKUPS } from '../entities/Collectible.js';
import { Background } from '../ui/Background.js';
import { Effects } from '../ui/Effects.js';
import { HUD } from '../ui/HUD.js';
import { MobileControls } from '../ui/MobileControls.js';
import { UI } from '../ui/DomUI.js';
import { weaponTexture } from '../assets/TextureFactory.js';

const PICKUP_SFX = { coin: 'coin', money: 'money', gift: 'money', health: 'heal', shield: 'shieldUp', power: 'power', missile: 'reload', invuln: 'invuln', bullets: 'gunUp', weapon: 'pickup' };
const CHEAT = new URLSearchParams(location.search).has('cheat');   // dev/testing aid, see README

export class GameplayScene extends Phaser.Scene {
  constructor() { super('Gameplay'); }

  init(data) {
    this.levelNum = Math.max(1, Math.min(data.level || 1, Save.data.unlockedLevel));
    this.startEp = data.episode || 1;
  }

  create() {
    const n = this.levelNum, d = Save.data;
    this.quality = { low: 0.4, medium: 0.7, high: 1 }[d.settings.quality] || 1;
    this.level = getLevel(n);
    this.diff = difficultyFor(n, this.startEp);
    this.rewardMul = rewardScale(n);
    this.bigMul = bigRewardScale(n, NAMED_LEVELS);        // big episode / commander pay from level 3
    this.nextGift = festiveOn() ? GAME.GIFTS.festive.firstMs : Infinity;
    this.ended = false; this.frozenUntil = 0; this.resumedAt = 0; this.boss = null; this.contactUntil = 0;
    this.nextCrate = BALANCE.drops.weaponCrateFirstMs;
    this.run = { kills: 0, coins: 0, money: 0, bonus: 0, score: 0, damageTaken: 0, episodes: 0, pickups: 0, time: 0, revived: false };

    this.bg = new Background(this, this.level);
    this.fx = new Effects(this);

    const pool = (classType, maxSize) => this.physics.add.group({ classType, maxSize });
    this.playerBullets = pool(Projectile, 220);
    this.enemyBullets = pool(Projectile, 340);
    this.enemies = pool(Enemy, 70);
    this.pickups = pool(Collectible, 40);

    const stats = computeStats();
    if (CHEAT) { stats.damageMul *= 30; stats.damageTakenMul = 0.02; }
    this.player = new Player(this, GAME.WIDTH / 2, GAME.HEIGHT - 190, stats);
    this.hud = new HUD(this);
    this.controls = new MobileControls(this);

    const ph = this.physics;
    ph.add.overlap(this.playerBullets, this.enemies, (b, e) => { if (b.active && e.active && !b.hitSet.has(e)) this.applyHit(b, e); });
    ph.add.overlap(this.player, this.enemyBullets, (a, c) => this.onPlayerShot(a instanceof Projectile ? a : c));
    ph.add.overlap(this.player, this.enemies, (a, c) => this.onPlayerRam(a instanceof Enemy ? a : c));
    ph.add.overlap(this.player, this.pickups, (a, c) => this.collect(a instanceof Collectible ? a : c));

    this.levels = new LevelManager(this, n, this.startEp);
    this.hud.setStage(this.level, this.levels.episode, this.diff.threat);
    d.stats.runs++; d.currentLevel = n; Save.save();

    this.musicKey = [0, 2, -2, 3, -3][(n - 1) % 5];          // each level plays its music in a different key
    Audio.playMusic(['game', 'ep2', 'ep3', 'ep4'][(this.startEp - 1) % 4] || 'game', this.musicKey);
    Audio.sfx('launch');
    this.cameras.main.fadeIn(350);
    this.fx.banner(`LEVEL ${n}`, this.level.name, 0xffc233, 1100);
    this.time.delayedCall(1900, () => this.levels.begin());

    // pause when the tab / window loses focus
    this.onBlur = () => this.pauseGame();
    this.game.events.on(Phaser.Core.Events.BLUR, this.onBlur);
    this.game.events.on(Phaser.Core.Events.HIDDEN, this.onBlur);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  cleanup() {
    this.game.events.off(Phaser.Core.Events.BLUR, this.onBlur);
    this.game.events.off(Phaser.Core.Events.HIDDEN, this.onBlur);
    this.input.keyboard.removeAllListeners();
    this.input.removeAllListeners();
    this.hud.destroy();
    if (this.pauseHandler) UI.hide(this.pauseHandler);
    Save.save(true);
  }

  // ------------------------------------------------------------------ loop
  update(time, delta) {
    delta = Math.min(delta, 50);
    this.fx.update(delta);
    if (this.frozenUntil) {                      // hit-stop
      if (time < this.frozenUntil) return;
      this.frozenUntil = 0;
      this.physics.world.resume();
    }
    this.bg.update(delta);
    const input = this.controls.read(this.player);
    this.player.tick(time, delta, input);
    Weapons.tickDrones(this, this.player, time, delta);
    this.levels.update(delta);
    const tick = (c) => { if (c.active) c.update(time, delta); };
    this.enemies.children.iterate(tick);
    this.playerBullets.children.iterate(tick);
    this.enemyBullets.children.iterate(tick);
    this.markDanger(time);
    this.pickups.children.iterate(tick);
    if (this.boss) this.boss.update(time, delta);
    this.hud.update(this.player, time);
    this.run.time += delta;
    // the longer the battle lasts, the more weapon crates arrive
    if (!this.ended && this.player.alive && this.run.time >= this.nextGift) {
      this.nextGift = this.run.time + GAME.GIFTS.festive.everyMs;
      this.spawnPickup('gift', 70 + Math.random() * (GAME.WIDTH - 140), -30);
    }
    if (!this.ended && this.player.alive && this.run.time >= this.nextCrate) {
      this.nextCrate = this.run.time + BALANCE.drops.weaponCrateEveryMs;
      this.spawnPickup('weapon', 70 + Math.random() * (GAME.WIDTH - 140), -30);
      this.fx.floatText(GAME.WIDTH / 2, 150, 'WEAPON CRATE INCOMING', '#ff4fd8', 15);
      Audio.sfx('crateIncoming');
    }
  }

  // ------------------------------------------------------------------ spawning
  spawnEnemy(type, x, y, opts) {
    const e = this.enemies.get();
    if (!e) return null;
    if (type === 'miniboss') { Audio.sfx('alarm'); this.fx.banner('MINI BOSS', 'HEAVY CONTACT', 0xff4fd8, 900); }
    return e.spawn(type, x, y, opts);
  }

  firePlayerBullet(x, y, angle, speed, tex, opts) {
    const b = this.playerBullets.get();
    if (b) b.fire(x, y, angle, speed, tex, opts).setDepth(15).setAlpha(this.ownFade || 1);
  }

  /**
   * Keeps enemy fire visible under heavy player fire: the more of the player's own shots are on screen,
   * the more see-through they become, and every enemy shot gets a dark backing with a bright warning ring.
   */
  markDanger(time) {
    const own = this.playerBullets.countActive(true);
    this.ownFade = Phaser.Math.Clamp(1 - (own - 20) / 90, 0.3, 1);
    const g = (this.dangerGfx && this.dangerGfx.scene) ? this.dangerGfx : (this.dangerGfx = this.add.graphics().setDepth(24));
    g.clear();
    const pulse = 0.75 + 0.25 * Math.sin(time / 90);
    this.enemyBullets.children.iterate((b) => {
      if (!b.active) return;
      const r = Math.max(7, Math.min(b.displayWidth, b.displayHeight) * 0.42);
      g.fillStyle(0x12000a, 0.62); g.fillCircle(b.x, b.y, r + 3);
      g.lineStyle(2, 0xffffff, 0.9 * pulse); g.strokeCircle(b.x, b.y, r + 3);
      g.lineStyle(2, 0xff2a3c, 0.85); g.strokeCircle(b.x, b.y, r + 5.5);
    });
  }

  enemyShoot(x, y, angle, speed, tex, damage, opts = {}) {
    const b = this.enemyBullets.get();
    if (!b) return;
    const round = tex !== 'eb_needle' && tex !== 'eb_seek';
    b.fire(x, y, angle, speed * this.player.stats.enemyBulletMul, tex, {
      damage: damage * (opts.dmgMul || 1), seek: opts.seek, wave: opts.wave, accel: opts.accel, trail: opts.trail, range: 1700, noRotate: round, hit: opts.hit || (tex === 'eb_heavy' ? 10 : tex === 'eb_needle' ? 5 : 7), spin: opts.spin || 0, add: false,
    }).setDepth(25);
  }

  spawnPickup(kind, x, y) {
    const p = this.pickups.get();
    if (p) p.spawn(kind, x, y);
  }

  aliveEnemies() { return this.enemies.countActive(true); }
  bossFighting() { return this.boss && this.boss.state === 'fight'; }

  nearestTarget(x, y) {
    let best = null, bd = Infinity;
    this.enemies.children.iterate((e) => {
      if (!e.active || e.y < -20) return;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d < bd) { bd = d; best = e; }
    });
    if (!best && this.bossFighting()) best = this.boss;
    return best;
  }

  /** A player shot inside the lane above/below a point — elites use this to dodge. */
  findThreat(x, y, halfWidth, range) {
    let found = null;
    this.playerBullets.children.iterate((b) => {
      if (found || !b.active) return;
      if (Math.abs(b.x - x) < halfWidth && b.y > y && b.y - y < range) found = b;
    });
    return found;
  }

  // ------------------------------------------------------------------ combat
  applyHit(b, target) {
    b.hitSet.add(target);
    const x = b.x, y = b.y, dmg = b.damage;
    this.fx.hitSpark(x, y, b.crit ? 0xffe27a : 0xffffff);
    if (b.crit) { this.fx.floatText(x, y - 14, 'CRIT!', '#ffe27a', 14); Audio.sfx('crit', 0.7); }
    Audio.sfx('hit', 0.6);
    if (b.burn && target.ignite) target.ignite(b.burn);
    if (b.slow && target.soak) target.soak(b.slow);
    target.hurt(dmg);
    if (b.cluster) {                      // shell breaks into shards flying out in a ring
      const a0 = Math.random() * Math.PI;
      for (let i = 0; i < b.cluster; i++) this.firePlayerBullet(x, y, a0 + (i / b.cluster) * Math.PI * 2, 520, 'b_shard', { damage: dmg * 0.3, range: 190, hit: 6 });
    }
    if (b.splash) this.splashDamage(x, y, b.splash, dmg * 0.5, target);
    if (b.chain) this.chainLightning(target, b.chain, dmg * 0.6);
    if (b.pierce > 0) b.pierce--; else b.kill();
  }

  splashDamage(x, y, radius, dmg, skip) {
    this.fx.explosion(x, y, radius / 70, 0x9fd8ff);
    const r2 = radius * radius;
    this.enemies.children.iterate((e) => {
      if (e.active && e !== skip && (e.x - x) ** 2 + (e.y - y) ** 2 < r2) e.hurt(dmg);
    });
    if (this.bossFighting() && this.boss !== skip && Math.abs(this.boss.x - x) < radius + 90 && Math.abs(this.boss.y - y) < radius + 60) this.boss.hurt(dmg);
  }

  chainLightning(from, count, dmg) {
    const list = [];
    this.enemies.children.iterate((e) => {
      if (!e.active || e === from) return;
      const d = Math.hypot(e.x - from.x, e.y - from.y);
      if (d < 220) list.push([d, e]);
    });
    if (this.bossFighting() && this.boss !== from) list.push([Math.hypot(this.boss.x - from.x, this.boss.y - from.y), this.boss]);
    list.sort((a, c) => a[0] - c[0]);
    let px = from.x, py = from.y;
    for (const [, e] of list.slice(0, count)) {
      this.fx.lightning(px, py, e.x, e.y);
      px = e.x; py = e.y;
      e.hurt(dmg);
    }
  }

  onPlayerShot(bullet) {
    if (!bullet.active || !this.player.alive) return;
    const dmg = bullet.damage;
    bullet.kill();
    this.player.takeDamage(dmg, this.time.now);
  }

  onPlayerRam(e) {
    const now = this.time.now;
    if (!e.active || !this.player.alive || now < this.contactUntil) return;
    this.contactUntil = now + 350;
    this.player.takeDamage(e.contact, now);
    e.hurt(e.def.tier === 'basic' ? e.maxHp : 45 * this.player.stats.damageMul);
  }

  onBossRam() {
    const now = this.time.now;
    if (!this.bossFighting() || !this.player.alive || now < this.contactUntil) return;
    this.contactUntil = now + 500;
    this.player.takeDamage(this.boss.contact, now);
  }

  killEnemy(e) {
    const def = e.def, x = e.x, y = e.y;
    const coins = Math.round(def.coins * this.rewardMul);
    Currency.earn({ coins });
    this.run.coins += coins; this.run.kills++; this.run.score += Math.round(def.score * (1 + 0.2 * (this.levelNum - 1)));
    Missions.record('kills', 1);
    if (def.tier === 'elite') Missions.record('eliteKills', 1);
    if (def.tier === 'miniboss') {
      Missions.record('miniBosses', 1);
      this.fx.explosion(x, y, 2.6, 0xff4fd8); this.fx.shake(0.7); this.fx.hitStop(70); this.fx.flash(0.35);
      Audio.sfx('bigExplosion');
    } else {
      const big = def.tier !== 'basic';
      this.fx.explosion(x, y, big ? 1.4 : 0.8, big ? 0xffc233 : 0xff8a3c);
      this.fx.shake(big ? 0.25 : 0.1);
      Audio.sfx('explosion', big ? 1 : 0.7);
    }
    this.fx.floatText(x, y, `+${coins}`, '#ffc233', def.tier === 'basic' ? 14 : 18);
    this.dropLoot(e);
    e.despawn();
  }

  dropLoot(e) {
    const D = BALANCE.drops, tier = e.def.tier;
    if (tier === 'miniboss') {
      ['health', 'missile', 'money', 'coin', 'bullets', 'weapon'].forEach((k) => this.spawnPickup(k, e.x + (Math.random() - 0.5) * 60, e.y));
      return;
    }
    const chance = tier === 'elite' ? D.eliteChance : tier === 'advanced' ? D.chance * 1.7 : D.chance;
    if (Math.random() > chance) return;
    const hurt = this.player.hp < this.player.stats.maxHealth * 0.4;
    const table = D.table.map(([k, w]) => [k, k === 'health' && hurt ? w * 3 : w]);
    let roll = Math.random() * table.reduce((a, t) => a + t[1], 0);
    for (const [k, w] of table) { roll -= w; if (roll <= 0) { this.spawnPickup(k, e.x, e.y); return; } }
  }

  collect(p) {
    if (!p.active || !this.player.alive) return;
    const D = BALANCE.drops, pl = this.player, now = this.time.now;
    const color = '#' + PICKUPS[p.kind].color.toString(16).padStart(6, '0');
    let text = '';
    switch (p.kind) {
      case 'coin': { const v = Math.round(D.coinValue * this.rewardMul); Currency.earn({ coins: v }); this.run.coins += v; text = `+${v}`; break; }
      case 'money': { const v = Math.round(D.moneyValue * this.rewardMul); Currency.earn({ money: v }); this.run.money += v; text = `+${v} MONEY`; break; }
      case 'gift': {                                   // festive bonus: coins and money
        const F = GAME.GIFTS.festive, coins = F.coins + F.coinsPerLevel * this.levelNum, money = F.money + F.moneyPerLevel * this.levelNum;
        Currency.earn({ coins, money }); this.run.coins += coins; this.run.money += money; this.run.bonus += coins;
        const note = this.add.text(GAME.WIDTH / 2, 330, `🎁 ${F.name}\n${F.line}\n+${coins.toLocaleString('en-US')} COINS   +${money} MONEY`, { fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#ffd34d', align: 'center', stroke: '#7a0014', strokeThickness: 6, lineSpacing: 6 }).setOrigin(0.5).setDepth(82).setScrollFactor(0).setScale(0.4).setAlpha(0);
        this.tweens.add({ targets: note, scale: 1, alpha: 1, duration: 320, ease: 'Back.out' });
        this.tweens.add({ targets: note, y: 290, alpha: 0, duration: 450, delay: 2100, onComplete: () => note.destroy() });
        this.fx.ring(pl.x, pl.y, 3.5, 0xffd34d); this.fx.flash(0.2);
        text = 'GIFT!'; break;
      }
      case 'health': pl.heal(D.healthValue + pl.stats.maxHealth * 0.1); text = 'HEALTH'; break;
      case 'shield': pl.shield = Math.min(pl.stats.shieldCap, pl.shield + D.shieldValue + pl.stats.shieldCap * 0.15); text = 'SHIELD ENERGY'; break;
      case 'power': pl.powerUntil = now + BALANCE.player.powerUpMs; text = 'WEAPON POWER!'; break;
      case 'missile': pl.missiles = Math.min(pl.stats.missileCap, pl.missiles + D.missileValue); text = 'MISSILES'; break;
      case 'invuln': pl.invincibleUntil = now + BALANCE.player.invincibleMs; text = 'INVINCIBLE!'; break;
      case 'bullets':
        if (pl.bulletLevel < D.maxBulletLevel) { pl.bulletLevel++; text = `+1 GUN (${pl.bulletLevel}/${D.maxBulletLevel})`; this.fx.ring(pl.x, pl.y, 2.2, 0x3fe0ff); }
        else { const v = Math.round(D.coinValue * 3 * this.rewardMul); Currency.earn({ coins: v }); this.run.coins += v; text = `GUNS MAXED +${v}`; }
        break;
      case 'weapon': {
        const next = Weapons.nextTier(pl);
        if (next) {
          pl.runWeapon = next;
          this.controls.refreshWeapon();
          this.fx.banner('WEAPON UPGRADE', next.name.toUpperCase(), 0xff4fd8, 900);
          this.fx.ring(pl.x, pl.y, 3.5, 0xff4fd8); this.fx.flash(0.25);
          // show the new gun itself
          const lvl = Weapons.level(next.id) || Weapons.level(Weapons.equipped().id) || 1;
          const img = this.add.image(GAME.WIDTH / 2, 560, weaponTexture(this, next.id, lvl)).setDepth(79).setScrollFactor(0).setScale(0.3).setAlpha(0);
          this.tweens.add({ targets: img, scale: 1, alpha: 1, duration: 300, ease: 'Back.out' });
          this.tweens.add({ targets: img, y: 520, alpha: 0, duration: 400, delay: 1300, onComplete: () => img.destroy() });
          Audio.sfx('upgrade');
          text = next.name.toUpperCase();
        } else { pl.powerUntil = now + BALANCE.player.powerUpMs * 1.5; text = 'MAX WEAPON — POWER!'; }
        break;
      }
      default: break;
    }
    this.fx.floatText(p.x, p.y - 10, text, color, 15);
    this.fx.hitSpark(p.x, p.y, PICKUPS[p.kind].color);
    Audio.sfx(PICKUP_SFX[p.kind] || 'pickup');
    this.run.pickups++;
    Missions.record('pickups', 1);
    p.disableBody(true, true);
  }

  // ------------------------------------------------------------------ boss
  startBoss() {
    if (this.ended) return;
    const def = getBoss(this.levelNum);
    Audio.sfx('bossWarn');
    Audio.playMusic('boss', this.musicKey || 0);
    this.fx.banner('⚠ WARNING ⚠', `${def.name} APPROACHING`, 0xff4d5e, 2000);
    this.fx.flash(0.3);
    this.boss = new Boss(this, def);
    this.hud.setBoss(this.boss);
    this.physics.add.overlap(this.playerBullets, this.boss, (a, c) => {
      const b = a instanceof Projectile ? a : c;
      if (b.active && this.bossFighting() && !this.boss.invulnerable && !b.hitSet.has(this.boss)) this.applyHit(b, this.boss);
    });
    this.physics.add.overlap(this.player, this.boss, () => this.onBossRam());
  }

  onBossDying() {
    this.ended = true;                              // no more damage, pausing or spawns
    this.player.invincibleUntil = Infinity;
    this.enemyBullets.children.iterate((b) => { if (b.active) { this.fx.hitSpark(b.x, b.y, 0xb080ff); b.kill(); } });
    this.enemies.children.iterate((e) => { if (e.active) { this.fx.explosion(e.x, e.y, 0.8); e.despawn(); } });
    this.hud.update(this.player, this.time.now);
    Audio.stopMusic();
  }

  onBossDefeated(boss) {
    const R = BALANCE.rewards, m = this.rewardMul, d = Save.data, n = this.levelNum;
    const rewards = {
      bossCoins: this.bigMul ? round50(R.bigBoss * this.bigMul) : Math.round(R.bossCoins * m), bossMoney: Math.round(R.bossMoney * m),
      levelCoins: Math.round(R.levelComplete * m), levelMoney: Math.round(R.levelMoney * m),
    };
    Currency.earn({ coins: rewards.bossCoins + rewards.levelCoins, money: rewards.bossMoney + rewards.levelMoney });
    this.run.coins += rewards.bossCoins + rewards.levelCoins;
    this.run.money += rewards.bossMoney + rewards.levelMoney;
    this.run.kills++; this.run.episodes++;
    this.run.score += 10000 * n;
    d.bossesDefeated[boss.def.id] = (d.bossesDefeated[boss.def.id] || 0) + 1;
    Missions.record('kills', 1);
    Missions.record('bosses', 1);
    const flawless = this.startEp === 1 && !this.run.revived;
    if (flawless) Missions.record('flawlessLevels', 1);
    const firstTime = LevelManager.completeLevel(n);
    const levelGift = firstTime ? Rewards.levelGift(n) : null;
    d.bestScores[n] = Math.max(d.bestScores[n] || 0, this.run.score);
    Achievements.check();
    Save.save(true);

    const taken = this.run.damageTaken / this.player.stats.maxHealth;
    const stars = taken < 0.35 ? 3 : taken < 1 ? 2 : 1;
    this.fx.banner('COMMANDER DESTROYED', boss.def.name, 0xffc233, 2400);
    Audio.sfx('victory');
    this.time.delayedCall(3400, () => {
      this.cameras.main.fadeOut(400, 255, 255, 255);
      this.time.delayedCall(420, () => this.scene.start('Victory', {
        level: n, levelName: this.level.name, bossName: boss.def.name, bossShip: boss.def.ship,
        run: this.run, rewards, stars, flawless, firstTime, levelGift, hpLeft: Math.ceil(this.player.hp), maxHp: this.player.stats.maxHealth,
      }));
    });
  }

  continueCost() {
    const c = BALANCE.continue;
    return Math.round((c.base + c.perLevel * (this.levelNum - 1)) * Math.pow(c.growth, this.run.continues || 0));
  }

  /** Destroyed: offer to pay coins and carry on from exactly here, otherwise game over. */
  onPlayerDeath() {
    Missions.record('deaths', 1);
    Save.save(true);
    this.time.delayedCall(1300, () => {
      if (this.ended) return;
      const cost = this.continueCost(), can = Save.data.coins >= cost;
      this.scene.pause();
      Audio.pauseMusic();
      const close = () => { UI.hide(this.continueHandler); this.resumedAt = performance.now(); this.scene.resume(); };
      const giveUp = () => {
        close();
        this.ended = true;
        Audio.stopMusic();
        this.scene.start('GameOver', { level: this.levelNum, levelName: this.level.name, episode: this.levels.episode, run: this.run });
      };
      this.continueHandler = {
        actions: {
          esc: giveUp, giveUp,
          payContinue: () => {
            if (!Currency.spend({ coins: cost })) { Audio.sfx('deny'); return; }
            this.run.continues = (this.run.continues || 0) + 1; this.run.revived = true;
            Save.save(true);
            close();
            this.enemyBullets.children.iterate((b) => { if (b.active) b.kill(); });      // a clean start
            Audio.resumeMusic();
            this.player.comeBack(this.time.now);
          },
        },
      };
      UI.show(`<div class="dim"><div class="panel center">
        <h2>SHIP DESTROYED</h2>
        <p class="muted">${this.level.name} · Episode ${this.levels.episode}/${GAME.EPISODES_PER_LEVEL}</p>
        <p>Pay coins and continue <b>exactly where you were</b>?</p>
        <button class="btn big primary ${can ? '' : 'disabled'}" data-act="payContinue">▶ CONTINUE · ◉ ${cost.toLocaleString('en-US')}</button>
        <p class="muted small">You have ◉ ${Save.data.coins.toLocaleString('en-US')}${can ? '' : ' — not enough coins'}. The price doubles each time in the same mission.</p>
        <button class="btn" data-act="giveUp">✖ GIVE UP</button>
      </div></div>`, this.continueHandler);
    });
  }

  // ------------------------------------------------------------------ pause
  pauseGame() {
    if (this.ended || !this.player.alive || this.scene.isPaused() || performance.now() - this.resumedAt < 300) return;
    this.scene.pause();
    Audio.pauseMusic();
    Audio.sfx('pause');
    const resume = () => {
      UI.hide(this.pauseHandler);
      this.resumedAt = performance.now();
      Audio.resumeMusic();
      this.scene.resume();
    };
    const leave = (key, data) => { UI.hide(this.pauseHandler); this.scene.resume(); this.scene.start(key, data); };
    this.pauseHandler = {
      actions: {
        resume, esc: resume,
        restart: () => leave('Gameplay', { level: this.levelNum, episode: this.levels.episode }),
        quit: () => leave('MainMenu'),
      },
    };
    UI.show(`<div class="dim"><div class="panel center">
      <h2>PAUSED</h2>
      <p class="muted">${this.level.name} · Episode ${this.levels.episode}/${GAME.EPISODES_PER_LEVEL}</p>
      <button class="btn big" data-act="resume">▶ RESUME</button>
      <button class="btn" data-act="restart">↻ RESTART EPISODE</button>
      <button class="btn" data-act="quit">⌂ MAIN MENU</button>
      <p class="muted small">Coins, money and upgrades you earned are already saved.</p>
    </div></div>`, this.pauseHandler);
  }
}
