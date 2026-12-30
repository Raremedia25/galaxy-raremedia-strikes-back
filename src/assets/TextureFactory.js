// Original procedural artwork. Everything is painted once onto canvas textures
// (gradients, glow, outlines) so the game ships with no external image files.
// Style: neon vector sci-fi — shaded hulls, dark outlines, glowing accents.
import { Pilot } from '../systems/Pilot.js';
import { SHIPS } from '../data/spaceships.js';
import { ENEMIES } from '../data/enemies.js';

// ---------------------------------------------------------------- helpers
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgb = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
const mix = (h, target, t, a = 1) => { const c = hex(h); return rgb(c[0] + (target - c[0]) * t, c[1] + (target - c[1]) * t, c[2] + (target - c[2]) * t, a); };
const light = (h, t, a) => mix(h, 255, t, a);
const dark = (h, t, a) => mix(h, 0, t, a);
const alpha = (h, a) => mix(h, 0, 0, a);
const darkHex = (h, k) => '#' + hex(h).map((v) => Math.round(v * k).toString(16).padStart(2, '0')).join('');

function make(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, Math.ceil(w), Math.ceil(h));
  draw(tex.getContext(), w, h);
  tex.refresh();
}

function mirror(c, cx, pts) {
  c.beginPath();
  c.moveTo(cx + pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(cx + pts[i][0], pts[i][1]);
  for (let i = pts.length - 1; i >= 0; i--) c.lineTo(cx - pts[i][0], pts[i][1]);
  c.closePath();
}

function hullShade(c, cx, halfW, base) {
  const g = c.createLinearGradient(cx - halfW, 0, cx + halfW, 0);
  g.addColorStop(0, dark(base, 0.55)); g.addColorStop(0.5, light(base, 0.3)); g.addColorStop(1, dark(base, 0.55));
  return g;
}

function glowBall(c, x, y, r, inner, outer) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner); g.addColorStop(0.35, outer); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}

// ---------------------------------------------------------------- ships
/** Paints a fighter pointing up. `flip` turns it to face down (enemies). */
function drawShip(c, w, h, a, hullCol, accent, flip) {
  c.save();
  if (flip) { c.translate(0, h); c.scale(1, -1); }
  const cx = w / 2, hw = (w / 2) * 0.92, top = h * 0.05, len = h * 0.8;
  const X = (f) => hw * f, Y = (f) => top + len * f;
  const outline = dark(hullCol, 0.8), lw = Math.max(1.5, w * 0.016);
  c.lineJoin = 'round';

  // engine exhaust
  const n = a.engines || 1;
  for (let i = 0; i < n; i++) {
    const ex = cx + (n === 1 ? 0 : (i - (n - 1) / 2) * X(a.body * 1.1));
    glowBall(c, ex, Y(1.02), w * 0.13, '#ffffff', alpha(accent, 0.9));
    c.fillStyle = light(accent, 0.6, 0.9);
    c.beginPath(); c.ellipse(ex, Y(1.06), w * 0.028, h * 0.07, 0, 0, Math.PI * 2); c.fill();
  }

  // wings
  const wy = a.wingY, tipY = Math.max(0.04, Math.min(0.78, wy + a.sweep));
  const wings = [[X(a.body * 0.6), Y(wy)], [X(a.span), Y(tipY)], [X(a.span), Y(Math.min(1, tipY + a.chord * 0.45))], [X(a.body * 0.6), Y(Math.min(1, wy + a.chord))]];
  c.shadowColor = accent; c.shadowBlur = w * 0.07;
  mirror(c, cx, wings); c.fillStyle = hullShade(c, cx, hw, darkHex(hullCol, 0.75)); c.fill();
  c.shadowBlur = 0;
  c.strokeStyle = outline; c.lineWidth = lw; c.stroke();
  // accent leading edge
  c.strokeStyle = accent; c.lineWidth = w * 0.028; c.lineCap = 'round';
  for (const s of [-1, 1]) {
    c.beginPath(); c.moveTo(cx + s * X(a.body * 0.75), Y(wy + 0.02)); c.lineTo(cx + s * X(a.span * 0.96), Y(tipY + 0.02)); c.stroke();
  }

  if (a.fins) {
    const fx = X(a.body * 0.45);
    mirror(c, cx, [[fx, Y(0.7)], [fx + X(0.3), Y(1.0)], [fx, Y(0.96)]]);
    c.fillStyle = dark(hullCol, 0.35); c.fill(); c.strokeStyle = outline; c.lineWidth = lw; c.stroke();
  }

  if (a.cannons) {
    for (const s of [-1, 1]) {
      const gx = cx + s * X(a.span * 0.7), gy = Y(wy + (tipY - wy) * 0.7);
      c.fillStyle = dark(hullCol, 0.6);
      c.fillRect(gx - w * 0.02, gy - len * 0.2, w * 0.04, len * 0.26);
      c.fillStyle = accent; c.fillRect(gx - w * 0.02, gy - len * 0.2, w * 0.04, len * 0.045);
    }
  }

  // fuselage
  const body = [[0, Y(0)], [X(a.body * 0.42), Y(0.16)], [X(a.body), Y(0.52)], [X(a.body * 0.9), Y(0.92)], [X(a.body * 0.42), Y(1)]];
  mirror(c, cx, body); c.fillStyle = hullShade(c, cx, X(a.body), hullCol); c.fill();
  c.strokeStyle = outline; c.lineWidth = lw; c.stroke();

  if (a.armor) {
    c.strokeStyle = dark(hullCol, 0.6, 0.7); c.lineWidth = lw * 0.8;
    for (const f of [0.6, 0.74, 0.86]) { c.beginPath(); c.moveTo(cx - X(a.body * 0.85), Y(f)); c.lineTo(cx + X(a.body * 0.85), Y(f)); c.stroke(); }
  }
  if (a.elite) {
    c.fillStyle = accent;
    c.beginPath(); c.moveTo(cx, Y(0.5)); c.lineTo(cx + X(a.body * 0.2), Y(0.62)); c.lineTo(cx, Y(0.94)); c.lineTo(cx - X(a.body * 0.2), Y(0.62)); c.closePath(); c.fill();
  }

  // cockpit
  const cy = Y(0.33), rx = Math.max(w * 0.045, X(a.body * 0.36)), ry = len * 0.11;
  const cg = c.createLinearGradient(cx, cy - ry, cx, cy + ry);
  cg.addColorStop(0, light(accent, 0.75)); cg.addColorStop(1, dark(accent, 0.7));
  c.fillStyle = cg; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = outline; c.lineWidth = lw * 0.8; c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.75)';
  c.beginPath(); c.ellipse(cx - rx * 0.3, cy - ry * 0.4, rx * 0.28, ry * 0.3, -0.4, 0, Math.PI * 2); c.fill();
  c.restore();
}

function drawSpinner(c, w, h, hullCol, accent) {
  const cx = w / 2, cy = h / 2, r = w * 0.34;
  c.shadowColor = accent; c.shadowBlur = w * 0.08;
  c.fillStyle = dark(hullCol, 0.4);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    c.beginPath();
    c.moveTo(cx + Math.cos(a - 0.2) * r, cy + Math.sin(a - 0.2) * r);
    c.lineTo(cx + Math.cos(a) * w * 0.48, cy + Math.sin(a) * w * 0.48);
    c.lineTo(cx + Math.cos(a + 0.2) * r, cy + Math.sin(a + 0.2) * r);
    c.fill();
  }
  c.shadowBlur = 0;
  const g = c.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  g.addColorStop(0, light(hullCol, 0.5)); g.addColorStop(1, dark(hullCol, 0.6));
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = dark(hullCol, 0.8); c.lineWidth = 2; c.stroke();
  c.strokeStyle = accent; c.lineWidth = w * 0.03; c.beginPath(); c.arc(cx, cy, r * 0.68, 0, Math.PI * 2); c.stroke();
  glowBall(c, cx, cy, r * 0.5, '#ffffff', alpha(accent, 0.95));
}

