// La radio écrite entre les deux joueurs. Ce qui arrive est affiché comme du simple texte, jamais comme du HTML.
import { $, S } from '../core.js';
import { addHtml } from '../html.js';
import { t, translate } from '../i18n.js';
import { hush, speak } from '../hud.js';
import { sound } from '../sound.js';
import { session } from './session.js';

const MAX = 240; let other = '';
function log(who, text) { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = who + '  '; p.append(b, text); $('radio-log').append(p); while ($('radio-log').children.length > 12) $('radio-log').firstChild.remove(); $('radio-log').scrollTop = 1e6; }
export function openRadio(on = true) { if (on && $('talk')) $('talk').hidden = true; $('radio').hidden = !on; if (on) $('radio-text').focus(); else $('radio-text').blur(); }
export function hear(d) {
  const text = typeof d.s === 'string' ? d.s.replace(/\s+/g, ' ').trim().slice(0, MAX) : ''; if (!text) return;
  const who = t(`roles.${other}.short`); log(who, text); sound.click(); if ($('radio').hidden) { hush(); speak([{ who, text }]); }
}
export function setupRadio(role) {
  other = role;
  addHtml($('hud'), `<form id="radio" class="chat" hidden autocomplete="off"><div id="radio-log" class="log"></div>
    <div class="row"><input id="radio-text" maxlength="${MAX}" data-t-label="net.radioMessage"><button class="go" data-t="net.send"></button><button type="button" id="radio-shut" data-t="mind.close"></button></div></form>`);
  addHtml($('bar'), '<button id="radio-open" data-t="net.radio"></button>'); translate();
  $('radio-open').onclick = () => openRadio($('radio').hidden); $('radio-shut').onclick = () => openRadio(false); $('ask')?.addEventListener('click', () => openRadio(false));
  $('radio').onsubmit = e => { e.preventDefault(); const s = $('radio-text').value.trim(); if (!s || !session.room.send({ k: 'radio', s })) return; $('radio-text').value = ''; log(t('mind.you'), s); };
  $('radio').onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') openRadio(false); };
  addEventListener('keydown', e => { if (e.key !== 'r' || !S.on || e.metaKey || e.ctrlKey || !$('docs-all').hidden || $('mind')?.open) return; e.preventDefault(); openRadio(); });
}
