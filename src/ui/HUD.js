// In-game HUD: health / shield (top-left), galaxy / level / episode (top-centre),
// coins / money (top-right) and the boss bar. Bars only redraw when a value changes.
import { GAME } from '../gameConfig.js';
import { Save, Bus } from '../systems/SaveManager.js';
import { fmt } from '../systems/CurrencySystem.js';

const W = GAME.WIDTH;
const FONT = 'Arial Black, Arial, sans-serif';

export class HUD {
  constructor(scene) {
    this.scene = scene;
    const D = 70;
    const txt = (x, y, s, size, color = '#e8f6ff') => scene.add.text(x, y, s, { fontFamily: FONT, fontSize: size + 'px', color, stroke: '#03081c', strokeThickness: 3 }).setScrollFactor(0).setDepth(D);

    // top strip backdrop keeps text readable over bright nebulae
    scene.add.rectangle(W / 2, 0, W, 66, 0x03081c, 0.45).setOrigin(0.5, 0).setScrollFactor(0).setDepth(D - 1);

    // top-left: ship icon + bars
    scene.add.image(26, 32, 'ship_' + Save.data.ships.selected).setDisplaySize(40, 40).setScrollFactor(0).setDepth(D);
    this.bars = scene.add.graphics().setScrollFactor(0).setDepth(D);
    this.hpText = txt(54, 9, '', 10);
    this.lastHp = -1; this.lastSh = -1; this.lastShieldOn = null;

    // top-centre: galaxy / level / episode
    this.galaxy = txt(W / 2 + 22, 10, '', 12, '#3fe0ff').setOrigin(0.5, 0);
    this.stage = txt(W / 2 + 22, 28, '', 11).setOrigin(0.5, 0);
    this.pips = scene.add.graphics().setScrollFactor(0).setDepth(D);

    // top-right: currencies
    this.coins = txt(W - 10, 8, '', 14, '#ffc233').setOrigin(1, 0);
    this.money = txt(W - 10, 30, '', 14, '#5dff9b').setOrigin(1, 0);
    this.refreshCurrency();
    this.onCurrency = () => this.refreshCurrency();
    Bus.on('currency', this.onCurrency);

    // boss bar
    this.boss = null;
    this.bossBar = scene.add.graphics().setScrollFactor(0).setDepth(D).setVisible(false);
    this.bossName = txt(W / 2, 74, '', 13, '#ff8a8a').setOrigin(0.5, 0).setVisible(false);
    this.bossPhase = txt(W - 40, 112, '', 11, '#ffc233').setOrigin(1, 0).setVisible(false);
    this.lastBossHp = -1;

    // floating bars over mini bosses
    this.miniBars = scene.add.graphics().setDepth(30);

    // status line (power-up timers)
    this.status = txt(12, 72, '', 11, '#ffe27a');
  }

  destroy() { Bus.off('currency', this.onCurrency); }

  refreshCurrency() {
    this.coins.setText('◉ ' + fmt(Save.data.coins));
    this.money.setText('◆ ' + fmt(Save.data.money));
  }

  setStage(level, episode, threat = 1) {
    this.galaxy.setText(`${level.name} · x${threat.toFixed(2)}`);
    this.stage.setText(`LEVEL ${level.number} · EPISODE ${episode}/${GAME.EPISODES_PER_LEVEL}`);
    const g = this.pips; g.clear();
    for (let i = 1; i <= GAME.EPISODES_PER_LEVEL; i++) {
      const x = W / 2 + 22 + (i - 3) * 18;
      g.fillStyle(i < episode ? 0x5dff9b : i === episode ? 0x3fe0ff : 0x2a3558, 1);
      if (i === GAME.EPISODES_PER_LEVEL) g.fillTriangle(x - 6, 56, x + 6, 56, x, 46); else g.fillRoundedRect(x - 6, 48, 12, 6, 2);
    }
  }

  setShieldActive(on) { this.lastSh = -1; this.shieldOn = on; }

  setBoss(boss) {
    this.boss = boss;
    const v = !!boss;
    this.bossBar.setVisible(v); this.bossName.setVisible(v); this.bossPhase.setVisible(v);
    if (boss) { this.bossName.setText(`☠ ${boss.def.name}`); this.setBossPhase(1); this.lastBossHp = -1; }
  }

