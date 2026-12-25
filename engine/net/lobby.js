// L'écran d'avant-partie : créer un salon et choisir son rôle, ou rejoindre avec un lien ou un code.
// La page fournit #lobby, et des textes roles.<rôle>.name et roles.<rôle>.text.
import { addHtml } from '../html.js';
import { t, translate, onLang } from '../i18n.js';
import { readCode } from './codes.js';
import { enter, session } from './session.js';

const $ = id => document.getElementById(id);
const link = () => `${location.origin}${location.pathname}#${session.room.code}`;

export function lobby({ episode, roles }) {
  return new Promise(done => {
    addHtml($('lobby'), `<div id="lob-new"><p data-t="net.choose"></p><div class="roles">${roles.map(r => `<button data-role="${r}"><b data-t="roles.${r}.name"></b><span data-t="roles.${r}.text"></span></button>`).join('')}</div>
      <form id="lob-code" autocomplete="off"><label><span data-t="net.code"></span><input id="lob-in" maxlength="200" spellcheck="false"></label><button data-t="net.join"></button></form></div>
      <div id="lob-link" hidden><p data-t="net.invited"></p><button class="go" id="lob-join" data-t="net.join"></button><button id="lob-other" data-t="net.leave"></button></div>
      <div id="lob-wait" hidden><p id="lob-role"></p><div id="lob-share"><label><span data-t="net.share"></span><input id="lob-url" readonly></label><button class="go" id="lob-copy" data-t="net.copy"></button></div><p data-t="net.await"></p></div>
      <p id="lob-msg" role="alert"></p>`);
    translate();
    let why = null, busy = false; const show = id => { for (const x of ['lob-new', 'lob-link', 'lob-wait']) $(x).hidden = x !== id; };
    const words = () => { $('lob-msg').textContent = why ? t('net.errors.' + why) : ''; if (session.role) $('lob-role').textContent = t('net.you', { role: t(`roles.${session.role}.name`) }); };
    onLang(words); const code = readCode(location.hash); show(code ? 'lob-link' : 'lob-new');

    async function go(o) {
      if (busy) return; busy = true; why = null; words();
      try {
        const j = await enter({ episode, ...o }); history.replaceState(null, '', '#' + session.room.code);
        $('lob-url').value = link(); $('lob-share').hidden = j.peer; show('lob-wait'); words(); done(j.role);
      } catch (e) { why = e.message; words(); show('lob-new'); busy = false; }
    }
    for (const b of $('lob-new').querySelectorAll('[data-role]')) b.onclick = () => go({ role: b.dataset.role });
    $('lob-join').onclick = () => go({ code }); $('lob-other').onclick = () => { history.replaceState(null, '', location.pathname); show('lob-new'); };
    $('lob-code').onsubmit = e => { e.preventDefault(); const c = readCode($('lob-in').value); if (c) go({ code: c }); else { why = 'code'; words(); } };
    $('lob-url').onfocus = () => $('lob-url').select();
    $('lob-copy').onclick = async () => { $('lob-url').select(); let ok = false; try { await navigator.clipboard.writeText(link()); ok = true; } catch { /* le lien reste sélectionné */ } $('lob-copy').textContent = t(ok ? 'net.copied' : 'net.copy'); };
    addEventListener('hashchange', () => { if (!session.role) location.reload(); });
  });
}
