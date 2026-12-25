// Pour les jeux à fouiller : le sac, l'examen d'un objet en main, et son usage sur ce qu'on touche.
// Un objet du sac s'examine d'abord (il tourne sous le doigt), puis « Utiliser » le garde en main : le prochain objet touché le reçoit.
// Textes : items.<nom>.name et items.<nom>.text.
import * as T from 'three';
import { $, clamp, damp, time } from './core.js';
import { cam, R, scene } from './render.js';
import { act as touchable } from './build.js';
import { C } from './player.js';
import { sound } from './sound.js';
import { t, translate, onLang } from './i18n.js';
import { addHtml } from './html.js';
import { act, game } from './game.js';

let once = false, mine = () => game.state?.bag || [], makers = {}, shown = null, look = null, spin = { x: 0, y: 0, tx: 0, ty: 0 };
export const hand = { item: null }; // l'objet prêt à servir
const pictures = {}, holder = new T.Group(), light = new T.PointLight(0xfff0dc, 0, .55, 1.2);

// items : { nom: () => groupe }, un objet tenant dans une sphère de rayon 1 et dont la face est tournée vers +z.
// bag : le sac de ce joueur, si la partie en compte deux.
// once : après un essai, l'objet retourne au sac. Sans cela, il reste en main.
export function setupSearch({ items, bag, once: o }) {
  makers = items; once = !!o; mine = bag || mine; cam.add(holder); holder.position.set(0, .016, -.31); holder.scale.setScalar(.075); holder.visible = false; light.position.set(.15, .18, -.08); cam.add(light);
  const veil = new T.Mesh(new T.PlaneGeometry(6, 6), new T.MeshBasicMaterial({ color: 0x020206, transparent: true, opacity: 0, depthWrite: false })); veil.position.z = -.395; veil.renderOrder = 20; veil.visible = false; cam.add(veil); holder.veil = veil;
  addHtml($('hud'), '<div id="bag" role="group" data-t-label="ui.bag" hidden></div><div id="look" hidden><h2 id="look-name"></h2><p id="look-text"></p><div class="row"><button id="look-use" class="go" data-t="ui.use"></button><button id="look-stow" data-t="ui.stow"></button></div></div><div id="held" role="status" hidden></div>'); translate();
  $('look-stow').onclick = () => stow(); $('look-use').onclick = () => hold(shown); addEventListener('keydown', e => { if (e.key === 'Escape' && (shown || hand.item)) { e.stopImmediatePropagation(); stow(); } }, true);
  $('back').addEventListener('click', stow); onLang(() => { showBag(); words(); });
}
// Une petite photo de l'objet, prise une seule fois, pour le bouton du sac.
function picture(name) {
  if (pictures[name]) return pictures[name];
  const n = 128, s = new T.Scene(), eye = new T.PerspectiveCamera(30, 1, .1, 20), target = new T.WebGLRenderTarget(n, n, { samples: 4 }), key = new T.DirectionalLight(0xfff2e0, 3.2), o = makers[name](); s.environment = scene.environment; s.environmentIntensity = .7; key.position.set(1, 2, 3); o.rotation.set(.25, -.35, 0); s.add(o, key, new T.HemisphereLight(0xffffff, 0x554466, 1.3)); eye.position.z = 4.3;
  const clear = R.getClearAlpha(), px = new Uint8Array(n * n * 4); R.setClearAlpha(0); R.setRenderTarget(target); R.clear(); R.render(s, eye); R.readRenderTargetPixels(target, 0, 0, n, n, px); R.setRenderTarget(null); R.setClearAlpha(clear); target.dispose();
  const c = document.createElement('canvas'), g = (c.width = c.height = n, c.getContext('2d')), d = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let k = 0, a = ((n - 1 - y) * n + x) * 4, b = (y * n + x) * 4; k < 4; k++) d.data[b + k] = k < 3 ? 255 * (px[a + k] / 255) ** .4545 : px[a + k]; g.putImageData(d, 0, 0); return pictures[name] = c;
}
export function showBag() {
  const bag = mine(); if (hand.item && !bag.includes(hand.item)) hand.item = null; if (shown && !bag.includes(shown)) close();
  $('bag').replaceChildren(...bag.map(name => { const b = document.createElement('button'); b.dataset.item = name; b.setAttribute('aria-label', t(`items.${name}.name`)); b.setAttribute('aria-pressed', String(hand.item === name)); b.append(picture(name)); b.onclick = () => shown === name ? stow() : examine(name); return b; })); $('bag').hidden = !bag.length; words();
}
function words() { const h = hand.item; $('held').hidden = !h || !!shown; if (h) $('held').textContent = t('ui.inHand', { name: t(`items.${h}.name`) }); if (shown) { $('look-name').textContent = t(`items.${shown}.name`); $('look-text').textContent = t(`items.${shown}.text`); } }
export function examine(name) {
  close(); hand.item = null; shown = name; look = makers[name](); holder.add(look); spin = { x: .15, y: -.9, tx: .15, ty: 0 }; holder.visible = holder.veil.visible = true; $('look').hidden = false; sound.click();
  look.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.renderOrder = 21; } }); C.grab = (x, y) => { spin.ty += x * .011; spin.tx = clamp(spin.tx + y * .011, -1.5, 1.5); }; showBag();
}
function close() { if (!shown) return; shown = null; holder.remove(look); look = null; holder.visible = holder.veil.visible = false; $('look').hidden = true; C.grab = null; }
function hold(name) { close(); hand.item = name; sound.click(); showBag(); }
export function stow() { if (!shown && !hand.item) return; close(); hand.item = null; sound.click(); showBag(); }
export const resetSearch = () => { close(); hand.item = null; showBag(); };

// Un objet de la pièce qu'on peut toucher : f sans rien en main, sinon l'objet tenu lui est proposé. st : son poste, ou 'decor' pour agir de n'importe où.
export const thing = (o, st, name, f) => touchable(o, st, () => { if (!hand.item) return f?.(); const item = hand.item; if (once) { hand.item = null; showBag(); } act('use', [item, name]); });

export function updateSearch(d) {
  if (shown) { spin.x = damp(spin.x, spin.tx, 12, d); spin.y = damp(spin.y, spin.ty, 9, d); holder.rotation.set(spin.x, spin.y + Math.sin(time.now * .7) * .04, 0, 'XYZ'); }
  holder.veil.material.opacity = damp(holder.veil.material.opacity, shown ? .72 : 0, 9, d); light.intensity = shown ? .65 : 0;
}
