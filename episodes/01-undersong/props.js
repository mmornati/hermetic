// Ce qu'on fouille dans la station : le casque, la boîte à outils, la caisse, la couchette, la mallette, l'affiche, et ce que l'eau cachait.
import * as T from 'three';
import { V, PI, damp } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh, cyl, box, label, txt, act } from '../../engine/build.js';
import { hot } from '../../engine/props.js';
import { thing } from '../../engine/search.js';
import { t, lang } from '../../engine/i18n.js';
import { act as go, game } from '../../engine/game.js';
import { say } from '../../engine/hud.js';
import { DUO, CIRCUITS, FOUND } from './rules.js';
import { M } from './materials.js';
import { M as shared } from './bag.js';
import { RR, CY, crates, helmet } from './room.js';
import { ST, wheels, paper, papers } from './stations.js';
import { look, pick } from './hands.js';

const st = () => game.state, group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
const prop = (o, p, s, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = group(p, x, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(s); g.add(o); return g; }, on = (o, k) => o.layers[k ? 'enableAll' : 'disableAll']();
// une feuille cachée ne doit pas se toucher à travers ce qui la couvre
const reveal = (o, k) => { o.visible = !!k; o.traverse(m => on(m, k)); };
const [A, B] = FOUND, v = { helmet: 0, tools: 0, crate: 0, pillow: 0, case: 0, poster: 0 };
Object.assign(ST, {
  helmet: { at: V(1.4, .56, 3), n: V(-.75, .75, -1), w: 1, h: .95, max: 1.9 }, bench: { at: V(1.86, .98, 1.18), n: V(-1, .72, 0), w: .85, h: .9, max: 1.9 }, crate: { at: V(-1.35, .5, 2.9), n: V(.7, 1.15, -.9), w: 1, h: .95, max: 1.9 },
  bunk: { at: V(-1.9, .9, 1.7), n: V(1, .95, 0), w: 1.75, h: .95, max: 2.3 }, poster: { at: V(-2.1, 1.62, 2), n: V(1, .02, 0), w: 1.1, h: .95, max: 2.2 }, floor: { at: V(.45, .02, 1.3), n: V(0, 1, .55), w: .8, h: .7, max: 1.5 }
});

// 1. le casque de Salomé, et le fusible dessous
const underHelmet = prop(shared.fuse(A), crates[2], .085, -.17, .25, -.1, 0, .5, PI / 2); act(crates[2], 'helmet', () => st().helmet ? look('helmet') : go('flip', 'helmet'));
const zoneA = hot(.3, .16, .3, -.17, .27, -.1, crates[2], 'helmet', () => pick('f' + A));
// 2. la boîte à outils, sur l'établi
const box2 = group(scene, 1.9, .845, 1.12, -PI / 2); mesh(box(.42, .02, .22, .005), M.red, 0, .012, 0, box2); for (const s of [-1, 1]) { mesh(box(.02, .14, .22, .005), M.red, s * .2, .075, 0, box2); mesh(box(.42, .14, .02, .005), M.red, 0, .075, s * .1, box2); } mesh(box(.38, .01, .18, .003), M.rubber, 0, .03, 0, box2);
const lid2 = group(box2, 0, .145, -.11); mesh(box(.43, .035, .23, .012), M.red, 0, .015, .11, lid2); mesh(cyl(.014, .24), M.pipe, 0, .06, .11, lid2).rotation.z = PI / 2; mesh(box(.05, .05, .02), M.brass, 0, 0, .23, lid2);
const inTools = prop(shared.fuse(B), box2, .1, .03, .115, .01, -.5, 0, PI / 2 - .35); mesh(cyl(.012, .22, 10), M.brass, -.1, .05, 0, box2).rotation.set(PI / 2, 0, .5);
hot(.52, .3, .34, 0, .12, 0, box2, 'bench', () => st().tools ? pick('f' + B) : go('flip', 'tools')); hot(1.15, .16, .58, 1.86, .84, 1.42, scene, 'bench', () => look('bench')).rotation.y = -PI / 2;
// 3. la première caisse : un volant de vanne
const lid0 = group(crates[0], 0, .222, 0); mesh(box(.65, .035, .53, .01), M.crate, 0, 0, 0, lid0); mesh(box(.2, .02, .03), M.brass, 0, .024, 0, lid0); mesh(box(.56, .008, .44), M.rubber, 0, .213, 0, crates[0]); const inCrate = prop(shared.wheel(), crates[0], .17, 0, .245, 0, -PI / 2, 0, .4);
act(crates[0], 'crate', () => st().crate ? pick('wheel') : go('flip', 'crate')); act(crates[1], 'decor', () => { crates[1].kick = 1; look('crate'); });
// 4. la couchette : l'oreiller, et la mallette fermée à clé
const pillow = group(scene, -1.93, .84, 2.2); mesh(box(.42, .12, .36, .055), M.panel, 0, 0, 0, pillow); act(pillow, 'bunk', () => st().pillow ? look('pillow') : go('flip', 'pillow'));
const flat = (k, p, x, y, z, ry, w, h) => { const o = paper(k, 'bunk', p, x, y, z, w, h); o.rotation.set(-PI / 2, ry, 0, 'YXZ'); return o; }, hidden = flat(DUO ? 'badge' : 'targets', scene, -1.9, .815, 2.2, PI / 2 + .12, .22, .29);
const trunk = group(scene, -1.93, .8, 1.16, PI / 2); mesh(box(.54, .02, .36, .005), M.pipe, 0, .012, 0, trunk); for (const s of [-1, 1]) { mesh(box(.02, .12, .36, .005), M.pipe, s * .26, .065, 0, trunk); mesh(box(.54, .12, .02, .005), M.pipe, 0, .065, s * .17, trunk); } mesh(box(.5, .01, .32), M.blue, 0, .03, 0, trunk);
const lidT = group(trunk, 0, .125, -.18); mesh(box(.55, .04, .37, .012), M.pipe, 0, .018, .18, lidT); mesh(box(.07, .06, .02), M.brass, 0, 0, .37, lidT); for (const s of [-1, 1]) mesh(box(.03, .045, .375, .004), M.brass, s * .2, .02, .18, lidT); const tag = label(.24, .06, 900, (g, w, h) => { g.fillStyle = '#e8efe6'; g.fillRect(0, 0, w, h); txt(g, 'SALOMÉ', w / 2, h / 2 + 2, 42, '#12282b'); }, .05); tag.rotation.x = -PI / 2; tag.position.set(0, .042, .2); lidT.add(tag);
const journal = flat('journal', trunk, -.13, .07, 0, .04, .2, .27), note = flat('note', trunk, .13, .07, 0, -.06, .2, .27); const lock = thing(hot(.6, .2, .42, 0, .1, 0, trunk, 'bunk'), 'bunk', 'case', () => look('locked')); hot(.55, .1, 1.7, -1.95, .74, 1.6, scene, 'bunk', () => look('bunk'));
// 5. l'affiche, collée sur une des marques
const poster = group(scene, 0, 0, 0); { const a = 172 * PI / 180, r = RR - .37; poster.position.set(Math.cos(a) * r, CY + Math.sin(a) * r, 2); poster.lookAt(0, 1.55, .6); } poster.home = poster.position.y; poster.turn = poster.rotation.clone();
const art = label(.86, .62, 640, (g, w, h) => {
  g.fillStyle = '#d9d3b8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f5a66'; g.lineWidth = 3; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#1f5a66'; g.beginPath(); g.moveTo(70, h * .52); g.bezierCurveTo(w * .3, h * .2, w * .62, h * .3, w - 60, h * .5); g.bezierCurveTo(w * .62, h * .66, w * .3, h * .74, 70, h * .52); g.fill();
  ['#ff5a3c', '#b8cc30', '#24b4bc', '#8f52d8'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(w * (.34 + i * .11), h * .5, 13, 0, 7); g.fill(); }); txt(g, t('room.poster').toLocaleUpperCase(lang), w / 2, h * .86, 34, '#1f3b40');
}, .02); art.material.color.setHex(0x9a9a90); poster.add(art); for (const s of [-1, 1]) mesh(box(.12, .04, .006), M.crate, s * .4, .3, .004, poster).rotation.z = s * .7; act(art, 'poster', () => st().poster ? look('posterDown') : go('flip', 'poster'));
const bare = hot(.7, .6, .08, poster.position.x, poster.position.y, 2, scene, 'poster', () => look(st().stage > 2 ? 'mark' : 'bare')); bare.rotation.copy(poster.turn);
// 6. la clé, au fond de l'eau
const sunk = prop(shared.key(), scene, .1, .45, .045, 1.3, -PI / 2, 0, .7), zoneK = hot(.36, .12, .36, .45, .06, 1.3, scene, 'floor', () => pick('key'));

