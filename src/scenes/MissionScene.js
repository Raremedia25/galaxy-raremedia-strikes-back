// Missions + daily challenges, and the achievements list.
import { Missions } from '../systems/MissionManager.js';
import { Achievements } from '../systems/AchievementManager.js';
import { priceText, fmt } from '../systems/CurrencySystem.js';
import { Audio } from '../systems/AudioManager.js';
import { header } from '../ui/UpgradeInterface.js';
import { MenuScene } from './MenuScene.js';

const progress = (cur, target) => `<div class="bar"><i style="width:${Math.min(100, (cur / target) * 100)}%"></i></div>`;

export class MissionScene extends MenuScene {
  constructor() {
    super('Missions');
    Object.assign(this.actions, {
      claim: (id) => { if (Missions.claim(id)) Audio.sfx('claim'); this.refresh(); },
    });
  }

  card(m) {
    const done = m.progress >= m.target;
    const state = m.claimed ? '<span class="tag ok">✔ CLAIMED</span>'
      : done ? `<button class="btn buy" data-act="claim" data-arg="${m.id}" data-quiet="1">CLAIM</button>`
        : '<span class="tag">IN PROGRESS</span>';
    return `<div class="card mission ${m.claimed ? 'claimed' : done ? 'active' : ''}">
      <div class="body">
        <div class="row"><b>${m.desc}</b>${state}</div>
        <div class="row">${progress(m.progress, m.target)}<em>${fmt(m.progress)}/${fmt(m.target)}</em></div>
        <div class="desc">Reward: ${priceText(m.reward)}</div>
      </div></div>`;
  }

  render() {
    return `<div class="screen">${header('MISSIONS')}
      <div class="scroll">
        <h3>DAILY CHALLENGES <small>reset every day</small></h3>
        ${Missions.dailyList().map((m) => this.card(m)).join('')}
        <h3>MISSIONS</h3>
        ${Missions.missionList().map((m) => this.card(m)).join('')}
      </div></div>`;
  }
}

export class AchievementScene extends MenuScene {
  constructor() { super('Achievements'); }

  render() {
    const list = Achievements.list();
    const got = list.filter((a) => a.unlocked).length;
    return `<div class="screen">${header('ACHIEVEMENTS')}
      <div class="scroll">
        <p class="muted center">${got} of ${list.length} unlocked · rewards are paid automatically</p>
        ${list.map((a) => `<div class="card ach ${a.unlocked ? 'active' : 'dimmed'}">
          <div class="ico">${a.icon}</div>
          <div class="body">
            <div class="row"><b>${a.name}</b>${a.unlocked ? '<span class="tag ok">✔ UNLOCKED</span>' : `<em>${fmt(a.current)}/${fmt(a.target)}</em>`}</div>
            <div class="desc">${a.desc}</div>
            <div class="row">${progress(a.current, a.target)}<span class="desc">${priceText(a.reward)}</span></div>
          </div></div>`).join('')}
      </div></div>`;
  }
}
