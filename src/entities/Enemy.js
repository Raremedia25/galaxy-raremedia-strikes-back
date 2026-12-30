// Pooled enemy ship. Behaviour comes from systems/EnemyAI.js, numbers from data/enemies.js.
import { GAME } from '../gameConfig.js';
import { ENEMIES } from '../data/enemies.js';
import { EnemyAI, pickStyle, pickPath } from '../systems/EnemyAI.js';
import { enemyTexture } from '../assets/TextureFactory.js';
import { fitCircle } from './Projectile.js';

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) { super(scene, x, y, 'px'); }

  spawn(type, x, y, opts = {}) {
    const scene = this.scene, def = ENEMIES[type], diff = scene.diff;
    this.type = type; this.def = def;
    this.setTexture(enemyTexture(scene, type, scene.level));
    this.enableBody(true, x, y, true, true);
    this.setScale(def.size / this.width).setAlpha(1).clearTint().setRotation(0).setDepth(def.tier === 'miniboss' ? 12 : 10);
    fitCircle(this, def.hit);

    this.maxHp = this.hp = Math.round(def.hp * diff.hp * (opts.hpMul || 1));
    this.speed = def.speed * diff.speed * (opts.speedMul || 1);
    this.fireMs = def.fireMs ? def.fireMs / diff.fire : 0;
    // scouts only open fire when the wave says so (episode 3+) or on later levels
    this.canShoot = this.fireMs > 0 && (type !== 'scout' || !!opts.shoots || scene.levelNum >= 3);
    this.fireT = this.fireMs * (0.4 + Math.random() * 0.8);
    this.bulletDamage = (def.bulletDamage || 0) * diff.damage;
    this.bulletSpeed = (def.bulletSpeed || 0) * diff.bullet;
    this.contact = def.contact * diff.damage;

    this.t = 0;
    this.baseX = opts.baseX ?? x;
    this.dir = opts.dir || (Math.random() < 0.5 ? -1 : 1);
    this.path = opts.path || 'weave';
    this.phase = opts.phase ?? Math.random() * Math.PI * 2;
    this.amp = opts.amp ?? 34;
    this.hoverY = opts.hoverY ?? 150 + Math.random() * 160;
    this.state = 0; this.stateT = 0; this.burst = 0; this.dodge = 0; this.locked = false;
    const rank = scene.levelNum + ((scene.levels ? scene.levels.episode : 1) - 1) * 0.5;   // grows every episode and level
    this.style = pickStyle(type, rank);
    this.path = pickPath(type, rank, this.path);
    this.flashT = 0; this.burnT = 0; this.burnDps = 0; this.slowT = 0;
    return this;
  }

  update(time, delta) {
    if (!this.active) return;
    const dt = delta / 1000;
    this.t += dt;
    let k = 1;
    if (this.slowT > 0) { this.slowT -= delta; k = 0.45; }                      // soaked / stunned: slow motion
    EnemyAI[this.def.ai](this, dt * k, this.scene);
    if (this.flashT > 0) this.flashT -= delta;
    if (this.flashT <= 0) { if (this.burnT > 0) this.setTint(0xff9a50); else if (this.slowT > 0) this.setTint(0x78bcff); else this.clearTint(); }
    if (this.burnT > 0) {                                                       // on fire: loses health every moment
      this.burnT -= delta; this.hp -= this.burnDps * dt;
      if (Math.random() < delta / 130) this.scene.fx.trail(this.x + (Math.random() - 0.5) * 20, this.y - 6);
      if (this.burnT <= 0) this.burnDps = 0;
      if (this.hp <= 0) { this.scene.killEnemy(this); return; }
    }
    if (this.y > GAME.HEIGHT + 90 || this.x < -140 || this.x > GAME.WIDTH + 140 || this.y < -260) this.despawn();
  }

  hurt(damage) {
    if (!this.active) return false;
    this.hp -= damage;
    this.setTintFill(0xffffff); this.flashT = 60;
    if (this.hp <= 0) { this.scene.killEnemy(this); return true; }
    return false;
  }

  ignite(dps) { this.burnDps = Math.max(this.burnDps, dps); this.burnT = 2500; }
  soak(ms) { this.slowT = Math.max(this.slowT, ms); }

  despawn() { this.disableBody(true, true); }
}
