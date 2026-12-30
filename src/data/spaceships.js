// Player fighters. health = hit points, speed/damage = multipliers, shield = energy capacity.
// unlock: coins / money price plus optional requirement
//   reqLevel  -> that level must be unlocked (reached)
//   reqBoss   -> that many galaxy commanders defeated in total
// ability ids are applied in systems/UpgradeSystem.js (computeStats).
export const SHIPS = [
  { id: 'falcon',  name: 'Falcon Fighter',  health: 100, speed: 1.0,  damage: 1.0,  shield: 100,
    ability: { id: 'recovery', name: 'Rapid Recovery', desc: 'Shield recharges 30% faster' },
    unlock: {}, art: { hull: '#dfe9f5', accent: '#3fe0ff', body: 0.3, span: 0.86, sweep: 0.3, wingY: 0.42, chord: 0.3, engines: 1 } },
  { id: 'thunder', name: 'Thunder Fighter', health: 110, speed: 1.1,  damage: 1.1,  shield: 100,
    ability: { id: 'overdrive', name: 'Overdrive', desc: '+15% fire rate' },
    unlock: { coins: 1500 }, art: { hull: '#ffe27a', accent: '#ff8a1e', body: 0.3, span: 0.95, sweep: 0.42, wingY: 0.36, chord: 0.26, engines: 2, cannons: true } },
  { id: 'shadow',  name: 'Shadow Fighter',  health: 95,  speed: 1.28, damage: 1.15, shield: 90,
    ability: { id: 'phase', name: 'Phase Dodge', desc: '15% chance to evade a hit' },
    unlock: { coins: 4000, reqLevel: 2 }, art: { hull: '#5a6078', accent: '#b55cff', body: 0.26, span: 1.0, sweep: 0.55, wingY: 0.3, chord: 0.42, engines: 1, fins: true } },
  { id: 'plasma',  name: 'Plasma Fighter',  health: 120, speed: 1.1,  damage: 1.3,  shield: 120,
    ability: { id: 'crit', name: 'Plasma Core', desc: '+15% critical hit chance' },
    unlock: { money: 150 }, art: { hull: '#9dffd0', accent: '#5dff9b', body: 0.36, span: 0.9, sweep: 0.2, wingY: 0.38, chord: 0.36, engines: 2, cannons: true } },
  { id: 'titan',   name: 'Titan Destroyer', health: 200, speed: 0.85, damage: 1.4,  shield: 160,
    ability: { id: 'fortress', name: 'Fortress Hull', desc: 'Takes 25% less damage' },
    unlock: { coins: 9000, reqBoss: 3 }, art: { hull: '#b8c0cc', accent: '#ff4d5e', body: 0.5, span: 1.0, sweep: 0.12, wingY: 0.3, chord: 0.5, engines: 3, cannons: true, armor: true } },
  { id: 'quantum', name: 'Quantum Fighter', health: 140, speed: 1.3,  damage: 1.55, shield: 150,
    ability: { id: 'warp', name: 'Time Warp', desc: 'Enemy shots fly 20% slower' },
    unlock: { money: 500, reqLevel: 5 }, art: { hull: '#c8b8ff', accent: '#ff4fd8', body: 0.28, span: 0.98, sweep: -0.14, wingY: 0.5, chord: 0.3, engines: 2, fins: true, cannons: true } },
  { id: 'phoenix', name: 'Phoenix Fighter', health: 160, speed: 1.22, damage: 1.75, shield: 170,
    ability: { id: 'rebirth', name: 'Rebirth', desc: 'Revives once per run with half health' },
    unlock: { money: 900, reqBoss: 6 }, art: { hull: '#ffb38a', accent: '#ff3a1e', body: 0.32, span: 1.0, sweep: 0.5, wingY: 0.26, chord: 0.36, engines: 2, fins: true, elite: true } },
  { id: 'galaxy',  name: 'Galaxy Ultimate Fighter', health: 220, speed: 1.35, damage: 2.1, shield: 220,
    ability: { id: 'nova', name: 'Nova Salvo', desc: 'Special fires twice as many missiles' },
    unlock: { coins: 40000, money: 2000, reqLevel: 9 }, art: { hull: '#fff4c8', accent: '#ffc233', body: 0.38, span: 1.0, sweep: 0.36, wingY: 0.28, chord: 0.44, engines: 3, cannons: true, fins: true, elite: true, armor: true } },
];

export const SHIP_BY_ID = Object.fromEntries(SHIPS.map((s) => [s.id, s]));
