// Pooled pickup: coin, money, health, shield energy, weapon power-up, missiles, invincibility.
import { GAME, BALANCE } from '../gameConfig.js';
import { fitCircle } from './Projectile.js';

export const PICKUPS = {
  coin:    { tex: 'p_coin',    color: 0xffc233 },
  money:   { tex: 'p_money',   color: 0x5dff9b },
  health:  { tex: 'p_health',  color: 0xff4d5e },
  shield:  { tex: 'p_shield',  color: 0x3fe0ff },
  power:   { tex: 'p_power',   color: 0xffc233 },
  missile: { tex: 'p_missile', color: 0xff8a1e },
  invuln:  { tex: 'p_invuln',  color: 0xffffff },
  bullets: { tex: 'p_bullets', color: 0x3fe0ff },
  weapon:  { tex: 'p_weapon',  color: 0xff4fd8 },
  gift:    { tex: 'p_gift',    color: 0xffd34d },
};

export class Collectible extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) { super(scene, x, y, 'p_coin'); }

  spawn(kind, x, y) {
    this.kind = kind;
    this.setTexture(PICKUPS[kind].tex);
    this.enableBody(true, x, y, true, true);
    this.setDepth(8).setScale(0.2).setAlpha(1);
    fitCircle(this, 20);
    this.t = Math.random() * 6;
    this.grow = 0.2;
    this.vx = (Math.random() - 0.5) * 120;
    this.vy = -60 - Math.random() * 60;     // little hop out of the wreck
    return this;
  }

  update(time, delta) {
    if (!this.active) return;
    const dt = delta / 1000, p = this.scene.player;
    this.t += dt;
    this.vx *= Math.pow(0.1, dt);
    this.vy = Math.min(105, this.vy + 220 * dt);
    let x = this.x + this.vx * dt, y = this.y + this.vy * dt;

    // magnet toward the player when close
    if (p.alive) {
      const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy);
      if (d < BALANCE.player.magnetRadius && d > 1) {
        const pull = (1 - d / BALANCE.player.magnetRadius) * 620 * dt;
        x += (dx / d) * pull; y += (dy / d) * pull;
      }
    }
    this.setPosition(Math.max(18, Math.min(GAME.WIDTH - 18, x)), y);
    // animated: pulse + gentle rocking (coins flip)
    this.grow = Math.min(1, this.grow + dt * 5);
    const s = (0.82 + Math.sin(this.t * 6) * 0.08) * this.grow;
    this.setScale(this.kind === 'coin' ? s * (0.15 + 0.85 * Math.abs(Math.cos(this.t * 4))) : s, s);
    this.rotation = this.kind === 'coin' ? 0 : Math.sin(this.t * 3) * 0.18;
    if (this.y > GAME.HEIGHT + 40) this.disableBody(true, true);
  }
}
