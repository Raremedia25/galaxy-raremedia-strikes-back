// Missions, daily challenges and achievements.
// `stat` is a counter in save.stats (lifetime) — see systems/MissionManager.js for the list.
export const MISSIONS = [
  { id: 'kill50',    desc: 'Destroy 50 enemy spaceships',  stat: 'kills', target: 50,  reward: { coins: 300 } },
  { id: 'kill100',   desc: 'Destroy 100 enemy spaceships', stat: 'kills', target: 100, reward: { coins: 600 } },
  { id: 'kill500',   desc: 'Destroy 500 enemy spaceships', stat: 'kills', target: 500, reward: { coins: 2500, money: 60 } },
  { id: 'ep3',       desc: 'Complete three episodes',      stat: 'episodes', target: 3, reward: { coins: 400 } },
  { id: 'ep20',      desc: 'Complete twenty episodes',     stat: 'episodes', target: 20, reward: { coins: 3000, money: 80 } },
  { id: 'mini1',     desc: 'Defeat one mini boss',         stat: 'miniBosses', target: 1, reward: { coins: 500, money: 20 } },
  { id: 'boss1',     desc: 'Defeat a galaxy commander',    stat: 'bosses', target: 1, reward: { coins: 1000, money: 100 } },
  { id: 'boss5',     desc: 'Defeat five galaxy commanders',stat: 'bosses', target: 5, reward: { coins: 6000, money: 400 } },
  { id: 'coins500',  desc: 'Collect 500 coins',            stat: 'coinsEarned', target: 500, reward: { coins: 250 } },
  { id: 'coins10k',  desc: 'Collect 10,000 coins',         stat: 'coinsEarned', target: 10000, reward: { money: 150 } },
  { id: 'flawless',  desc: 'Complete a level without losing all health', stat: 'flawlessLevels', target: 1, reward: { coins: 800, money: 50 } },
  { id: 'pickups40', desc: 'Collect 40 bonus objects',     stat: 'pickups', target: 40, reward: { coins: 500 } },
];

// Three of these are picked each day (seeded by the date). Progress resets daily.
export const DAILY_POOL = [
  { id: 'd_kill40',  desc: 'Destroy 40 enemies today',     stat: 'kills', target: 40, reward: { coins: 300, money: 10 } },
  { id: 'd_kill120', desc: 'Destroy 120 enemies today',    stat: 'kills', target: 120, reward: { coins: 700, money: 25 } },
  { id: 'd_ep2',     desc: 'Complete 2 episodes today',    stat: 'episodes', target: 2, reward: { coins: 350, money: 10 } },
  { id: 'd_ep5',     desc: 'Complete 5 episodes today',    stat: 'episodes', target: 5, reward: { coins: 800, money: 30 } },
  { id: 'd_coins',   desc: 'Collect 800 coins today',      stat: 'coinsEarned', target: 800, reward: { coins: 400, money: 15 } },
  { id: 'd_boss',    desc: 'Defeat a galaxy commander today', stat: 'bosses', target: 1, reward: { coins: 900, money: 60 } },
  { id: 'd_pick',    desc: 'Collect 12 bonus objects today', stat: 'pickups', target: 12, reward: { coins: 300, money: 10 } },
  { id: 'd_special', desc: 'Fire 6 missile salvos today',  stat: 'specials', target: 6, reward: { coins: 300, money: 10 } },
];
export const DAILY_COUNT = 3;

// Achievements unlock automatically and pay their reward once.
// `check(save)` returns [current, target].
export const ACHIEVEMENTS = [
  { id: 'firstKill',  icon: '🎯', name: 'First Enemy Destroyed', desc: 'Destroy your first enemy', reward: { coins: 50 },
    check: (s) => [s.stats.kills, 1] },
  { id: 'coins100',   icon: '🪙', name: 'First 100 Coins', desc: 'Earn 100 coins in total', reward: { coins: 100 },
    check: (s) => [s.stats.coinsEarned, 100] },
  { id: 'firstBoss',  icon: '👑', name: 'First Boss Defeated', desc: 'Defeat a galaxy commander', reward: { coins: 500, money: 50 },
    check: (s) => [s.stats.bosses, 1] },
  { id: 'weaponMaster', icon: '⚔️', name: 'Weapon Master', desc: 'Upgrade any weapon to level 10', reward: { coins: 2000, money: 200 },
    check: (s) => [Math.max(...Object.values(s.weapons.owned)), 10] },
  { id: 'explorer',   icon: '🌌', name: 'Galaxy Explorer', desc: 'Unlock 5 galaxies', reward: { coins: 3000, money: 200 },
    check: (s) => [s.unlockedLevel, 5] },
  { id: 'elite',      icon: '🎖️', name: 'Elite Fighter', desc: 'Destroy 25 elite enemies', reward: { coins: 1500, money: 80 },
    check: (s) => [s.stats.eliteKills, 25] },
  { id: 'ultimate',   icon: '🏆', name: 'Ultimate Commander', desc: 'Defeat all 10 galaxy commanders', reward: { coins: 20000, money: 2000 },
    check: (s) => [Object.keys(s.bossesDefeated).length, 10] },
  { id: 'kills1000',  icon: '💥', name: '1,000 Enemies Destroyed', desc: 'Destroy 1,000 enemies', reward: { coins: 5000, money: 300 },
    check: (s) => [s.stats.kills, 1000] },
  { id: 'collector',  icon: '🚀', name: 'Fleet Collector', desc: 'Own 4 spaceships', reward: { coins: 2500, money: 150 },
    check: (s) => [s.ships.owned.length, 4] },
  { id: 'arsenal',    icon: '🔫', name: 'Full Arsenal', desc: 'Own 6 weapons', reward: { coins: 4000, money: 250 },
    check: (s) => [Object.keys(s.weapons.owned).length, 6] },
];
