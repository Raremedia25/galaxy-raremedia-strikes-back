// HTML overlay used for every menu / dialog. One delegated listener for the whole
// game (no duplicate listeners): elements carry data-act="name" data-arg="value"
// and the active handler object supplies `actions[name](arg, element)`.
import { GAME } from '../gameConfig.js';
import { Bus } from '../systems/SaveManager.js';
import { Audio } from '../systems/AudioManager.js';

let handler = null;
let game = null;
const $ = (id) => document.getElementById(id);

function fit() {
  const canvas = game && game.canvas, overlay = $('overlay');
  if (!canvas || !overlay) return;
  const r = canvas.getBoundingClientRect();
  overlay.style.left = r.left + 'px';
  overlay.style.top = r.top + 'px';
  overlay.style.transform = `scale(${r.width / GAME.WIDTH})`;
}

export const UI = {
  init(g) {
    game = g;
    const ui = $('ui');
    ui.addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]');
      if (!el || !handler) return;
      if (el.disabled || el.classList.contains('disabled')) { Audio.sfx('deny'); return; }
      const fn = handler.actions && handler.actions[el.dataset.act];
      if (fn) { if (!el.dataset.quiet) Audio.sfx(el.dataset.act === 'back' ? 'back' : el.dataset.act === 'tab' ? 'tab' : 'click'); fn.call(handler, el.dataset.arg, el); }
    });
    ui.addEventListener('input', (e) => {
      const el = e.target.closest('[data-input]');
      if (!el || !handler) return;
      const fn = handler.actions && handler.actions[el.dataset.input];
      if (fn) fn.call(handler, el.type === 'checkbox' ? el.checked : el.value, el);
    });
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !handler || ui.style.display === 'none') return;
      const fn = handler.actions && handler.actions.esc;
      if (fn) fn.call(handler);
    });
    game.scale.on('resize', fit);
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', () => setTimeout(fit, 250));
    setInterval(fit, 1000);          // cheap safety net for browser UI bars sliding in/out
    fit();
    Bus.on('toast', (t) => this.toast(t));
  },

  /** Replace the overlay content. Keeps the scroll position of `.scroll` when refreshing. */
  show(html, h, { keepScroll = false } = {}) {
    const ui = $('ui');
    const old = ui.querySelector('.scroll');
    const top = keepScroll && old ? old.scrollTop : 0;
    handler = h;
    ui.innerHTML = html;
    ui.style.display = 'block';
    const sc = ui.querySelector('.scroll');
    if (sc && top) sc.scrollTop = top;
    fit();
  },

  hide(h) {
    if (h && handler !== h) return;    // a newer screen already took over
    const ui = $('ui');
    ui.style.display = 'none';
    ui.innerHTML = '';
    handler = null;
  },

  get visible() { return $('ui').style.display !== 'none'; },

  toast({ title, text, sfx }) {
    const box = $('toasts');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<b>${title}</b><span>${text}</span>`;
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    if (sfx) Audio.sfx(sfx);
    setTimeout(() => el.classList.add('out'), 2800);
    setTimeout(() => el.remove(), 3300);
  },
};

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
