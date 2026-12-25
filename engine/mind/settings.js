// L'écran où le joueur confie sa clé. Le champ est vidé dès l'envoi au coffre ; la page ne retient que les 4 derniers caractères.
import { $ } from '../core.js';
import { t, translate, onLang } from '../i18n.js';
import { addHtml } from '../html.js';
import { PROVIDERS } from './providers.js';
import { endpoint, isLocal } from './dialects.js';
import { vault } from './vault.js';
import { hasPasskeys, createPasskey, openPasskey } from './passkey.js';

export const link = { ready: false, name: '', model: '', tail: '', tokens: 0 };
// Pas de clé si un autre site affiche le jeu, ou si la page est arrivée sans https : elle a pu être modifiée en route.
const unsafe = window.top !== window ? 'mind.framed' : !window.isSecureContext ? 'mind.insecure' : '', OTHER = 'other', MIN = 12; let changed = () => {}, busy = false, kept = null;

addHtml(document.body, `
<dialog id="mind" aria-labelledby="mind-h"><form id="mind-form" autocomplete="off">
  <h2 id="mind-h" data-t="mind.title"></h2><p data-t="mind.intro"></p>
  <p id="mind-unsafe" hidden></p><p id="mind-msg" role="status"></p>
  <div id="mind-key">
    <label><span data-t="mind.provider"></span><select id="mind-who"></select></label>
    <div id="mind-other" hidden><label><span data-t="mind.url"></span><input id="mind-url" type="url" placeholder="https://…/v1" spellcheck="false"></label>
      <label><span data-t="mind.format"></span><select id="mind-dialect"><option value="openai">OpenAI</option><option value="anthropic">Anthropic</option></select></label></div>
    <label><span data-t="mind.key"></span><input id="mind-secret" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" data-1p-ignore data-lpignore="true" data-bwignore></label>
    <p class="note"><span data-t="mind.advice"></span> <a id="mind-get" target="_blank" rel="noopener noreferrer" data-t="mind.get"></a></p>
    <button id="mind-test" class="go" data-t="mind.connect"></button>
  </div>
  <div id="mind-locked" hidden><p id="mind-card"></p><label id="mind-phrase-in"><span data-t="mind.phrase"></span><input id="mind-open-phrase" type="password" autocomplete="off"></label><button type="button" id="mind-unlock" class="go" data-t="mind.unlock"></button> <button type="button" id="mind-erase" data-t="mind.forget"></button></div>
  <div id="mind-on" hidden><p id="mind-state"></p><label><span data-t="mind.model"></span><select id="mind-model"></select></label>
    <p id="mind-kept" data-t="mind.kept"></p><details id="mind-keep"><summary data-t="mind.keep"></summary><p class="note" data-t="mind.keepHow"></p>
      <button type="button" id="mind-passkey" data-t="mind.passkey"></button><label><span data-t="mind.phraseNew"></span><input id="mind-new-phrase" type="password" autocomplete="off"></label><button type="button" id="mind-by-phrase" data-t="mind.byPhrase"></button></details>
    <button type="button" id="mind-forget" data-t="mind.forget"></button></div>
  <p class="note" data-t="mind.privacy"></p>
  <button type="button" id="mind-close" data-t="mind.close"></button>
</form></dialog>`);

const box = $('mind'), who = $('mind-who'), model = $('mind-model'); let msg = '';
const tell = key => { msg = key; $('mind-msg').textContent = key ? t(key) : ''; };
function show() {
  const p = PROVIDERS[who.value]; $('mind-other').hidden = !!p; $('mind-get').hidden = !p?.keys; if (p?.keys) $('mind-get').href = p.keys;
  $('mind-unsafe').hidden = !unsafe; $('mind-unsafe').textContent = unsafe && t(unsafe); $('mind-key').hidden = !!unsafe || link.ready || !!kept; $('mind-locked').hidden = !!unsafe || link.ready || !kept; $('mind-kept').hidden = !kept; $('mind-keep').hidden = !!kept; $('mind-passkey').hidden = !hasPasskeys();
  if (kept) { $('mind-card').textContent = t(kept.tail ? 'mind.card' : 'mind.cardLocal', kept); $('mind-phrase-in').hidden = kept.how !== 'phrase'; } for (const b of box.querySelectorAll('#mind-locked button,#mind-on button')) b.disabled = busy; $('mind-on').hidden = !link.ready; $('mind-test').disabled = busy;
  if (link.ready) $('mind-state').textContent = t(link.tail ? 'mind.state' : 'mind.stateLocal', { name: link.name, tail: link.tail }) + (link.tokens ? ' ' + t('mind.tokens', { n: link.tokens }) : '');
}
function fill() { const v = who.value; who.replaceChildren(...Object.entries(PROVIDERS).map(([id, p]) => new Option(p.local ? t('mind.local', { name: p.name }) : p.name, id)), new Option(t('mind.custom'), OTHER)); if (v) who.value = v; }
export function openSettings() { show(); if (!box.open) box.showModal(); }
export function setupSettings(f) { changed = f; fill(); translate(box); show(); vault('peek').then(r => { kept ||= r.kept || null; show(); }); }
onLang(() => { fill(); show(); tell(msg); });

