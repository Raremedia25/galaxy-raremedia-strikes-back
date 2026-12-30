// All audio is synthesized with the Web Audio API — no audio files to load.
// Music: a small step sequencer (drums, bass, pad, arpeggio, lead, echo) with one
// arrangement per screen. Sound effects: short oscillator / noise recipes.
// Music and effects run on separate buses, each with its own volume.
import { Save } from './SaveManager.js';

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const _ = 0;

// chords (MIDI triads)
const Am = [57, 60, 64], F = [53, 57, 60], C = [60, 64, 67], G = [55, 59, 62];
const Em = [52, 55, 59], B = [47, 51, 54], Dm = [50, 53, 57], E = [52, 56, 59], Cl = [48, 52, 55];

// One chord per bar, 16 steps per bar. bass: 1 = root, 2 = octave up. arp: 1 = play.
// mel: one row of 16 steps per bar (MIDI notes, 0 = rest). drums: 0 none … 3 heavy.
const Gm = [55, 58, 62], A = [57, 61, 64];
const D = [62, 66, 69], Bb = [58, 62, 65], Cm = [60, 63, 67], Ab = [56, 60, 63], Eb = [51, 55, 58];
const TRACKS = {
  menu: {
    bpm: 96, drums: 1, lead: 'sine', leadVol: 0.09, arpType: 'triangle', arpVol: 0.05, pad: 0.03,
    chords: [Am, F, C, G],
    bass: [1, _, _, _, _, _, 2, _, 1, _, _, _, _, _, _, _],
    arp:  [1, _, 1, _, 1, _, 1, _, 1, _, 1, _, 1, _, 1, _],
    mel: [
      [76, _, _, _, _, _, 72, _, _, _, 69, _, _, _, _, _],
      [72, _, _, _, _, _, 69, _, _, _, 65, _, _, _, _, _],
      [67, _, _, _, _, _, 72, _, _, _, 76, _, _, _, _, _],
      [74, _, _, _, _, _, 71, _, _, _, 67, _, _, _, 74, _],
    ],
  },
  game: {
    bpm: 132, drums: 2, lead: 'square', leadVol: 0.07, arpType: 'square', arpVol: 0.03, pad: 0.022,
    chords: [Am, Am, F, G],
    bass: [1, _, 1, _, 1, _, 2, _, 1, _, 1, _, 1, _, 2, 1],
    arp:  [_, 1, _, 1, _, 1, _, 1, _, 1, _, 1, _, 1, _, 1],
    mel: [
      [69, _, _, 72, _, _, 76, _, 74, _, 72, _, 69, _, _, _],
      [69, _, _, 72, _, _, 76, _, 79, _, 76, _, 74, _, 72, _],
      [77, _, _, 76, _, _, 72, _, 69, _, 72, _, 77, _, _, _],
      [74, _, _, 71, _, _, 74, _, 79, _, _, 77, 79, _, 83, _],
    ],
  },
  // --- every episode has its own beat: ep1 = "game", then ep2, ep3, ep4, and the boss track for ep5
  ep2: {       // broken, bouncing groove in D minor
    bpm: 122, drums: 2, lead: 'triangle', leadVol: 0.1, arpType: 'sine', arpVol: 0.05, pad: 0.03,
    chords: [Dm, Bb, F, C],
    kick: [1, _, _, 1, _, _, 1, _, _, _, 1, _, _, 1, _, _],
    bass: [1, _, _, 1, _, _, 2, _, _, _, 1, _, _, 1, _, 2],
    arp:  [1, _, _, 1, _, _, 1, _, 1, _, _, 1, _, _, 1, _],
    mel: [
      [74, _, _, _, 77, _, _, 74, _, _, 81, _, _, _, 77, _],
      [74, _, _, _, 77, _, _, 82, _, _, 81, _, _, _, 77, _],
      [72, _, _, _, 77, _, _, 81, _, _, 84, _, _, _, 81, _],
      [79, _, _, 76, _, _, 79, _, 84, _, _, _, 82, _, 79, _],
    ],
  },
  ep3: {       // fast driving march in E minor
    bpm: 142, drums: 3, lead: 'square', leadVol: 0.06, arpType: 'triangle', arpVol: 0.04, pad: 0.022,
    chords: [Em, Cl, G, D],
    bass: [1, 1, _, 1, 1, _, 2, _, 1, 1, _, 1, 1, _, 2, 1],
    arp:  [_, _, 1, _, _, _, 1, 1, _, _, 1, _, _, _, 1, 1],
    mel: [
      [76, _, 79, _, 83, _, 79, _, 76, _, 79, _, 83, _, 88, _],
      [76, _, 79, _, 84, _, 79, _, 76, _, 79, _, 84, _, 88, _],
      [74, _, 79, _, 83, _, 79, _, 74, _, 79, _, 83, _, 86, _],
      [74, _, 78, _, 81, _, 78, _, 86, _, _, _, 81, _, 78, _],
    ],
  },
  ep4: {       // dark syncopated pulse in C minor
    bpm: 150, drums: 3, lead: 'sawtooth', leadVol: 0.055, arpType: 'square', arpVol: 0.028, pad: 0.026,
    chords: [Cm, Ab, Eb, Bb],
    kick: [1, _, _, _, 1, _, _, 1, _, _, 1, _, 1, _, _, 1],
    bass: [1, _, 1, 2, _, 1, _, 1, 2, _, 1, _, 1, 2, _, 1],
    arp:  [1, _, 1, _, _, 1, _, 1, 1, _, 1, _, _, 1, _, 1],
    mel: [
      [72, _, _, 75, _, _, 79, _, _, 84, _, _, 82, _, 79, _],
      [72, _, _, 75, _, _, 80, _, _, 84, _, _, 87, _, 84, _],
      [70, _, _, 75, _, _, 79, _, _, 82, _, _, 87, _, _, _],
      [70, _, _, 74, _, _, 77, _, _, 82, _, _, 86, _, 89, _],
    ],
  },
  boss: {
    bpm: 156, drums: 3, lead: 'sawtooth', leadVol: 0.065, arpType: 'square', arpVol: 0.025, pad: 0.02,
    chords: [Em, Em, Cl, B],
    bass: [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 2, 1, 2],
    arp:  [_, _, 1, _, _, _, 1, _, _, _, 1, _, _, _, 1, _],
    mel: [
      [76, _, 75, 76, _, _, 79, _, 76, _, 75, 76, _, _, 71, _],
      [76, _, 75, 76, _, _, 79, _, 83, _, 82, 83, _, _, 79, _],
      [72, _, 76, _, 79, _, 84, _, 83, _, 79, _, 76, _, 72, _],
      [71, _, 75, _, 78, _, 83, _, 82, _, 78, _, 75, _, 71, _],
    ],
  },
  // --- second set of episode music (even levels use this set, odd levels the first one)
  ep1b: {      // bright hero anthem in C
    bpm: 128, drums: 2, lead: 'square', leadVol: 0.065, arpType: 'triangle', arpVol: 0.045, pad: 0.026,
    chords: [C, G, Am, F],
    bass: [1, _, _, 1, _, _, 1, _, 1, _, _, 1, _, 2, _, _],
    arp:  [1, _, 1, 1, _, 1, _, 1, 1, _, 1, 1, _, 1, _, 1],
    mel: [
      [76, _, _, _, 79, _, 76, _, 72, _, _, _, 74, _, 76, _],
      [74, _, _, _, 79, _, 74, _, 71, _, _, _, 72, _, 74, _],
      [72, _, _, _, 76, _, 81, _, _, _, 79, _, 76, _, 72, _],
      [77, _, _, _, 76, _, 72, _, 74, _, _, _, _, _, 79, _],
    ],
  },
  ep2b: {      // funky space groove in G minor
    bpm: 116, drums: 2, lead: 'triangle', leadVol: 0.1, arpType: 'square', arpVol: 0.026, pad: 0.03,
    chords: [Gm, Eb, Bb, F],
    kick: [1, _, _, _, _, _, 1, _, _, 1, _, _, _, _, 1, _],
    bass: [1, _, _, 2, _, _, 1, _, _, 1, _, 2, _, _, 1, _],
    arp:  [_, _, 1, _, 1, _, _, 1, _, _, 1, _, 1, _, _, 1],
    mel: [
      [79, _, _, 77, _, 74, _, _, 79, _, _, 82, _, _, 79, _],
      [79, _, _, 77, _, 75, _, _, 82, _, _, 79, _, _, 75, _],
      [77, _, _, 74, _, 70, _, _, 77, _, _, 82, _, _, 86, _],
      [84, _, _, 81, _, 77, _, _, 81, _, 84, _, 81, _, 77, _],
    ],
  },
  ep3b: {      // racing run down the Andalusian steps
    bpm: 146, drums: 3, lead: 'square', leadVol: 0.055, arpType: 'triangle', arpVol: 0.04, pad: 0.022,
    chords: [Am, G, F, E],
    bass: [1, _, 1, 1, _, 1, 2, _, 1, _, 1, 1, _, 1, 2, 1],
    arp:  [_, 1, _, _, _, 1, _, 1, _, 1, _, _, _, 1, _, 1],
    mel: [
      [81, _, 84, _, 81, _, 76, _, 81, _, 84, _, 88, _, 84, _],
      [79, _, 83, _, 79, _, 74, _, 79, _, 83, _, 86, _, 83, _],
      [77, _, 81, _, 77, _, 72, _, 77, _, 81, _, 84, _, 81, _],
      [76, _, 80, _, 83, _, 80, _, 88, _, _, _, 86, _, 83, _],
    ],
  },
  ep4b: {      // storm before the commander, D minor
    bpm: 154, drums: 3, lead: 'sawtooth', leadVol: 0.05, arpType: 'square', arpVol: 0.026, pad: 0.026,
    chords: [Dm, C, Bb, A],
    kick: [1, _, _, 1, _, _, 1, _, 1, _, _, 1, _, _, 1, _],
    bass: [1, _, 2, 1, _, 2, 1, _, 1, _, 2, 1, _, 2, 1, 1],
    arp:  [1, _, _, 1, _, 1, _, _, 1, _, _, 1, _, 1, _, 1],
    mel: [
      [74, _, _, 77, _, _, 81, _, _, 86, _, _, 84, _, 81, _],
      [72, _, _, 76, _, _, 79, _, _, 84, _, _, 88, _, 84, _],
      [70, _, _, 74, _, _, 77, _, _, 82, _, _, 86, _, 82, _],
      [69, _, _, 73, _, _, 76, _, _, 81, _, _, 85, _, 88, _],
    ],
  },
  bossb: {     // second commander theme: low and threatening
    bpm: 160, drums: 3, lead: 'sawtooth', leadVol: 0.07, arpType: 'square', arpVol: 0.024, pad: 0.022,
    chords: [Am, Am, F, E],
    bass: [1, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 2, 1, 2],
    arp:  [_, _, 1, _, _, 1, _, _, _, _, 1, _, _, 1, _, 1],
    mel: [
      [69, _, 68, 69, _, _, 72, _, 69, _, 68, 69, _, _, 64, _],
      [69, _, 68, 69, _, _, 72, _, 76, _, 75, 76, _, _, 72, _],
      [77, _, 76, _, 72, _, 69, _, 65, _, 69, _, 72, _, 77, _],
      [76, _, 80, _, 83, _, 88, _, 86, _, 83, _, 80, _, 76, _],
    ],
  },
  victory: {
    bpm: 124, drums: 2, lead: 'triangle', leadVol: 0.1, arpType: 'triangle', arpVol: 0.045, pad: 0.025,
    chords: [C, F, G, C], introLead: true,
    bass: [1, _, _, 1, _, _, 1, _, 1, _, _, 1, _, _, 2, _],
    arp:  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    mel: [
      [72, _, 76, _, 79, _, 84, _, _, _, 79, _, 84, _, _, _],
      [77, _, 81, _, 84, _, 89, _, _, _, 84, _, 89, _, _, _],
      [79, _, 83, _, 86, _, 91, _, _, _, 86, _, 91, _, _, _],
      [84, _, _, _, 88, _, _, _, 91, _, _, _, 96, _, _, _],
    ],
  },
  gameover: {
    bpm: 72, drums: 0, lead: 'sine', leadVol: 0.11, arpType: 'sine', arpVol: 0.03, pad: 0.04,
    chords: [Am, Dm, E, Am], introLead: true,
    bass: [1, _, _, _, _, _, _, _, 1, _, _, _, _, _, _, _],
    arp:  [_, _, _, _, 1, _, _, _, _, _, _, _, 1, _, _, _],
    mel: [
      [69, _, _, _, _, _, _, _, 64, _, _, _, _, _, _, _],
      [65, _, _, _, _, _, _, _, 62, _, _, _, _, _, _, _],
      [64, _, _, _, _, _, _, _, 68, _, _, _, _, _, _, _],
      [69, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _],
    ],
  },
};

