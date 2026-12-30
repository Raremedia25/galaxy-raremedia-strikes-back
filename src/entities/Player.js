// Player fighter: movement, health, manual shield, power-ups, damage feedback.
import { GAME, BALANCE } from '../gameConfig.js';
import { Weapons } from '../systems/WeaponSystem.js';
import { Audio } from '../systems/AudioManager.js';
import { fitCircle } from './Projectile.js';

const P = BALANCE.player;
const BOUNDS = { left: 26, right: GAME.WIDTH - 26, top: 150, bottom: GAME.HEIGHT - 110 };

export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, stats) {
    super(scene, x, y, 'ship_' + stats.ship.id);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.stats = stats;
    this.setScale(76 / this.width).setDepth(20);
    fitCircle(this, 13);                       // forgiving hit box: just the cockpit area

    this.hp = stats.maxHealth;
    this.shield = stats.shieldCap;
    this.missiles = Math.min(stats.missileCap, P.startMissiles);
    this.revives = stats.revives;
    this.alive = true;
    this.shieldOn = false;
    this.vx = 0; this.vy = 0;
    this.nextShot = 0; this.nextSpecial = 0;
    this.invulnUntil = 0; this.powerUntil = 0; this.invincibleUntil = 0;
    this.lastShieldUse = 0;
    this.bulletLevel = 0;      // extra guns collected this run
    this.runWeapon = null;     // weapon from a crate, replaces the equipped one for this run

    this.bubble = scene.add.image(x, y, 'shieldBubble').setDepth(21).setVisible(false).setBlendMode(Phaser.BlendModes.ADD);
    this.thruster = scene.add.particles(0, 0, 'spark', {
      follow: this, followOffset: { x: 0, y: 34 },
      speedY: { min: 120, max: 240 }, speedX: { min: -18, max: 18 },
      lifespan: 260, scale: { start: 0.5, end: 0 }, alpha: { start: 0.9, end: 0 },
      tint: Phaser.Display.Color.HexStringToColor(stats.ship.art.accent).color,
      blendMode: 'ADD', frequency: scene.quality < 0.7 ? 60 : 28,
    }).setDepth(19);
  }

  /** input: { mx, my, dragX, dragY, fire, special, shield } from ui/MobileControls. */
  tick(time, delta, input) {
    if (!this.alive) return;
    const dt = delta / 1000, st = this.stats;

    // --- movement: keyboard = eased velocity, touch/mouse = follow the drag
    const len = Math.hypot(input.mx, input.my) || 1;
    const tx = (input.mx / len) * st.speed, ty = (input.my / len) * st.speed;
    const ease = Math.min(1, 14 * dt);
    this.vx += ((input.mx ? tx : 0) - this.vx) * ease;
    this.vy += ((input.my ? ty : 0) - this.vy) * ease;
    let nx = this.x + this.vx * dt, ny = this.y + this.vy * dt;
    if (input.dragX || input.dragY) {
      const maxStep = st.speed * 2.4 * dt + 4;    // ship speed still matters when dragging
      nx += Phaser.Math.Clamp(input.dragX, -maxStep, maxStep);
      ny += Phaser.Math.Clamp(input.dragY, -maxStep, maxStep);
    }
    nx = Phaser.Math.Clamp(nx, BOUNDS.left, BOUNDS.right);
    ny = Phaser.Math.Clamp(ny, BOUNDS.top, BOUNDS.bottom);
    const lean = Phaser.Math.Clamp((nx - this.x) / Math.max(dt, 0.001) / st.speed, -1, 1);
    this.rotation += (lean * 0.28 - this.rotation) * Math.min(1, 10 * dt);
    this.setPosition(nx, ny);

    // --- shield
    if (input.shield) this.toggleShield(time);
    if (this.shieldOn) {
      this.shield -= P.shieldDrainPerSec * dt;
      this.lastShieldUse = time;
      if (this.shield <= 0) { this.shield = 0; this.setShield(false); Audio.sfx('shieldBreak'); }
    } else if (time - this.lastShieldUse > P.shieldRechargeDelayMs && this.shield < st.shieldCap) {
      this.shield = Math.min(st.shieldCap, this.shield + st.shieldRecharge * dt);
    }

    // --- weapons
    if (input.fire) Weapons.fire(this.scene, this, time);
    if (input.special) Weapons.fireSpecial(this.scene, this, time);

    // --- low hull warning beep
    if (this.hp < st.maxHealth * 0.3 && time > (this.nextWarn || 0)) { this.nextWarn = time + 1100; Audio.sfx('lowHealth', 0.7); }

    // --- visuals
    const invincible = time < this.invincibleUntil;
    this.bubble.setPosition(this.x, this.y).setVisible(this.shieldOn || invincible);
    if (this.bubble.visible) {
      this.bubble.setScale(0.72 + Math.sin(time / 90) * 0.03).setTint(invincible ? 0xfff2a0 : 0xffffff);
      this.bubble.rotation += dt * 1.5;
    }
    if (time < this.invulnUntil) this.setAlpha(Math.floor(time / 70) % 2 ? 0.35 : 1);
    else this.setAlpha(1);
    if (time < this.powerUntil) this.setTint(Math.floor(time / 120) % 2 ? 0xffe27a : 0xffffff); else if (!invincible) this.clearTint();
  }

  toggleShield(time) {
    if (this.shieldOn) return this.setShield(false);
    if (this.shield < 8) { Audio.sfx('deny'); return; }
    this.setShield(true);
  }

  setShield(on) {
    if (this.shieldOn === on) return;
    this.shieldOn = on;
    Audio.sfx('shield', on ? 1 : 0.5);
    this.scene.hud.setShieldActive(on);
  }

  /** Returns true if the hit actually connected (shield / invulnerability can absorb it). */
  takeDamage(amount, time) {
    const scene = this.scene, st = this.stats;
    if (!this.alive || time < this.invulnUntil || time < this.invincibleUntil || scene.ended) return false;
    if (st.evade && Math.random() < st.evade) {
      scene.fx.floatText(this.x, this.y - 40, 'DODGE', '#b55cff');
      Audio.sfx('dodge');
      this.invulnUntil = time + 250;
      return false;
    }
    if (this.shieldOn && this.shield > 0) {
      this.shield = Math.max(0, this.shield - amount * P.shieldHitCostMul);
      scene.fx.ring(this.x, this.y, 1.6, 0x3fe0ff);
      Audio.sfx('shieldHit');
      if (this.shield <= 0) { this.setShield(false); Audio.sfx('shieldBreak'); }
      return false;
    }
    const dmg = Math.max(1, amount * st.damageTakenMul);
    this.hp -= dmg;
    scene.run.damageTaken += dmg;
    this.invulnUntil = time + P.hitInvulnMs;
    scene.fx.shake(0.5);
    scene.fx.hitStop(60);
    scene.fx.damageFlash();
    scene.fx.explosion(this.x, this.y, 0.6, 0xff4d5e);
    Audio.sfx('playerHit');
    if (this.hp <= 0) {
      if (this.revives > 0) {
        this.revives--;
        scene.run.revived = true;
        Audio.sfx('revive');
        this.hp = st.maxHealth * st.reviveHealth;
        this.invincibleUntil = time + 3000;
        scene.fx.banner('REBIRTH', 'PHOENIX CORE ACTIVATED', 0xff8a1e);
        scene.fx.ring(this.x, this.y, 5, 0xff8a1e);
      } else {
        this.hp = 0;
        this.die();
      }
    }
    return true;
  }

  heal(amount) { this.hp = Math.min(this.stats.maxHealth, this.hp + amount); }

  /** Back to life on the same spot (paid continue). */
  comeBack(time) {
    this.alive = true;
    this.hp = this.stats.maxHealth;
    this.shield = this.stats.shieldCap || this.shield;
    this.body.enable = true;
    this.setVisible(true).setAlpha(1);
    this.thruster.start();
    this.invincibleUntil = time + 3500;
    this.scene.fx.ring(this.x, this.y, 6, 0x5dff9b);
    this.scene.fx.banner('BACK IN THE FIGHT', 'SHIP REPAIRED', 0x5dff9b, 900);
    Audio.sfx('revive');
  }

  die() {
    const scene = this.scene;
    this.alive = false;
    this.setShield(false);
    this.body.enable = false;
    this.setVisible(false);
    this.bubble.setVisible(false);
    this.thruster.stop();
    scene.fx.explosion(this.x, this.y, 2.4, 0x3fe0ff);
    scene.fx.ring(this.x, this.y, 5, 0xffffff);
    scene.fx.shake(1);
    Audio.sfx('bigExplosion');
    scene.time.delayedCall(500, () => Audio.sfx('gameOver'));
    scene.onPlayerDeath();
  }
}
