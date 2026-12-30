// Episode flow for one level: wave spawning (formations), episode rewards,
// handing over to the boss on episode 5, and saving level progress.
import { GAME, BALANCE, difficultyFor } from '../gameConfig.js';
import { buildEpisode } from '../data/levels.js';
import { Save } from './SaveManager.js';
import { Currency } from './CurrencySystem.js';
import { Missions } from './MissionManager.js';
import { Audio } from './AudioManager.js';

const W = GAME.WIDTH;
const EP_TITLES = { 1: 'FIRST CONTACT', 2: 'SWARM INCOMING', 3: 'HEAVY FIRE', 4: 'ELITE SQUADRON', 5: 'COMMANDER BATTLE' };
const HOVERERS = ['fighter', 'elite', 'sniper', 'bomber'];

export class LevelManager {
  constructor(scene, levelNum, startEpisode) {
    this.scene = scene;
    this.levelNum = levelNum;
    this.episode = Math.max(1, Math.min(GAME.EPISODES_PER_LEVEL, startEpisode));
    this.state = 'idle';
    this.pending = 0;
  }

  begin() { this.startEpisode(this.episode); }

  startEpisode(ep) {
    const s = this.scene;
    this.episode = ep;
    s.diff = difficultyFor(this.levelNum, ep);          // each episode is harder than the last
    const threat = `THREAT x${s.diff.threat.toFixed(2)}`;
    s.hud.setStage(s.level, ep, s.diff.threat);
    Audio.sfx('episodeStart');
    if (ep < GAME.EPISODES_PER_LEVEL) Audio.playMusic(['game', 'ep2', 'ep3', 'ep4'][(ep - 1) % 4], s.musicKey || 0);   // each episode has its own beat
    if (ep >= GAME.EPISODES_PER_LEVEL) {
      this.state = 'boss';
      s.fx.banner(`EPISODE ${ep}`, `${EP_TITLES[5]} · ${threat}`, 0xff4d5e);
      s.time.delayedCall(2300, () => s.startBoss());
      return;
    }
    this.waves = buildEpisode(this.levelNum, ep);
    this.waveIdx = 0;
    this.backupsLeft = 1 + Math.floor((ep - 1) / 2) + Math.floor((this.levelNum - 1) / 3);   // more backup calls later on
    this.state = 'waiting';
    this.timer = BALANCE.waves.firstDelayMs;
    s.fx.banner(`EPISODE ${ep}`, `${EP_TITLES[ep] || ''} · ${threat}`);
  }

  update(delta) {
    const s = this.scene;
    if (this.state === 'waiting') {
      this.timer -= delta;
      if (this.timer <= 0) {
        this.spawnWave(this.waves[this.waveIdx++]);
        this.state = 'wave';
        this.waveTimer = BALANCE.waves.timeoutMs * s.diff.wavePace;
      }
    } else if (this.state === 'wave') {
      this.waveTimer -= delta;
      const alive = s.aliveEnemies();
      if (!this.backupDone && this.backupsLeft > 0 && this.pending === 0 && alive > 0 && alive <= Math.ceil(this.waveSize * BALANCE.backup.atRemaining)) this.callBackup();
      const clear = this.pending === 0 && alive === 0;
      const more = this.waveIdx < this.waves.length;
      if (clear && !more) this.completeEpisode();
      else if (more && (clear || this.waveTimer <= 0)) { this.state = 'waiting'; this.timer = clear ? BALANCE.waves.gapMs * s.diff.wavePace : 0; }
    }
  }

  // ------------------------------------------------------------ formations
  /** The survivors of a wave radio for help: a fresh squad flies in from the sides. */
  callBackup() {
    const s = this.scene, b = BALANCE.backup, L = this.levelNum, ep = this.episode;
    this.backupDone = true; this.backupsLeft--;
    const types = ['scout'];
    if (L >= 2 || ep >= 3) types.push('kamikaze', 'fighter');
    if (L >= 4) types.push('spinner');
    const type = types[Math.floor(Math.random() * types.length)];
    const count = Math.min(b.maxCount, b.baseCount + Math.floor((L - 1) / 2) + Math.floor(ep / 2));
    Audio.sfx('alarm', 0.7);
    s.fx.banner('ENEMY BACKUP!', 'REINFORCEMENTS INCOMING', 0xff8a1e, 900);
    this.spawnWave({ type, count, formation: Math.random() < 0.5 ? 'sides' : 'pincer', opts: {} }, true);
  }

