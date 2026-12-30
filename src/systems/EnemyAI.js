// One behaviour per enemy category. Each function runs every frame for an active enemy.
// e = Enemy sprite, dt = seconds, s = GameplayScene.
import { GAME } from '../gameConfig.js';
import { Audio } from './AudioManager.js';

const W = GAME.WIDTH;
const clampX = (x, m = 30) => Math.max(m, Math.min(W - m, x));
const aim = (e, s) => Math.atan2(s.player.y - e.y, s.player.x - e.x);
const DOWN = Math.PI / 2;

function shoot(e, s, angle, speedMul = 1, tex = e.def.bullet, opts) {
  s.enemyShoot(e.x + Math.cos(angle) * 14, e.y + Math.sin(angle) * 18, angle, e.bulletSpeed * speedMul, tex, e.bulletDamage, opts);
}

/** Counts the fire timer down; returns true when it is time to shoot. */
function ready(e, dt, s, mul = 1) {
  if (!e.canShoot || !s.player.alive || e.y < 30 || e.y > GAME.HEIGHT - 160) return false;
  e.fireT -= dt * 1000;
  if (e.fireT > 0) return false;
  e.fireT = e.fireMs * mul * (0.85 + Math.random() * 0.3);
  return true;
}

// Shooting styles open up as the rank (level + episode) grows, so later enemies fight in more ways.
const STYLES = [['aimed', 0], ['twin', 1.5], ['burst', 2], ['wave', 2.5], ['fan3', 3], ['seek', 3.5], ['fire', 4], ['ring', 5]];
const STYLED = ['scout', 'fighter', 'elite'];
export function pickStyle(type, rank) {
  if (!STYLED.includes(type)) return 'aimed';
  const open = STYLES.filter((s) => rank >= s[1]);
  // favour the newest styles so each episode feels different from the one before
  const i = Math.random() < 0.55 ? open.length - 1 - Math.floor(Math.random() * Math.min(3, open.length)) : Math.floor(Math.random() * open.length);
  return open[i][0];
}
export function pickPath(type, rank, path) {
  if (type === 'scout' && rank >= 1.5 && Math.random() < 0.45) { const p = ['zigzag', 'swoop']; if (rank >= 2.5) p.push('loop'); return p[Math.floor(Math.random() * p.length)]; }
  if (type === 'fighter' && rank >= 2 && Math.random() < 0.45) return rank >= 3 && Math.random() < 0.5 ? 'circle' : 'dash';
  return path;
}

/** Fire in the enemy's own style. */
function attack(e, dt, s) {
  if (e.burst > 0) {
    e.burstT -= dt * 1000;
    if (e.burstT <= 0) { e.burst--; e.burstT = 130; shoot(e, s, aim(e, s)); Audio.sfx('enemyShot'); }
    return;
  }
  if (!ready(e, dt, s, e.style === 'aimed' ? 1 : 1.15)) return;
  const a = aim(e, s), px = -Math.sin(a) * 10, py = Math.cos(a) * 10, sp = e.bulletSpeed, d = e.bulletDamage, tex = e.def.bullet;
  switch (e.style) {
    case 'twin': for (const k of [-1, 1]) s.enemyShoot(e.x + px * k, e.y + py * k + 14, a, sp, tex, d); break;
    case 'burst': e.burst = 3; e.burstT = 0; return;
    case 'wave': for (const k of [-1, 1]) shoot(e, s, a, 0.8, 'eb_wave', { wave: k }); break;
    case 'fan3': for (const off of [-0.26, 0, 0.26]) shoot(e, s, a + off); break;
    case 'seek': shoot(e, s, a, 0.62, 'eb_seek', { seek: true, trail: true, hit: 6, dmgMul: 1.2 }); Audio.sfx('missile', 0.4); return;
    case 'fire': shoot(e, s, a, 0.5, 'eb_fire', { accel: 1.6, hit: 10, dmgMul: 1.5 }); Audio.sfx('plasma', 0.4); return;
    case 'ring': for (let i = 0; i < 6; i++) shoot(e, s, a + (i * Math.PI) / 3, 0.75); break;
    default: shoot(e, s, a);
  }
  Audio.sfx('enemyShot');
}

