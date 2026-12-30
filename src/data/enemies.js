// Enemy catalogue. `ai` picks the behaviour in systems/EnemyAI.js,
// `art` drives the procedural sprite in assets/TextureFactory.js.
// tier: basic | advanced | elite | miniboss (used for rewards & drops).
export const ENEMIES = {
  scout: {
    name: 'Scout Fighter', tier: 'basic', ai: 'scout',
    hp: 20, speed: 150, coins: 10, score: 50, contact: 18,
    bullet: 'eb_orb', bulletDamage: 8, bulletSpeed: 230, fireMs: 2600,
    size: 46, hit: 17,
    art: { body: 0.3, span: 0.78, sweep: 0.2, wingY: 0.3, chord: 0.3, engines: 1 },
  },
  fighter: {
    name: 'Attack Fighter', tier: 'basic', ai: 'fighter',
    hp: 55, speed: 120, coins: 15, score: 100, contact: 22,
    bullet: 'eb_orb', bulletDamage: 10, bulletSpeed: 250, fireMs: 1700,
    size: 58, hit: 21,
    art: { body: 0.36, span: 0.92, sweep: 0.32, wingY: 0.28, chord: 0.34, engines: 2, cannons: true },
  },
  destroyer: {
    name: 'Heavy Destroyer', tier: 'advanced', ai: 'destroyer',
    hp: 170, speed: 46, coins: 25, score: 220, contact: 30,
    bullet: 'eb_heavy', bulletDamage: 16, bulletSpeed: 200, fireMs: 2300,
    size: 88, hit: 32,
    art: { body: 0.58, span: 0.96, sweep: 0.08, wingY: 0.2, chord: 0.55, engines: 3, cannons: true, armor: true },
  },
  bomber: {
    name: 'Bomber', tier: 'advanced', ai: 'bomber',
    hp: 95, speed: 70, coins: 25, score: 200, contact: 26,
    bullet: 'eb_bomb', bulletDamage: 18, bulletSpeed: 210, fireMs: 1500,
    size: 76, hit: 27,
    art: { body: 0.5, span: 1.0, sweep: -0.12, wingY: 0.36, chord: 0.36, engines: 2, armor: true },
  },
  elite: {
    name: 'Elite Fighter', tier: 'elite', ai: 'elite',
    hp: 240, speed: 170, coins: 50, score: 400, contact: 26,
    bullet: 'eb_needle', bulletDamage: 12, bulletSpeed: 330, fireMs: 1900,
    size: 68, hit: 24,
    art: { body: 0.34, span: 1.0, sweep: 0.46, wingY: 0.22, chord: 0.3, engines: 2, cannons: true, fins: true, elite: true },
  },
  miniboss: {
    name: 'Mini Boss', tier: 'miniboss', ai: 'miniboss',
    hp: 800, speed: 90, coins: 150, score: 1500, contact: 34,
    bullet: 'eb_heavy', bulletDamage: 14, bulletSpeed: 240, fireMs: 1400,
    size: 150, hit: 52, healthBar: true,
    art: { body: 0.62, span: 1.0, sweep: 0.22, wingY: 0.16, chord: 0.6, engines: 3, cannons: true, armor: true, fins: true, elite: true },
  },
  // --- designs introduced on later levels ---
  kamikaze: {
    name: 'Interceptor', tier: 'basic', ai: 'kamikaze',
    hp: 30, speed: 190, coins: 15, score: 90, contact: 28,
    fireMs: 0, size: 44, hit: 16,
    art: { body: 0.24, span: 0.6, sweep: 0.5, wingY: 0.3, chord: 0.5, engines: 1, fins: true },
  },
  sniper: {
    name: 'Sniper Frigate', tier: 'advanced', ai: 'sniper',
    hp: 110, speed: 110, coins: 25, score: 240, contact: 22,
    bullet: 'eb_needle', bulletDamage: 16, bulletSpeed: 520, fireMs: 2400,
    size: 64, hit: 22,
    art: { body: 0.26, span: 0.86, sweep: 0.05, wingY: 0.5, chord: 0.2, engines: 1, cannons: true },
  },
  spinner: {
    name: 'Orbital Spinner', tier: 'advanced', ai: 'spinner',
    hp: 140, speed: 60, coins: 25, score: 260, contact: 26,
    bullet: 'eb_orb', bulletDamage: 10, bulletSpeed: 190, fireMs: 2100,
    size: 66, hit: 26, round: true,
    art: { round: true },
  },
};

// Base coin reward by tier is defined on each enemy (`coins`) and multiplied by rewardScale(level).