function drawBoss(c, w, h, b) {
  c.save(); c.translate(0, h); c.scale(1, -1);       // commanders face the player
  const cx = w / 2, hw = w / 2 * 0.96, X = (f) => hw * f, Y = (f) => h * (0.06 + 0.86 * f);
  const outline = dark(b.color, 0.82); c.lineJoin = 'round';
  const fill = (pts, col, glow) => {
    mirror(c, cx, pts);
    if (glow) { c.shadowColor = b.accent; c.shadowBlur = 18; }
    c.fillStyle = hullShade(c, cx, hw, col); c.fill(); c.shadowBlur = 0;
    c.strokeStyle = outline; c.lineWidth = 3; c.stroke();
  };
  const darker = '#' + hex(b.color).map((v) => Math.round(v * 0.6).toString(16).padStart(2, '0')).join('');

  // engines
  for (const f of [-0.5, -0.2, 0.2, 0.5]) glowBall(c, cx + X(f), Y(1.0), 26, '#ffffff', alpha(b.core, 0.9));

  // wings by variant
  if (b.variant === 0) {
    fill([[X(0.2), Y(0.3)], [X(1), Y(0.02)], [X(0.92), Y(0.5)], [X(0.6), Y(0.86)], [X(0.2), Y(0.9)]], darker, true);
    fill([[X(0.3), Y(0.5)], [X(0.78), Y(0.98)], [X(0.3), Y(0.92)]], darker);
  } else if (b.variant === 1) {
    fill([[X(0.2), Y(0.5)], [X(0.7), Y(0.3)], [X(1), Y(-0.04)], [X(0.96), Y(0.6)], [X(0.55), Y(0.96)], [X(0.2), Y(0.9)]], darker, true);
  } else {
    fill([[X(0.2), Y(0.2)], [X(0.98), Y(0.26)], [X(0.98), Y(0.74)], [X(0.7), Y(0.74)], [X(0.7), Y(0.96)], [X(0.2), Y(0.9)]], darker, true);
  }
  // accent lines + wing cannons
  c.strokeStyle = b.accent; c.lineWidth = 5; c.lineCap = 'round';
  for (const s of [-1, 1]) {
    c.beginPath(); c.moveTo(cx + s * X(0.3), Y(0.42)); c.lineTo(cx + s * X(0.88), Y(0.3)); c.stroke();
    for (const f of [0.5, 0.74]) {
      c.fillStyle = dark(b.color, 0.7); c.fillRect(cx + s * X(f) - 7, Y(0.02), 14, h * 0.36);
      c.fillStyle = b.accent; c.fillRect(cx + s * X(f) - 7, Y(0.02), 14, 9);
    }
  }
  // side pods
  for (const s of [-1, 1]) {
    c.beginPath(); c.ellipse(cx + s * X(0.36), Y(0.55), X(0.1), h * 0.26, 0, 0, Math.PI * 2);
    c.fillStyle = hullShade(c, cx + s * X(0.36), X(0.1), b.color); c.fill(); c.strokeStyle = outline; c.lineWidth = 3; c.stroke();
    glowBall(c, cx + s * X(0.36), Y(0.4), 13, '#ffffff', alpha(b.accent, 0.95));
  }
  // main hull
  fill([[0, Y(-0.04)], [X(0.1), Y(0.06)], [X(0.24), Y(0.4)], [X(0.26), Y(0.8)], [X(0.14), Y(1.0)]], b.color);
  c.strokeStyle = dark(b.color, 0.6, 0.8); c.lineWidth = 2.5;
  for (const f of [0.28, 0.66, 0.82]) { c.beginPath(); c.moveTo(cx - X(0.21), Y(f)); c.lineTo(cx + X(0.21), Y(f)); c.stroke(); }
  // bridge + reactor core
  c.fillStyle = dark(b.accent, 0.5); c.beginPath(); c.ellipse(cx, Y(0.16), X(0.07), h * 0.07, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = light(b.accent, 0.5); c.beginPath(); c.ellipse(cx, Y(0.14), X(0.04), h * 0.035, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = outline; c.lineWidth = 4; c.beginPath(); c.arc(cx, Y(0.5), 27, 0, Math.PI * 2); c.stroke();
  glowBall(c, cx, Y(0.5), 40, '#ffffff', alpha(b.core, 0.95));
  c.restore();
}

// ---------------------------------------------------------------- projectiles
function capsule(c, w, h, color, core = '#ffffff') {
  c.shadowColor = color; c.shadowBlur = w * 0.45;
  c.fillStyle = color; c.beginPath(); c.roundRect(w * 0.28, h * 0.1, w * 0.44, h * 0.8, w * 0.22); c.fill();
  c.shadowBlur = 0; c.fillStyle = core; c.beginPath(); c.roundRect(w * 0.4, h * 0.16, w * 0.2, h * 0.68, w * 0.1); c.fill();
}

function rocket(c, w, h, bodyCol, tip) {
  const cx = w / 2;
  glowBall(c, cx, h * 0.86, w * 0.5, '#ffffff', 'rgba(255,160,40,0.9)');
  c.fillStyle = bodyCol; c.beginPath(); c.moveTo(cx, h * 0.04); c.lineTo(cx + w * 0.2, h * 0.3); c.lineTo(cx + w * 0.2, h * 0.76); c.lineTo(cx - w * 0.2, h * 0.76); c.lineTo(cx - w * 0.2, h * 0.3); c.closePath(); c.fill();
  c.fillStyle = tip; c.beginPath(); c.moveTo(cx, h * 0.04); c.lineTo(cx + w * 0.2, h * 0.3); c.lineTo(cx - w * 0.2, h * 0.3); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(cx + w * 0.2, h * 0.56); c.lineTo(cx + w * 0.42, h * 0.8); c.lineTo(cx + w * 0.2, h * 0.76); c.moveTo(cx - w * 0.2, h * 0.56); c.lineTo(cx - w * 0.42, h * 0.8); c.lineTo(cx - w * 0.2, h * 0.76); c.fill();
}

function badge(c, s, color, drawIcon) {
  const cx = s / 2;
  glowBall(c, cx, cx, s * 0.5, alpha(color, 0.55), alpha(color, 0.3));
  c.fillStyle = 'rgba(6,12,32,0.9)'; c.beginPath(); c.arc(cx, cx, s * 0.31, 0, Math.PI * 2); c.fill();
  c.strokeStyle = color; c.lineWidth = s * 0.055; c.stroke();
  c.fillStyle = color; c.strokeStyle = color; c.lineWidth = s * 0.06; c.lineCap = 'round'; c.lineJoin = 'round';
  drawIcon(cx, s);
}

function star(c, x, y, r, points = 5, inner = 0.45) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / points, rr = i % 2 ? r * inner : r;
    c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath(); c.fill();
}

// ---------------------------------------------------------------- public API
export function createCoreTextures(scene) {
  // player fighters (drawn at 2x, displayed smaller for crisp scaling)
  for (const s of SHIPS) make(scene, 'ship_' + s.id, 160, 160, (c, w, h) => drawShip(c, w, h, s.art, s.art.hull, s.art.accent, false));

  // particles
  make(scene, 'spark', 32, 32, (c) => glowBall(c, 16, 16, 16, '#ffffff', 'rgba(255,255,255,0.55)'));
  make(scene, 'flare', 64, 64, (c) => glowBall(c, 32, 32, 32, '#ffffff', 'rgba(255,200,120,0.6)'));
  make(scene, 'smoke', 48, 48, (c) => glowBall(c, 24, 24, 24, 'rgba(190,200,220,0.5)', 'rgba(120,130,150,0.25)'));
  make(scene, 'ring', 128, 128, (c) => {
    c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.shadowColor = '#ffffff'; c.shadowBlur = 12;
    c.beginPath(); c.arc(64, 64, 50, 0, Math.PI * 2); c.stroke();
  });
  make(scene, 'debris', 20, 20, (c) => { c.fillStyle = '#8a93a6'; c.beginPath(); c.moveTo(2, 6); c.lineTo(12, 1); c.lineTo(19, 9); c.lineTo(13, 19); c.lineTo(4, 15); c.closePath(); c.fill(); c.strokeStyle = '#2a3040'; c.stroke(); });
  make(scene, 'shieldBubble', 160, 160, (c) => {
    const g = c.createRadialGradient(80, 80, 40, 80, 80, 78);
    g.addColorStop(0, 'rgba(63,224,255,0)'); g.addColorStop(0.8, 'rgba(63,224,255,0.22)'); g.addColorStop(0.95, 'rgba(160,240,255,0.9)'); g.addColorStop(1, 'rgba(63,224,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(80, 80, 80, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(55, 48, 20, 9, -0.6, 0, Math.PI * 2); c.fill();
  });
  make(scene, 'px', 4, 4, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 4, 4); });

  // player projectiles (pointing up)
  make(scene, 'b_laser', 14, 34, (c, w, h) => capsule(c, w, h, '#3fe0ff'));
  make(scene, 'b_plasma', 30, 30, (c) => glowBall(c, 15, 15, 15, '#ffffff', 'rgba(93,255,155,0.95)'));
  make(scene, 'b_heavy', 48, 48, (c) => { glowBall(c, 24, 24, 24, '#ffffff', 'rgba(181,92,255,0.95)'); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2; c.beginPath(); c.arc(24, 24, 11, 0, Math.PI * 2); c.stroke(); });
  make(scene, 'b_missile', 20, 40, (c, w, h) => rocket(c, w, h, '#d8dde8', '#ff4d5e'));
  make(scene, 'b_homing', 20, 40, (c, w, h) => rocket(c, w, h, '#ffe27a', '#ff8a1e'));
  make(scene, 'b_fire', 40, 40, (c) => { glowBall(c, 20, 20, 20, '#ffd060', 'rgba(255,70,10,1)'); glowBall(c, 20, 22, 12, '#ffffff', 'rgba(255,200,60,1)'); });
  make(scene, 'b_water', 20, 36, (c) => { const g = c.createLinearGradient(0, 0, 0, 36); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#6fd0ff'); g.addColorStop(1, 'rgba(40,120,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(10, 0); c.bezierCurveTo(22, 12, 16, 30, 10, 36); c.bezierCurveTo(4, 30, -2, 12, 10, 0); c.fill(); });
  make(scene, 'b_shard', 12, 20, (c, w, h) => capsule(c, w, h, '#ffb347'));
  make(scene, 'b_drone', 12, 24, (c, w, h) => capsule(c, w, h, '#ff4fd8'));
  make(scene, 'drone', 44, 36, (c) => {
    c.strokeStyle = '#3a4560'; c.lineWidth = 4; c.beginPath(); c.moveTo(6, 12); c.lineTo(38, 12); c.stroke();
    for (const x of [7, 37]) { c.fillStyle = 'rgba(160,220,255,0.55)'; c.beginPath(); c.ellipse(x, 9, 7, 2.5, 0, 0, Math.PI * 2); c.fill(); }
    const g = c.createLinearGradient(0, 8, 0, 32); g.addColorStop(0, '#e8edf6'); g.addColorStop(1, '#5d6a84');
    c.fillStyle = g; c.beginPath(); c.roundRect(12, 10, 20, 18, 7); c.fill(); c.strokeStyle = 'rgba(6,10,22,0.9)'; c.lineWidth = 1.5; c.stroke();
    glowBall(c, 22, 19, 6, '#ffffff', 'rgba(255,79,216,0.95)');
    c.fillStyle = '#3a4560'; c.fillRect(20, 2, 4, 9);
  });
  make(scene, 'b_beam', 16, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(63,224,255,0)'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, 'rgba(63,224,255,0)'); c.fillStyle = 'rgba(63,224,255,0.55)'; c.fillRect(1, 0, w - 2, h); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  make(scene, 'b_lightning', 26, 54, (c, w, h) => {
    c.shadowColor = '#ffe27a'; c.shadowBlur = 10; c.strokeStyle = '#ffe27a'; c.lineWidth = 5; c.lineJoin = 'miter';
    c.beginPath(); c.moveTo(13, 2); c.lineTo(6, 18); c.lineTo(17, 24); c.lineTo(8, 38); c.lineTo(16, 42); c.lineTo(12, 52); c.stroke();
    c.shadowBlur = 0; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke();
  });
  make(scene, 'b_quantum', 22, 40, (c, w, h) => {
    c.shadowColor = '#ff4fd8'; c.shadowBlur = 10; c.fillStyle = '#ff4fd8';
    c.beginPath(); c.moveTo(w / 2, 2); c.lineTo(w - 4, h / 2); c.lineTo(w / 2, h - 2); c.lineTo(4, h / 2); c.closePath(); c.fill();
    c.shadowBlur = 0; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(w / 2, 9); c.lineTo(w - 8, h / 2); c.lineTo(w / 2, h - 9); c.lineTo(8, h / 2); c.closePath(); c.fill();
  });
  make(scene, 'b_ultimate', 26, 54, (c, w, h) => {
    c.shadowColor = '#ffc233'; c.shadowBlur = 12; c.fillStyle = '#ffc233';
    c.beginPath(); c.moveTo(w / 2, 1); c.lineTo(w - 3, h * 0.42); c.lineTo(w / 2 + 4, h - 2); c.lineTo(w / 2 - 4, h - 2); c.lineTo(3, h * 0.42); c.closePath(); c.fill();
    c.shadowBlur = 0; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(w / 2, h * 0.42, 3.5, 15, 0, 0, Math.PI * 2); c.fill();
  });

  // enemy projectiles
  make(scene, 'eb_orb', 22, 22, (c) => glowBall(c, 11, 11, 11, '#ffffff', 'rgba(255,90,60,0.98)'));
  make(scene, 'eb_heavy', 34, 34, (c) => { glowBall(c, 17, 17, 17, '#ffffff', 'rgba(255,79,216,0.98)'); });
  make(scene, 'eb_boss', 28, 28, (c) => { glowBall(c, 14, 14, 14, '#ffffff', 'rgba(170,90,255,0.98)'); });
  make(scene, 'eb_needle', 12, 30, (c, w, h) => capsule(c, w, h, '#ffc233'));
  make(scene, 'eb_wave', 24, 24, (c) => { glowBall(c, 12, 12, 12, '#ffffff', 'rgba(70,255,120,0.98)'); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2; c.beginPath(); c.arc(12, 12, 6, 0, Math.PI * 2); c.stroke(); });
  make(scene, 'eb_fire', 36, 36, (c) => { glowBall(c, 18, 18, 18, '#ffd060', 'rgba(255,60,10,1)'); glowBall(c, 18, 19, 9, '#ffffff', 'rgba(255,210,70,1)'); });
  make(scene, 'eb_seek', 18, 36, (c, w, h) => rocket(c, w, h, '#ff9a9a', '#ff2030'));
  make(scene, 'eb_bomb', 30, 30, (c) => {
    glowBall(c, 15, 15, 15, 'rgba(255,60,60,0.7)', 'rgba(255,60,60,0.35)');
    c.fillStyle = '#20242e'; c.beginPath(); c.arc(15, 15, 9, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#ff4d5e'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#ff4d5e'; c.beginPath(); c.arc(15, 15, 3.5, 0, Math.PI * 2); c.fill();
  });

  // collectibles
  const S = 56;
  make(scene, 'p_coin', S, S, (c) => {
    glowBall(c, 28, 28, 28, 'rgba(255,194,51,0.5)', 'rgba(255,194,51,0.25)');
    const g = c.createRadialGradient(22, 21, 2, 28, 28, 17); g.addColorStop(0, '#fff3c0'); g.addColorStop(1, '#e09a10');
    c.fillStyle = g; c.beginPath(); c.arc(28, 28, 16, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#8a5a00'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = '#b87a08'; c.beginPath(); c.arc(28, 28, 11, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#8a5a00'; star(c, 28, 28, 7);
  });
  make(scene, 'p_money', S, S, (c) => {
    glowBall(c, 28, 28, 28, 'rgba(93,255,155,0.5)', 'rgba(93,255,155,0.25)');
    const g = c.createLinearGradient(14, 12, 42, 44); g.addColorStop(0, '#d8ffe8'); g.addColorStop(1, '#12a85a');
    c.fillStyle = g; c.beginPath(); c.moveTo(28, 10); c.lineTo(43, 24); c.lineTo(28, 46); c.lineTo(13, 24); c.closePath(); c.fill();
    c.strokeStyle = '#0a5a30'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.moveTo(13, 24); c.lineTo(43, 24); c.moveTo(28, 10); c.lineTo(22, 24); c.lineTo(28, 46); c.lineTo(34, 24); c.closePath(); c.stroke();
  });
  make(scene, 'p_health', S, S, (c) => badge(c, S, '#ff4d5e', (x) => { c.fillRect(x - 4, x - 12, 8, 24); c.fillRect(x - 12, x - 4, 24, 8); }));
  make(scene, 'p_shield', S, S, (c) => badge(c, S, '#3fe0ff', (x) => { c.beginPath(); c.moveTo(x, x - 12); c.lineTo(x + 11, x - 7); c.lineTo(x + 9, x + 5); c.lineTo(x, x + 13); c.lineTo(x - 9, x + 5); c.lineTo(x - 11, x - 7); c.closePath(); c.fill(); }));
  make(scene, 'p_power', S, S, (c) => badge(c, S, '#ffc233', (x) => { for (const o of [-6, 5]) { c.beginPath(); c.moveTo(x - 9, x + o + 4); c.lineTo(x, x + o - 6); c.lineTo(x + 9, x + o + 4); c.stroke(); } }));
  make(scene, 'p_missile', S, S, (c) => badge(c, S, '#ff8a1e', (x) => { c.beginPath(); c.moveTo(x, x - 13); c.lineTo(x + 5, x - 5); c.lineTo(x + 5, x + 7); c.lineTo(x + 10, x + 13); c.lineTo(x - 10, x + 13); c.lineTo(x - 5, x + 7); c.lineTo(x - 5, x - 5); c.closePath(); c.fill(); }));
  make(scene, 'p_invuln', S, S, (c) => badge(c, S, '#ffffff', (x) => star(c, x, x, 13)));
  // +1 bullet: three shots side by side
  make(scene, 'p_bullets', S, S, (c) => badge(c, S, '#3fe0ff', (x) => { for (const o of [-9, 0, 9]) { c.beginPath(); c.roundRect(x + o - 2.5, x - (o ? 8 : 13), 5, o ? 18 : 24, 2.5); c.fill(); } }));
  // weapon crate: bigger, with a double ring and an upgrade bolt
  make(scene, 'p_weapon', 72, 72, (c) => {
    glowBall(c, 36, 36, 36, 'rgba(255,79,216,0.6)', 'rgba(255,79,216,0.3)');
    c.fillStyle = 'rgba(20,6,32,0.92)'; c.beginPath(); c.roundRect(15, 15, 42, 42, 9); c.fill();
    c.strokeStyle = '#ff4fd8'; c.lineWidth = 3.5; c.stroke();
    c.strokeStyle = '#ffc233'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(20, 20, 32, 32, 6); c.stroke();
    c.fillStyle = '#ffe27a'; c.beginPath(); c.moveTo(40, 22); c.lineTo(28, 38); c.lineTo(35, 38); c.lineTo(31, 50); c.lineTo(45, 33); c.lineTo(38, 33); c.closePath(); c.fill();
  });

  // festive gift box: red box, gold ribbon and bow
  make(scene, 'p_gift', 72, 72, (c) => {
    glowBall(c, 36, 36, 36, 'rgba(255,211,77,0.65)', 'rgba(255,60,80,0.3)');
    c.fillStyle = '#e0283c'; c.beginPath(); c.roundRect(16, 28, 40, 30, 5); c.fill();
    c.fillStyle = '#ff4d5e'; c.beginPath(); c.roundRect(13, 21, 46, 11, 4); c.fill();
    c.fillStyle = '#ffd34d'; c.fillRect(32, 21, 8, 37); c.fillRect(16, 40, 40, 5);
    c.strokeStyle = '#ffd34d'; c.lineWidth = 4; c.beginPath(); c.ellipse(28, 16, 8, 5, -0.5, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.ellipse(44, 16, 8, 5, 0.5, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(16, 28, 40, 30, 5); c.stroke();
  });

  // HUD buttons
  make(scene, 'btn_round', 96, 96, (c) => {
    c.fillStyle = 'rgba(8,16,40,0.6)'; c.beginPath(); c.arc(48, 48, 42, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(63,224,255,0.85)'; c.lineWidth = 3; c.stroke();
  });
  make(scene, 'btn_pill', 150, 70, (c) => {
    c.fillStyle = 'rgba(8,16,40,0.6)'; c.beginPath(); c.roundRect(3, 3, 144, 64, 16); c.fill();
    c.strokeStyle = 'rgba(63,224,255,0.85)'; c.lineWidth = 3; c.stroke();
  });
  make(scene, 'ic_pause', 40, 40, (c) => { c.fillStyle = '#e8f6ff'; c.fillRect(10, 8, 7, 24); c.fillRect(23, 8, 7, 24); });

  // star layers (dots stay clear of the edges so the tiles repeat seamlessly)
  [[70, 1.1, 0.55], [38, 1.7, 0.8], [16, 2.4, 1]].forEach(([count, size, a], i) => make(scene, 'stars' + (i + 1), 512, 512, (c) => {
    for (let n = 0; n < count; n++) {
      const x = 6 + Math.random() * 500, y = 6 + Math.random() * 500, r = size * (0.5 + Math.random() * 0.8);
      c.fillStyle = ['#ffffff', '#cfe6ff', '#ffe9c8'][n % 3]; c.globalAlpha = a * (0.5 + Math.random() * 0.5);
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      if (i === 2 && n % 3 === 0) { c.globalAlpha = a * 0.25; c.beginPath(); c.arc(x, y, r * 3, 0, Math.PI * 2); c.fill(); }
    }
    c.globalAlpha = 1;
  }));

  // asteroids
  for (let k = 0; k < 3; k++) make(scene, 'asteroid' + k, 96, 96, (c) => {
    const pts = [];
    for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, r = 30 + Math.random() * 14; pts.push([48 + Math.cos(a) * r, 48 + Math.sin(a) * r]); }
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
    const g = c.createRadialGradient(36, 34, 4, 48, 48, 48); g.addColorStop(0, '#9aa3b4'); g.addColorStop(1, '#2c3240');
    c.fillStyle = g; c.fill(); c.strokeStyle = '#161a24'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.28)';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(30 + Math.random() * 36, 30 + Math.random() * 36, 3 + Math.random() * 6, 0, Math.PI * 2); c.fill(); }
  });
}

/** Background art for one level theme (gradient sky, nebula tile, planet). */
export function createThemeTextures(scene, level) {
  const id = level.themeId;
  make(scene, 'sky_' + id, 8, 960, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, level.top); g.addColorStop(1, level.bottom);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
  make(scene, 'nebula_' + id, 540, 960, (c, w, h) => {
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 130 + Math.random() * 170, col = level.nebula[i % level.nebula.length];
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, alpha(col, 0.2)); g.addColorStop(0.5, alpha(col, 0.07)); g.addColorStop(1, alpha(col, 0));
        c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
  });
  make(scene, 'planet_' + id, 300, 300, (c) => {
    const cx = 150, r = 104, [a, b] = level.planet;
    glowBall(c, cx, cx, 148, alpha(a, 0.25), alpha(a, 0.12));
    c.save(); c.beginPath(); c.arc(cx, cx, r, 0, Math.PI * 2); c.clip();
    const g = c.createRadialGradient(cx - 40, cx - 46, 10, cx, cx, r * 1.25); g.addColorStop(0, light(a, 0.35)); g.addColorStop(0.55, a); g.addColorStop(1, b);
    c.fillStyle = g; c.fillRect(0, 0, 300, 300);
    for (let i = 0; i < 7; i++) {
      c.fillStyle = i % 2 ? dark(a, 0.4, 0.2) : light(a, 0.5, 0.14);
      c.beginPath(); c.ellipse(cx + (Math.random() - 0.5) * 60, 60 + i * 28 + Math.random() * 10, 130, 6 + Math.random() * 10, (Math.random() - 0.5) * 0.15, 0, Math.PI * 2); c.fill();
    }
    const sh = c.createRadialGradient(cx - 50, cx - 50, r * 0.5, cx - 20, cx - 20, r * 1.5); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,10,0.85)');
    c.fillStyle = sh; c.fillRect(0, 0, 300, 300);
    c.restore();
    if (id % 3 === 0) {
      c.strokeStyle = light(a, 0.5, 0.55); c.lineWidth = 7;
      c.beginPath(); c.ellipse(cx, cx, 142, 26, -0.35, 0.15, Math.PI - 0.15); c.stroke();
    }
  });
}

/** Enemy sprites are re-coloured and re-shaped per level theme (new designs each galaxy). */
export function enemyTexture(scene, type, level) {
  const key = `en_${type}_${level.themeId}`;
  const def = ENEMIES[type];
  const size = def.tier === 'miniboss' ? 240 : 128;
  make(scene, key, size, size, (c, w, h) => {
    if (def.art.round) return drawSpinner(c, w, h, level.enemy, level.accent);
    const v = (level.themeId % 3) - 1;                 // -1, 0, 1 → silhouette variant
    const art = { ...def.art, sweep: def.art.sweep + v * 0.09, chord: def.art.chord * (1 + v * 0.14), fins: def.art.fins || v === 1 };
    drawShip(c, w, h, art, level.enemy, level.accent, true);
  });
  return key;
}

// ---------------------------------------------------------------- commander monsters
// Every commander has his own terrifying body (380x270, facing down toward the player):
// 1 skull · 2 spider · 3 kraken · 4 scorpion · 5 demon · 6 giant eye · 7 dragon · 8 crab titan · 9 bat · 10 devouring maw
function drawMonster(c, w, h, b) {
  const X = 190, hull = b.color, acc = b.accent, core = b.core, ink = 'rgba(4,6,14,0.95)';
  c.lineJoin = 'round'; c.lineCap = 'round';
  const grad = (y0, y1, base) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, light(base, 0.45)); g.addColorStop(0.5, base); g.addColorStop(1, darkHex(base, 0.4)); return g; };
  const out = () => { c.strokeStyle = ink; c.lineWidth = 3; c.stroke(); };
  const P = (pts, base = hull) => { const ys = pts.map((p) => p[1]); c.fillStyle = grad(Math.min(...ys), Math.max(...ys), base); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); out(); };
  const blob = (x, y, rx, ry, base = hull) => { const g = c.createRadialGradient(x - rx * 0.3, y - ry * 0.4, 2, x, y, Math.max(rx, ry)); g.addColorStop(0, light(base, 0.55)); g.addColorStop(0.6, base); g.addColorStop(1, darkHex(base, 0.35)); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); out(); };
  const hole = (x, y, rx, ry) => { c.fillStyle = '#05060c'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
  const eye = (x, y, r, slit = true) => { glowBall(c, x, y, r * 2.2, alpha(core, 0.55), alpha(core, 0.2)); glowBall(c, x, y, r, '#ffffff', alpha(core, 1)); if (slit) { c.fillStyle = '#05060c'; c.beginPath(); c.ellipse(x, y, r * 0.22, r * 0.75, 0, 0, Math.PI * 2); c.fill(); } };
  const teeth = (x0, x1, y, n, len, col = '#f4f0e0') => { const s = (x1 - x0) / n; for (let i = 0; i < n; i++) { c.fillStyle = col; c.beginPath(); c.moveTo(x0 + i * s, y); c.lineTo(x0 + (i + 0.5) * s, y + len); c.lineTo(x0 + (i + 1) * s, y); c.closePath(); c.fill(); c.strokeStyle = ink; c.lineWidth = 1.5; c.stroke(); } };
  const horn = (x0, y0, x1, y1, cx, cy, wd, base = '#e8dcc0') => { c.fillStyle = grad(Math.min(y0, y1), Math.max(y0, y1), base); c.beginPath(); c.moveTo(x0 - wd, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.quadraticCurveTo(cx + wd, cy + wd, x0 + wd, y0); c.closePath(); c.fill(); out(); };
  const limb = (pts, lw, base = hull) => { c.strokeStyle = ink; c.lineWidth = lw + 5; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.strokeStyle = base; c.lineWidth = lw; c.stroke(); c.strokeStyle = light(base, 0.5, 0.5); c.lineWidth = lw * 0.3; c.stroke(); };
  const tent = (x, y, x2, y2, sway, lw) => { for (const [l, col] of [[lw + 5, ink], [lw, hull]]) { c.strokeStyle = col; c.lineWidth = l; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + sway, y + (y2 - y) * 0.35, x2 - sway, y + (y2 - y) * 0.7, x2, y2); c.stroke(); } c.fillStyle = acc; for (let k = 1; k < 5; k++) { const t = k / 5; c.beginPath(); c.arc(x + (x2 - x) * t + Math.sin(t * 6) * sway * 0.3, y + (y2 - y) * t, 2.5, 0, Math.PI * 2); c.fill(); } };
  const both = (fn) => { fn(-1); fn(1); };
  const mark = (pts, lw = 4) => { c.strokeStyle = acc; c.lineWidth = lw; c.shadowColor = acc; c.shadowBlur = 8; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.shadowBlur = 0; };

  glowBall(c, X, 135, 150, alpha(core, 0.22), alpha(core, 0.07));          // menacing aura

  switch (b.id) {
    case 1: {                                            // SKULL
      both((s) => horn(X + s * 62, 78, X + s * 168, 6, X + s * 160, 90, 16));
      both((s) => P([[X + s * 80, 92], [X + s * 182, 66], [X + s * 160, 156], [X + s * 92, 150]], darkHex(hull, 0.7)));
      P([[X - 62, 168], [X + 62, 168], [X + 48, 236], [X - 48, 236]], '#d8d0b8');
      blob(X, 108, 96, 84, '#ece4cc');
      both((s) => { hole(X + s * 40, 104, 27, 31); eye(X + s * 40, 106, 11); });
      c.fillStyle = '#05060c'; c.beginPath(); c.moveTo(X, 136); c.lineTo(X - 13, 164); c.lineTo(X + 13, 164); c.closePath(); c.fill();
      hole(X, 196, 46, 16); teeth(X - 46, X + 46, 180, 8, 16); for (let i = 0; i < 7; i++) { c.fillStyle = '#f4f0e0'; c.beginPath(); c.moveTo(X - 40 + i * 11.5, 212); c.lineTo(X - 34 + i * 11.5, 198); c.lineTo(X - 28 + i * 11.5, 212); c.fill(); }
      c.strokeStyle = 'rgba(60,50,40,0.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(X - 20, 30); c.lineTo(X - 8, 56); c.lineTo(X - 22, 70); c.moveTo(X + 50, 44); c.lineTo(X + 36, 62); c.stroke();
      mark([[X - 30, 60], [X, 46], [X + 30, 60]]);
      break;
    }
    case 2: {                                            // SPIDER
      both((s) => { for (let i = 0; i < 4; i++) limb([[X + s * 46, 108 + i * 18], [X + s * (118 + i * 12), 34 + i * 44], [X + s * (178 - i * 6), 112 + i * 48]], 9, darkHex(hull, 0.75)); });
      blob(X, 84, 72, 62);
      c.fillStyle = acc; c.shadowColor = acc; c.shadowBlur = 10; c.beginPath(); c.moveTo(X - 18, 56); c.lineTo(X + 18, 56); c.lineTo(X + 5, 84); c.lineTo(X + 18, 112); c.lineTo(X - 18, 112); c.lineTo(X - 5, 84); c.closePath(); c.fill(); c.shadowBlur = 0;
      for (let i = 0; i < 22; i++) { const a = Math.random() * Math.PI * 2, r = 50 + Math.random() * 16; c.strokeStyle = ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X + Math.cos(a) * r, 84 + Math.sin(a) * r * 0.85); c.lineTo(X + Math.cos(a) * (r + 9), 84 + Math.sin(a) * (r + 9) * 0.85); c.stroke(); }
      blob(X, 172, 50, 44, darkHex(hull, 0.85));
      both((s) => { eye(X + s * 16, 164, 9); eye(X + s * 34, 176, 6, false); eye(X + s * 10, 184, 5, false); eye(X + s * 26, 152, 4, false); });
      both((s) => horn(X + s * 16, 204, X + s * 6, 252, X + s * 30, 236, 8, '#f4f0e0'));
      break;
    }
    case 3: {                                            // KRAKEN
      for (let k = 0; k < 6; k++) { const x = X + (k - 2.5) * 30; tent(x, 150, X + (k - 2.5) * 56, 258 - Math.abs(k - 2.5) * 10, (k % 2 ? 1 : -1) * 34, 15 - Math.abs(k - 2.5) * 2); }
      both((s) => P([[X + s * 50, 60], [X + s * 150, 96], [X + s * 60, 130]], darkHex(hull, 0.7)));
      P([[X, 4], [X + 74, 78], [X + 62, 164], [X - 62, 164], [X - 74, 78]]);
      for (let i = 0; i < 9; i++) { c.fillStyle = alpha(acc, 0.55); c.beginPath(); c.arc(X + (Math.random() - 0.5) * 90, 36 + Math.random() * 60, 3 + Math.random() * 5, 0, Math.PI * 2); c.fill(); }
      both((s) => { hole(X + s * 40, 124, 22, 24); eye(X + s * 40, 125, 14); });
      P([[X - 16, 150], [X + 16, 150], [X, 186]], '#2a2a34');
      mark([[X - 44, 84], [X, 66], [X + 44, 84]]);
      break;
    }
    case 4: {                                            // SCORPION
      both((s) => { for (let i = 0; i < 3; i++) limb([[X + s * 44, 96 + i * 26], [X + s * (104 + i * 8), 76 + i * 30], [X + s * (126 + i * 6), 116 + i * 34]], 6, darkHex(hull, 0.7)); });
      both((s) => { limb([[X + s * 52, 156], [X + s * 132, 136], [X + s * 152, 186]], 13); P([[X + s * 130, 178], [X + s * 176, 176], [X + s * 170, 252], [X + s * 152, 212]], hull); P([[X + s * 128, 190], [X + s * 150, 206], [X + s * 136, 250]], darkHex(hull, 0.7)); });
      c.strokeStyle = ink; c.lineWidth = 23; c.beginPath(); c.moveTo(X, 52); c.bezierCurveTo(X + 20, -6, X + 124, -8, X + 118, 62); c.stroke(); c.strokeStyle = hull; c.lineWidth = 17; c.stroke();
      for (let k = 0; k < 5; k++) { c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.arc(X + 30 + k * 19, 22 + Math.abs(k - 2) * 5, 9, 0, Math.PI * 2); c.stroke(); }
      P([[X + 104, 58], [X + 132, 58], [X + 112, 108]], acc); glowBall(c, X + 113, 106, 9, '#ffffff', alpha(core, 0.9));
      blob(X, 62, 38, 28, darkHex(hull, 0.85)); blob(X, 102, 52, 38); blob(X, 152, 64, 48);
      mark([[X - 40, 140], [X, 126], [X + 40, 140]]); mark([[X - 30, 96], [X, 86], [X + 30, 96]], 3);
      both((s) => { eye(X + s * 22, 172, 9); eye(X + s * 42, 160, 5, false); });
      both((s) => horn(X + s * 14, 194, X + s * 4, 232, X + s * 30, 222, 7, '#f4f0e0'));
      break;
    }
    case 5: {                                            // DEMON
      both((s) => horn(X + s * 62, 74, X + s * 150, 2, X + s * 168, 96, 20, '#2a1a1a'));
      both((s) => P([[X + s * 86, 84], [X + s * 186, 110], [X + s * 150, 132], [X + s * 170, 176], [X + s * 96, 156]], darkHex(hull, 0.65)));
      P([[X - 80, 58], [X + 80, 58], [X + 100, 130], [X + 52, 216], [X, 250], [X - 52, 216], [X - 100, 130]]);
      both((s) => { c.fillStyle = '#05060c'; c.beginPath(); c.moveTo(X + s * 22, 122); c.lineTo(X + s * 88, 92); c.lineTo(X + s * 80, 138); c.closePath(); c.fill(); c.shadowColor = core; c.shadowBlur = 16; c.fillStyle = core; c.beginPath(); c.moveTo(X + s * 30, 122); c.lineTo(X + s * 80, 102); c.lineTo(X + s * 74, 132); c.closePath(); c.fill(); c.shadowBlur = 0; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(X + s * 58, 120, 5, 0, Math.PI * 2); c.fill(); });
      both((s) => { c.strokeStyle = ink; c.lineWidth = 6; c.beginPath(); c.moveTo(X + s * 14, 104); c.lineTo(X + s * 92, 78); c.stroke(); });
      P([[X - 50, 168], [X + 50, 168], [X + 30, 222], [X - 30, 222]], '#12060a');
      teeth(X - 48, X + 48, 168, 7, 22); for (let i = 0; i < 5; i++) { c.fillStyle = '#f4f0e0'; c.beginPath(); c.moveTo(X - 28 + i * 11.2, 222); c.lineTo(X - 22.4 + i * 11.2, 204); c.lineTo(X - 16.8 + i * 11.2, 222); c.fill(); }
      glowBall(c, X, 198, 14, '#fff6c0', 'rgba(255,110,20,0.9)');
      mark([[X - 20, 70], [X, 96], [X + 20, 70]]);
      break;
    }
    case 6: {                                            // GIANT EYE
      for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, r0 = 92, r1 = 128 + (k % 2) * 4; P([[X + Math.cos(a - 0.13) * r0, 135 + Math.sin(a - 0.13) * r0], [X + Math.cos(a) * r1, 135 + Math.sin(a) * r1], [X + Math.cos(a + 0.13) * r0, 135 + Math.sin(a + 0.13) * r0]], k % 2 ? acc : darkHex(hull, 0.7)); }
      blob(X, 135, 100, 100); hole(X, 135, 76, 76);
      const g = c.createRadialGradient(X, 135, 6, X, 135, 66); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#f0e8e0'); g.addColorStop(1, '#b89a9a'); c.fillStyle = g; c.beginPath(); c.arc(X, 135, 66, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(200,30,40,0.75)'; c.lineWidth = 2;
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; c.beginPath(); c.moveTo(X + Math.cos(a) * 64, 135 + Math.sin(a) * 64); c.quadraticCurveTo(X + Math.cos(a + 0.3) * 50, 135 + Math.sin(a + 0.3) * 50, X + Math.cos(a + 0.1) * 36, 135 + Math.sin(a + 0.1) * 36); c.stroke(); }
      glowBall(c, X, 140, 38, core, darkHex(hull, 0.6)); c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.arc(X, 140, 38, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#05060c'; c.beginPath(); c.ellipse(X, 140, 10, 32, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(X - 16, 122, 9, 5, -0.6, 0, Math.PI * 2); c.fill();
      c.fillStyle = grad(40, 90, hull); c.beginPath(); c.arc(X, 135, 78, Math.PI * 1.12, Math.PI * 1.88); c.quadraticCurveTo(X, 96, X - 74, 106); c.fill(); out();
      break;
    }
    case 7: {                                            // DRAGON
      both((s) => { horn(X + s * 66, 48, X + s * 134, -2, X + s * 128, 66, 14); horn(X + s * 96, 76, X + s * 182, 44, X + s * 160, 104, 11); });
      both((s) => P([[X + s * 70, 70], [X + s * 150, 120], [X + s * 110, 128], [X + s * 130, 170], [X + s * 60, 140]], acc));
      P([[X - 82, 38], [X + 82, 38], [X + 64, 134], [X - 64, 134]]);
      P([[X - 44, 118], [X + 44, 118], [X + 30, 246], [X, 262], [X - 30, 246]]);
      both((s) => { for (let i = 0; i < 6; i++) { const y = 136 + i * 19, x = X + s * (43 - i * 2.4); c.fillStyle = '#f4f0e0'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 15, y + 12); c.lineTo(x - s * 1, y + 13); c.closePath(); c.fill(); c.strokeStyle = ink; c.lineWidth = 1.5; c.stroke(); } });
      for (let i = 0; i < 6; i++) P([[X, 44 + i * 30], [X + 11, 58 + i * 30], [X, 74 + i * 30], [X - 11, 58 + i * 30]], acc);
      both((s) => { c.fillStyle = '#05060c'; c.beginPath(); c.moveTo(X + s * 18, 104); c.lineTo(X + s * 66, 78); c.lineTo(X + s * 60, 112); c.closePath(); c.fill(); eye(X + s * 44, 98, 9); });
      both((s) => glowBall(c, X + s * 12, 236, 7, '#ffffff', 'rgba(255,120,30,0.95)'));
      glowBall(c, X, 262, 20, '#fff6c0', 'rgba(255,90,20,0.85)');
      break;
    }
    case 8: {                                            // CRAB TITAN
      both((s) => { for (let i = 0; i < 3; i++) limb([[X + s * 96, 84 + i * 22], [X + s * (150 + i * 6), 50 + i * 26], [X + s * (182 - i * 4), 84 + i * 30]], 8, darkHex(hull, 0.7)); });
      both((s) => { limb([[X + s * 92, 140], [X + s * 150, 150]], 16); blob(X + s * 150, 198, 36, 50); P([[X + s * 150, 196], [X + s * 132, 252], [X + s * 150, 232], [X + s * 168, 252]], '#05060c'); teeth(X + s * 150 - 14, X + s * 150 + 14, 226, 3, 12); });
      for (let k = 0; k < 7; k++) P([[X - 96 + k * 30, 52], [X - 84 + k * 30, 14 + Math.abs(k - 3) * 8], [X - 72 + k * 30, 52]], acc);
      blob(X, 108, 122, 76);
      for (const [x, y, r] of [[-60, 90, 12], [0, 76, 16], [60, 90, 12], [-30, 122, 8], [30, 122, 8]]) { c.fillStyle = alpha(darkHex(hull, 0.5), 0.7); c.beginPath(); c.arc(X + x, y, r, 0, Math.PI * 2); c.fill(); c.strokeStyle = light(hull, 0.5, 0.5); c.lineWidth = 1.5; c.beginPath(); c.arc(X + x, y, r, 0.5, 2.3); c.stroke(); }
      hole(X, 172, 58, 15); teeth(X - 54, X + 54, 160, 9, 16);
      both((s) => { limb([[X + s * 30, 170], [X + s * 40, 214]], 6); eye(X + s * 40, 220, 11); });
      mark([[X - 70, 140], [X, 152], [X + 70, 140]]);
      break;
    }
    case 9: {                                            // BAT SHADOW
      both((s) => { P([[X + s * 36, 76], [X + s * 186, 14], [X + s * 176, 92], [X + s * 148, 118], [X + s * 162, 172], [X + s * 112, 150], [X + s * 98, 206], [X + s * 46, 164]], darkHex(hull, 0.8)); for (const [tx, ty] of [[186, 14], [162, 172], [98, 206]]) { c.strokeStyle = light(hull, 0.4, 0.8); c.lineWidth = 4; c.beginPath(); c.moveTo(X + s * 40, 86); c.lineTo(X + s * tx, ty); c.stroke(); } horn(X + s * 180, 20, X + s * 186, -6, X + s * 196, 10, 5); });
      blob(X, 126, 50, 72);
      mark([[X - 26, 96], [X, 122], [X + 26, 96]]); mark([[X - 20, 122], [X, 144], [X + 20, 122]], 3);
      both((s) => P([[X + s * 12, 176], [X + s * 50, 132], [X + s * 40, 196]], hull));
      blob(X, 196, 40, 36, darkHex(hull, 0.9));
      both((s) => { c.shadowColor = core; c.shadowBlur = 16; c.fillStyle = core; c.beginPath(); c.moveTo(X + s * 6, 196); c.lineTo(X + s * 30, 182); c.lineTo(X + s * 26, 202); c.closePath(); c.fill(); c.shadowBlur = 0; });
      hole(X, 218, 18, 8); both((s) => horn(X + s * 10, 214, X + s * 8, 246, X + s * 18, 232, 5, '#f4f0e0'));
      break;
    }
    default: {                                           // DEVOURING MAW
      both((s) => { horn(X + s * 112, 112, X + s * 36, 264, X + s * 186, 236, 17); horn(X + s * 128, 60, X + s * 186, 150, X + s * 196, 70, 12); });
      for (let k = 0; k < 7; k++) P([[X - 105 + k * 30, 40], [X - 90 + k * 30, 2 + Math.abs(k - 3) * 9], [X - 75 + k * 30, 40]], acc);
      blob(X, 118, 142, 100);
      hole(X, 132, 78, 76);
      const ring = (r, n, len, col, off) => { for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + off; c.fillStyle = col; c.beginPath(); c.moveTo(X + Math.cos(a - 0.11) * r, 132 + Math.sin(a - 0.11) * r); c.lineTo(X + Math.cos(a) * (r - len), 132 + Math.sin(a) * (r - len)); c.lineTo(X + Math.cos(a + 0.11) * r, 132 + Math.sin(a + 0.11) * r); c.closePath(); c.fill(); c.strokeStyle = ink; c.lineWidth = 1.2; c.stroke(); } };
      c.strokeStyle = '#7a0a18'; c.lineWidth = 8; c.beginPath(); c.arc(X, 132, 74, 0, Math.PI * 2); c.stroke();
      ring(76, 18, 26, '#f4f0e0', 0); ring(50, 14, 18, acc, 0.2); ring(30, 10, 11, '#f4f0e0', 0.1);
      glowBall(c, X, 132, 26, '#ffffff', alpha(core, 0.95));
      for (const [x, y, r] of [[-92, 60, 10], [-52, 40, 8], [0, 32, 12], [52, 40, 8], [92, 60, 10], [-118, 104, 7], [118, 104, 7]]) eye(X + x, y, r);
    }
  }
}