who.onchange = () => { tell(''); show(); };
$('mind-form').onsubmit = async e => {
  e.preventDefault(); if (busy || unsafe) return; if (link.ready) { if ($('mind-new-phrase').value) keepPhrase(); return; } if (kept) return unlock(); // Entrée dans un champ
  const p = PROVIDERS[who.value] || { url: $('mind-url').value, dialect: $('mind-dialect').value }, url = endpoint(p.url), secret = $('mind-secret'); if (!url) return tell('mind.errors.url');
  if (!secret.value.trim() && !isLocal(url)) { tell('mind.errors.empty'); return secret.focus(); }
  const { limit, check, dialect } = p, key = secret.value; secret.value = ''; busy = true; show(); tell('mind.checking');
  const r = await vault('open', { url, dialect, limit, check, key }); busy = false;
  if (!r.ok || !r.models.length) { tell('mind.errors.' + (r.ok ? 'model' : r.code)); return show(); }
  await connected(r.models, p.model, p.name || new URL(url).host, key.trim().slice(-4));
};
async function connected(models, wanted, name, tail) {
  model.replaceChildren(...models.map(m => new Option(m, m))); if (wanted && models.includes(wanted)) model.value = wanted;
  Object.assign(link, { ready: true, name, tail, tokens: 0 }); await choose(); $('mind-keep').open = true; tell(kept ? 'mind.ready' : 'mind.readyOnce'); show(); changed();
}

/* Garder la clé, chiffrée, et la rouvrir */
async function during(f) { if (busy) return; busy = true; tell('mind.checking'); show(); try { await f(); } catch { tell('mind.errors.passkey'); } busy = false; show(); }
async function keep(how, secret, passkey) { const r = await vault('keep', { how, secret, passkey, name: link.name, tail: link.tail }); if (r.ok) kept = r.kept; tell(r.ok ? 'mind.saved' : 'mind.errors.' + r.code); }
const keepPhrase = () => { const i = $('mind-new-phrase'), v = i.value; if (v.length < MIN) return tell('mind.errors.short'); i.value = ''; return during(() => keep('phrase', v)); };
$('mind-by-phrase').onclick = keepPhrase;
$('mind-passkey').onclick = () => during(async () => { const p = await createPasskey(); if (!p) return tell('mind.errors.noPrf'); await keep('passkey', p.secret, { id: p.id, input: p.input }); });
const unlock = $('mind-unlock').onclick = () => during(async () => {
  const i = $('mind-open-phrase'), secret = kept.how === 'phrase' ? i.value : await openPasskey(kept.passkey); i.value = ''; const r = await vault('unlock', { secret });
  if (r.ok) await connected(r.models, kept.model, kept.name, kept.tail); else tell('mind.errors.' + r.code);
});
async function choose() { link.model = model.value; await vault('use', { model: link.model }); }
model.onchange = choose;
$('mind-forget').onclick = $('mind-erase').onclick = async () => { const r = await vault('forget'); if (r.ok) kept = null; Object.assign(link, { ready: false, tail: '', model: '', tokens: 0 }); tell(r.ok ? 'mind.forgotten' : 'mind.errors.store'); show(); changed(); };
$('mind-close').onclick = () => box.close();
box.addEventListener('close', () => { for (const i of box.querySelectorAll('input[type=password]')) i.value = ''; tell(''); });
box.addEventListener('keydown', e => e.stopPropagation()); // on écrit une clé, on ne joue pas
