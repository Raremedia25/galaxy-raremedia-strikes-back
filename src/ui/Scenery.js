// Things the ship flies past on its journey: planets, moons, stations, comets, galaxies, wormholes ...
// plus fast light streaks that give the feeling of speed. Everything here is decoration only:
// it sits behind the ships, is dim, and never touches the player.
import { GAME } from '../gameConfig.js';

const W = GAME.WIDTH, H = GAME.HEIGHT;
const rnd = (a, b) => a + Math.random() * (b - a);

function tex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const t = scene.textures.createCanvas(key, w, h), c = t.getContext();
  draw(c, w, h);
  t.refresh();
}
const ball = (c, x, y, r, a, b, hx = -0.35, hy = -0.4) => { const g = c.createRadialGradient(x + r * hx, y + r * hy, r * 0.1, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
const glow = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };

function makeTextures(scene) {
  tex(scene, 'sc_ringed', 260, 200, (c) => {
    c.strokeStyle = 'rgba(230,200,150,0.55)'; c.lineWidth = 10; c.beginPath(); c.ellipse(130, 100, 118, 30, -0.3, Math.PI, Math.PI * 2); c.stroke();
    ball(c, 130, 100, 62, '#ffe0a8', '#8a4a20');
    c.save(); c.beginPath(); c.arc(130, 100, 62, 0, Math.PI * 2); c.clip();
    for (let i = 0; i < 6; i++) { c.fillStyle = `rgba(120,60,20,${0.12 + (i % 2) * 0.12})`; c.fillRect(60, 52 + i * 17, 140, 8); }
    c.restore();
    c.strokeStyle = 'rgba(255,230,180,0.8)'; c.lineWidth = 10; c.beginPath(); c.ellipse(130, 100, 118, 30, -0.3, 0, Math.PI); c.stroke();
    c.strokeStyle = 'rgba(120,80,40,0.7)'; c.lineWidth = 2; c.beginPath(); c.ellipse(130, 100, 118, 30, -0.3, 0, Math.PI); c.stroke();
  });
  tex(scene, 'sc_moon', 140, 140, (c) => {
    ball(c, 70, 70, 64, '#e8ecf4', '#5a6274');
    for (const [x, y, r] of [[50, 48, 13], [88, 80, 17], [60, 98, 9], [98, 44, 8], [34, 78, 7]]) { c.fillStyle = 'rgba(40,48,66,0.35)'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r, 0.6, 2.4); c.stroke(); }
  });
  tex(scene, 'sc_ice', 180, 180, (c) => {
    glow(c, 90, 90, 90, 'rgba(120,220,255,0.35)');
    ball(c, 90, 90, 66, '#e8ffff', '#1a6aa8');
    c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 3;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(90 + (i - 2) * 9, 90 + (i - 2) * 22, 60, Math.PI * 1.1, Math.PI * 1.7); c.stroke(); }
  });
  tex(scene, 'sc_station', 220, 220, (c) => {
    c.strokeStyle = '#8a96ac'; c.lineWidth = 14; c.beginPath(); c.arc(110, 110, 84, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#2a3348'; c.lineWidth = 2; c.beginPath(); c.arc(110, 110, 91, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(110, 110, 77, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#6a7690'; c.lineWidth = 7;
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; c.beginPath(); c.moveTo(110, 110); c.lineTo(110 + Math.cos(a) * 80, 110 + Math.sin(a) * 80); c.stroke(); }
    ball(c, 110, 110, 28, '#dfe6f2', '#4a556c');
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; c.fillStyle = k % 3 ? '#ffe27a' : '#3fe0ff'; c.fillRect(110 + Math.cos(a) * 84 - 2, 110 + Math.sin(a) * 84 - 2, 4, 4); }
    glow(c, 110, 110, 16, 'rgba(63,224,255,0.9)');
  });
  tex(scene, 'sc_satellite', 180, 80, (c) => {
    for (const x of [8, 112]) { c.fillStyle = '#2a5aa8'; c.fillRect(x, 22, 60, 36); c.strokeStyle = '#9fd0ff'; c.lineWidth = 1.5; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(x + i * 15, 22); c.lineTo(x + i * 15, 58); c.stroke(); } c.strokeRect(x, 22, 60, 36); }
    c.fillStyle = '#c8ced8'; c.fillRect(70, 26, 40, 28); c.strokeStyle = '#3a4258'; c.lineWidth = 2; c.strokeRect(70, 26, 40, 28);
    c.fillStyle = '#ffc233'; c.fillRect(76, 32, 28, 6);
    c.strokeStyle = '#c8ced8'; c.lineWidth = 3; c.beginPath(); c.moveTo(90, 26); c.lineTo(90, 8); c.stroke(); c.beginPath(); c.arc(90, 8, 9, Math.PI, 0); c.stroke();
    glow(c, 90, 62, 8, 'rgba(255,80,80,0.9)');
  });
  tex(scene, 'sc_comet', 80, 300, (c) => {
    const g = c.createLinearGradient(0, 300, 0, 0); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.15, 'rgba(140,220,255,0.6)'); g.addColorStop(1, 'rgba(140,220,255,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(22, 276); c.quadraticCurveTo(40, 0, 40, 0); c.quadraticCurveTo(40, 0, 58, 276); c.closePath(); c.fill();
    glow(c, 40, 274, 26, 'rgba(180,235,255,0.95)'); ball(c, 40, 274, 11, '#ffffff', '#9fe0ff');
  });
  tex(scene, 'sc_galaxy', 300, 300, (c) => {
    glow(c, 150, 150, 150, 'rgba(160,120,255,0.3)');
    c.save(); c.translate(150, 150); c.scale(1, 0.55);
    for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 260; i++) {
      const t = i / 260, a = arm * Math.PI + t * 7.5, r = 8 + t * 130, j = (Math.random() - 0.5) * 22 * (0.4 + t);
      c.fillStyle = `rgba(${200 + Math.random() * 55},${190 + Math.random() * 50},255,${0.75 - t * 0.6})`;
      c.fillRect(Math.cos(a) * r + j, Math.sin(a) * r + j, 2.2, 2.2);
    }
    c.restore();
    glow(c, 150, 150, 34, 'rgba(255,240,200,0.95)');
  });
  tex(scene, 'sc_wormhole', 260, 260, (c) => {
    glow(c, 130, 130, 130, 'rgba(60,200,255,0.35)');
    for (let k = 0; k < 7; k++) { c.strokeStyle = `rgba(${90 + k * 22},${200 - k * 12},255,${0.75 - k * 0.08})`; c.lineWidth = 5 - k * 0.4; c.beginPath(); c.arc(130, 130, 108 - k * 14, k * 0.9, k * 0.9 + Math.PI * 1.45); c.stroke(); }
    ball(c, 130, 130, 20, '#000000', '#000000'); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2; c.beginPath(); c.arc(130, 130, 21, 0, Math.PI * 2); c.stroke();
  });
  tex(scene, 'sc_wreck', 200, 120, (c) => {
    c.fillStyle = '#4a5468'; c.beginPath(); c.moveTo(10, 70); c.lineTo(70, 30); c.lineTo(120, 36); c.lineTo(104, 58); c.lineTo(128, 66); c.lineTo(96, 96); c.lineTo(30, 92); c.closePath(); c.fill();
    c.strokeStyle = '#1e2434'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#3a4258'; c.beginPath(); c.moveTo(140, 44); c.lineTo(188, 30); c.lineTo(180, 62); c.lineTo(150, 70); c.closePath(); c.fill(); c.stroke();
    for (const [x, y] of [[132, 84], [150, 96], [166, 82], [124, 22]]) { c.fillStyle = '#5a6478'; c.fillRect(x, y, 7, 5); }
    glow(c, 116, 60, 14, 'rgba(255,140,40,0.9)');
    c.fillStyle = '#ffc233'; for (const x of [40, 54, 68]) c.fillRect(x, 62, 6, 4);
  });
  tex(scene, 'sc_convoy', 160, 220, (c) => {
    for (const [x, y, s] of [[80, 40, 1], [36, 110, 0.8], [124, 120, 0.8], [80, 180, 0.7]]) {
      glow(c, x, y + 30 * s, 12 * s, 'rgba(63,224,255,0.9)');
      c.fillStyle = '#a8b2c6'; c.beginPath(); c.moveTo(x, y - 30 * s); c.lineTo(x + 14 * s, y + 24 * s); c.lineTo(x - 14 * s, y + 24 * s); c.closePath(); c.fill();
      c.fillStyle = '#5a6478'; c.fillRect(x - 22 * s, y + 6 * s, 44 * s, 8 * s);
      c.fillStyle = '#3fe0ff'; c.fillRect(x - 3 * s, y - 8 * s, 6 * s, 10 * s);
    }
  });
  tex(scene, 'sc_cluster', 220, 220, (c) => {
    glow(c, 110, 110, 110, 'rgba(255,200,120,0.25)');
    for (let i = 0; i < 90; i++) { const a = Math.random() * Math.PI * 2, r = Math.pow(Math.random(), 1.8) * 100, s = Math.random() * 2.4 + 0.6; c.fillStyle = `rgba(255,${210 + Math.random() * 45},${150 + Math.random() * 105},${0.5 + Math.random() * 0.5})`; c.beginPath(); c.arc(110 + Math.cos(a) * r, 110 + Math.sin(a) * r, s, 0, Math.PI * 2); c.fill(); }
  });
  tex(scene, 'sc_streak', 4, 64, (c) => { const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(220,240,255,1)'); c.fillStyle = g; c.fillRect(0, 0, 4, 64); });
}

// far things drift slowly, near things rush past: that difference is what makes it feel like travelling
const KINDS = [
  { key: 'sc_galaxy',   scale: [0.5, 1.0],  vy: [10, 18],   alpha: 0.55, depth: -93, spin: 0.02 },
  { key: 'sc_cluster',  scale: [0.5, 0.9],  vy: [10, 18],   alpha: 0.5,  depth: -93, spin: 0 },
  { key: 'sc_wormhole', scale: [0.5, 0.9],  vy: [16, 26],   alpha: 0.55, depth: -92, spin: 0.5 },
  { key: 'sc_ringed',   scale: [0.6, 1.2],  vy: [22, 38],   alpha: 0.75, depth: -89, spin: 0 },
  { key: 'sc_ice',      scale: [0.5, 1.0],  vy: [22, 38],   alpha: 0.75, depth: -89, spin: 0 },
  { key: 'sc_moon',     scale: [0.4, 0.9],  vy: [30, 50],   alpha: 0.7,  depth: -88, spin: 0.03 },
  { key: 'sc_station',  scale: [0.45, 0.8], vy: [55, 85],   alpha: 0.55, depth: -79, spin: 0.25 },
  { key: 'sc_satellite', scale: [0.4, 0.7], vy: [70, 110],  alpha: 0.55, depth: -79, spin: 0.15, vx: 14 },
  { key: 'sc_wreck',    scale: [0.5, 0.9],  vy: [60, 95],   alpha: 0.45, depth: -79, spin: 0.2, vx: 10 },
  { key: 'sc_convoy',   scale: [0.4, 0.6],  vy: [-70, -40], alpha: 0.4,  depth: -79, spin: 0 },          // friendly cargo ships overtaking you
  { key: 'sc_comet',    scale: [0.5, 0.9],  vy: [230, 330], alpha: 0.7,  depth: -81, spin: 0, vx: 150, comet: true },
];

export class Scenery {
  constructor(scene, quality) {
    makeTextures(scene);
    this.scene = scene;
    this.max = quality === 'low' ? 1 : quality === 'medium' ? 2 : 3;
    this.items = []; this.timer = 1500; this.lastKey = '';
    this.streaks = [];
    const n = quality === 'low' ? 0 : quality === 'medium' ? 8 : 14;
    for (let i = 0; i < n; i++) {
      const s = scene.add.image(rnd(0, W), rnd(0, H), 'sc_streak').setScrollFactor(0).setDepth(-78).setBlendMode(Phaser.BlendModes.ADD);
      this.resetStreak(s); s.y = rnd(0, H);
      this.streaks.push(s);
    }
  }

  resetStreak(s) {
    const near = Math.random();                 // nearer streaks are longer, brighter and faster
    s.setPosition(rnd(0, W), -80).setScale(0.4 + near * 0.6, 0.5 + near * 1.6).setAlpha(0.08 + near * 0.2);
    s.vy = 520 + near * 900;
  }

  spawn() {
    const pool = KINDS.filter((k) => k.key !== this.lastKey && !this.items.some((i) => i.kind.key === k.key));
    const kind = pool[Math.floor(Math.random() * pool.length)];
    this.lastKey = kind.key;
    const img = this.scene.add.image(0, 0, kind.key).setScrollFactor(0).setDepth(kind.depth).setAlpha(kind.alpha).setScale(rnd(...kind.scale));
    img.kind = kind; img.vy = rnd(...kind.vy); img.vx = kind.vx ? rnd(-kind.vx, kind.vx) : 0; img.spin = kind.spin * (Math.random() < 0.5 ? -1 : 1);
    const half = img.displayHeight / 2 + 20;
    img.setPosition(rnd(40, W - 40), img.vy > 0 ? -half : H + half);
    if (kind.comet) { img.vx = (Math.random() < 0.5 ? -1 : 1) * rnd(60, kind.vx); img.rotation = Math.atan2(img.vy, img.vx) - Math.PI / 2; img.spin = 0; }
    else img.rotation = kind.spin ? rnd(0, Math.PI * 2) : rnd(-0.25, 0.25);
    this.items.push(img);
  }

  update(dt, delta) {
    for (const s of this.streaks) { s.y += s.vy * dt; if (s.y > H + 80) this.resetStreak(s); }
    this.timer -= delta;
    if (this.timer <= 0 && this.items.length < this.max) { this.spawn(); this.timer = rnd(2200, 5200); }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const o = this.items[i], half = o.displayHeight / 2 + 40;
      o.y += o.vy * dt; o.x += o.vx * dt; o.rotation += o.spin * dt;
      if (o.y > H + half || o.y < -half - 10 || o.x < -200 || o.x > W + 200) { o.destroy(); this.items.splice(i, 1); }
    }
  }
}