/** The commander's portrait (src/assets/commander.jpg) in a glowing gold frame, on every commander's war machine. */
function drawPortrait(scene, c, x, y, r, face = 'commander_face') {
  if (!scene.textures.exists(face)) return;
  const img = scene.textures.get(face).getSourceImage();
  const own = face !== 'commander_face';                         // the player's own photo is already a square
  const side = own ? img.width : Math.min(img.width * 0.62, img.height * 0.56), sx = own ? 0 : (img.width - side) / 2, sy = own ? 0 : img.height * 0.04;
  c.save();
  c.shadowColor = '#ffc233'; c.shadowBlur = 22;
  c.fillStyle = '#0a0f22'; c.beginPath(); c.arc(x, y, r + 5, 0, Math.PI * 2); c.fill();
  c.shadowBlur = 0;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip();
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, sx, sy, side, side, x - r, y - r, r * 2, r * 2);
  c.restore();
  const g = c.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, '#fff2a0'); g.addColorStop(0.5, '#ffc233'); g.addColorStop(1, '#a86a00');
  c.strokeStyle = g; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r + 2, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, r + 6, 0, Math.PI * 2); c.stroke();
}

/** The portrait alone as a round badge texture (used big and upright on the weapon mounted on the ship). null if the photo is missing. */
export function faceBadge(scene) {
  const face = Pilot.key(scene), key = 'face_badge_' + Pilot.ver;
  if (!scene.textures.exists(face)) return null;
  make(scene, key, 112, 112, (c) => drawPortrait(scene, c, 56, 56, 44, face));
  return key;
}

