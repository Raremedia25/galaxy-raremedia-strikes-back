// Central game settings. Every balancing value lives here or in src/data/*.
export const GAME = {
  WIDTH: 540,
  HEIGHT: 960,
  TITLE: 'GALAXY RAREMEDIA STRIKES BACK',
  SAVE_KEY: 'galaxyAirAttackFighter.save',
  SAVE_VERSION: 2,
  EPISODES_PER_LEVEL: 5,
  // shown as a watermark in the background of every screen and on the main menu
  // Early unlock of a weapon that is above the player's level, paid by MTN MoMo Pay (prices in RWF).
  MOMO: {
    code: '488852', name: 'ISAIE', whatsapp: '250781425110',
    prices: { double: 1000, triple: 1000, plasma: 1000, heavy: 1000, missile: 1000, homing: 1000, beam: 1000, lightning: 1000, quantum: 1000, ultimate: 1000, inferno: 5000, tsunami: 5000, swarm: 5000, blackhole: 5000, omega: 5000 },
  },
  // Free gifts for coming back. daily = one entry per streak day (day 7 is the big one, then it starts again).
  GIFTS: {
    daily: [{ coins: 300 }, { coins: 400 }, { coins: 500 }, { coins: 650 }, { coins: 800 }, { coins: 1000 }, { coins: 1500, money: 20 }],
    weekly: { coins: 3000, money: 40 },
    monthly: { coins: 12000, money: 150 },
    purchase: { coins: 500, money: 25 },            // thank-you gift each time a weapon or ship is bought
    upgrade: { money: 5 },                          // gift for every weapon upgrade
    upgradeMilestone: { 4: { coins: 500, money: 20 }, 7: { coins: 1500, money: 50 }, 10: { coins: 5000, money: 120 } },   // bigger gift when the weapon gets a new model
    // gift boxes that fall during play (coins + money). until: '' = no end date; or a day like '2027-12-31'
    festive: { name: 'RAREMEDIA', line: 'CHRISTMAS AND NEW YEAR GIFT', coins: 1500, coinsPerLevel: 250, money: 30, moneyPerLevel: 5, firstMs: 9000, everyMs: 24000, until: '' },
    level: { coins: 1000, money: 25 },              // first time a level is finished: this x the level number
  },
  CONTACT: { phone: '0781425110', email: 'isaieuwiragiye7@gmail.com' },
};

export const PALETTE = {
  cyan: 0x3fe0ff, magenta: 0xff4fd8, amber: 0xffc233,
  green: 0x5dff9b, red: 0xff4d5e, white: 0xffffff,
};

