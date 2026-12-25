// La partie à deux, vue d'un joueur : attendre que les deux soient prêts, se mettre en pause si l'un manque, reprendre.
import { $ } from '../core.js';
import { addHtml } from '../html.js';
import { t, translate, onLang } from '../i18n.js';
import { openRoom } from './room.js';

export const session = { room: null, role: null, state: null };
let on = {}, loaded = false, theirs = false, together = false, started = false, ended = null;
const me = () => session.room.send({ k: 'ready' });

// Ouvre le salon et rend le rôle obtenu. Rejette avec la raison si le relais refuse.
export const enter = o => new Promise((done, fail) => {
  session.room = openRoom({ ...o, on: {
    joined(j) { session.role = j.role; session.state = j.state; done(j); if (loaded) me(); update(); },
    state(d) { session.state = d; if (together) on.state?.(d); },
    msg(d) { if (d?.k === 'ready') { theirs = true; if (loaded) update(); } else if (together && typeof d?.k === 'string') on.msg?.(d); },
    peer(here) { if (!here) theirs = false; else if (loaded) me(); update(); },
    status(s) { if (s === 'lost') { theirs = false; update(); } },
    refused(why) { ended = why; fail(new Error(why)); update(); }
  } });
});

// À appeler quand la salle est chargée. on : begin(état) au début et à chaque retour, pause(), state(état), msg(message).
export function play(handlers) {
  on = handlers; loaded = true;
  addHtml(document.body, `<section id="away" role="status" hidden><h2 id="away-title"></h2><p id="away-text"></p><button class="go" id="away-new" data-t="net.leave" hidden></button></section>`); translate();
  $('away-new').onclick = () => { location.href = location.pathname; };
  onLang(show); me(); update();
}
export const away = () => started && !together && 'stop'; // la salle se fige

function update() {
  if (!loaded) return; const now = theirs && session.room.open && !ended;
  if (now !== together) { together = now; if (now) { started = true; on.begin(session.state); } else on.pause(); }
  show();
}
function show() {
  const el = $('away'); if (!el) return; el.hidden = !(ended || started && !together); if (el.hidden) return;
  const k = ended ? 'refused' : session.room.open ? 'waiting' : 'lost';
  $('away-title').textContent = t(`net.${k}.title`); $('away-text').textContent = ended ? t('net.errors.' + ended) : t(`net.${k}.text`); $('away-new').hidden = !ended;
}