/** The game owner's portrait as a round badge (background watermark). null if the photo is missing. */
export function ownerBadge(scene) {
  if (!scene.textures.exists('commander_face')) return null;
  make(scene, 'owner_badge', 320, 320, (c) => drawPortrait(scene, c, 160, 160, 138));
  return 'owner_badge';
}

export function bossTexture(scene, boss) {
  const key = 'boss4_' + boss.id;
  make(scene, key, 380, 270, (c, w, h) => { drawMonster(c, w, h, boss); drawPortrait(scene, c, w / 2, 128, 50); });
  return key;
}

// ---------------------------------------------------------------- weapon artwork
// Every weapon is its own kind of machine (pistol, rifle, gatling, tanks, rocket truck,
// guided missile, dish cannon, tesla tower, drone, mega cannon) and the model changes as it is upgraded:
//   MK I (LV 1-3) · MK II (LV 4-6) · MK III (LV 7-9) · MK IV (LV 10, gold elite model)
const WCOL = { laser: '#3fe0ff', double: '#3fe0ff', triple: '#5aa8ff', plasma: '#5dff9b', heavy: '#b55cff', missile: '#ff4d5e', homing: '#ff8a1e', beam: '#9ff4ff', lightning: '#ffe27a', quantum: '#ff4fd8', ultimate: '#ffc233', inferno: '#ff6a1e', tsunami: '#3fa8ff', swarm: '#ff4fd8', blackhole: '#a070ff', omega: '#fff2a0' };
export const WEAPON_TYPE = { laser: 'BLASTER PISTOL', double: 'TWIN RIFLE', triple: 'GATLING GUN', plasma: 'PLASMA TANK', heavy: 'SIEGE TANK', missile: 'ROCKET TRUCK', homing: 'GUIDED MISSILE', beam: 'DISH CANNON', lightning: 'TESLA TOWER', quantum: 'QUANTUM DRONE', ultimate: 'MEGA CANNON', inferno: '★ FLAME DRAGON', tsunami: '★ WATER CANNON', swarm: '★ DRONE CARRIER', blackhole: '★ VOID CANNON', omega: '★ STAR FORTRESS' };

