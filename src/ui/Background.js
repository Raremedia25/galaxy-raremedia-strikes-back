// Scrolling galaxy: gradient sky, nebula, parallax stars, a planet and drifting asteroids.
import { GAME } from '../gameConfig.js';
import { Save } from '../systems/SaveManager.js';
import { createThemeTextures, ownerBadge } from '../assets/TextureFactory.js';
import { Scenery } from './Scenery.js';

const W = GAME.WIDTH, H = GAME.HEIGHT;

export class Background {
  constructor(scene, level, { speed = 1 } = {}) {
    createThemeTextures(scene, level);
    const id = level.themeId, q = Save.data.settings.quality;
    this.speed = speed;
    const fixed = (o, depth) => o.setScrollFactor(0).setDepth(depth);

    fixed(scene.add.image(W / 2, H / 2, 'sky_' + id).setDisplaySize(W, H), -100);
    this.nebula = q === 'low' ? null : fixed(scene.add.tileSprite(W / 2, H / 2, W, H, 'nebula_' + id), -95);
    this.planet = fixed(scene.add.image(90 + Math.random() * 360, 180 + Math.random() * 200, 'planet_' + id).setScale(0.8 + Math.random() * 0.5), -90);
    this.stars = [1, 2, 3].map((i) => fixed(scene.add.tileSprite(W / 2, H / 2, W, H, 'stars' + i), -85 + i));
    this.rocks = [];
    const rocks = q === 'low' ? 0 : q === 'medium' ? 2 : 4;
    for (let i = 0; i < rocks; i++) {
      const r = fixed(scene.add.image(0, 0, 'asteroid' + (i % 3)), -80).setAlpha(0.3).setTint(0x7088b0);
      this.resetRock(r, true);
      this.rocks.push(r);
    }

    this.scenery = new Scenery(scene, q);      // planets, stations, comets ... and speed streaks

    // contact watermark, painted into the background behind all ships and menus
    const mark = { fontFamily: 'Arial Black, Arial, sans-serif', color: '#cfe6ff', align: 'center' };
    fixed(scene.add.text(W / 2, H * 0.6, GAME.CONTACT.phone, { ...mark, fontSize: '34px' }).setOrigin(0.5).setAlpha(0.2), -75);
    fixed(scene.add.text(W / 2, H * 0.6 + 34, GAME.CONTACT.email, { ...mark, fontSize: '19px' }).setOrigin(0.5).setAlpha(0.2), -75);
    // the owner's portrait above the contact, also part of the background
    const badge = ownerBadge(scene);
    if (badge) fixed(scene.add.image(W / 2, H * 0.6 - 150, badge).setDisplaySize(236, 236).setAlpha(0.58), -75);
  }

  resetRock(r, anywhere) {
    r.setPosition(Math.random() * W, anywhere ? Math.random() * H : -80);
    r.setScale(0.2 + Math.random() * 0.35);
    r.vy = 26 + Math.random() * 50; r.vx = (Math.random() - 0.5) * 16; r.spin = (Math.random() - 0.5) * 0.8;
  }

  update(delta) {
    const dt = (delta / 1000) * this.speed;
    if (this.nebula) this.nebula.tilePositionY -= 14 * dt;
    this.stars.forEach((s, i) => { s.tilePositionY -= (34 + i * 62) * dt; });
    this.scenery.update(dt, delta * this.speed);
    this.planet.y += 12 * dt;
    if (this.planet.y > H + 200) { this.planet.y = -220; this.planet.x = 60 + Math.random() * (W - 120); }
    for (const r of this.rocks) {
      r.y += r.vy * dt; r.x += r.vx * dt; r.rotation += r.spin * dt;
      if (r.y > H + 80) this.resetRock(r, false);
    }
  }
}
