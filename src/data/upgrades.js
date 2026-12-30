// Global upgrades. Every upgrade has 10 levels; cost = BALANCE.upgradeCosts[level] * costMul.
// `per` = effect gained per level; `fmt` renders the value for a given level.
const pct = (v) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`;

// Weapon shop upgrades (apply to every weapon). Per-weapon damage is upgraded on the weapon itself.
export const SHOP_UPGRADES = [
  { id: 'fireRate',   name: 'Fire Rate',         icon: '⚡', currency: 'coins', costMul: 1.2, per: 0.045, fmt: (l) => pct(l * 0.045), desc: 'Shorter delay between shots' },
  { id: 'projSpeed',  name: 'Projectile Speed',  icon: '➤', currency: 'coins', costMul: 0.8, per: 0.05,  fmt: (l) => pct(l * 0.05),  desc: 'Shots travel faster' },
  { id: 'multishot',  name: 'Number of Bullets', icon: '⋮', currency: 'coins', costMul: 1.8, per: 0.1,   fmt: (l) => `${l * 10}% bonus pair`, desc: 'Chance each shot adds two side bullets' },
  { id: 'missileDmg', name: 'Missile Damage',    icon: '✹', currency: 'coins', costMul: 1.1, per: 0.25,  fmt: (l) => pct(l * 0.25),  desc: 'Special missile salvo hits harder' },
  { id: 'missileCap', name: 'Missile Capacity',  icon: '▲', currency: 'coins', costMul: 1.0, per: 1,     fmt: (l) => `+${l} missiles`, desc: 'Carry more special missiles' },
  { id: 'beam',       name: 'Energy Beam Strength', icon: '║', currency: 'money', costMul: 0.06, per: 0.12, fmt: (l) => pct(l * 0.12), desc: 'Beam, lightning and quantum damage' },
  { id: 'crit',       name: 'Critical Damage',   icon: '✦', currency: 'money', costMul: 0.05, per: 0.03, fmt: (l) => `${5 + l * 3}% crit · x${(2 + l * 0.15).toFixed(2)}`, desc: 'Critical chance and multiplier' },
];

// Spaceship upgrades (apply to every fighter).
export const SHIP_UPGRADES = [
  { id: 'health',  name: 'Maximum Health',  icon: '✚', currency: 'coins', costMul: 1.0,  per: 0.1,  fmt: (l) => pct(l * 0.1),  desc: 'More hull points' },
  { id: 'speed',   name: 'Movement Speed',  icon: '»', currency: 'coins', costMul: 0.8,  per: 0.04, fmt: (l) => pct(l * 0.04), desc: 'Faster manoeuvring' },
  { id: 'armor',   name: 'Armor',           icon: '⛨', currency: 'money', costMul: 0.06, per: 0.04, fmt: (l) => `-${l * 4}% damage`, desc: 'Reduces all damage taken' },
  { id: 'shield',  name: 'Shield Capacity', icon: '◎', currency: 'coins', costMul: 1.0,  per: 0.12, fmt: (l) => pct(l * 0.12), desc: 'More shield energy' },
  { id: 'recharge',name: 'Shield Recharge', icon: '↻', currency: 'coins', costMul: 0.9,  per: 0.15, fmt: (l) => pct(l * 0.15), desc: 'Shield refills faster' },
  { id: 'damage',  name: 'Weapon Damage',   icon: '✸', currency: 'coins', costMul: 1.6,  per: 0.06, fmt: (l) => pct(l * 0.06), desc: 'All weapons hit harder' },
  { id: 'ability', name: 'Special Ability Power', icon: '★', currency: 'money', costMul: 0.07, per: 0.08, fmt: (l) => pct(l * 0.08), desc: 'Strengthens each ship ability' },
];

export const UPGRADE_BY_ID = Object.fromEntries([...SHOP_UPGRADES, ...SHIP_UPGRADES].map((u) => [u.id, u]));
