// Galaxy Commander behaviour: movement, attack selection and the attack pattern library.
// b = Boss sprite, s = GameplayScene. Pattern lists per phase live in data/bosses.js.
import { GAME } from '../gameConfig.js';
import { BOSS_STATS } from '../data/bosses.js';
import { Audio } from './AudioManager.js';

const W = GAME.WIDTH, DOWN = Math.PI / 2;
const alive = (b) => b.active && b.state === 'fight';
const aim = (b, s, x = b.x, y = b.y + 80) => Math.atan2(s.player.y - y, s.player.x - x);

function shot(b, s, x, y, angle, speedMul = 1, tex = 'eb_boss', dmgMul = 1, opts) {
  const ph = b.def.phases[b.phase - 1];
  s.enemyShoot(x, y, angle, BOSS_STATS.bulletSpeed * ph.bullet * s.diff.bullet * speedMul, tex,
    BOSS_STATS.bulletDamage * s.diff.damage * dmgMul, opts);
}

/** Run fn(i) `count` times, `gap` ms apart, while the boss is still fighting. */
function repeat(b, s, count, gap, fn) {
  for (let i = 0; i < count; i++) s.time.delayedCall(i * gap, () => { if (alive(b)) fn(i); });
}

// Each pattern returns how long (ms) it keeps the boss busy.
const PATTERNS = {
  aimed(b, s) {
    repeat(b, s, 5, 140, () => { shot(b, s, b.x, b.y + 90, aim(b, s) + (Math.random() - 0.5) * 0.12, 1.15); Audio.sfx('enemyShot'); });
    return 700;
  },
  spread(b, s) {
    const n = 5 + 2 * (b.power - 1);
    repeat(b, s, 2, 380, () => {
      const a = aim(b, s);
      for (let i = 0; i < n; i++) shot(b, s, b.x, b.y + 90, a + (i - (n - 1) / 2) * 0.24);
      Audio.sfx('bossAttack');
    });
    return 800;
  },
  radial(b, s) {
    const n = 12 + 4 * b.power;
    repeat(b, s, b.power >= 2 ? 2 : 1, 420, (k) => {
      for (let i = 0; i < n; i++) shot(b, s, b.x, b.y + 30, (i / n) * Math.PI * 2 + k * (Math.PI / n), 0.8);
      Audio.sfx('bossAttack');
    });
    return 900;
  },
  spiral(b, s) {
    const base = Math.random() * Math.PI * 2, arms = b.power >= 3 ? 3 : 2;
    repeat(b, s, 22, 75, (i) => {
      for (let k = 0; k < arms; k++) shot(b, s, b.x, b.y + 30, base + i * 0.36 + (k * Math.PI * 2) / arms, 0.82);
      if (i % 4 === 0) Audio.sfx('enemyShot');
    });
    return 1800;
  },
  rain(b, s) {
    repeat(b, s, 10 + 4 * b.power, 110, () => {
      shot(b, s, 30 + Math.random() * (W - 60), -14, DOWN, 0.9, 'eb_orb');
    });
    Audio.sfx('bossAttack');
    return 1500;
  },
  wall(b, s) {
    repeat(b, s, b.power >= 3 ? 2 : 1, 800, () => {
      const gap = 80 + Math.random() * (W - 160);
      for (let x = 22; x < W; x += 44) if (Math.abs(x - gap) > 66) shot(b, s, x, b.y + 70, DOWN, 0.66, 'eb_orb');
      Audio.sfx('bossAttack');
    });
    return 1300;
  },
  bombs(b, s) {
    for (let i = -2; i <= 2; i++) shot(b, s, b.x + i * 40, b.y + 70, DOWN + i * 0.22, 0.6, 'eb_heavy', 1.5, { hit: 12 });
    Audio.sfx('bossAttack');
    return 700;
  },
  cross(b, s) {
    repeat(b, s, 10, 115, (i) => {
      const side = i % 2 ? 1 : -1, x = b.x + side * 112, y = b.y + 70;
      shot(b, s, x, y, aim(b, s, x, y), 1.2, 'eb_needle');
      Audio.sfx('enemyShot');
    });
    return 1300;
  },
  minions(b, s) {
    const n = 2 + b.power;
    for (let i = 0; i < n; i++) {
      const x = Math.max(40, Math.min(W - 40, b.x + (i - (n - 1) / 2) * 70));
      s.spawnEnemy('scout', x, b.y + 50, { speedMul: 1.15, shoots: true, baseX: x });
    }
    Audio.sfx('banner');
    return 900;
  },
  // snaking green shots that weave left and right
  waves(b, s) {
    repeat(b, s, 3 + b.power, 260, () => {
      const a = aim(b, s);
      for (const k of [-1, 1]) shot(b, s, b.x, b.y + 80, a, 0.8, 'eb_wave', 1, { wave: k });
      Audio.sfx('enemyShot');
    });
    return 1300;
  },
  // tracking rockets launched from both wings
  seekers(b, s) {
    repeat(b, s, 2 + b.power, 300, (i) => {
      const side = i % 2 ? 1 : -1;
      shot(b, s, b.x + side * 100, b.y + 40, DOWN + side * 0.7, 0.55, 'eb_seek', 1.2, { seek: true, trail: true, hit: 6 });
      Audio.sfx('missile', 0.5);
    });
    return 1500;
  },
  // slow fireballs that speed up as they fly
  fireballs(b, s) {
    repeat(b, s, 2, 450, () => {
      const a = aim(b, s);
      for (const off of b.power >= 2 ? [-0.3, 0, 0.3] : [-0.18, 0.18]) shot(b, s, b.x, b.y + 80, a + off, 0.45, 'eb_fire', 1.5, { accel: 1.6, hit: 10 });
      Audio.sfx('plasma', 0.6);
    });
    return 1100;
  },
  // special ability: telegraphed ramming dive
  charge(b, s) {
    b.charging = true;
    b.setTint(0xff6060);
    Audio.sfx('charge');
    const targetX = Math.max(120, Math.min(W - 120, s.player.x));
    const targetY = Math.max(b.homeY + 120, Math.min(640, s.player.y - 60));
    s.tweens.chain({
      targets: b,
      tweens: [
        { x: targetX, duration: 520, ease: 'Sine.inOut' },
        { y: targetY, duration: 420, ease: 'Quad.in', onStart: () => { b.clearTint(); Audio.sfx('dive', 1.4); }, onComplete: () => { s.fx.shake(0.4); } },
        { y: b.homeY, duration: 800, ease: 'Sine.inOut', delay: 150 },
      ],
      onComplete: () => { b.charging = false; b.anchorT = b.t; b.anchorX = b.x; },
    });
    return 2200;
  },
};