  spawnWave(wave, isBackup = false) {
    if (!isBackup) { this.waveSize = wave.count; this.backupDone = false; }
    Audio.sfx('wave', 0.6);
    const s = this.scene, n = wave.count, list = [];
    const hover = HOVERERS.includes(wave.type);
    for (let i = 0; i < n; i++) {
      let x = W / 2, y = -50, delay = 0; const o = { ...wave.opts };
      switch (hover ? 'line' : wave.formation) {
        case 'v': {
          const k = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
          x = W / 2 + side * k * 58; y = -50 - k * 44; break;
        }
        case 'column': x = this.colX ?? (this.colX = 90 + Math.random() * (W - 180)); delay = i * 290; o.amp = 60; o.phase = 0; break;
        case 'column2': x = i % 2 ? W * 0.3 : W * 0.7; delay = Math.floor(i / 2) * 320; break;
        case 'sides': o.dir = i % 2 ? 1 : -1; x = o.dir > 0 ? 36 : W - 36; delay = i * 340; break;
        case 'pincer': { const j = Math.floor(i / 2); o.dir = i % 2 ? 1 : -1; x = o.dir > 0 ? 40 + j * 22 : W - 40 - j * 22; delay = j * 260; break; }
        case 'arc': x = 50 + (i * (W - 100)) / Math.max(1, n - 1); delay = i * 170; y = -50; o.amp = 20; break;
        default: {                       // line (wraps into rows of 6)
          const perRow = Math.min(n, 6), row = Math.floor(i / perRow), col = i % perRow;
          const gap = Math.min(96, (W - 90) / perRow);
          x = W / 2 + (col - (perRow - 1) / 2) * gap; y = -50 - row * 70;
        }
      }
      if (hover) { o.hoverY = 130 + (i % 2) * 80 + Math.random() * 40 + (wave.type === 'bomber' ? 20 : 0); delay = i * 220; }
      o.baseX = x;
      list.push({ x, y, delay, o });
    }
    this.colX = undefined;
    this.pending += list.length;
    for (const p of list) {
      s.time.delayedCall(p.delay, () => {
        this.pending--;
        if (!s.ended) s.spawnEnemy(wave.type, p.x, p.y, p.o);
      });
    }
  }

  // ------------------------------------------------------------ progress
  completeEpisode() {
    const s = this.scene, ep = this.episode;
    this.state = 'done';
    const coins = s.bigMul ? Math.ceil(BALANCE.rewards.bigEpisode * s.bigMul / 50) * 50 : Math.round(BALANCE.rewards.episodeComplete * s.rewardMul);
    Currency.earn({ coins });
    s.run.coins += coins; s.run.episodes++; s.run.bonus += coins;
    const prog = Save.data.episodes;
    prog[this.levelNum] = Math.max(prog[this.levelNum] || 0, ep);
    Missions.record('episodes', 1);
    Save.save(true);
    Audio.sfx('episodeClear');
    s.fx.banner('EPISODE COMPLETE', `+${coins} COINS`, 0x5dff9b);
    s.time.delayedCall(BALANCE.waves.episodeGapMs, () => { if (!s.ended) this.startEpisode(ep + 1); });
  }

  /** Called when the commander is destroyed: marks the level done and unlocks the next one. */
  static completeLevel(levelNum) {
    const d = Save.data;
    d.episodes[levelNum] = GAME.EPISODES_PER_LEVEL;
    const firstTime = d.unlockedLevel <= levelNum;
    d.unlockedLevel = Math.max(d.unlockedLevel, levelNum + 1);
    d.currentLevel = Math.max(d.currentLevel, Math.min(levelNum + 1, d.unlockedLevel));
    Missions.record('episodes', 1);
    Missions.record('levels', 1);
    Save.save(true);
    return firstTime;
  }

  /** Where CONTINUE GAME resumes. */
  static continuePoint() {
    const d = Save.data, level = d.currentLevel;
    const done = d.episodes[level] || 0;
    return { level, episode: done >= GAME.EPISODES_PER_LEVEL ? 1 : done + 1 };
  }
}