// Les plaques des machines, seulement quand le joueur est seul : à deux, ces chiffres sont à la surface.
export const plates = [];
if (!DUO) {
  const pump = group(scene, 1.72, 0, .42, -PI / 2); mesh(cyl(.19, .5, 32), M.blue, 0, .3, 0, pump).rotation.z = PI / 2; for (const s of [-1, 1]) { mesh(cyl(.21, .05, 32), M.brass, s * .24, .3, 0, pump).rotation.z = PI / 2; mesh(box(.08, .14, .3), M.dark, s * .17, .07, 0, pump); } mesh(cyl(.05, 1.05, 18), M.pipe, 0, .92, -.12, pump); mesh(box(.3, .16, .06), M.dark, 0, .36, .17, pump);
  const rack = group(scene, -1.88, 0, -2.0, PI / 2 - .25), desk = group(scene, 0, .72, -3.35);
  [[scene, -2.13, 2.2, -.67, 0, PI / 2, .26, 'light'], [pump, 0, .36, .204, 0, 0, .28, 'pump'], [rack, 0, 1.68, .268, 0, 0, .3, 'radio'], [desk, -.55, -.32, .062, 0, 0, .34, 'sonar']].forEach(([p, x, y, z, rx, ry, w, k], i) => {
    const l = label(w, w * .3, 900 * .28 / w, (g, W, H) => { g.fillStyle = '#d8c48e'; g.fillRect(0, 0, W, H); g.strokeStyle = '#3a2a10'; g.lineWidth = 3; g.strokeRect(6, 6, W - 12, H - 12); txt(g, `${t('room.circuits.' + i).toLocaleUpperCase(lang)}  ${CIRCUITS[i]} W`, W / 2, H / 2 + 3, 36, '#2a1c08'); }, .12); l.material.color.setHex(0xb8b0a0); l.position.set(x, y, z); l.rotation.set(rx, ry, 0); p.add(l); plates.push(l);
    const h = hot(w + .14, w * .3 + .14, .06, x, y, z, p, 'decor', () => say('plate.' + k)); h.rotation.set(rx, ry, 0);
  });
}
export const toFind = { helmet: underHelmet, tools: inTools, wheel: inCrate, sheet: hidden, journal, note, key: sunk, ...Object.fromEntries(plates.map((p, i) => ['plate' + i, p])) };
export const moving = [box2, pillow, trunk, poster, sunk, ...crates];

