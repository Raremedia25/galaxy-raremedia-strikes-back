// Early weapon unlock paid with MTN MoMo Pay.
// The game cannot see MoMo payments, so it works with unlock codes:
//   1. the player pays the MoMo code and sends the owner the payment message + their PLAYER ID + the weapon name
//   2. the owner makes the code for that player and weapon with "owner-codes.html" and sends it back
//   3. the player types the code in the shop; it only works on that player's game and for that weapon.
import { GAME } from '../gameConfig.js';
import { Save } from './SaveManager.js';

const SECRET = 'RAREMEDIA-GALAXY-7Q4X-2026';   // change this to make every old code stop working

/** Short ID of this player's saved game (shown in the shop). */
export function playerId() {
  const n = Math.floor(Save.data.profile.created || 0) % 2176782336;
  return n.toString(36).toUpperCase().padStart(6, '0');
}

/** The 6-digit unlock code for one player and one weapon. */
export function unlockCode(pid, weaponId) {
  let h = 0x811c9dc5;
  for (const ch of `${SECRET}|${String(pid).trim().toUpperCase()}|${weaponId}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 12;
  return String((h >>> 0) % 1000000).padStart(6, '0');   // >>> 0 keeps the number positive
}

// ---- online approval: the player sends "I have paid", the owner approves it on /admin.html
// The payment service lives on the Netlify site. Copies of the game on other hosts (GitHub Pages) call it there.
export const ON_NETLIFY = /netlify\.app$/.test(location.hostname) || /^(localhost|127\.)/.test(location.hostname);
export const API = ON_NETLIFY ? '' : 'https://galaxy-raremedia.netlify.app';
async function call(path, options) {
  const r = await fetch(API + path, { cache: 'no-store', ...options });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'No connection to the payment service');
  return d;
}
/** Send a payment for approval. Throws with a readable message when it cannot be sent. */
export async function requestApproval(weapon, weaponName, phone) {
  const d = await call('/api/request', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ pid: playerId(), weapon, weaponName, phone, payer: Save.data.profile.name }) });
  Save.data.momo.pending[weapon] = Date.now(); Save.data.momo.phone = phone; Save.save(true);
  return d.status;
}
/** Ask the service what happened to this player's payments: { weaponId: 'pending' | 'approved' | 'rejected' }. */
export async function approvalStatus() {
  const d = await call('/api/status?pid=' + playerId());
  return Object.fromEntries((d.requests || []).map((r) => [r.weapon, r.status]));
}

let visitSent = false, clock = null;
const canTrack = () => /^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) && localStorage.getItem('gaafAdminPlay') !== '1';   // the owner's own games are not counted
/** Send this player's report to the owner's dashboard. ping = an update while playing (not a new visit). */
function report(ping) {
  if (!canTrack()) return;
  const d = Save.data, s = d.stats;
  fetch(API + '/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, keepalive: true,
    body: JSON.stringify({ pid: playerId(), ping: ping ? 1 : 0, name: d.profile.name, app: IS_APP ? 1 : 0, level: d.unlockedLevel, kills: s.kills, bosses: s.bosses, runs: s.runs, deaths: s.deaths,
      timeSec: Math.round(s.playSec || 0), passed: Object.keys(d.episodes).filter((l) => d.episodes[l] >= 5).map(Number).sort((x, y) => x - y).slice(0, 60),
      coins: d.coins, money: d.money, equipped: d.weapons.equipped, weapons: Object.entries(d.weapons.owned).map(([id, lv]) => id + ' ' + lv) }) }).catch(() => {});
}
/** Tell the owner's dashboard that this player opened the game (once per opening; silent when offline). */
export function trackVisit() {
  if (!clock) {
    // time spent in the game: counted every 15 seconds while the game is on screen, sent to the dashboard every 2 minutes
    let ticks = 0;
    clock = setInterval(() => {
      if (document.hidden) return;
      Save.data.stats.playSec = (Save.data.stats.playSec || 0) + 15;
      if (++ticks % 8 === 0) { Save.save(); if (visitSent) report(true); }
    }, 15000);
    document.addEventListener('visibilitychange', () => { if (document.hidden && visitSent) { Save.save(true); report(true); } });
  }
  if (visitSent || !Save.data.profile.named) return;      // wait until the player has typed a name
  visitSent = true;
  report(false);
}
/** True inside the Android app (it opens the game with ?app=1). */
export const IS_APP = new URLSearchParams(location.search).has('app');

export const momoPrice = (weaponId) => GAME.MOMO.prices[weaponId] || 0;
/** USSD string that pays the merchant code. */
export const momoDial = (weaponId) => `*182*8*1*${GAME.MOMO.code}*${momoPrice(weaponId)}#`;