class AudioManagerClass {
  constructor() {
    this.ctx = null; this.track = null; this.wanted = null;
    this.step = 0; this.nextTime = 0; this.timer = null; this.last = {};
  }

  /** Must be called from a user gesture (browsers block audio before one). */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.connect(c.destination);
      // gentle limiter so explosions + music never clip
      this.comp = c.createDynamicsCompressor();
      this.comp.threshold.value = -14; this.comp.ratio.value = 6; this.comp.attack.value = 0.003; this.comp.release.value = 0.2;
      this.comp.connect(this.master);
      this.musicBus = c.createGain(); this.musicBus.connect(this.comp);
      this.sfxBus = c.createGain(); this.sfxBus.connect(this.comp);
      // echo for the melodic parts
      this.echoIn = c.createGain(); this.echoIn.connect(this.musicBus);
      this.delay = c.createDelay(1); this.delay.delayTime.value = 0.3;
      const fb = c.createGain(); fb.gain.value = 0.3;
      const wet = c.createGain(); wet.gain.value = 0.3;
      this.echoIn.connect(this.delay); this.delay.connect(fb); fb.connect(this.delay); this.delay.connect(wet); wet.connect(this.musicBus);
      const len = c.sampleRate;
      this.noiseBuf = c.createBuffer(1, len, len);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.applySettings();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (this.wanted && !this.timer) this.playMusic(this.wanted, this.wantedKey || 0);
  }

  applySettings() {
    if (!this.ctx) return;
    const s = Save.data.settings, t = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(s.music ? s.musicVol * 0.9 : 0, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(s.sfx ? s.sfxVol : 0, t, 0.02);
  }

  // ------------------------------------------------------------ primitives
  tone(type, f0, f1, dur, vol, when = 0, bus = this.sfxBus, attack = 0.008) {
    const c = this.ctx, t = c.currentTime + when;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(attack, dur * 0.5));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus);
    o.start(t); o.stop(t + dur + 0.02);
  }

  noise(dur, vol, cutoff, when = 0, bus = this.sfxBus, type = 'lowpass') {
    const c = this.ctx, t = c.currentTime + when;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type;
    f.frequency.setValueAtTime(cutoff, t);
    if (type === 'lowpass') f.frequency.exponentialRampToValueAtTime(Math.max(60, cutoff * 0.2), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(bus);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }

  /** Rising or falling filtered noise sweep (whooshes, dives, launches). */
  sweep(dur, vol, from, to, when = 0) {
    const c = this.ctx, t = c.currentTime + when;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2.5;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.sfxBus);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }

  /** Soft sustained chord for the music bed. */
  pad(notes, dur, vol, when) {
    const c = this.ctx, t = c.currentTime + when;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1100;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.25); g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.05);
    f.connect(g); g.connect(this.musicBus);
    for (const n of notes) for (const det of [-6, 6]) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midi(n); o.detune.value = det;
      o.connect(f); o.start(t); o.stop(t + dur * 1.1);
    }
  }

  // ------------------------------------------------------------ sound effects
  sfx(name, vol = 1) {
    if (!this.ctx || this.ctx.state !== 'running' || !Save.data.settings.sfx) return;
    const now = performance.now();
    if (now - (this.last[name] || 0) < 45) return;   // avoid stacking identical sounds
    this.last[name] = now;
    const p = 0.9 + Math.random() * 0.2;             // ±10% pitch so repeats don't grate
    const v = vol * 0.3;
    const T = (type, f0, f1, dur, vl, when) => this.tone(type, f0, f1, dur, vl * v, when);
    const N = (dur, vl, cut, when, type) => this.noise(dur, vl * v, cut, when, this.sfxBus, type);
    const seq = (type, notes, step, dur, vl) => notes.forEach((f, i) => T(type, f, f, dur, vl, i * step));
    switch (name) {
      // --- weapons
      case 'laser':    T('square', 900 * p, 240, 0.09, 0.5); break;
      case 'plasma':   T('sawtooth', 320 * p, 70, 0.16, 0.7); T('sine', 640 * p, 140, 0.12, 0.3); break;
      case 'missile':  N(0.28, 0.8, 1800); T('sawtooth', 220 * p, 60, 0.25, 0.5); this.sweep(0.3, v * 0.5, 400, 2400); break;
      case 'beam':     T('sine', 1300 * p, 1000, 0.05, 0.5); break;
      case 'zap':      T('square', 1700 * p, 180, 0.11, 0.5); N(0.08, 0.4, 6000); break;
      case 'quantum':  T('triangle', 520 * p, 1500, 0.1, 0.8); T('sine', 1040 * p, 3000, 0.08, 0.3); break;
      case 'weaponSwitch': T('square', 300, 300, 0.04, 0.6); T('square', 620, 620, 0.06, 0.6, 0.05); N(0.05, 0.4, 5000, 0.05); break;
      case 'reload':   N(0.04, 0.6, 4000); T('square', 240, 240, 0.04, 0.6, 0.07); T('square', 480, 480, 0.06, 0.6, 0.13); break;
      // --- enemies
      case 'enemyShot':T('square', 330 * p, 140, 0.09, 0.3); break;
      case 'bombDrop': T('sine', 900 * p, 240, 0.35, 0.4); break;
      case 'dive':     this.sweep(0.45, v * 1.1, 2600, 300); T('sawtooth', 520 * p, 160, 0.4, 0.35); break;
      case 'charge':   T('sawtooth', 140, 620, 0.55, 0.6); T('square', 280, 1240, 0.55, 0.2); break;
      case 'wave':     T('triangle', 520, 390, 0.12, 0.45); T('triangle', 390, 520, 0.12, 0.45, 0.12); break;
      case 'alarm':    [0, 0.28, 0.56].forEach((w) => { T('square', 880, 880, 0.12, 0.6, w); T('square', 660, 660, 0.12, 0.6, w + 0.14); }); break;
      case 'hit':      N(0.06, 0.5, 3000); break;
      case 'crit':     T('triangle', 1760, 2640, 0.09, 0.7); N(0.05, 0.5, 8000, 0, 'highpass'); break;
      case 'explosion':N(0.32, 1.1, 1100 * p); T('sine', 140 * p, 40, 0.25, 0.9); break;
      case 'bigExplosion': N(1.1, 1.6, 700); T('sine', 110, 28, 0.9, 1.5); N(0.5, 0.8, 4000, 0.08); T('sine', 60, 24, 1.2, 1.0, 0.1); break;
      // --- player
      case 'playerHit':N(0.25, 1.3, 900); T('square', 180, 60, 0.22, 0.9); break;
      case 'lowHealth':T('square', 880, 880, 0.08, 0.5); T('square', 880, 880, 0.08, 0.5, 0.16); break;
      case 'shield':   T('sine', 420 * p, 900, 0.16, 0.8); break;
      case 'shieldHit':T('triangle', 1200 * p, 500, 0.1, 0.7); break;
      case 'shieldBreak': T('sawtooth', 900, 90, 0.35, 0.8); N(0.3, 0.8, 5000); break;
      case 'dodge':    this.sweep(0.18, v * 0.9, 600, 3000); break;
      case 'revive':   seq('triangle', [262, 330, 392, 523, 659, 784], 0.07, 0.25, 0.8); N(0.6, 0.5, 3000); break;
      case 'launch':   this.sweep(0.9, v * 1.0, 200, 3200); T('sawtooth', 70, 240, 0.8, 0.5); break;
      case 'gameOver': seq('sawtooth', [392, 330, 262, 196], 0.22, 0.4, 0.7); break;
      // --- pickups
      case 'coin':     T('sine', 988, 988, 0.07, 0.8); T('sine', 1319, 1319, 0.14, 0.8, 0.06); break;
      case 'money':    seq('sine', [1047, 1319, 1568, 2093], 0.05, 0.14, 0.8); break;
      case 'pickup':   T('triangle', 660, 1320, 0.16, 1); break;
      case 'heal':     seq('sine', [523, 659, 784], 0.08, 0.2, 0.9); break;
      case 'shieldUp': T('sine', 300, 1200, 0.3, 0.8); T('triangle', 600, 2400, 0.3, 0.3); break;
      case 'power':    seq('square', [330, 415, 494, 659, 831], 0.05, 0.12, 0.6); break;
      case 'invuln':   seq('triangle', [784, 988, 1175, 1568, 1976, 2349], 0.045, 0.16, 0.7); break;
      case 'gunUp':    T('square', 440, 440, 0.06, 0.6); T('square', 660, 660, 0.06, 0.6, 0.07); T('square', 880, 1320, 0.14, 0.6, 0.14); N(0.06, 0.4, 6000, 0.14); break;
      case 'crateIncoming': [0, 0.22].forEach((w) => { T('triangle', 1175, 1175, 0.09, 0.6, w); T('triangle', 1568, 1568, 0.12, 0.6, w + 0.09); }); break;
      // --- progress
      case 'upgrade':  seq('triangle', [523, 659, 784, 1047], 0.07, 0.14, 1); break;
      case 'purchase': N(0.05, 0.6, 6000, 0, 'highpass'); T('sine', 1568, 1568, 0.1, 0.8, 0.05); T('sine', 2093, 2093, 0.25, 0.8, 0.13); break;
      case 'equip':    N(0.05, 0.6, 2500); T('square', 200, 400, 0.1, 0.6, 0.04); break;
      case 'claim':    seq('triangle', [784, 988, 1175, 1568], 0.06, 0.16, 0.9); T('sine', 2093, 2093, 0.3, 0.5, 0.26); break;
      case 'episodeStart': T('triangle', 392, 392, 0.12, 0.7); T('triangle', 523, 523, 0.12, 0.7, 0.13); T('triangle', 784, 784, 0.28, 0.7, 0.26); break;
      case 'episodeClear': seq('square', [523, 659, 784, 1047, 784, 1047, 1319], 0.09, 0.16, 0.6); break;
      case 'bossWarn': [0, 0.4, 0.8].forEach((w) => T('sawtooth', 300, 190, 0.3, 1.1, w)); break;
      case 'bossEnter':T('sawtooth', 48, 70, 2.6, 0.9); N(2.6, 0.5, 300); break;
      case 'bossAttack': T('sawtooth', 130 * p, 70, 0.22, 0.8); break;
      case 'phase':    T('sawtooth', 90, 400, 0.6, 1.2); N(0.6, 1, 2000); break;
      case 'victory':  seq('square', [523, 659, 784, 1047, 1319], 0.12, 0.2, 0.7); break;
      case 'star':     T('triangle', 1319, 1976, 0.16, 0.8); N(0.1, 0.4, 9000, 0, 'highpass'); break;
      // --- interface
      case 'click':    T('triangle', 700, 900, 0.05, 0.7); break;
      case 'tab':      T('triangle', 520, 520, 0.04, 0.6); T('triangle', 780, 780, 0.05, 0.6, 0.04); break;
      case 'back':     T('triangle', 700, 440, 0.08, 0.7); break;
      case 'pause':    T('sine', 660, 330, 0.16, 0.7); break;
      case 'deny':     T('square', 160, 110, 0.14, 0.7); break;
      case 'banner':   T('triangle', 440, 880, 0.25, 0.7); break;
      default: break;
    }
  }

  // ------------------------------------------------------------ music
  /** key = semitones to shift the whole track (each level plays in its own key). */
  playMusic(name, key = 0, style = null) {
    this.wanted = name; this.wantedKey = key; this.wantedStyle = style;
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (this.track === name && this.key === key && (this.style ? this.style.id : 0) === (style ? style.id : 0) && this.timer) return;
    this.key = key; this.style = style;
    this.stopMusic(false);
    this.track = name; this.step = 0; this.nextTime = this.ctx.currentTime + 0.08;
    this.delay.delayTime.value = (60 / (TRACKS[name].bpm * (style ? style.bpmMul : 1)) / 4) * 3;   // dotted-eighth echo
    this.timer = setInterval(() => this.schedule(), 50);
  }

  /**
   * Music of one episode. Every episode of every level sounds different from the others:
   * the episode picks the tune (two sets of 5 tunes, odd / even levels), and the level
   * changes the key, the speed, the lead instrument and the arpeggio pattern.
   */
  episodeMusic(level, episode) {
    const set = level % 2 === 0 ? ['ep1b', 'ep2b', 'ep3b', 'ep4b', 'bossb'] : ['game', 'ep2', 'ep3', 'ep4', 'boss'];
    const pair = Math.floor((level - 1) / 2);            // levels 1-2, 3-4, 5-6 … share a colour, not a tune
    const key = [0, 2, -2, 3, -3, 5, -5, 1, -1, 4, -4, -6][pair % 12];
    const style = { id: level, bpmMul: [1, 1.05, 0.96, 1.08][pair % 4], lead: [null, 'triangle', 'sawtooth', 'square', 'sine'][pair % 5], arpShift: (pair * 3) % 8 };
    this.playMusic(set[Math.min(5, Math.max(1, episode)) - 1], key, pair ? style : null);
  }

  stopMusic(forget = true) {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (forget) this.wanted = null;
  }

  pauseMusic() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
  resumeMusic() { if (this.wanted) { this.track = null; this.playMusic(this.wanted, this.wantedKey || 0, this.wantedStyle || null); } }

  schedule() {
    const c = this.ctx, tr = TRACKS[this.track];
    if (!tr || c.state !== 'running') return;
    if (this.nextTime < c.currentTime - 0.3) this.nextTime = c.currentTime + 0.05; // tab was asleep
    const stepLen = 60 / (tr.bpm * (this.style ? this.style.bpmMul : 1)) / 4;
    while (this.nextTime < c.currentTime + 0.2) {
      this.playStep(tr, this.step, this.nextTime - c.currentTime, stepLen);
      this.nextTime += stepLen; this.step++;
    }
  }

  playStep(tr, step, when, stepLen) {
    const M = this.musicBus, E = this.echoIn;
    const i = step % 16, bar = Math.floor(step / 16);
    const K = this.key || 0, S = this.style || {};
    const leadType = S.lead || tr.lead, leadVol = tr.leadVol * ({ sawtooth: 0.8, square: 0.85, triangle: 1.3, sine: 1.4 }[leadType] / { sawtooth: 0.8, square: 0.85, triangle: 1.3, sine: 1.4 }[tr.lead]);
    const chord = tr.chords[bar % tr.chords.length].map((n) => n + K);
    const loop = Math.floor(bar / tr.chords.length);      // how many times the 4 bars have played
    const fill = tr.drums >= 2 && bar % 4 === 3 && i >= 12; // snare roll into the next phrase

    // drums
    if (tr.kick ? tr.kick[i] : (tr.drums >= 1 && i % 4 === 0 && (tr.drums >= 2 || i % 8 === 0))) this.tone('sine', 150, 44, 0.17, 0.6, when, M, 0.002);
    if (!tr.kick && tr.drums >= 3 && (i === 10 || i === 14)) this.tone('sine', 150, 44, 0.12, 0.45, when, M, 0.002);
    if (tr.drums >= 2 && (i === 4 || i === 12 || fill)) {
      this.noise(0.13, fill ? 0.16 : 0.26, 1900, when, M, 'bandpass');
      this.tone('triangle', 210, 120, 0.08, 0.16, when, M, 0.002);
    }
    if (tr.drums >= 2 && (i % 2 === 0 || tr.drums >= 3)) this.noise(0.03, i % 4 === 2 ? 0.1 : 0.055, 8000, when, M, 'highpass');
    if (tr.drums >= 2 && (i === 4 || i === 12)) this.noise(0.09, 0.09, 5200, when + 0.012, M, 'highpass');          // clap on the backbeat
    if (tr.drums >= 3 && i % 4 === 2 && loop % 2 === 1) this.noise(0.11, 0.05, 6500, when, M, 'highpass');          // open hat on every second pass
    if (tr.drums >= 2 && bar % 8 === 0 && i === 0 && loop >= 1) this.noise(0.9, 0.07, 9000, when, M, 'highpass');   // crash at the top of a phrase

    // pad: one chord per bar
    if (i === 0 && tr.pad) this.pad(chord, stepLen * 16, tr.pad, when);

    // bass
    const b = tr.bass[i];
    if (b) { const f = midi(chord[0] - 24 + (b === 2 ? 12 : 0)); this.tone('sawtooth', f, f, stepLen * 1.5, 0.17, when, M); this.tone('sine', f, f, stepLen * 1.5, 0.22, when, M); this.tone('sine', f / 2, f / 2, stepLen * 1.3, 0.12, when, M); }

    // arpeggio (joins after the first pass so the track builds up)
    if (tr.arp[(i + (S.arpShift || 0)) % 16] && (loop >= 1 || tr.introLead)) {
      const n = chord[(i + bar) % 3] + 12 + (i % 8 >= 4 ? 12 : 0);
      this.tone(tr.arpType, midi(n), midi(n), stepLen * 1.2, tr.arpVol, when, E);
    }

    // lead melody: rests for the intro pass, goes up an octave on every 4th pass
    const m = tr.mel[bar % tr.mel.length][i];
    if (m && (tr.introLead || loop % 4 !== 0)) {
      const n = m + K + (loop % 4 === 3 ? 12 : 0);
      this.tone(leadType, midi(n), midi(n), stepLen * 2.2, leadVol, when, E, 0.012);
      this.tone(leadType, midi(n) * 1.005, midi(n) * 1.005, stepLen * 2.2, leadVol * 0.55, when, E, 0.02);          // second, slightly detuned voice = fuller lead
      if (loop >= 2 && loop % 2 === 0) this.tone('sine', midi(n - 12), midi(n - 12), stepLen * 2.2, leadVol * 0.7, when, M, 0.02);   // octave below on later passes
    } else if (!m && loop >= 2 && (i === 6 || i === 14) && tr.drums) {
      const n = chord[(bar + (i === 6 ? 1 : 2)) % 3] + 24;                                    // soft answering note where the lead rests
      this.tone('sine', midi(n), midi(n), stepLen * 1.6, 0.05, when, E, 0.01);
    }
  }
}

export const Audio = new AudioManagerClass();
['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'].forEach((ev) =>
  window.addEventListener(ev, () => Audio.unlock(), { passive: true }));
document.addEventListener('visibilitychange', () => {
  if (!Audio.ctx) return;
  if (document.hidden) Audio.ctx.suspend(); else Audio.ctx.resume();
});
