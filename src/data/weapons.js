// Weapon catalogue. damage = per projectile at weapon level 1.
// fireMs = delay between shots, speed = projectile px/s, range = px before the shot fades.
// price: coins/money. reqLevel = highest unlocked level required to buy.
// costMul scales the shared upgrade cost table (gameConfig.BALANCE.upgradeCosts).
// Extra shots fired together with the main ones. at = [x offset, degrees], every = only each n-th shot, dmg = share of weapon damage.
const fire = (at, every) => ({ at, every, tex: 'b_fire', speed: 430, dmg: 0.3, sfx: 'flame', opts: { range: 330, pierce: 5, burnMul: 0.5, grow: 1.6, scale: 1.5, hit: 13, noRotate: true } });
const water = (at, every) => ({ at, every, tex: 'b_water', speed: 660, dmg: 0.35, opts: { range: 560, pierce: 3, slow: 2600, hit: 8 } });
const seeker = (at, every) => ({ at, every, tex: 'b_homing', speed: 520, dmg: 0.8, opts: { homing: true, splash: 45, range: 1400, trail: true, hit: 8 } });
const OVER = { at: [[0, 0]], every: 5, tex: 'b_laser', speed: 900, dmg: 3, opts: { pierce: 3, scale: 1.8, hit: 11 } };
// burn = fire damage per second (share of weapon damage), slow = ms the enemy stays slowed,
// cluster = shards thrown out on impact, drones = helper drones flying beside the ship.
export const WEAPONS = [
  { id: 'laser',    name: 'Basic Laser Cannon', pattern: 'single',  tex: 'b_laser',    damage: 10, fireMs: 220, speed: 780, range: 1000,
    price: { coins: 0 }, reqLevel: 1, costMul: 1, effect: 'Overcharge bolt every 5th shot', extra: [OVER], sfx: 'laser' },
  { id: 'double',   name: 'Double Laser',       pattern: 'double',  tex: 'b_laser',    damage: 8,  fireMs: 220, speed: 800, range: 1000,
    price: { coins: 600 }, reqLevel: 1, costMul: 1.3, effect: 'Bullets + FLAMETHROWER at once', extra: [fire([[0, 0]])], sfx: 'laser' },
  { id: 'triple',   name: 'Triple Laser',       pattern: 'triple',  tex: 'b_laser',    damage: 8,  fireMs: 235, speed: 800, range: 1000,
    price: { coins: 1800 }, reqLevel: 2, costMul: 1.7, effect: 'Bullets + WATER jets that slow enemies', extra: [water([[-7, -5], [7, 5]])], sfx: 'laser' },
  { id: 'plasma',   name: 'Plasma Cannon',      pattern: 'single',  tex: 'b_plasma',   damage: 32, fireMs: 320, speed: 620, range: 760, splash: 55,
    price: { coins: 4000 }, reqLevel: 2, costMul: 2.2, effect: 'Exploding plasma + side flames', extra: [fire([[-18, -14], [18, 14]], 2)], sfx: 'plasma' },
  { id: 'heavy',    name: 'Heavy Plasma Cannon',pattern: 'single',  tex: 'b_heavy',    damage: 80, fireMs: 520, speed: 520, range: 680, splash: 95,
    price: { coins: 8000, money: 100 }, reqLevel: 3, costMul: 2.8, effect: 'Giant shell bursts into 8 shards', cluster: 8, sfx: 'plasma' },
  { id: 'missile',  name: 'Missile Launcher',   pattern: 'double',  tex: 'b_missile',  damage: 48, fireMs: 470, speed: 560, range: 1000, splash: 65, trail: true, missile: true,
    price: { coins: 12000 }, reqLevel: 4, costMul: 3.4, effect: 'Rockets set enemies on fire and burst', cluster: 4, burn: 0.4, sfx: 'missile' },
  { id: 'homing',   name: 'Homing Missiles',    pattern: 'double',  tex: 'b_homing',   damage: 40, fireMs: 400, speed: 520, range: 1400, splash: 45, trail: true, homing: true, missile: true,
    price: { coins: 16000, money: 250 }, reqLevel: 5, costMul: 4, effect: 'ENGINE DETECTOR: follows the enemy', extra: [seeker([[-34, -55], [34, 55]], 3)], sfx: 'missile' },
  { id: 'beam',     name: 'Energy Beam',        pattern: 'single',  tex: 'b_beam',     damage: 15, fireMs: 70,  speed: 1300, range: 1000, pierce: 99, beam: true,
    price: { coins: 24000, money: 400 }, reqLevel: 6, costMul: 4.8, effect: 'Piercing beam + 1 attack DRONE', drones: 1, sfx: 'beam' },
  { id: 'lightning',name: 'Lightning Cannon',   pattern: 'single',  tex: 'b_lightning',damage: 60, fireMs: 260, speed: 980, range: 620, chain: 3,
    price: { coins: 32000, money: 600 }, reqLevel: 7, costMul: 5.6, effect: 'Chain lightning that stuns enemies', slow: 1600, sfx: 'zap' },
  { id: 'quantum',  name: 'Quantum Blaster',    pattern: 'fan5',    tex: 'b_quantum',  damage: 36, fireMs: 200, speed: 900, range: 1000, pierce: 2,
    price: { coins: 45000, money: 900 }, reqLevel: 8, costMul: 6.6, effect: 'Five piercing bolts + 2 attack DRONES', drones: 2, sfx: 'quantum' },
  { id: 'ultimate', name: 'Ultimate Galaxy Destroyer', pattern: 'ultimate', tex: 'b_ultimate', damage: 62, fireMs: 180, speed: 980, range: 1000, pierce: 3, splash: 50,
    price: { coins: 80000, money: 1500 }, reqLevel: 9, costMul: 8, effect: 'Lances + fire + seekers + 3 DRONES', drones: 3, extra: [seeker([[-30, -35], [30, 35]], 3), fire([[0, 0]], 2)], sfx: 'quantum' },
  // --- LEGENDARY weapons: only for pilots who fight far beyond level 10 ---
  { id: 'inferno',  name: 'Dragon Inferno',      pattern: 'triple',  tex: 'b_fire',     damage: 95,  fireMs: 150, speed: 640, range: 620, pierce: 4, burn: 0.8, legend: true,
    price: { coins: 150000, money: 3000 }, reqLevel: 10, costMul: 10, effect: 'Three rivers of FIRE that burn everything', sfx: 'plasma', extra: [fire([[-22, -20], [22, 20]])] },
  { id: 'tsunami',  name: 'Tsunami Cannon',      pattern: 'fan5',    tex: 'b_water',    damage: 110, fireMs: 170, speed: 760, range: 900, pierce: 3, slow: 3200, splash: 50, legend: true,
    price: { coins: 220000, money: 4500 }, reqLevel: 11, costMul: 12, effect: 'Five WATER blasts that freeze the enemy', sfx: 'beam', extra: [water([[-30, -24], [30, 24]])] },
  { id: 'swarm',    name: 'Swarm Carrier',       pattern: 'double',  tex: 'b_quantum',  damage: 130, fireMs: 190, speed: 900, range: 1000, pierce: 2, drones: 5, legend: true,
    price: { coins: 320000, money: 6000 }, reqLevel: 12, costMul: 14, effect: 'Twin guns + 5 attack DRONES', sfx: 'quantum', extra: [seeker([[-34, -50], [34, 50]], 2)] },
  { id: 'blackhole', name: 'Black Hole Cannon',  pattern: 'single',  tex: 'b_heavy',    damage: 620, fireMs: 480, speed: 430, range: 900, pierce: 99, splash: 150, cluster: 10, scale: 1.7, legend: true,
    price: { coins: 450000, money: 8000 }, reqLevel: 13, costMul: 16, effect: 'A giant orb that eats whole squads', sfx: 'plasma' },
  { id: 'omega',    name: 'Omega Star Fortress', pattern: 'ultimate', tex: 'b_ultimate', damage: 170, fireMs: 150, speed: 1000, range: 1000, pierce: 4, splash: 60, chain: 2, drones: 4, legend: true,
    price: { coins: 700000, money: 12000 }, reqLevel: 15, costMul: 20, effect: 'Everything at once: lances, fire, water, seekers, 4 DRONES', sfx: 'quantum', extra: [seeker([[-30, -35], [30, 35]], 2), fire([[0, 0]]), water([[-40, -30], [40, 30]], 2)] },
];

export const WEAPON_BY_ID = Object.fromEntries(WEAPONS.map((w) => [w.id, w]));