export const BALANCE = {
  player: {
    baseSpeed: 340,            // px / second, multiplied by ship speed stat
    hitInvulnMs: 900,          // blink time after taking a hit
    contactDamage: 22,         // ramming an enemy
    shieldDrainPerSec: 16,     // energy used while the shield is up
    shieldHitCostMul: 0.6,     // energy lost per point of absorbed damage
    shieldRechargePerSec: 7,
    shieldRechargeDelayMs: 1800,
    startMissiles: 3,
    baseMissileCap: 4,
    baseMissileDamage: 70,
    specialCooldownMs: 800,
    powerUpMs: 10000,
    invincibleMs: 6000,
    magnetRadius: 120,
  },
  rewards: {
    episodeComplete: 100,
    levelComplete: 500,
    levelMoney: 60,
    bossCoins: 1000,
    bossMoney: 300,
    levelScale: 0.25,          // +25% rewards per level above 1
    // big pay from this level on: every episode and the commander pay these, growing each level
    // so that the last named level pays more than bigLastLevelTotal for its 4 episodes + commander
    bigFromLevel: 3, bigEpisode: 1000, bigBoss: 2000, bigLastLevelTotal: 105000,
  },
  backup: {                    // enemies call reinforcements when their wave is nearly destroyed
    atRemaining: 0.4,          // call when this share of the wave is left
    baseCount: 2,              // ships in a backup squad on level 1 episode 1 (grows with level and episode)
    maxCount: 8,
  },
  bossShield: {                // the commander's energy shield: must be broken before his hull takes damage
    share: 0.4,                // level 1: shield strength as a share of his full health
    sharePerLevel: 0.1,        // every higher commander's shield is this much bigger again
    rechargeMs: 10000,         // level 1: time the shield stays down before it comes back
    rechargeLessPerLevel: 450, // higher commanders get their shield back sooner
    minRechargeMs: 6000,
  },
  continue: {                  // pay coins after being destroyed to carry on from the same spot
    base: 300,                 // level 1 price
    perLevel: 200,             // added for every level above 1
    growth: 2,                 // each further continue in the same mission costs this many times more
  },
  enemyToughness: 1.45,        // all enemies take this many times more hits (boss: bossToughness)
  bossToughness: 1.35,
  difficulty: {                // growth per level above 1
    health: 0.46,
    speed: 0.05,
    fireRate: 0.07,
    bulletSpeed: 0.055,
    damage: 0.15,
    bossHealth: 0.75,
    maxSpeedMul: 1.5,
    maxFireMul: 1.7,
    maxBulletMul: 1.6,
  },
  episodeDifficulty: {         // growth per episode above 1, inside a level
    health: 0.14,
    speed: 0.04,
    fireRate: 0.07,
    bulletSpeed: 0.045,
    damage: 0.05,
    wavePace: 0.07,
  },
  drops: {
    chance: 0.2,               // chance an ordinary kill drops something
    eliteChance: 0.75,
    table: [                   // weight based
      ['coin', 46], ['health', 13], ['shield', 12], ['power', 10],
      ['missile', 10], ['money', 5], ['invuln', 4], ['bullets', 10],
    ],
    // in-run power: "bullets" pickups add one extra gun each (kept until the ship is lost)
    maxBulletLevel: 6,
    extraBulletDamage: 0.7,     // each extra bullet does 70% of a main shot
    // weapon crates fall from the top as the battle goes on; each one moves you up one weapon
    weaponCrateFirstMs: 22000,
    weaponCrateEveryMs: 36000,
    coinValue: 15,
    moneyValue: 5,
    healthValue: 25,
    shieldValue: 40,
    missileValue: 2,
  },
  waves: {
    firstDelayMs: 2200,
    gapMs: 1100,               // pause after a wave is cleared
    timeoutMs: 11000,          // next wave arrives even if the last one is alive
    episodeGapMs: 2600,
  },
  // price of upgrade level N -> N+1 (index = current level). Multiplied per item.
  upgradeCosts: [100, 250, 500, 900, 1400, 2000, 2800, 3800, 5000, 6500],
  maxUpgradeLevel: 10,
  weaponLevelDamage: 0.5,      // +50% of base damage per weapon level (10 → 15 → 20 …)
};

/** Enemy strength for a level and episode. Every episode is harder than the one before,
 *  and episode 1 of a level is harder than episode 1 of the level before it. */
export function difficultyFor(level, episode = 1) {
  const d = BALANCE.difficulty, e = BALANCE.episodeDifficulty, n = Math.max(0, level - 1), k = Math.max(0, episode - 1);
  const out = {
    hp: BALANCE.enemyToughness * (1 + d.health * n) * (1 + e.health * k),
    speed: Math.min(d.maxSpeedMul, 1 + d.speed * n) * (1 + e.speed * k),
    fire: Math.min(d.maxFireMul, 1 + d.fireRate * n) * (1 + e.fireRate * k),
    bullet: Math.min(d.maxBulletMul, 1 + d.bulletSpeed * n) * (1 + e.bulletSpeed * k),
    damage: (1 + d.damage * n) * (1 + e.damage * k),
    bossHp: BALANCE.bossToughness * (1 + d.bossHealth * n),
    wavePace: Math.max(0.55, (1 - e.wavePace * k) * (1 - 0.03 * n)),   // shorter waits between waves
  };
  out.threat = (out.hp / BALANCE.enemyToughness + out.speed + out.fire + out.bullet + out.damage) / 5;   // one number for the HUD
  return out;
}

/** Multiplier for the big episode / commander pay (0 below bigFromLevel). `last` = number of named levels. */
export const bigRewardScale = (level, last) => {
  const R = BALANCE.rewards, from = R.bigFromLevel;
  if (level < from) return 0;
  const top = R.bigLastLevelTotal / (R.bigEpisode * 4 + R.bigBoss), span = Math.max(1, last - from);
  return Math.pow(top, Math.min(level, last) - from) ** (1 / span) * (1 + 0.05 * Math.max(0, level - last));
};
export const round50 = (v) => Math.ceil(v / 50) * 50;
export const festiveOn = () => !GAME.GIFTS.festive.until || Date.now() < Date.parse(GAME.GIFTS.festive.until + 'T23:59:59');
export const rewardScale = (level) => 1 + BALANCE.rewards.levelScale * Math.max(0, level - 1);
