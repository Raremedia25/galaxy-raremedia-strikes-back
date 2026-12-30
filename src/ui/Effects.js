// Visual feedback: explosions, rings, trails, lightning, floating text, banners,
// trauma-based screen shake, hit-stop and flashes. Everything is pooled / shared.
import { GAME } from '../gameConfig.js';

const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.q = scene.quality;               // 0.4 low · 0.7 medium · 1 high
    this.trauma = 0;
    this.lastFlash = 0;
    const add = (key, cfg, depth = 40) => scene.add.particles(0, 0, key, { emitting: false, ...cfg }).setDepth(depth);

    this.sparks = add('spark', { speed: { min: 60, max: 340 }, lifespan: { min: 220, max: 620 }, scale: { start: 0.75, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD' });
    this.debris = add('debris', { speed: { min: 80, max: 280 }, lifespan: { min: 600, max: 1100 }, rotate: { start: 0, end: 540 }, scale: { start: 1, end: 0.3 }, alpha: { start: 1, end: 0 } }, 38);
    this.smoke = add('smoke', { speed: { min: 0, max: 22 }, lifespan: 340, scale: { start: 0.4, end: 0 }, alpha: { start: 0.75, end: 0 }, tint: 0xffa050, blendMode: 'ADD' }, 9);

    this.rings = scene.add.group({ classType: Phaser.GameObjects.Image, maxSize: 24 });
    this.flares = scene.add.group({ classType: Phaser.GameObjects.Image, maxSize: 24 });
    this.texts = [];
    for (let i = 0; i < 14; i++) {
      this.texts.push(scene.add.text(0, 0, '', { fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '16px', color: '#fff', stroke: '#03081c', strokeThickness: 4 })
        .setOrigin(0.5).setDepth(60).setVisible(false));
    }
    this.textIdx = 0;

    this.bolt = scene.add.graphics().setDepth(41).setBlendMode(Phaser.BlendModes.ADD);
    this.bolts = [];

    this.flashRect = scene.add.rectangle(GAME.WIDTH / 2, GAME.HEIGHT / 2, GAME.WIDTH + 80, GAME.HEIGHT + 80, 0xffffff, 0).setDepth(90).setScrollFactor(0);
    this.vignette = scene.add.rectangle(GAME.WIDTH / 2, GAME.HEIGHT / 2, GAME.WIDTH + 80, GAME.HEIGHT + 80, 0xff1030, 0).setDepth(89).setScrollFactor(0);

    const style = { fontFamily: 'Arial Black, Arial, sans-serif', color: '#ffffff', stroke: '#03081c', strokeThickness: 6, align: 'center' };
    this.bannerTitle = scene.add.text(GAME.WIDTH / 2, 380, '', { ...style, fontSize: '40px' }).setOrigin(0.5).setDepth(80).setScrollFactor(0).setAlpha(0);
    this.bannerSub = scene.add.text(GAME.WIDTH / 2, 426, '', { ...style, fontSize: '17px', strokeThickness: 4 }).setOrigin(0.5).setDepth(80).setScrollFactor(0).setAlpha(0);
  }

  explosion(x, y, size = 1, color = 0xffa040) {
    const n = Math.ceil((6 + size * 9) * this.q);
    this.sparks.setParticleTint(color);
    this.sparks.explode(n, x, y);
    this.sparks.setParticleTint(0xffffff);
    this.sparks.explode(Math.ceil(n / 3), x, y);
    if (size >= 0.9 && this.q > 0.5) this.debris.explode(Math.ceil(size * 3), x, y);
    const f = this.flares.get(x, y, 'flare');
    if (f) {
      f.setActive(true).setVisible(true).setDepth(39).setBlendMode(Phaser.BlendModes.ADD).setTint(color).setScale(size * 0.5).setAlpha(1);
      this.scene.tweens.add({ targets: f, scale: size * 2, alpha: 0, duration: 260, onComplete: () => this.flares.killAndHide(f) });
    }
    if (size >= 0.9) this.ring(x, y, size * 1.2, color);
  }

  ring(x, y, size = 1, color = 0xffffff) {
    const r = this.rings.get(x, y, 'ring');
    if (!r) return;
    r.setActive(true).setVisible(true).setDepth(39).setBlendMode(Phaser.BlendModes.ADD).setTint(color).setScale(0.15).setAlpha(0.95);
    this.scene.tweens.add({ targets: r, scale: size, alpha: 0, duration: 380 + size * 60, ease: 'Cubic.out', onComplete: () => this.rings.killAndHide(r) });
  }

  hitSpark(x, y, color = 0xffffff) {
    this.sparks.setParticleTint(color);
    this.sparks.explode(Math.ceil(3 * this.q), x, y);
  }

  muzzle(x, y) { if (this.q > 0.5) { this.sparks.setParticleTint(0x9fefff); this.sparks.explode(1, x, y); } }
  trail(x, y) { this.smoke.explode(1, x, y); }

  /** Jagged lightning arc between two points (Lightning Cannon chain). */
  lightning(x1, y1, x2, y2) {
    const pts = [[x1, y1]], seg = 6;
    for (let i = 1; i < seg; i++) {
      const t = i / seg;
      pts.push([x1 + (x2 - x1) * t + (Math.random() - 0.5) * 26, y1 + (y2 - y1) * t + (Math.random() - 0.5) * 26]);
    }
    pts.push([x2, y2]);
    this.bolts.push({ pts, life: 130 });
  }

  floatText(x, y, str, color = '#ffffff', size = 16) {
    const t = this.texts[this.textIdx++ % this.texts.length];
    this.scene.tweens.killTweensOf(t);
    t.setText(str).setColor(color).setFontSize(size).setPosition(x, y).setAlpha(1).setVisible(true).setScale(1.25);
    this.scene.tweens.add({ targets: t, y: y - 44, alpha: 0, scale: 1, duration: 750, ease: 'Cubic.out', onComplete: () => t.setVisible(false) });
  }

  banner(title, sub = '', color = 0x3fe0ff, hold = 1500) {
    const tw = this.scene.tweens, c = '#' + color.toString(16).padStart(6, '0');
    tw.killTweensOf([this.bannerTitle, this.bannerSub]);
    this.bannerTitle.setText(title).setColor(c).setAlpha(0).setScale(1.5);
    this.bannerSub.setText(sub).setAlpha(0);
    tw.add({ targets: this.bannerTitle, alpha: 1, scale: 1, duration: 320, ease: 'Back.out' });
    tw.add({ targets: this.bannerSub, alpha: 1, duration: 320, delay: 140 });
    tw.add({ targets: [this.bannerTitle, this.bannerSub], alpha: 0, duration: 380, delay: 320 + hold });
  }

  shake(amount) { this.trauma = Math.min(1, this.trauma + amount * (reducedMotion ? 0.3 : 1)); }

  /** Brief freeze on impact. */
  hitStop(ms) {
    const scene = this.scene;
    if (scene.ended || scene.physics.world.isPaused) return;
    scene.physics.world.pause();
    scene.frozenUntil = scene.time.now + ms;
  }

  flash(strength = 0.5) {
    const now = this.scene.time.now;
    if (now - this.lastFlash < 340) return;      // never more than ~3 big flashes a second
    this.lastFlash = now;
    this.flashRect.setAlpha(strength * (reducedMotion ? 0.3 : 1));
    this.scene.tweens.add({ targets: this.flashRect, alpha: 0, duration: 420 });
  }

  damageFlash() {
    this.vignette.setAlpha(reducedMotion ? 0.12 : 0.3);
    this.scene.tweens.add({ targets: this.vignette, alpha: 0, duration: 380 });
  }

  update(delta) {
    const dt = delta / 1000, cam = this.scene.cameras.main;
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - dt * 1.5);
      const m = this.trauma * this.trauma * 16;
      cam.setScroll((Math.random() - 0.5) * 2 * m, (Math.random() - 0.5) * 2 * m);
    } else if (cam.scrollX || cam.scrollY) cam.setScroll(0, 0);

    if (this.bolts.length || this.boltDirty) {
      this.bolt.clear(); this.boltDirty = false;
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        const b = this.bolts[i];
        b.life -= delta;
        if (b.life <= 0) { this.bolts.splice(i, 1); this.boltDirty = true; continue; }
        for (const [w, col, a] of [[6, 0xffe27a, 0.5], [2, 0xffffff, 1]]) {
          this.bolt.lineStyle(w, col, a * (b.life / 130));
          this.bolt.beginPath(); this.bolt.moveTo(b.pts[0][0], b.pts[0][1]);
          for (let k = 1; k < b.pts.length; k++) this.bolt.lineTo(b.pts[k][0], b.pts[k][1]);
          this.bolt.strokePath();
        }
      }
    }
  }
}