export const BossAI = {
  update(b, dt, s) {
    const ph = b.def.phases[b.phase - 1];
    if (!b.charging) {
      const t = b.t - (b.anchorT || 0);
      const targetX = W / 2 + Math.sin(t * ph.move) * (140 + b.power * 14);
      // ease back onto the sway path after a charge or phase change
      b.x += (targetX - b.x) * Math.min(1, 4 * dt);
      b.y = b.homeY + Math.sin(t * ph.move * 1.7) * (14 + b.power * 10);
    }
    if (!s.player.alive || b.invulnerable) return;
    b.attackT -= dt * 1000;
    if (b.attackT <= 0 && !b.charging) {
      const options = ph.patterns.filter((p) => p !== b.lastPattern || ph.patterns.length === 1);
      const name = options[Math.floor(Math.random() * options.length)];
      b.lastPattern = name;
      b.attackT = PATTERNS[name](b, s) + ph.interval;
    }
  },

  /** Phase change special: shockwave ring of shots + escort wing. */
  onPhase(b, s) {
    const n = 18 + b.power * 4;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      s.enemyShoot(b.x, b.y + 20, ang, BOSS_STATS.bulletSpeed * 0.7 * s.diff.bullet, 'eb_heavy', BOSS_STATS.bulletDamage * s.diff.damage, { hit: 10 });
    }
    if (b.newMoves && b.power === 3) PATTERNS.minions(b, s);
    b.attackT = 1500;
  },
};
