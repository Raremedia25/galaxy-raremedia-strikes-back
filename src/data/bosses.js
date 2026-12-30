// Galaxy Commanders — one per level. Ten phases, a new one at every 10% of health lost.
// Pattern names map to systems/BossAI.js. `interval` = ms between attacks.
// A commander has PHASE_COUNT phases, one for every equal slice of his health. Each phase attacks faster,
// shoots faster bullets and moves faster than the one before. The three move lists are used for
// phases 1-3, 4-7 and 8-10; `power` (1-3) sets how big each attack is.
export const PHASE_COUNT = 10;
const phases = (p1, p2, p3) => Array.from({ length: PHASE_COUNT }, (_, i) => {
  const k = i / (PHASE_COUNT - 1), tier = i < 3 ? 0 : i < 7 ? 1 : 2;
  return { patterns: [p1, p2, p3][tier], power: tier + 1, interval: Math.round(2100 - 1000 * k), bullet: +(1 + 0.45 * k).toFixed(2), move: +(0.55 + 0.65 * k).toFixed(2) };
});

export const BOSSES = [
  { name: 'COMMANDER VORAX',    ship: 'Dreadnought Talon',  hp: 2600, color: '#c8343a', accent: '#ffc233', core: '#ff7a3c', variant: 0,
    phases: phases(['aimed', 'spread'], ['aimed', 'spread', 'radial', 'minions'], ['spread', 'radial', 'spiral', 'charge']) },
  { name: 'WARLORD NYXARA',     ship: 'Nebula Reaver',      hp: 3000, color: '#8a3cd8', accent: '#5dff9b', core: '#ff4fd8', variant: 1,
    phases: phases(['aimed', 'radial'], ['spiral', 'spread', 'rain', 'minions'], ['spiral', 'wall', 'radial', 'charge']) },
  { name: 'ADMIRAL KRELL',      ship: 'Void Leviathan',     hp: 3400, color: '#5a6a86', accent: '#ff4d5e', core: '#ff4d5e', variant: 2,
    phases: phases(['spread', 'bombs'], ['wall', 'aimed', 'cross', 'minions'], ['wall', 'spiral', 'bombs', 'charge', 'rain']) },
  { name: 'HIVE QUEEN ZETHRA',  ship: 'Emerald Broodship',  hp: 3800, color: '#2a9c54', accent: '#ff4fd8', core: '#b6ff3c', variant: 0,
    phases: phases(['minions', 'aimed', 'radial'], ['minions', 'spiral', 'cross', 'rain'], ['minions', 'spiral', 'wall', 'radial', 'charge']) },
  { name: 'GENERAL IGNAR',      ship: 'Inferno Bastion',    hp: 4200, color: '#d8641e', accent: '#3fe0ff', core: '#ffe27a', variant: 1,
    phases: phases(['bombs', 'spread', 'aimed'], ['rain', 'cross', 'spiral', 'bombs'], ['rain', 'wall', 'spiral', 'charge', 'radial']) },
  { name: 'HIGH MARSHAL OREL',  ship: 'Command Citadel',    hp: 4600, color: '#2a7ab8', accent: '#ffc233', core: '#e8f6ff', variant: 2,
    phases: phases(['cross', 'spread', 'radial'], ['wall', 'spiral', 'cross', 'minions'], ['wall', 'spiral', 'radial', 'charge', 'bombs']) },
  { name: 'OVERSEER XANTHE',    ship: 'Cosmic Harvester',   hp: 5000, color: '#d85a9c', accent: '#3fe0ff', core: '#ffc233', variant: 0,
    phases: phases(['spiral', 'aimed', 'bombs'], ['spiral', 'rain', 'cross', 'minions'], ['spiral', 'wall', 'rain', 'charge', 'radial']) },
  { name: 'ARCHON THALOS',      ship: 'Frontier Colossus',  hp: 5400, color: '#2aa894', accent: '#ff4d5e', core: '#b0fff0', variant: 1,
    phases: phases(['radial', 'cross', 'spread'], ['wall', 'spiral', 'bombs', 'minions'], ['wall', 'spiral', 'rain', 'charge', 'cross']) },
  { name: 'SHADOW EMPEROR MORD',ship: 'Eclipse Throne',     hp: 5900, color: '#5a2a9c', accent: '#ff2a4d', core: '#c89cff', variant: 2,
    phases: phases(['spiral', 'cross', 'bombs'], ['wall', 'spiral', 'rain', 'minions', 'radial'], ['wall', 'spiral', 'rain', 'charge', 'cross', 'radial']) },
  { name: 'SUPREME TYRANT AZRAK', ship: 'Galaxy Devourer',  hp: 6600, color: '#b81e1e', accent: '#ffe27a', core: '#ffffff', variant: 0,
    phases: phases(['spiral', 'cross', 'spread', 'bombs'], ['wall', 'spiral', 'rain', 'minions', 'radial'], ['wall', 'spiral', 'rain', 'charge', 'cross', 'radial', 'bombs']) },
];

export const BOSS_STATS = { contact: 40, bulletDamage: 12, bulletSpeed: 250 };

export function getBoss(level) {
  const b = BOSSES[(level - 1) % BOSSES.length];
  const sector = Math.floor((level - 1) / BOSSES.length);
  return { ...b, id: ((level - 1) % BOSSES.length) + 1, name: sector ? `${b.name} MK-${sector + 1}` : b.name };
}

// Every commander fights with at least ten different moves: the three newer moves are added to
// each of them, and any classic move a commander was missing joins his later phases.
const ALL_MOVES = ['aimed', 'spread', 'radial', 'spiral', 'rain', 'wall', 'bombs', 'cross', 'minions', 'charge', 'waves', 'seekers', 'fireballs'];
for (const boss of BOSSES) {
  const p1 = boss.phases[0].patterns, p2 = boss.phases[3].patterns, p3 = boss.phases[7].patterns;
  p1.push('waves'); p2.push('fireballs', 'seekers'); p3.push('seekers', 'fireballs', 'waves');
  const used = new Set([...p1, ...p2, ...p3]);
  ALL_MOVES.filter((m) => !used.has(m)).forEach((m, i) => (m === 'charge' || i % 2 ? p3 : p2).push(m));
}