  setBossPhase(n) { this.bossPhase.setText(`PHASE ${n}/${this.boss ? this.boss.def.phases.length : 10}`); }

  update(player, time) {
    const st = player.stats;
    const hp = Math.ceil(player.hp), sh = Math.floor(player.shield);
    if (hp !== this.lastHp || sh !== this.lastSh) {
      this.lastHp = hp; this.lastSh = sh;
      const g = this.bars, x = 52, w = 132;
      g.clear();
      g.fillStyle(0x03081c, 0.8); g.fillRoundedRect(x - 2, 20, w + 4, 18, 5); g.fillRoundedRect(x - 2, 42, w + 4, 12, 4);
      const r = Math.max(0, hp / st.maxHealth);
      g.fillStyle(r > 0.5 ? 0x5dff9b : r > 0.25 ? 0xffc233 : 0xff4d5e, 1);
      if (r > 0) g.fillRoundedRect(x, 22, Math.max(6, w * r), 14, 4);
      const rs = Math.max(0, sh / st.shieldCap);
      g.fillStyle(this.shieldOn ? 0xa0f0ff : 0x3fa0ff, 1);
      if (rs > 0) g.fillRoundedRect(x, 44, Math.max(5, w * rs), 8, 3);
      g.lineStyle(1.5, 0x3fe0ff, 0.7); g.strokeRoundedRect(x - 2, 20, w + 4, 18, 5); g.strokeRoundedRect(x - 2, 42, w + 4, 12, 4);
      this.hpText.setText(`HP ${hp}/${st.maxHealth}`);
    }

    if (this.boss) {
      const b = this.boss, bhp = Math.ceil(b.hp) * 1000 + Math.ceil(((b.shield || 0) / (b.shieldMax || 1)) * 200);
      if (bhp !== this.lastBossHp) {
        this.lastBossHp = bhp;
        const g = this.bossBar, x = 40, w = W - 80, r = b.hp / b.maxHp;
        g.clear();
        g.fillStyle(0x03081c, 0.85); g.fillRoundedRect(x - 3, 93, w + 6, 18, 6);
        g.fillStyle(r > 0.66 ? 0xff4d5e : r > 0.33 ? 0xff8a1e : 0xffc233, 1);
        if (r > 0) g.fillRoundedRect(x, 96, Math.max(6, w * r), 12, 4);
        g.lineStyle(2, 0xff8a8a, 0.9); g.strokeRoundedRect(x - 3, 93, w + 6, 18, 6);
        g.lineStyle(2, 0x03081c, 0.9);
        const np = b.def.phases.length;
        for (let k = 1; k < np; k++) g.lineBetween(x + (w * k) / np, 94, x + (w * k) / np, 110);      // one notch per phase
        const sr = (b.shield || 0) / (b.shieldMax || 1);          // commander's shield: thin blue bar under his health
        g.fillStyle(0x03081c, 0.85); g.fillRoundedRect(x - 3, 113, w + 6, 8, 3);
        if (sr > 0) { g.fillStyle(0x6fd0ff, 1); g.fillRoundedRect(x, 115, Math.max(4, w * sr), 4, 2); }
      }
    }

    // mini boss health bars follow their ship
    const mg = this.miniBars; mg.clear();
    this.scene.enemies.children.iterate((e) => {
      if (!e.active || !e.def.healthBar) return;
      const w = 110, r = Math.max(0, e.hp / e.maxHp);
      mg.fillStyle(0x03081c, 0.85); mg.fillRect(e.x - w / 2 - 2, e.y - 88, w + 4, 10);
      mg.fillStyle(0xff4fd8, 1); mg.fillRect(e.x - w / 2, e.y - 86, w * r, 6);
    });

    const parts = [];
    if (player.bulletLevel) parts.push(`GUNS +${player.bulletLevel}`);
    if (time < player.powerUntil) parts.push(`POWER ${Math.ceil((player.powerUntil - time) / 1000)}s`);
    if (time < player.invincibleUntil) parts.push(`INVINCIBLE ${Math.ceil((player.invincibleUntil - time) / 1000)}s`);
    const s = parts.join('   ');
    if (s !== this.lastStatus) { this.lastStatus = s; this.status.setText(s); }
  }
}
