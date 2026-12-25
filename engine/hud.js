// Interface posée sur la 3D : consigne, sous-titres, repères, documents, indices.
import { $, V, S, clamp } from './core.js';
import { cam, frame } from './render.js';
import { C, focus, leave } from './player.js';
import { sound } from './sound.js';

document.body.insertAdjacentHTML('beforeend', `
<div id="hud" hidden>
  <div id="top"><div id="goal"></div><button id="snd" aria-pressed="true">Son</button></div>
  <div id="say" role="status" aria-live="polite"></div>
  <div id="bar"><button id="back" hidden>Reculer</button><button id="all">Documents</button><button id="hint">Indice</button></div>
</div>
<div id="spots" hidden></div>
<aside id="read" hidden aria-label="Document"><div id="readt"></div><button id="shut">Reposer</button></aside>
<section id="docs-all" hidden><h2>Documents</h2><p>Copie de tout ce qui est utile jusqu'ici. Les originaux sont dans la salle, à côté de chaque poste.</p><div id="plan"></div><div id="docs"></div><button id="down">Retour à la salle</button></section>
<div id="fade"></div>`);

// story : textes de l'épisode. spots : [nom, poste, position, texte du bouton du document, décalage]. papers : objets 3D des documents.
let story, papers = [], plan = () => '', spots = [];
const a = V(0, 0, 0), b2 = V(0, 0, 0), c3 = V(0, 0, 0);
export function setupHud(o) {
  ({ story, papers, plan } = o);
  spots = o.spots.map(([name, st, p, doc, drop = .3], i) => {
    const button = (text, cls, f) => { const b = document.createElement('button'); b.textContent = text; b.className = cls; b.onclick = f; $('spots').append(b); return b; };
    return { st, p, i, drop, b: button(name, '', () => focus(st)), d: button(doc, 'doc3', () => read(i)) };
  });
}

/* Voix : une réplique qui commence par * est une narration, sinon c'est l'IA de l'épisode qui parle. */
const queue = []; let talking = 0; export function say(k) { for (const l of [].concat(story.LINES[k] || k)) queue.push(l); if (!talking) next(); }
function next() { const l = queue.shift(), el = $('say'); if (!l) { el.classList.remove('on'); talking = 0; return; } el.replaceChildren(); if (!l.startsWith('*')) { const b = document.createElement('b'); b.textContent = story.AI + '  '; el.append(b); } el.append(l.replace(/^\*/, '')); el.classList.add('on'); talking = setTimeout(next, 1900 + l.length * 48); }
export const hush = () => { queue.length = 0; clearTimeout(talking); talking = 0; };
export function goal() { const [a, b] = story.GOALS[S.stage] || ['', '']; $('goal').replaceChildren(a); const s = document.createElement('small'); s.textContent = !S.focus ? b : story.TIPS[S.focus]; $('goal').append(s); }

/* Documents */
export function read(i) { if (!papers[i].visible) return; $('readt').innerHTML = story.DOCS[i]; $('read').hidden = false; $('read').scrollTop = 0; sound.click(); frame(true); }
export function shut() { if ($('read').hidden) return; $('read').hidden = true; frame(false); }
export function allDocs(on) {
  $('docs-all').hidden = !on; $('hud').hidden = $('spots').hidden = on; shut(); sound.muffle(on); if (!on) return;
  $('plan').innerHTML = plan(S.stage); $('docs').innerHTML = story.DOCS.slice(0, S.stage + 1).map((d, i) => `<article class="doc${i === S.stage ? ' new' : ''}">${d}</article>`).reverse().join('');
  $('docs-all').scrollTop = 0; $('down').focus();
}

/* Repères : ce qui se manipule est nommé à l'écran, l'objectif en cours est en rouge */
function place(b, p, stick) {
  a.copy(p).project(cam); const w = innerWidth, h = innerHeight, bw = b.offsetWidth || 90, front = b2.copy(p).applyMatrix4(cam.matrixWorldInverse).z < 0, inside = front && Math.abs(a.x) < .97 && Math.abs(a.y) < .95;
  if (!inside && !stick) { b.style.visibility = 'hidden'; return; } b.style.visibility = 'visible';
  let x = (a.x + 1) / 2 * w - bw / 2, y = (1 - a.y) / 2 * h - 22; if (!inside) { x = b2.x < 0 ? 0 : w; y = h * .5; }
  b.style.transform = `translate(${clamp(x, 8, w - bw - 8)}px,${clamp(y, 150, h - 130)}px)`;
}
export function updateSpots() {
  const free = S.on && !S.focus && S.stage < spots.length;
  for (const s of spots) {
    const now = s.i === S.stage; s.b.hidden = !free; s.b.className = now ? 'now' : ''; if (free) place(s.b, s.p, now);
    const ok = S.on && S.focus === s.st && papers[s.i].visible && $('read').hidden && C.p.distanceTo(C.tp) < .3; s.d.hidden = !ok;
    if (ok) { papers[s.i].getWorldPosition(c3); c3.y -= s.drop; place(s.d, c3); }
  }
}

$('shut').onclick = () => shut(); $('back').onclick = () => leave(); $('all').onclick = () => allDocs(true); $('down').onclick = () => allDocs(false);
$('hint').onclick = () => { const h = story.HINTS[S.stage]; if (!h) return; const i = Math.min(S.hintAt, h.length - 1); if (S.hintAt < h.length) S.hints++; S.hintAt = i + 1; hush(); say(h[i]); };
$('back').onclick = leave