export function show(s, now) {
  const took = s.took[0]; underHelmet.visible = !!s.helmet && !took.includes('f' + A); on(zoneA, underHelmet.visible); inTools.visible = !took.includes('f' + B); inCrate.visible = !!s.crate && !took.includes('wheel'); sunk.visible = s.stage > 1 && !took.includes('key'); on(zoneK, sunk.visible); reveal(hidden, s.pillow); reveal(journal, s.case); reveal(note, s.case); on(lock, !s.case); wheels[1].visible = !!s.wheel; on(bare, s.poster);
  if (now) for (const k in v) v[k] = s[k];
}
export function step(d, s) {
  for (const k in v) v[k] = damp(v[k], s[k], k === 'poster' ? 2 : 4, d);
  helmet.position.set(-.08 + v.helmet * .16, .21 + v.helmet * .02, v.helmet * .12); helmet.rotation.z = -v.helmet * 1.25; lid2.rotation.x = -v.tools * 1.85; lid0.position.set(-v.crate * .3, .222 + v.crate * .02, -v.crate * .16); lid0.rotation.z = v.crate * .75; pillow.position.set(-1.93, .84 + Math.sin(v.pillow * PI) * .12, 2.2 - v.pillow * .42); pillow.rotation.y = v.pillow * .5; lidT.rotation.x = -v.case * 1.9;
  poster.position.y = poster.home - v.poster * .62; poster.rotation.z = poster.turn.z + v.poster * .5; poster.position.x = -2.23 + v.poster * .28;
}
export { papers };
