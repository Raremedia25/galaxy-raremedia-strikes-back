// Input for desktop and mobile in one place.
//  Desktop: arrows / WASD move, SPACE shoot, X special, SHIFT shield, Q/E weapon, P/ESC pause.
//  Mobile:  drag anywhere to fly, on-screen FIRE (auto-fire toggle), SPECIAL, SHIELD and WEAPON buttons.
import { GAME } from '../gameConfig.js';
import { Save } from '../systems/SaveManager.js';
import { Weapons } from '../systems/WeaponSystem.js';
import { Audio } from '../systems/AudioManager.js';
import { weaponTexture } from '../assets/TextureFactory.js';

const FONT = 'Arial Black, Arial, sans-serif';

export class MobileControls {
  constructor(scene) {
    this.scene = scene;
    const kb = scene.input.keyboard;
    this.keys = kb.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE');
    this.pressed = { special: false, shield: false };
    kb.on('keydown-X', () => { this.pressed.special = true; });
    kb.on('keydown-SHIFT', () => { this.pressed.shield = true; });
    kb.on('keydown-Q', () => this.cycleWeapon(-1));
    kb.on('keydown-E', () => this.cycleWeapon(1));
    kb.on('keydown-P', () => scene.pauseGame());
    kb.on('keydown-ESC', () => scene.pauseGame());

    const touch = scene.sys.game.device.input.touch && !scene.sys.game.device.os.desktop;
    const s = Save.data.settings;
    this.autoFire = s.autoFire === null ? touch : s.autoFire;

    // --- drag to move (relative, so the finger never hides the ship)
    scene.input.addPointer(2);
    this.dragId = null; this.dragX = 0; this.dragY = 0; this.lastX = 0; this.lastY = 0;
    scene.input.on('pointerdown', (p, over) => {
      if (over.length || this.dragId !== null) return;
      this.dragId = p.id; this.lastX = p.x; this.lastY = p.y;
    });
    scene.input.on('pointermove', (p) => {
      if (p.id !== this.dragId || !p.isDown) return;
      const k = Save.data.settings.sensitivity;
      this.dragX += (p.x - this.lastX) * k; this.dragY += (p.y - this.lastY) * k;
      this.lastX = p.x; this.lastY = p.y;
    });
    const end = (p) => { if (p.id === this.dragId) this.dragId = null; };
    scene.input.on('pointerup', end);
    scene.input.on('pointerupoutside', end);

    // --- on-screen buttons: up at the ship's height on the two edges, clear of the phone's bottom bars
    //     (browser address bar, gesture bar), which used to cover them at the very bottom
    const D = 72, y = GAME.HEIGHT - 190, R = GAME.WIDTH - 44;
    const label = (x, yy, str, size = 10, color = '#e8f6ff') => scene.add.text(x, yy, str, { fontFamily: FONT, fontSize: size + 'px', color, stroke: '#03081c', strokeThickness: 3 }).setOrigin(0.5).setScrollFactor(0).setDepth(D + 1);
    const button = (x, tex, icon, iconScale, onDown, y) => {
      const b = scene.add.image(x, y, tex).setScrollFactor(0).setDepth(D).setAlpha(0.78).setInteractive({ useHandCursor: true });
      const ic = icon ? scene.add.image(x, y - 6, icon).setScale(iconScale).setScrollFactor(0).setDepth(D + 1) : null;
      b.on('pointerdown', () => {
        onDown();
        scene.tweens.add({ targets: b, scale: b.baseScale * 0.88, duration: 60, yoyo: true });
      });
      b.baseScale = 1;
      return { b, ic };
    };

    // weapon selector (left)
    this.weaponBtn = button(84, 'btn_pill', null, 1, () => this.cycleWeapon(1), y);
    this.weaponIcon = scene.add.image(30, y, 'b_laser').setScrollFactor(0).setDepth(D + 1);
    this.weaponName = label(98, y - 9, '', 10, '#3fe0ff');
    this.weaponHint = label(98, y + 11, '', 9, '#9fb4d8');

    // fire toggle, special, shield: a column on the right edge, fire lowest (level with the ship)
    const y1 = y, y2 = y - 84, y3 = y - 168;
    this.fireBtn = button(R, 'btn_round', 'b_laser', 1, () => this.toggleAutoFire(), y1);
    this.fireBtn.b.setScale(0.8); this.fireBtn.b.baseScale = 0.8;
    this.fireLabel = label(R, y1 + 22, '', 9);
    this.specialBtn = button(R, 'btn_round', 'p_missile', 0.72, () => { this.pressed.special = true; }, y2);
    this.specialBtn.b.setScale(0.8); this.specialBtn.b.baseScale = 0.8;
    this.specialLabel = label(R, y2 + 22, '', 10, '#ff8a1e');
    this.shieldBtn = button(R, 'btn_round', 'p_shield', 0.72, () => { this.pressed.shield = true; }, y3);
    this.shieldBtn.b.setScale(0.8); this.shieldBtn.b.baseScale = 0.8;
    this.shieldLabel = label(R, y3 + 22, 'SHIELD', 9, '#3fe0ff');

    // pause (top right, under the currencies)
    const pause = scene.add.image(GAME.WIDTH - 26, 84, 'btn_round').setScale(0.42).setScrollFactor(0).setDepth(D).setInteractive({ useHandCursor: true });
    scene.add.image(GAME.WIDTH - 26, 84, 'ic_pause').setScale(0.5).setScrollFactor(0).setDepth(D + 1);
    pause.on('pointerdown', () => scene.pauseGame());

    this.refreshWeapon();
    this.refreshFire();
    this.lastMissiles = -1;
  }