/** Slide down to the hover line; returns true once in position. */
function enter(e, dt) {
  if (e.y < e.hoverY) { e.y = Math.min(e.hoverY, e.y + e.speed * 1.5 * dt); return false; }
  return true;
}

export const EnemyAI = {
  // SCOUT — fast, weaving or diagonal runs, light gun
  scout(e, dt, s) {
    if (e.path === 'zigzag') {                 // sharp left-right cuts
      e.stateT -= dt;
      if (e.stateT <= 0 || e.x < 28 || e.x > W - 28) { e.stateT = 0.65; e.dir = e.x < 28 ? 1 : e.x > W - 28 ? -1 : -e.dir; }
      e.x = clampX(e.x + e.dir * e.speed * 1.15 * dt, 22); e.y += e.speed * 0.7 * dt;
    } else if (e.path === 'swoop') {           // slides over the player while diving
      const dx = s.player.x - e.x;
      if (e.y < s.player.y - 170) e.x += Math.sign(dx) * Math.min(Math.abs(dx), e.speed * 0.7 * dt);
      e.y += e.speed * 0.95 * dt;
    } else if (e.path === 'loop') {            // corkscrew loops on the way down
      e.y += (e.speed * 0.6 + Math.sin(e.t * 3.2 + e.phase) * e.speed * 1.05) * dt;
      e.x = clampX(e.baseX + Math.cos(e.t * 3.2 + e.phase) * 78, 22);
    } else if (e.path === 'diag') {
      e.x += e.dir * e.speed * 0.55 * dt;
      if (e.x < 28) e.dir = 1; else if (e.x > W - 28) e.dir = -1;
      e.y += e.speed * 0.75 * dt;
    } else {
      e.y += e.speed * dt;
      e.x = clampX(e.baseX + Math.sin(e.t * 2.4 + e.phase) * e.amp, 22);
    }
    attack(e, dt, s);
  },

  // INTERCEPTOR — lines up, then rams along a locked heading
  kamikaze(e, dt, s) {
    if (e.t < 0.9) {
      e.y += e.speed * 0.6 * dt;
      e.rotation = aim(e, s) - DOWN;
    } else {
      if (!e.locked) { e.locked = true; Audio.sfx('dive', 0.7); e.heading = aim(e, s); e.rotation = e.heading - DOWN; }
      e.x += Math.cos(e.heading) * e.speed * 2.5 * dt;
      e.y += Math.sin(e.heading) * e.speed * 2.5 * dt;
    }
  },

  // ATTACK FIGHTER — holds a line, strafes and fires aimed shots, then dives out
  fighter(e, dt, s) {
    if (e.t > 15) { e.y += e.speed * 2 * dt; return; }
    if (!enter(e, dt)) return;
    if (e.path === 'dash') {                   // jumps to a new firing spot again and again
      e.stateT -= dt;
      if (e.stateT <= 0) { e.stateT = 1.3; e.dashX = 50 + Math.random() * (W - 100); }
      e.x += ((e.dashX ?? e.x) - e.x) * Math.min(1, 6 * dt);
    } else if (e.path === 'circle') {          // flies circles above the player
      e.x = clampX(e.baseX + Math.cos(e.t * 1.9 + e.phase) * 110, 34);
      e.y = e.hoverY + Math.sin(e.t * 1.9 + e.phase) * 55;
    } else e.x = clampX(e.baseX + Math.sin(e.t * 1.2 + e.phase) * 95, 34);
    attack(e, dt, s);
  },

  // HEAVY DESTROYER — slow advance, three-way heavy spread
  destroyer(e, dt, s) {
    e.y += e.speed * dt;
    e.x = clampX(e.baseX + Math.sin(e.t * 0.7 + e.phase) * 26, 50);
    if (ready(e, dt, s)) {
      e.state ^= 1;
      if (e.state && s.levelNum >= 2) shoot(e, s, aim(e, s), 0.5, 'eb_fire', { accel: 1.6, hit: 10, dmgMul: 1.4 });   // every other volley: a speeding fireball
      else for (const off of [-0.32, 0, 0.32]) shoot(e, s, DOWN + off);
      Audio.sfx('bossAttack', 0.6);
    }
  },

  // BOMBER — shadows the player from above and drops bombs
  bomber(e, dt, s) {
    if (e.t > 17) { e.y += e.speed * 2.4 * dt; return; }
    const dx = s.player.x - e.x;
    e.x += Math.sign(dx) * Math.min(Math.abs(dx), e.speed * 1.3 * dt);
    if (e.y < e.hoverY + 60) e.y += e.speed * dt;
    if (ready(e, dt, s)) { shoot(e, s, DOWN, 1, 'eb_bomb', { spin: 5, hit: 9 }); Audio.sfx('bombDrop'); }
  },

  // ELITE — sweeping figure-eights, sidesteps incoming fire, shoots bursts
  elite(e, dt, s) {
    if (!enter(e, dt)) { e.anchorT = e.t; return; }
    const t = e.t - (e.anchorT || 0);
    // dodge: look for a player shot about to connect and slide away from it
    e.stateT -= dt;
    if (e.stateT <= 0) {
      e.stateT = 0.12;
      const threat = s.findThreat(e.x, e.y, 46, 240);
      if (threat) e.dodge = (threat.x > e.x ? -1 : 1) * 300;
    }
    e.dodgeX = (e.dodgeX || 0) + e.dodge * dt;
    e.dodge *= Math.pow(0.02, dt);
    e.dodgeX *= Math.pow(0.35, dt);
    e.x = clampX(W / 2 + Math.sin(t * 1.25 + e.phase) * 185 + e.dodgeX, 34);
    e.y = e.hoverY + Math.sin(t * 2.5 + e.phase) * 60;

    if (e.style === 'aimed' || e.style === 'twin') e.style = 'burst';     // elites never fire plain single shots
    attack(e, dt, s);
  },

  // SNIPER — parks, flashes a warning, then fires one very fast aimed bolt
  sniper(e, dt, s) {
    if (!enter(e, dt)) return;
    if (e.state === 0) {                       // reposition
      e.x += Math.sign(e.baseX - e.x) * Math.min(Math.abs(e.baseX - e.x), e.speed * dt);
      if (ready(e, dt, s)) { e.state = 1; e.stateT = 0.6; Audio.sfx('charge', 0.6); }
    } else {                                   // telegraph, then fire
      e.stateT -= dt;
      e.setTint(Math.floor(e.t * 16) % 2 ? 0xffff66 : 0xffffff);
      if (e.stateT <= 0) {
        e.clearTint(); e.state = 0;
        shoot(e, s, aim(e, s)); Audio.sfx('zap', 0.6);
        e.baseX = 50 + Math.random() * (W - 100);
      }
    }
  },

  // SPINNER — drifts down rotating, sprays rings of shots
  spinner(e, dt, s) {
    e.y += e.speed * dt;
    e.x = clampX(e.baseX + Math.sin(e.t * 0.9 + e.phase) * 60, 40);
    e.rotation += 2.2 * dt;
    if (ready(e, dt, s)) {
      for (let i = 0; i < 8; i++) shoot(e, s, e.rotation + (i * Math.PI) / 4);
      Audio.sfx('enemyShot');
    }
  },

  // MINI BOSS — sways across the top, alternates aimed fans and rings; enrages at half health
  miniboss(e, dt, s) {
    e.hoverY = 190;
    if (!enter(e, dt)) { e.anchorT = e.t; return; }
    const t = e.t - (e.anchorT || 0);
    const rage = e.hp < e.maxHp * 0.5;
    e.x = W / 2 + Math.sin(t * (rage ? 1.0 : 0.7)) * 170;
    e.y = 190 + Math.sin(t * 1.6) * 24;
    if (ready(e, dt, s, rage ? 0.7 : 1)) {
      e.state = (e.state + 1) % 3;
      if (e.state === 2) {
        const n = rage ? 16 : 12;
        for (let i = 0; i < n; i++) shoot(e, s, (i / n) * Math.PI * 2 + t, 0.8, 'eb_orb');
      } else {
        const a = aim(e, s);
        for (const off of rage ? [-0.4, -0.2, 0, 0.2, 0.4] : [-0.25, 0, 0.25]) shoot(e, s, a + off);
      }
      Audio.sfx('bossAttack', 0.7);
    }
  },
};