export const weaponColor = (id) => parseInt((WCOL[id] || '#3fe0ff').slice(1), 16);
export const weaponTier = (level) => (level >= 10 ? 3 : level >= 7 ? 2 : level >= 4 ? 1 : 0);
export const TIER_NAMES = ['MK I', 'MK II', 'MK III', 'MK IV ELITE'];

function drawWeapon(c, w, h, id, t) {
  const col = WCOL[id];
  const steel = ['#8a96ac', '#93a0b8', '#77849c', '#d8a838'][t];
  const dk = darkHex(steel, 0.55);
  const trim = t === 3 ? '#fff0b0' : col;
  const outline = 'rgba(6,10,22,0.95)';
  c.lineJoin = 'round'; c.lineCap = 'round';
  const V = (y0, y1, base) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, light(base, 0.5)); g.addColorStop(0.5, base); g.addColorStop(1, darkHex(base, 0.45)); return g; };
  const ink = () => { c.strokeStyle = outline; c.lineWidth = 2.5; c.stroke(); };
  const box = (x, y, bw, bh, r = 4, base = steel) => { c.fillStyle = V(y, y + bh, base); c.beginPath(); c.roundRect(x, y, bw, bh, r); c.fill(); ink(); };
  const poly = (pts, base = steel) => {
    const ys = pts.map((p) => p[1]);
    c.fillStyle = V(Math.min(...ys), Math.max(...ys), base);
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); ink();
  };
  const ball = (x, y, r, base = steel) => { const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, light(base, 0.7)); g.addColorStop(1, darkHex(base, 0.5)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); ink(); };
  const wheel = (x, y, r) => { c.fillStyle = '#161b28'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); ink(); ball(x, y, r * 0.5); };
  const orb = (x, y, r) => glowBall(c, x, y, r, '#ffffff', alpha(col, 0.95));
  const cell = (x, y, cw, ch) => { c.fillStyle = 'rgba(6,10,22,0.9)'; c.beginPath(); c.roundRect(x - 2, y - 2, cw + 4, ch + 4, 4); c.fill(); c.shadowColor = col; c.shadowBlur = 10; c.fillStyle = col; c.beginPath(); c.roundRect(x, y, cw, ch, 3); c.fill(); c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(x + 2, y + 1.5, cw - 4, 2.5); };
  const line = (pts, lw, color) => { c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
  const glowLine = (pts, lw) => { c.shadowColor = col; c.shadowBlur = 10; line(pts, lw, col); c.shadowBlur = 0; };
  const diamond = (x, y, r) => {
    glowBall(c, x, y, r * 2, alpha(col, 0.6), alpha(col, 0.25));
    const g = c.createLinearGradient(x - r, y - r * 1.6, x + r, y + r * 1.6); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, col); g.addColorStop(1, dark(col, 0.5));
    c.fillStyle = g; c.beginPath(); c.moveTo(x, y - r * 1.7); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.7); c.lineTo(x - r, y); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 1.5; c.stroke();
  };
  const scope = (x, y, len) => { box(x, y, len, 12, 6, dk); orb(x + len, y + 6, 6); box(x + 8, y + 10, 6, 8, 1, dk); box(x + len - 16, y + 10, 6, 8, 1, dk); };

  // energy aura grows with the tier
  glowBall(c, 100, 104, 78 + t * 8, alpha(col, 0.16 + t * 0.06), alpha(col, 0.06 + t * 0.03));

  const tank = (big) => {
    const n = big ? 6 : 5, top = big ? 96 : 106, r = big ? 38 : 30, bh = big ? 22 : 14, bx = big ? 112 : 118, by = top - r * 0.72;
    box(22, 130, 156, 38, 19, '#2a3040');                                   // tracks
    for (let i = 0; i < n; i++) wheel(40 + (i * 120) / (n - 1), 149, big ? 12 : 11);
    poly([[30, 132], [46, top], [156, top], [172, 132]]);                   // hull
    if (t >= 1) { c.fillStyle = trim; c.fillRect(40, 124, 122, 4); }
    if (big) { box(34, top - 14, 16, 16, 3, dk); box(54, top - 18, 12, 20, 3, dk); } // exhausts
    box(bx, by, 56 + t * 5, bh, 5, dk);                                     // barrel
    c.shadowColor = col; c.shadowBlur = 8; c.strokeStyle = col; c.lineWidth = 3.5;
    for (let k = 0; k < 3 + (t >= 2 ? 1 : 0); k++) { c.beginPath(); c.ellipse(bx + 16 + k * 12, by + bh / 2, 4, bh / 2 + 4, 0, 0, Math.PI * 2); c.stroke(); }
    c.shadowBlur = 0;
    c.fillStyle = V(top - r, top, steel); c.beginPath(); c.arc(big ? 92 : 96, top, r, Math.PI, 0); c.closePath(); c.fill(); ink(); // turret
    orb(bx + 60 + t * 5, by + bh / 2, (big ? 17 : 12) + t * 2);
    cell(58, top + 9, 30, 8);
    if (t >= 1) { line([[70, top - r + 6], [60, top - r - 22]], 2.5, dk); orb(60, top - r - 24, 5); }
    if (t >= 2) { box(84, top - r - 6, 36, 8, 3, dk); orb(122, top - r - 2, 5); }
  };

  switch (id) {
    case 'laser': {                                    // blaster pistol
      if (t >= 2) poly([[54, 86], [22, 94], [22, 122], [54, 112]], dk);
      poly([[64, 112], [92, 112], [82, 170], [52, 170]], dk);
      c.strokeStyle = outline; c.lineWidth = 4; c.beginPath(); c.arc(104, 116, 13, 0, Math.PI); c.stroke();
      box(136, 90, 36 + t * 5, 14, 4, dk);
      box(52, 80, 88, 34, 9);
      box(170 + t * 5, 85, 8, 24, 3, dk);
      orb(181 + t * 5, 97, 10 + t * 2);
      cell(66, 90, 44, 10);
      if (t >= 1) scope(70, 62, 48);
      if (t >= 2) for (const x of [118, 124, 130]) line([[x, 86], [x, 108]], 2, outline);
      break;
    }
    case 'double': {                                   // twin rifle
      poly([[14, 96], [56, 86], [56, 120], [14, 132]], dk);
      poly([[58, 118], [76, 118], [68, 156], [50, 156]], dk);
      poly([[84, 118], [110, 118], [104, 160], [80, 160]], dk);
      c.fillStyle = trim; c.fillRect(84, 136, 22, 5);
      box(122, 86, 62, 10, 3, dk); box(122, 104, 62, 10, 3, dk);
      box(54, 82, 72, 38, 7);
      box(158, 81, 8, 38, 2);
      orb(187, 91, 8 + t); orb(187, 109, 8 + t);
      cell(66, 92, 46, 10);
      if (t >= 1) scope(64, 64, 54);
      if (t >= 2) { line([[146, 118], [134, 164]], 4, dk); line([[150, 118], [166, 164]], 4, dk); }
      break;
    }
    case 'triple': {                                   // gatling gun on a tripod
      line([[96, 122], [58, 172]], 6, dk); line([[96, 122], [100, 174]], 6, dk); line([[96, 122], [140, 172]], 6, dk);
      for (const y of [84, 98, 112]) box(124, y, 64 + t * 3, 9, 3, dk);
      box(144, 79, 8, 47, 2, t >= 2 ? '#c8a040' : steel); box(170, 79, 8, 47, 2, t >= 2 ? '#c8a040' : steel);
      box(72, 82, 56, 42, 9);
      ball(56, 104, 28); c.strokeStyle = col; c.lineWidth = 4; c.shadowColor = col; c.shadowBlur = 8; c.beginPath(); c.arc(56, 104, 16, 0, Math.PI * 2); c.stroke(); c.shadowBlur = 0;
      for (const y of [88, 102, 116]) orb(191 + t * 3, y, 6 + t);
      cell(82, 96, 34, 10);
      if (t >= 1) { box(84, 66, 30, 16, 4, dk); c.fillStyle = trim; c.fillRect(88, 71, 22, 4); }
      break;
    }
    case 'plasma': tank(false); break;                 // plasma tank
    case 'heavy': tank(true); break;                   // siege tank
    case 'missile': {                                  // rocket truck
      box(20, 128, 160, 20, 5, dk);
      poly([[136, 128], [136, 96], [162, 96], [180, 114], [180, 128]]);
      c.fillStyle = alpha(col, 0.85); c.beginPath(); c.moveTo(144, 102); c.lineTo(160, 102); c.lineTo(172, 114); c.lineTo(144, 114); c.closePath(); c.fill(); ink();
      line([[60, 128], [84, 100]], 6, dk);
      c.save(); c.translate(34, 124); c.rotate(-0.44);
      const n = Math.min(4, 2 + t);
      box(-6, -6, 104, 9, 2, dk);
      for (let k = 0; k < n; k++) {
        const y = -19 - k * 14;
        c.fillStyle = col; c.beginPath(); c.moveTo(92, y); c.lineTo(110, y + 5.5); c.lineTo(92, y + 11); c.closePath(); c.fill(); ink();
        box(2, y, 92, 11, 3, '#dfe4ee');
        c.fillStyle = col; c.fillRect(20, y + 1.5, 6, 8);
        c.fillStyle = dk; c.beginPath(); c.moveTo(2, y); c.lineTo(-8, y - 5); c.lineTo(10, y); c.closePath(); c.fill();
      }
      c.restore();
      for (const x of [48, 88, 152]) wheel(x, 156, 15);
      cell(100, 134, 26, 8);
      break;
    }
    case 'homing': {                                   // one big guided missile
      c.save(); c.translate(98, 108); c.rotate(-0.6);
      glowBall(c, -84, 0, 30, '#ffffff', 'rgba(255,150,40,0.9)');
      c.fillStyle = '#ffd27a'; c.beginPath(); c.moveTo(-64, -9); c.lineTo(-104, 0); c.lineTo(-64, 9); c.closePath(); c.fill();
      if (t >= 1) { box(-56, -30, 56, 12, 6, dk); box(-56, 18, 56, 12, 6, dk); }
      poly([[-64, -15], [-88, -40], [-40, -15]], dk); poly([[-64, 15], [-88, 40], [-40, 15]], dk);
      poly([[6, -15], [-6, -30], [22, -15]], dk); poly([[6, 15], [-6, 30], [22, 15]], dk);
      box(-66, -15, 118, 30, 11, '#e6eaf2');
      c.fillStyle = col; c.beginPath(); c.moveTo(50, -15); c.quadraticCurveTo(92, 0, 50, 15); c.closePath(); c.fill(); ink();
      orb(64, 0, 7 + t);
      c.fillStyle = trim; c.fillRect(-26, -15, 9, 30); c.fillStyle = col; c.fillRect(-12, -15, 4, 30);
      cell(12, -5, 24, 9);
      c.restore();
      if (t >= 2) { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(164, 36, 15, 0, Math.PI * 2); c.stroke(); line([[164, 14], [164, 58]], 2, col); line([[142, 36], [186, 36]], 2, col); }
      break;
    }
    case 'beam': {                                     // satellite dish cannon
      poly([[56, 172], [144, 172], [126, 144], [74, 144]], dk);
      box(90, 112, 20, 34, 4);
      c.save(); c.translate(96, 104); c.rotate(-0.5);
      const bg = c.createLinearGradient(74, 0, 124, 0); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, alpha(col, 0));
      c.fillStyle = bg; c.fillRect(74, -5 - t, 50, 10 + t * 2);
      if (t >= 2) { line([[2, -50], [72, 0]], 2.5, dk); line([[2, 50], [72, 0]], 2.5, dk); }
      box(0, -5, 72, 10, 3, dk);
      c.fillStyle = V(-58, 58, steel); c.beginPath(); c.ellipse(0, 0, 26, 58, 0, Math.PI / 2, -Math.PI / 2); c.closePath(); c.fill(); ink();
      c.fillStyle = darkHex(steel, 0.6); c.beginPath(); c.ellipse(1, 0, 13, 49, 0, Math.PI / 2, -Math.PI / 2); c.closePath(); c.fill();
      c.shadowColor = col; c.shadowBlur = 8; c.strokeStyle = col; c.lineWidth = 3.5;
      for (let k = 0; k <= Math.min(2, t); k++) { c.beginPath(); c.ellipse(24 + k * 16, 0, 4, 12 - k * 2, 0, 0, Math.PI * 2); c.stroke(); }
      c.shadowBlur = 0;
      orb(74, 0, 11 + t * 2);
      c.restore();
      cell(84, 152, 32, 9);
      break;
    }
    case 'lightning': {                                // tesla tower
      poly([[52, 174], [148, 174], [130, 148], [70, 148]], dk);
      if (t >= 1) for (const x of [50, 140]) { box(x, 116, 10, 34, 3, dk); orb(x + 5, 112, 7); }
      box(92, 58, 16, 92, 4, dk);
      c.strokeStyle = '#c87a3a'; c.lineWidth = 4;
      const rings = 7 + t;
      for (let k = 0; k < rings; k++) { c.beginPath(); c.ellipse(100, 76 + k * (66 / (rings - 1)), 14 + k * 2.2, 5, 0, 0, Math.PI * 2); c.stroke(); }
      ball(100, 42, 20 + t);
      for (let k = 0; k < 2 + t; k++) {
        const a = -Math.PI / 2 + (k - (1 + t) / 2) * 0.75, r1 = 22 + t, r2 = 46 + t * 4;
        glowLine([[100 + Math.cos(a) * r1, 42 + Math.sin(a) * r1], [100 + Math.cos(a + 0.3) * (r1 + r2) / 2, 42 + Math.sin(a + 0.3) * (r1 + r2) / 2], [100 + Math.cos(a - 0.12) * r2, 42 + Math.sin(a - 0.12) * r2]], 3);
      }
      cell(86, 156, 28, 9);
      break;
    }
    case 'quantum': {                                  // floating quantum drone
      c.strokeStyle = dk; c.lineWidth = 9; c.beginPath(); c.ellipse(100, 106, 76, 20, 0, Math.PI, 0); c.stroke();
      const pts = [[100, 36], [42, 146], [158, 146]].concat(t >= 1 ? [[36, 62], [164, 62]] : []).concat(t >= 2 ? [[100, 176]] : []);
      for (const [x, y] of pts) { line([[100, 102], [x, y]], 3, alpha(col, 0.45)); diamond(x, y, 10 + t * 1.5); }
      ball(100, 102, 36);
      c.strokeStyle = outline; c.lineWidth = 2; c.beginPath(); c.arc(100, 102, 24, 0, Math.PI * 2); c.stroke();
      orb(100, 102, 17 + t * 2);
      c.strokeStyle = steel; c.lineWidth = 9; c.beginPath(); c.ellipse(100, 106, 76, 20, 0, 0, Math.PI); c.stroke();
      c.strokeStyle = trim; c.lineWidth = 2.5; c.beginPath(); c.ellipse(100, 106, 76, 20, 0, 0, Math.PI); c.stroke();
      break;
    }
    case 'inferno': {                                  // flame dragon: fuel tanks + dragon-jaw nozzle
      for (const y of [70, 112]) { box(22, y, 78, 34, 17, '#c8343a'); c.fillStyle = trim; c.fillRect(40, y + 4, 5, 26); c.fillRect(74, y + 4, 5, 26); }
      poly([[70, 146], [92, 146], [84, 182], [62, 182]], dk);
      box(96, 92, 46, 30, 6);
      poly([[140, 86], [176, 74], [168, 100], [140, 104]], steel); poly([[140, 110], [176, 136], [166, 114], [140, 126]], steel);   // jaws
      for (const [x, y] of [[150, 90], [160, 86], [150, 122], [158, 126]]) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3, y + (y < 106 ? 8 : -8)); c.lineTo(x + 6, y); c.fill(); }
      orb(136, 92, 5);
      glowBall(c, 178, 105, 20 + t * 3, '#ffffff', 'rgba(255,110,20,0.95)'); glowBall(c, 190, 100, 10 + t * 2, '#fff6c0', 'rgba(255,200,60,0.9)');
      cell(104, 102, 26, 9);
      if (t >= 1) scope(60, 50, 50);
      if (t >= 2) { poly([[100, 92], [112, 64], [124, 92]], dk); poly([[118, 92], [128, 70], [136, 92]], dk); }   // horns
      break;
    }
    case 'tsunami': {                                  // water cannon: big tank + wide nozzle on wheels
      box(26, 138, 132, 16, 5, dk);
      for (const x of [48, 96, 140]) wheel(x, 162, 13);
      ball(70, 98, 42, '#3f7ad8');
      c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 3; c.beginPath(); c.arc(70, 98, 30, Math.PI * 1.1, Math.PI * 1.6); c.stroke();
      c.fillStyle = 'rgba(160,220,255,0.7)'; c.beginPath(); c.arc(70, 104, 34, 0.15, Math.PI - 0.15); c.closePath(); c.fill();
      poly([[104, 84], [170, 70], [170, 126], [104, 112]]);
      box(168, 64, 10, 68, 4, dk);
      for (const [x, y, r] of [[188, 82, 6], [192, 98, 8 + t], [188, 116, 6], [182, 100, 5]]) orb(x, y, r);
      cell(112, 93, 34, 10);
      if (t >= 1) { line([[70, 56], [70, 36]], 4, dk); orb(70, 32, 7); }
      if (t >= 2) { box(118, 60, 40, 10, 4, dk); box(118, 126, 40, 10, 4, dk); }
      break;
    }
    case 'swarm': {                                    // drone carrier with its swarm above the deck
      poly([[14, 118], [186, 108], [176, 142], [34, 150]]);
      box(46, 94, 58, 22, 5, dk); box(60, 78, 26, 18, 4);
      c.fillStyle = trim; c.fillRect(30, 124, 140, 4);
      for (const x of [56, 96, 136]) cell(x, 132, 22, 7);
      const n = 3 + t;
      for (let k = 0; k < n; k++) {
        const x = 34 + (k * 136) / (n - 1), y = 52 - Math.sin((k / (n - 1)) * Math.PI) * 22;
        line([[x - 13, y - 4], [x + 13, y - 4]], 3, dk);
        c.fillStyle = 'rgba(160,220,255,0.6)'; for (const dx of [-13, 13]) { c.beginPath(); c.ellipse(x + dx, y - 7, 7, 2.5, 0, 0, Math.PI * 2); c.fill(); }
        box(x - 8, y - 6, 16, 14, 5); orb(x, y + 1, 4);
        line([[x, y + 10], [x, 92]], 1.5, alpha(col, 0.35));
      }
      orb(190, 110, 9 + t);
      break;
    }
    case 'blackhole': {                                // void cannon: a black star held in a ring
      poly([[60, 176], [140, 176], [124, 146], [76, 146]], dk);
      box(92, 124, 16, 26, 4);
      c.strokeStyle = steel; c.lineWidth = 10; c.beginPath(); c.arc(100, 88, 54, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = 'rgba(6,10,22,0.95)'; c.lineWidth = 2; c.beginPath(); c.arc(100, 88, 59, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(100, 88, 49, 0, Math.PI * 2); c.stroke();
      glowBall(c, 100, 88, 46, alpha(col, 0.9), alpha(col, 0.5));
      for (let k = 0; k < 3 + t; k++) { c.strokeStyle = alpha(k % 2 ? '#ffffff' : col, 0.8); c.lineWidth = 2.5; c.beginPath(); c.ellipse(100, 88, 44 - k * 5, 12 + k * 3, -0.4 + k * 0.25, 0, Math.PI * 2); c.stroke(); }
      c.fillStyle = '#000'; c.beginPath(); c.arc(100, 88, 20 + t * 2, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(100, 88, 21 + t * 2, 0, Math.PI * 2); c.stroke();
      for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) diamond(100 + Math.cos(a) * 54, 88 + Math.sin(a) * 54, 6 + t);
      cell(86, 156, 28, 9);
      break;
    }
    case 'omega': {                                    // star fortress: golden star with turrets on every point
      const gold = '#ffd866', cx = 100, cy = 100;
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; glowLine([[cx, cy], [cx + Math.cos(a) * (84 + t * 3), cy + Math.sin(a) * (84 + t * 3)]], 2); }
      const pts = [];
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k / 10) * Math.PI * 2, r = k % 2 ? 34 : 78; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
      poly(pts, gold);
      for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k / 5) * Math.PI * 2; ball(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62, 9, dk); orb(cx + Math.cos(a) * 74, cy + Math.sin(a) * 74, 5 + t); }
      ball(cx, cy, 30, gold);
      c.strokeStyle = col; c.lineWidth = 4; c.shadowColor = col; c.shadowBlur = 12; c.beginPath(); c.arc(cx, cy, 20, 0, Math.PI * 2); c.stroke(); c.shadowBlur = 0;
      orb(cx, cy, 13 + t * 2);
      break;
    }
    default: {                                         // ultimate: mega cannon
      const gold = t === 3 ? '#ffd866' : '#d8a838';
      poly([[66, 174], [134, 174], [114, 126], [86, 126]], dk);
      poly([[58, 84], [84, 46], [112, 82]], dk); poly([[58, 118], [84, 156], [112, 120]], dk);
      poly([[28, 82], [150, 74], [150, 128], [28, 120]], gold);
      for (const x of [70, 96]) line([[x, 80], [x, 122]], 2.5, outline);
      box(118, 68, 11, 66, 4, dk);
      box(148, 62, 20, 78, 7, gold);
      ball(40, 101, 30, gold);
      c.strokeStyle = col; c.lineWidth = 4; c.shadowColor = col; c.shadowBlur = 12; c.beginPath(); c.arc(40, 101, 17, 0, Math.PI * 2); c.stroke(); c.shadowBlur = 0;
      orb(40, 101, 10);
      for (const a of [-0.5, 0, 0.5]) glowLine([[172, 101], [172 + Math.cos(a) * (26 + t * 3), 101 + Math.sin(a) * (26 + t * 3)]], 3);
      orb(174, 101, 20 + t * 3);
      cell(78, 96, 30, 10);
      if (t >= 1) { box(60, 60, 44, 10, 4, dk); orb(106, 65, 6); }
      if (t >= 2) for (const y of [70, 132]) { c.fillStyle = trim; c.fillRect(124, y, 20, 4); }
    }
  }
  if (t >= 3) { c.fillStyle = '#fff6c8'; c.shadowColor = '#ffc233'; c.shadowBlur = 14; star(c, 24, 26, 13); star(c, 176, 178, 8); c.shadowBlur = 0; }
}

/** Illustrated gun for a weapon at a given upgrade level (the look changes at LV 4, 7 and 10). */
export function weaponTexture(scene, id, level = 1) {
  const tier = weaponTier(level), key = `wpn4_${id}_${tier}`;
  make(scene, key, 200, 200, (c, w, h) => drawWeapon(c, w, h, id, tier));   // the weapon alone: no photo on it
  return key;
}

const urlCache = new Map();
/** data: URL of a texture, for the HTML menus. */
export function textureUrl(scene, key) {
  if (!urlCache.has(key)) urlCache.set(key, scene.textures.get(key).getSourceImage().toDataURL());
  return urlCache.get(key);
}

/** A weapon picture at any size on its own canvas (used for adverts and posters). */
export function weaponCanvas(id, level = 10, size = 200) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const c = cv.getContext('2d'); c.scale(size / 200, size / 200);
  drawWeapon(c, 200, 200, id, weaponTier(level));
  return cv;
}