  cycleWeapon(dir) {
    const p = this.scene.player;
    if (p && p.runWeapon) p.runWeapon = null;      // first press goes back to your own weapon
    else Weapons.cycle(dir);
    Audio.sfx('weaponSwitch');
    this.refreshWeapon();
  }

  refreshWeapon() {
    const p = this.scene.player;
    const w = Weapons.current(p), crate = !!(p && p.runWeapon);
    this.weaponName.setColor(crate ? '#ff4fd8' : '#3fe0ff');
    const lvl = Weapons.level(w.id) || Weapons.level(Weapons.equipped().id) || 1;
    this.weaponIcon.setTexture(weaponTexture(this.scene, w.id, lvl));
    this.weaponIcon.setScale(40 / this.weaponIcon.height);
    const name = w.name.length > 16 ? w.name.replace('Cannon', '').replace('Galaxy ', '').trim() : w.name;
    this.weaponName.setText(name.toUpperCase());
    this.weaponHint.setText(crate ? 'CRATE WEAPON' : `LV ${Weapons.level(w.id)} · Q/E SWAP`);
    const max = 104;
    this.weaponName.setScale(Math.min(1, max / this.weaponName.width));
  }

  toggleAutoFire() {
    this.autoFire = !this.autoFire;
    Save.data.settings.autoFire = this.autoFire;
    Save.save();
    Audio.sfx('click');
    this.refreshFire();
  }

  refreshFire() {
    this.fireLabel.setText(this.autoFire ? 'AUTO ON' : 'AUTO OFF');
    this.fireBtn.b.setTint(this.autoFire ? 0x5dff9b : 0xffffff);
    this.fireBtn.ic.setAlpha(this.autoFire ? 1 : 0.5);
  }

  /** Called once per frame; returns the input snapshot and clears one-shot presses. */
  read(player) {
    const k = this.keys;
    const out = {
      mx: (k.RIGHT.isDown || k.D.isDown ? 1 : 0) - (k.LEFT.isDown || k.A.isDown ? 1 : 0),
      my: (k.DOWN.isDown || k.S.isDown ? 1 : 0) - (k.UP.isDown || k.W.isDown ? 1 : 0),
      dragX: this.dragX, dragY: this.dragY,
      fire: k.SPACE.isDown || this.autoFire || this.dragId !== null,
      special: this.pressed.special, shield: this.pressed.shield,
    };
    this.dragX = 0; this.dragY = 0;
    this.pressed.special = false; this.pressed.shield = false;

    if (player.missiles !== this.lastMissiles) {
      this.lastMissiles = player.missiles;
      this.specialLabel.setText(`x${player.missiles}  [X]`);
      this.specialBtn.ic.setAlpha(player.missiles > 0 ? 1 : 0.35);
    }
    this.shieldBtn.b.setTint(player.shieldOn ? 0x3fe0ff : 0xffffff);
    this.shieldBtn.ic.setAlpha(player.shield >= 8 || player.shieldOn ? 1 : 0.35);
    return out;
  }
}
