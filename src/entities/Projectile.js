// Pooled projectile used for both player and enemy shots.
import { GAME } from '../gameConfig.js';

/** Centre a circular arcade body of `radius` display pixels on a (scaled) sprite. */
export function fitCircle(sprite, radius) {
  const r = radius / (sprite.scaleX || 1);
  sprite.body.setCircle(r, sprite.width / 2 - r, sprite.height / 2 - r);
}

export class Projectile extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'b_laser');
    this.hitSet = new Set();
  }

  /** angle = direction of travel in radians (0 = right, -PI/2 = up). */
  fire(x, y, angle, speed, tex, o = {}) {
    this.setTexture(tex);
    this.enableBody(true, x, y, true, true);
    this.setScale(o.scale || 1).setAlpha(1).clearTint();
    fitCircle(this, o.hit || 7);
    this.damage = o.damage || 1;
    this.crit = !!o.crit;
    this.pierce = o.pierce || 0;
    this.splash = o.splash || 0;
    this.chain = o.chain || 0;
    this.homing = !!o.homing;
    this.trail = !!o.trail;
    this.spin = o.spin || 0;
    this.burn = o.burn || 0; this.slow = o.slow || 0; this.cluster = o.cluster || 0;
    this.seek = !!o.seek; this.wave = o.wave || 0; this.accel = o.accel || 0; this.speed0 = speed;
    this.grow = o.grow || 0; this.baseScale = o.scale || 1;
    this.range = o.range || 2000;
    this.speed = speed;
    this.traveled = 0;
    this.seekT = 0;
    this.trailT = 0;
    this.target = null;
    this.hitSet.clear();
    this.heading = angle;
    this.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    this.rotation = o.noRotate ? 0 : angle + Math.PI / 2;
    if (this.crit) { this.setScale((o.scale || 1) * 1.3); this.setTint(0xfff0a0); }
    this.setBlendMode(o.add === false ? Phaser.BlendModes.NORMAL : Phaser.BlendModes.ADD);
    return this;
  }

  update(time, delta) {
    if (!this.active) return;
    const dt = delta / 1000;
    this.traveled += this.speed * dt;
    if (this.traveled > this.range || this.y < -60 || this.y > GAME.HEIGHT + 60 || this.x < -60 || this.x > GAME.WIDTH + 60) {
      this.kill();
      return;
    }
    if (this.traveled > this.range - 120) this.setAlpha(Math.max(0.15, (this.range - this.traveled) / 120));
    if (this.spin) this.rotation += this.spin * dt;
    if (this.grow) this.setScale(this.baseScale * (0.55 + this.grow * this.traveled / this.range));

    if (this.accel || this.seek || this.wave) {          // enemy shot styles: speeding fireball, tracking rocket, snaking wave
      if (this.accel) this.speed = Math.min(this.speed0 * 2.4, this.speed * (1 + this.accel * dt));
      const pl = this.scene.player;
      if (this.seek && this.traveled < 620 && pl && pl.alive) {
        this.heading = Phaser.Math.Angle.RotateTo(this.heading, Math.atan2(pl.y - this.y, pl.x - this.x), 1.5 * dt);
        this.rotation = this.heading + Math.PI / 2;
      }
      const side = this.wave ? Math.cos(this.traveled / 36) * 170 * this.wave : 0;
      this.setVelocity(Math.cos(this.heading) * this.speed - Math.sin(this.heading) * side, Math.sin(this.heading) * this.speed + Math.cos(this.heading) * side);
    }
    if (this.homing) {
      this.seekT -= delta;
      if (this.seekT <= 0 || !this.target || !this.target.active) {
        this.seekT = 160;
        this.target = this.scene.nearestTarget(this.x, this.y);
      }
      if (this.target && this.target.active) {
        const want = Math.atan2(this.target.y - this.y, this.target.x - this.x);
        this.heading = Phaser.Math.Angle.RotateTo(this.heading, want, 5 * dt);
        this.setVelocity(Math.cos(this.heading) * this.speed, Math.sin(this.heading) * this.speed);
        this.rotation = this.heading + Math.PI / 2;
      }
    }
    if (this.trail) {
      this.trailT -= delta;
      if (this.trailT <= 0) { this.trailT = 34; this.scene.fx.trail(this.x, this.y); }
    }
  }

  kill() { this.disableBody(true, true); }
}
