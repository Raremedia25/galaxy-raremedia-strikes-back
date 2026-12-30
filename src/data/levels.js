// Level catalogue. Each level = 5 episodes (4 wave episodes + boss).
// Add a row to LEVELS to add a level; past the end the game loops the themes
// as "SECTOR n" with ever-growing difficulty, so levels are unlimited.
export const LEVELS = [
  { name: 'FIRST GALAXY',     top: '#030a26', bottom: '#0c2256', nebula: ['#1e6bff', '#7a3cff', '#19c8ff'], planet: ['#58b8ff', '#123a86'], enemy: '#ff5a4d', accent: '#ffc233' },
  { name: 'NEBULA GALAXY',    top: '#14052b', bottom: '#3a0d5c', nebula: ['#ff4fd8', '#8a3cff', '#3f6bff'], planet: ['#ff8ad9', '#6a1a7a'], enemy: '#b55cff', accent: '#5dff9b' },
  { name: 'DARK SPACE GALAXY',top: '#020308', bottom: '#0a1420', nebula: ['#16324a', '#22224a', '#0f4a48'], planet: ['#6f7f96', '#1a2230'], enemy: '#7d8aa3', accent: '#ff4d5e' },
  { name: 'ALIEN EMPIRE',     top: '#02140c', bottom: '#0b3a22', nebula: ['#2bff8a', '#0fa36a', '#b6ff3c'], planet: ['#9dff6a', '#1c6a2c'], enemy: '#4dff7a', accent: '#ff4fd8' },
  { name: 'DEEP SPACE WAR',   top: '#1a0505', bottom: '#4a1408', nebula: ['#ff5a1e', '#ff2a4d', '#ffb31e'], planet: ['#ffa64d', '#7a2410'], enemy: '#ff8a1e', accent: '#3fe0ff' },
  { name: 'GALACTIC COMMAND', top: '#04121c', bottom: '#0d3550', nebula: ['#3fe0ff', '#1e8aff', '#e8f6ff'], planet: ['#d8f2ff', '#2a6f9c'], enemy: '#3fb8ff', accent: '#ffc233' },
  { name: 'COSMIC INVASION',  top: '#150a24', bottom: '#402060', nebula: ['#ff7ae0', '#ffc233', '#7a5cff'], planet: ['#ffd27a', '#8a4a1a'], enemy: '#ff7ab8', accent: '#3fe0ff' },
  { name: 'FINAL FRONTIER',   top: '#020a14', bottom: '#123048', nebula: ['#5dffe0', '#3f8aff', '#b0fff0'], planet: ['#8affea', '#0f5a66'], enemy: '#5dffd0', accent: '#ff4d5e' },
  { name: 'SHADOW EMPIRE',    top: '#070210', bottom: '#1c0a30', nebula: ['#5a1e9c', '#9c1e5a', '#2a1e6a'], planet: ['#9a6ad8', '#22103c'], enemy: '#8a4dff', accent: '#ff2a4d' },
  { name: 'GALAXY FINAL WAR', top: '#1c0303', bottom: '#3c0a18', nebula: ['#ff2a2a', '#ffc233', '#ff4fd8'], planet: ['#ff6a5a', '#5a0a14'], enemy: '#ff3a3a', accent: '#ffe27a' },
  // --- levels 11-20 ---
  { name: 'CRYSTAL NEBULA',      top: '#061226', bottom: '#1a3a6a', nebula: ['#7ae0ff', '#c89cff', '#ffffff'], planet: ['#c8f0ff', '#3a5aa8'], enemy: '#7ad0ff', accent: '#ff7ae0' },
  { name: 'IRON ASTEROID BELT',  top: '#0c0a08', bottom: '#2c241c', nebula: ['#6a5a4a', '#a8843c', '#3c3430'], planet: ['#b89a78', '#3c2c20'], enemy: '#c8a070', accent: '#3fe0ff' },
  { name: 'SOLAR STORM',         top: '#1e0c02', bottom: '#5a2a04', nebula: ['#ffb31e', '#ff6a1e', '#ffe27a'], planet: ['#ffe27a', '#b84a0a'], enemy: '#ffc233', accent: '#ff4d5e' },
  { name: 'FROZEN VOID',         top: '#020c14', bottom: '#0c3040', nebula: ['#a8f0ff', '#3fa8ff', '#e8ffff'], planet: ['#e8ffff', '#2a7a9c'], enemy: '#a8e8ff', accent: '#ffc233' },
  { name: 'TOXIC CLOUD WORLDS',  top: '#081404', bottom: '#243c0a', nebula: ['#b6ff3c', '#5aa81e', '#ffe27a'], planet: ['#d8ff7a', '#3c6a14'], enemy: '#b6ff3c', accent: '#b55cff' },
  { name: 'GOLDEN EMPIRE',       top: '#140e02', bottom: '#4a3608', nebula: ['#ffd866', '#ffb300', '#fff2a0'], planet: ['#fff2a0', '#8a6410'], enemy: '#ffd040', accent: '#3fe0ff' },
  { name: 'BLOOD MOON SECTOR',   top: '#100204', bottom: '#40060e', nebula: ['#c81e2a', '#7a0a1e', '#ff6a5a'], planet: ['#ff5a5a', '#4a0810'], enemy: '#ff4d5e', accent: '#ffe27a' },
  { name: 'QUANTUM RIFT',        top: '#0a0420', bottom: '#2a0c5a', nebula: ['#ff4fd8', '#3fe0ff', '#7a5cff'], planet: ['#ff9cf0', '#3a1a8a'], enemy: '#ff4fd8', accent: '#5dff9b' },
  { name: 'TITAN GRAVEYARD',     top: '#050608', bottom: '#1a1e26', nebula: ['#4a5468', '#2a3040', '#7a869c'], planet: ['#8a96ac', '#20242e'], enemy: '#9aa6bc', accent: '#ff8a1e' },
  { name: 'EDGE OF THE UNIVERSE', top: '#000000', bottom: '#14062a', nebula: ['#ffffff', '#a070ff', '#3fe0ff'], planet: ['#ffffff', '#5a3ca8'], enemy: '#e8e0ff', accent: '#ffc233' },
];

