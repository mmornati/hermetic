// L'écran où le joueur confie sa clé. Le champ est vidé dès l'envoi au coffre ; la page ne retient que les 4 derniers caractères.
import { $ } from '../core.js';
import { t, translate, onLang } from '../i18n.js';
import { addHtml } from '../html.js';
import { PROVIDERS } from './providers.js';
import { endpoint, isLocal } from './dialects.js';
import { vault } from './vault.js';

export const link = { ready: false, name: '', model: '', tail: '', tokens: 0 };
// Pas de clé si un autre site affiche le jeu, ou si la page est arrivée sans https : elle a pu être modifiée en route.
const unsafe = window.top !== window ? 'mind.framed' : !window.isSecureContext ? 'mind.insecure' : '', OTHER = 'other'; let changed = () => {}, busy = false;

addHtml(document.body, `
<dialog id="mind" aria-labelledby="mind-h"><form id="mind-form" autocomplete="off">
  <h2 id="mind-h" data-t="mind.title"></h2><p data-t="mind.intro"></p>
  <p id="mind-unsafe" hidden></p>
  <div id="mind-key">
    <label><span data-t="mind.provider"></span><select id="mind-who"></select></label>
    <div id="mind-other" hidden><label><span data-t="mind.url"></span><input id="mind-url" type="url" placeholder="https://…/v1" spellcheck="false"></label>
      <label><span data-t="mind.format"></span><select id="mind-dialect"><option value="openai">OpenAI</option><option value="anthropic">Anthropic</option></select></label></div>
    <label><span data-t="mind.key"></span><input id="mind-secret" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" data-1p-ignore data-lpignore="true" data-bwignore></label>
    <p class="note"><span data-t="mind.advice"></span> <a id="mind-get" target="_blank" rel="noopener noreferrer" data-t="mind.get"></a></p>
    <button id="mind-test" class="go" data-t="mind.connect"></button>
  </div>
  <div id="mind-on" hidden><p id="mind-state"></p><label><span data-t="mind.model"></span><select id="mind-model"></select></label><button type="button" id="mind-forget" data-t="mind.forget"></button></div>
  <p id="mind-msg" role="status"></p>
  <p class="note" data-t="mind.privacy"></p>
  <button type="button" id="mind-close" data-t="mind.close"></button>
</form></dialog>`);

const box = $('mind'), who = $('mind-who'), model = $('mind-model'); let msg = '';
const tell = key => { msg = key; $('mind-msg').textContent = key ? t(key) : ''; };
function show() {
  const p = PROVIDERS[who.value]; $('mind-other').hidden = !!p; $('mind-get').hidden = !p?.keys; if (p?.keys) $('mind-get').href = p.keys;
  $('mind-unsafe').hidden = !unsafe; $('mind-unsafe').textContent = unsafe && t(unsafe); $('mind-key').hidden = !!unsafe || link.ready; $('mind-on').hidden = !link.ready; $('mind-test').disabled = busy;
  if (link.ready) $('mind-state').textContent = t(link.tail ? 'mind.state' : 'mind.stateLocal', { name: link.name, tail: link.tail }) + (link.tokens ? ' ' + t('mind.tokens', { n: link.tokens }) : '');
}
function fill() { const v = who.value; who.replaceChildren(...Object.entries(PROVIDERS).map(([id, p]) => new Option(p.local ? t('mind.local', { name: p.name }) : p.name, id)), new Option(t('mind.custom'), OTHER)); if (v) who.value = v; }
export function openSettings() { show(); if (!box.open) box.showModal(); }
export function setupSettings(f) { changed = f; fill(); translate(box); show(); }
onLang(() => { fill(); show(); tell(msg); });

who.onchange = () => { tell(''); show(); };
$('mind-form').onsubmit = async e => {
  e.preventDefault(); if (busy || link.ready || unsafe) return;
  const p = PROVIDERS[who.value] || { url: $('mind-url').value, dialect: $('mind-dialect').value }, url = endpoint(p.url), secret = $('mind-secret'); if (!url) return tell('mind.errors.url');
  if (!secret.value.trim() && !isLocal(url)) { tell('mind.errors.empty'); return secret.focus(); }
  const { limit, check, dialect } = p, key = secret.value; secret.value = ''; busy = true; show(); tell('mind.checking');
  const r = await vault('open', { url, dialect, limit, check, key }); busy = false;
  if (!r.ok || !r.models.length) { tell('mind.errors.' + (r.ok ? 'model' : r.code)); return show(); }
  model.replaceChildren(...r.models.map(m => new Option(m, m))); if (p.model && r.models.includes(p.model)) model.value = p.model;
  Object.assign(link, { ready: true, name: p.name || new URL(url).host, tail: key.trim().slice(-4), tokens: 0 }); await choose(); tell('mind.ready'); show(); changed();
};
async function choose() { link.model = model.value; await vault('use', { model: link.model }); }
model.onchange = choose;
$('mind-forget').onclick = async () => { await vault('forget'); Object.assign(link, { ready: false, tail: '', model: '', tokens: 0 }); tell('mind.forgotten'); show(); changed(); };
$('mind-close').onclick = () => box.close();
box.addEventListener('close', () => { $('mind-secret').value = ''; tell(''); });
box.addEventListener('keydown', e => e.stopPropagation()); // on écrit une clé, on ne joue pas
