// Galaxy Commander. Three phases (66% / 33% health), entrance + destruction sequences.
import { GAME, BALANCE } from '../gameConfig.js';
import { BossAI } from '../systems/BossAI.js';
import { Audio } from '../systems/AudioManager.js';
import { bossTexture } from '../assets/TextureFactory.js';

export class Boss extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, def) {
    super(scene, GAME.WIDTH / 2, -190, bossTexture(scene, def));
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.def = def;
    this.setDepth(14);
    this.body.setSize(this.width * 0.62, this.height * 0.52).setOffset(this.width * 0.19, this.height * 0.2);
    this.maxHp = this.hp = Math.round(def.hp * scene.diff.bossHp);
    this.contact = 40 * scene.diff.damage;
    this.phase = 1; this.power = def.phases[0].power;
    this.state = 'enter';
    this.invulnerable = true;
    this.charging = false;
    this.homeY = 235;
    this.t = 0; this.attackT = 1200; this.flashT = 0;
    const S = BALANCE.bossShield, lv = Math.max(0, scene.levelNum - 1);
    this.shieldMax = Math.round(this.maxHp * (S.share + S.sharePerLevel * lv));          // the toughest thing in the game
    this.shieldRecharge = Math.max(S.minRechargeMs, S.rechargeMs - S.rechargeLessPerLevel * lv); this.shield = 0; this.shieldT = 0;
    this.bubble = scene.add.image(this.x, this.y, 'shieldBubble').setDepth(15).setTint(0xff6a8a).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.bubble.setScale((this.displayWidth * 1.2) / this.bubble.width, (this.displayHeight * 1.15) / this.bubble.height);

    // entrance: slow descent with engine rumble
    Audio.sfx('bossEnter');
    scene.tweens.add({
      targets: this, y: this.homeY, duration: 2800, ease: 'Sine.out',
      onUpdate: () => { if (Math.random() < 0.3) scene.fx.shake(0.12); },
      onComplete: () => {
        this.state = 'fight'; this.invulnerable = false; this.anchorT = 0;
        scene.fx.ring(this.x, this.y, 5, 0xffffff);
        this.raiseShield();
      },
    });
  }

  update(time, delta) {
    if (!this.active) return;
    const dt = delta / 1000;
    if (this.flashT > 0) { this.flashT -= delta; if (this.flashT <= 0 && !this.charging) this.clearTint(); }
    this.bubble.setPosition(this.x, this.y);
    if (this.state !== 'fight') return;
    this.t += dt;
    if (this.shield > 0) this.bubble.setAlpha(0.4 + 0.5 * (this.shield / this.shieldMax) + Math.sin(time / 120) * 0.08);
    else if (!this.invulnerable) { this.shieldT -= delta; if (this.shieldT <= 0) { this.raiseShield(); this.scene.fx.floatText(this.x, this.y + 90, 'SHIELD RESTORED', '#ff8aa0', 16); } }
    BossAI.update(this, dt, this.scene);
  }

  hurt(damage) {
    if (this.state !== 'fight' || this.invulnerable) return false;
    if (this.shield > 0) {                    // the shield soaks up the damage first
      this.shield -= damage;
      if (this.shield <= 0) {
        this.shield = 0; this.shieldT = this.shieldRecharge; this.bubble.setVisible(false);
        const s = this.scene;
        s.fx.ring(this.x, this.y, 6, 0x9fd8ff); s.fx.shake(0.4); Audio.sfx('explosion');
        s.fx.banner('SHIELD DOWN!', 'ATTACK NOW', 0x5dff9b, 800);
      }
      return false;
    }
    this.hp = Math.max(0, this.hp - damage);
    if (!this.charging) { this.setTintFill(0xffffff); this.flashT = 50; }
    const ratio = this.hp / this.maxHp;
    if (this.hp <= 0) { this.die(); return true; }
    const want = Math.min(this.def.phases.length, 1 + Math.floor((1 - ratio) * this.def.phases.length));   // one phase per equal slice of health
    if (want > this.phase) this.setPhase(want);
    return false;
  }

  raiseShield() {
    if (this.state !== 'fight') return;
    this.shield = this.shieldMax; this.shieldT = 0;
    this.bubble.setVisible(true).setAlpha(0.9);
    Audio.sfx('shield', 0.8);
  }

  setPhase(n) {
    const scene = this.scene;
    const last = n >= this.def.phases.length, stronger = this.def.phases[n - 1].power > this.power;
    this.phase = n; this.power = this.def.phases[n - 1].power;
    this.invulnerable = true;
    this.anchorT = this.t;
    Audio.sfx('phase');
    scene.fx.shake(0.6);
    scene.fx.ring(this.x, this.y, 6, 0xff4d5e);
    scene.fx.explosion(this.x, this.y, 1.6, 0xff6a3c);
    scene.fx.banner(last ? 'FINAL PHASE' : `PHASE ${n}`, last ? 'THE COMMANDER IS ENRAGED' : stronger ? 'NEW ATTACK PATTERNS' : 'HE IS GETTING FASTER', 0xff4d5e, last || stronger ? 1500 : 800);
    this.newMoves = stronger || last;
    scene.hud.setBossPhase(n);
    scene.time.delayedCall(900, () => {
      if (this.state !== 'fight') return;
      this.invulnerable = false;
      this.raiseShield();                    // full shield again at every phase
      BossAI.onPhase(this, scene);
    });
  }

  die() {
    const scene = this.scene;
    this.state = 'dying';
    this.bubble.setVisible(false);
    this.body.enable = false;
    this.clearTint();
    scene.tweens.killTweensOf(this);
    scene.onBossDying(this);
    // chain of explosions across the hull, then the reactor blows
    for (let i = 0; i < 14; i++) {
      scene.time.delayedCall(i * 170, () => {
        const x = this.x + (Math.random() - 0.5) * this.displayWidth * 0.8;
        const y = this.y + (Math.random() - 0.5) * this.displayHeight * 0.7;
        scene.fx.explosion(x, y, 0.9 + Math.random() * 0.8, i % 2 ? 0xffc233 : 0xff6a3c);
        scene.fx.shake(0.3);
        Audio.sfx('explosion');
        this.x += (Math.random() - 0.5) * 6;
      });
    }
    scene.time.delayedCall(14 * 170 + 150, () => {
      scene.fx.explosion(this.x, this.y, 3.6, 0xffffff);
      scene.fx.ring(this.x, this.y, 9, 0xffc233);
      scene.fx.flash(0.8);
      scene.fx.shake(1);
      Audio.sfx('bigExplosion');
      // the wreck stays on screen: burnt-out hull drifting away
      this.state = 'wreck';
      this.setTint(0x30343c);
      scene.tweens.add({ targets: this, y: this.y + 260, angle: 24, alpha: 0.35, scale: 0.86, duration: 5200, ease: 'Sine.in' });
      scene.onBossDefeated(this);
    });
  }
}