export const NAMED_LEVELS = LEVELS.length;

export function getLevel(n) {
  const idx = (n - 1) % LEVELS.length;
  const base = LEVELS[idx];
  const sector = Math.floor((n - 1) / LEVELS.length);
  return {
    ...base,
    number: n,
    themeId: idx + 1,
    name: sector === 0 ? base.name : `${base.name} · SECTOR ${sector + 1}`,
  };
}

// Wave = [enemyType, count, formation, options]
const TEMPLATES = {
  1: [
    ['scout', 4, 'line'], ['scout', 5, 'v'], ['scout', 6, 'column'],
    ['scout', 6, 'sides', { path: 'diag' }], ['scout', 7, 'arc'],
  ],
  2: [
    ['scout', 7, 'v', { speedMul: 1.3 }], ['scout', 8, 'sides', { path: 'diag', speedMul: 1.3 }],
    ['scout', 8, 'column2', { speedMul: 1.2 }], ['fighter', 2, 'line'],
    ['scout', 9, 'arc', { speedMul: 1.4 }], ['scout', 8, 'pincer', { path: 'diag', speedMul: 1.35 }],
  ],
  3: [
    ['fighter', 3, 'line'], ['scout', 6, 'v', { shoots: true }], ['destroyer', 1, 'line'],
    ['fighter', 4, 'v'], ['destroyer', 2, 'line'], ['scout', 8, 'pincer', { path: 'diag', shoots: true }],
    ['fighter', 3, 'line'],
  ],
  4: [
    ['bomber', 2, 'line'], ['elite', 1, 'line'], ['fighter', 4, 'v'],
    ['bomber', 3, 'line'], ['scout', 9, 'column2', { speedMul: 1.3, shoots: true }],
    ['elite', 2, 'line'], ['destroyer', 2, 'line'], ['miniboss', 1, 'line'],
  ],
};

// New enemy designs that join the invasion on later levels.
const EXTRAS = [
  { from: 2, wave: ['kamikaze', 4, 'line'] },
  { from: 3, wave: ['sniper', 2, 'line'] },
  { from: 4, wave: ['spinner', 2, 'line'] },
  { from: 6, wave: ['elite', 2, 'line'] },
  { from: 8, wave: ['miniboss', 1, 'line'] },
];

/** Builds the wave list for an episode (1-4). Episode 5 is the boss. */
export function buildEpisode(level, episode) {
  const waves = TEMPLATES[episode].map(([type, count, formation, opts]) => ({
    type, formation, opts: opts || {},
    count: type === 'miniboss' ? 1 : count + Math.min(4, Math.floor((level - 1) / 2)),
  }));
  if (level > 1) {
    const extras = EXTRAS.filter((e) => level >= e.from);
    extras.forEach((e, i) => {
      // spread the extra waves through episodes 2-4, deterministic per level
      const ep = 2 + ((i + level) % 3);
      if (ep !== episode) return;
      const [type, count, formation] = e.wave;
      const pos = Math.min(waves.length - 1, 1 + ((i * 2 + level) % Math.max(1, waves.length - 1)));
      waves.splice(pos, 0, { type, formation, opts: {}, count: type === 'miniboss' ? 1 : count + Math.floor(level / 4) });
    });
  }
  return waves;
}
