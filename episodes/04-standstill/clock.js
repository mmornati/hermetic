// La commande du temps : un curseur de 0 à minuit, et deux boutons qui avancent ou reculent tant qu'on les tient.
import { $, S } from '../../engine/core.js';
import { addHtml } from '../../engine/html.js';
import { t, translate, onLang } from '../../engine/i18n.js';
import { act, game } from '../../engine/game.js';
import { MIDNIGHT } from './rules.js';

export function setupClock() {
  addHtml($('hud'), `<div id="time"><button id="t-back" data-t-label="time.back"></button><label><span id="t-now"></span><input id="t-at" type="range" min="0" max="${MIDNIGHT}" step="1" data-t-label="time.label"></label><button id="t-on" data-t-label="time.on"></button></div>`); translate();
  $('t-back').textContent = '◀'; $('t-on').textContent = '▶'; const go = n => { const to = Math.max(0, Math.min(MIDNIGHT, n)); if (to !== game.state.t) act('beat', to); };
  $('t-at').oninput = () => go(+$('t-at').value); $('t-at').onkeydown = e => { if (e.key.startsWith('Arrow')) e.stopPropagation(); };
  for (const [id, k] of [['t-back', -1], ['t-on', 1]]) {
    let timer; const stop = () => { clearTimeout(timer); timer = null; }, again = () => { go(game.state.t + k); timer = setTimeout(again, 170); }, b = $(id);
    b.onpointerdown = () => { stop(); go(game.state.t + k); timer = setTimeout(again, 420); }; b.onpointerup = b.onpointerleave = b.onpointercancel = stop; b.onclick = e => { if (!e.detail) go(game.state.t + k); }; b.oncontextmenu = e => e.preventDefault();
  }
  addEventListener('keydown', e => { if (!S.on || !$('docs-all').hidden || e.metaKey || e.ctrlKey) return; if (e.key === 'b') go(game.state.t - 1); else if (e.key === 'n') go(game.state.t + 1); });
  onLang(showClock);
}
export function showClock() { const s = game.state; $('t-at').value = s.t; $('t-now').textContent = s.t === MIDNIGHT ? t('time.midnight') : t('time.now', { n: MIDNIGHT - s.t, at: s.t }); $('time').hidden = s.stage > 3; }
