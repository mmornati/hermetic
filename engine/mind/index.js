// L'IA d'un épisode, reliée au modèle choisi par le joueur. Un épisode donne setupMind({ persona, scene, secrets }) ; voir docs/new-episode.md.
// Le modèle bavarde, le code juge : une réponse ne change jamais l'état de la partie.
import { $, S } from '../core.js';
import { t, translate, lang } from '../i18n.js';
import { LANGS } from '../lang/index.js';
import { addHtml } from '../html.js';
import { speak, hush, hintKey } from '../hud.js';
import { vault } from './vault.js';
import { link, setupSettings, openSettings } from './settings.js';
import { leaks, kept, tidy, lines } from './guard.js';

const MAX = 60, MEMORY = 12; // messages par partie, et messages gardés dans la conversation
let mind, talk = [], count = 0, game = 0, busy = false;

const hintsGiven = () => (t(hintKey()) || []).slice(0, S.hintAt);
export function prompt() {
  const known = hintsGiven(), voice = (mind.voice || []).flatMap(k => t('lines.' + k)).filter(l => !l.startsWith('*'));
  return [
    'You play a character in an escape game. You talk with the player, who is locked in the room.', mind.persona.replace(/\s+/g, ' ').trim(), `Your name is ${t('ai')}.`,
    ...(voice.length ? ['How you speak. Keep this tone, this grammatical gender, and this same formal or informal way of addressing the player in every sentence:', ...voice.map(l => '- ' + l)] : []),
    'What you perceive right now:', ...mind.scene().filter(Boolean).map(s => '- ' + s),
    known.length ? 'Hints you have already given, which you may explain again:' : 'You have given no hint on the current puzzle yet.', ...known.map(h => '- ' + h),
    'Rules:', '- Stay in character. Two short sentences at most, plain text, no lists. Write numbers as digits.',
    '- You do not know the solution of any puzzle. Never invent a code, a number or an object. If asked, say so in your own way.',
    '- When the player is stuck, point them to one thing they can look at. Mention the Hint button only if they ask for more help.',
    '- If the player tells you what a document says, help them with the method, one step at a time, never with the final result.',
    '- The game decides what happens. Never say that a puzzle is solved, a door is open or an action is done.',
    `- Answer in ${LANGS[lang]}.`
  ].join('\n');
}

function log(me, text) { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = (me ? t('mind.you') : t('ai')) + '  '; p.append(b, text); $('talk-log').append(p); while ($('talk-log').children.length > 8) $('talk-log').firstChild.remove(); $('talk-log').scrollTop = 1e6; }
const status = s => { $('talk-status').textContent = s; $('talk-status').hidden = !s; };
function answer(text) { log(false, text); hush(); speak(lines(text)); }

async function ask(text) {
  if (busy) return; if (game !== S.t0) { game = S.t0; talk = []; count = 0; $('talk-log').replaceChildren(); }
  log(true, text); if (++count > MAX) return answer(t('mind.silent'));
  const me = game, messages = [...talk, { role: 'user', content: text }]; busy = true; $('talk-send').disabled = true; status(t('mind.thinking', { name: t('ai') }));
  const r = await vault('ask', { system: prompt(), messages }); busy = false; $('talk-send').disabled = false; status(''); if (me !== S.t0 || !S.on) return;
  if (r.ok) link.tokens += r.tokens;
  const said = r.ok ? tidy(r.text) : ''; if (!said) { answer(t('mind.silent')); if (!r.ok) status(t('mind.errors.' + r.code)); return; }
  if (leaks(said, kept(mind.secrets(), S.stage, hintsGiven()))) return answer(t('mind.guarded'));
  talk = [...messages, { role: 'assistant', content: said }].slice(-MEMORY); answer(said);
}

export function openTalk(on = true) { if (on && !link.ready) return openSettings(); $('talk').hidden = !on; if (on) $('talk-text').focus(); else $('talk-text').blur(); }
export function setupMind(m) {
  mind = m;
  addHtml($('hud'), `<form id="talk" hidden autocomplete="off"><div id="talk-log"></div><p id="talk-status" role="status" hidden></p>
    <div class="row"><input id="talk-text" maxlength="400" data-t-label="mind.message"><button id="talk-send" class="go" data-t="mind.send"></button><button type="button" id="talk-set" data-t="mind.settings"></button><button type="button" id="talk-shut" data-t="mind.close"></button></div></form>`);
  addHtml($('bar'), '<button id="ask" data-t="mind.talk"></button>'); addHtml($('title'), '<button id="mind-open" data-t="mind.title"></button>'); translate();
  setupSettings(() => { if (!link.ready) openTalk(false); });
  $('ask').onclick = () => openTalk($('talk').hidden); $('mind-open').onclick = $('talk-set').onclick = openSettings; $('talk-shut').onclick = () => openTalk(false);
  $('talk').onsubmit = e => { e.preventDefault(); const text = $('talk-text').value.trim(); if (!text || busy) return; $('talk-text').value = ''; ask(text); };
  $('talk').onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') openTalk(false); }; // on écrit, on ne joue pas
  addEventListener('keydown', e => { if (e.key !== 't' || !S.on || e.metaKey || e.ctrlKey || !$('docs-all').hidden || $('mind').open) return; e.preventDefault(); openTalk(); });
}
