// Interface posée sur la 3D : consigne, sous-titres, repères, documents, indices.
import { $, V, S, clamp } from './core.js';
import { cam, frame } from './render.js';
import { C, focus, leave } from './player.js';
import { sound } from './sound.js';
import { t, translate, pickers, onLang } from './i18n.js';
import { setHtml, addHtml } from './html.js';

addHtml(document.body, `
<div id="hud" hidden>
  <div id="top"><div id="goal"></div><button id="snd" aria-pressed="true" data-t="ui.sound"></button></div>
  <div id="say" role="status" aria-live="polite"></div>
  <div id="bar"><button id="back" hidden data-t="ui.back"></button><button id="all" data-t="ui.documents"></button><button id="hint" data-t="ui.hint"></button></div>
</div>
<div id="spots" hidden></div>
<aside id="read" hidden data-t-label="ui.document"><div id="readt"></div><button id="shut" data-t="ui.putDown"></button></aside>
<section id="docs-all" hidden><select class="lang" data-t-label="ui.language"></select><h2 data-t="ui.documents"></h2><p data-t="ui.documentsIntro"></p><div id="plan"></div><div id="docs"></div><button id="down" data-t="ui.backToRoom"></button></section>
<div id="fade"></div>`);
pickers(); translate();

// spots : [poste, position, décalage du bouton du document]. papers : objets 3D des documents. Les noms viennent des textes : spots.<poste> et read.<poste>.
// tools : [nom, position, fonction, condition], des repères qui agissent sans quitter le centre de la salle. Textes : tools.<nom>.
// Avec true en cinquième, l'outil devient un bouton de la barre du bas : il reste à portée partout, à un poste comme en regardant ailleurs.
// quest : pour un jeu à fouiller, sans étapes ni objectif affiché. { hint() → clé de hints, docs() → clés des documents trouvés }.
let quest = null, asked = '';
export const hintKey = () => 'hints.' + (quest ? quest.hint() : S.stage);
let papers = [], opened = 0, plan = () => '', spots = [], tools = [];
const a = V(0, 0, 0), b2 = V(0, 0, 0), c3 = V(0, 0, 0);
export function setupHud(o) {
  papers = o.papers || []; quest = o.quest || null; plan = o.plan || plan;
  const button = (key, cls, f, to = 'spots') => { const b = document.createElement('button'); b.dataset.t = key; b.textContent = t(key); b.className = cls; b.onclick = f; $(to).append(b); return b; };
  tools = (o.tools || []).map(([k, p, f, when = () => true, bar]) => ({ p, when, bar, b: button('tools.' + k, bar ? '' : 'tool', f, bar ? 'bar' : 'spots') }));
  spots = (o.spots || []).map(([st, p, drop = .3], i) => {
    return { st, p, i, drop, b: button('spots.' + st, '', () => focus(st)), d: button('read.' + st, 'doc3', () => read(i)) };
  });
}

/* Voix : une réplique qui commence par * est une narration, sinon c'est l'IA de l'épisode qui parle. { who, text } fait parler quelqu'un d'autre. */
const queue = []; let talking = 0; export function say(k) { speak(t('lines.' + k)); }
export function speak(lines) { queue.push(...lines); if (!talking) next(); }
function next() { const q = queue.shift(), l = q?.text ?? q, el = $('say'); if (!l) { el.classList.remove('on'); talking = 0; return; } el.replaceChildren(); if (q.who || !l.startsWith('*')) { const b = document.createElement('b'); b.textContent = (q.who || t('ai')) + '  '; el.append(b); } el.append(q.who ? l : l.replace(/^\*/, '')); el.classList.add('on'); talking = setTimeout(next, 1900 + l.length * 48); }
export const hush = () => { queue.length = 0; clearTimeout(talking); talking = 0; };
// S.aside : clé d'un objectif de passage, qui remplace celui de l'étape.
export function goal() { if (quest) { $('goal').hidden = true; return; } const [a, b] = t(S.aside || 'goals.' + S.stage) || ['', '']; $('goal').replaceChildren(a); const s = document.createElement('small'); s.textContent = S.focus && b && !S.aside ? t('tips.' + S.focus) : b; $('goal').append(s); }

/* Documents */
export function read(i) { if (papers[i] && !papers[i].visible) return; opened = i; setHtml($('readt'), t('docs.' + i)); $('read').hidden = false; $('read').scrollTop = 0; sound.click(); frame(true); }
export function shut() { if ($('read').hidden) return; $('read').hidden = true; frame(false); }
export function allDocs(on) {
  $('docs-all').hidden = !on; $('hud').hidden = $('spots').hidden = on; shut(); sound.muffle(on); if (!on) return;
  fillDocs(); $('docs-all').scrollTop = 0; $('down').focus();
}
function fillDocs() {
  setHtml($('plan'), plan(S.stage) || ''); setHtml($('docs'), (quest ? quest.docs().map(k => t('docs.' + k)) : t('docs').slice(0, S.stage + 1)).map((d, i, l) => `<article class="doc${i === l.length - 1 ? ' new' : ''}">${d}</article>`).reverse().join(''));
}

// Changement de langue en cours de partie : l'objectif et les documents suivent, la réplique en cours s'arrête.
onLang(() => { hush(); $('say').classList.remove('on'); goal(); if (!$('read').hidden) setHtml($('readt'), t('docs.' + opened)); if (!$('docs-all').hidden) fillDocs(); });

/* Repères : ce qui se manipule est nommé à l'écran, l'objectif en cours est en rouge */
function place(b, p, stick) {
  a.copy(p).project(cam); const w = innerWidth, h = innerHeight, bw = b.offsetWidth || 90, front = b2.copy(p).applyMatrix4(cam.matrixWorldInverse).z < 0, inside = front && Math.abs(a.x) < .97 && Math.abs(a.y) < .95;
  if (!inside && !stick) { b.style.visibility = 'hidden'; return; } b.style.visibility = 'visible';
  let x = (a.x + 1) / 2 * w - bw / 2, y = (1 - a.y) / 2 * h - 22; if (!inside) { x = b2.x < 0 ? 0 : w; y = h * .38; } // au bord, au-dessus des repères du pupitre
  b.style.transform = `translate(${clamp(x, 8, w - bw - 8)}px,${clamp(y, 150, h - 130)}px)`;
}
export function updateSpots() {
  const free = S.on && !S.focus && S.stage < spots.length;
  for (const o of tools) { if (o.bar) { o.b.hidden = !S.on || !o.when(); continue; } const ok = free && o.when(); o.b.hidden = !ok; if (ok) place(o.b, o.p, false); }
  for (const s of spots) {
    const now = s.i === S.stage; s.b.hidden = !free; s.b.className = now ? 'now' : ''; if (free) place(s.b, s.p, now);
    const ok = S.on && S.focus === s.st && papers[s.i].visible && $('read').hidden && C.p.distanceTo(C.tp) < .3; s.d.hidden = !ok;
    if (ok) { papers[s.i].getWorldPosition(c3); c3.y -= s.drop; place(s.d, c3); }
  }
}

$('shut').onclick = () => shut(); $('back').onclick = () => leave(); $('all').onclick = () => allDocs(true); $('down').onclick = () => allDocs(false);
$('hint').onclick = () => { const k = hintKey(), h = t(k); if (!h) return; if (quest && k !== asked) S.hintAt = 0; asked = k; const i = Math.min(S.hintAt, h.length - 1); if (S.hintAt < h.length) S.hints++; S.hintAt = i + 1; hush(); speak([h[i]]); };
$('back').onclick = leave
