// Ce qu'on fouille dans la tour : l'établi et sa liasse, le volet derrière le balancier, la main du Jacquemart, le coffre ouvert.
import * as T from 'three';
import { V, PI, damp } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh, box, cyl, label, mergeInto } from '../../engine/build.js';
import { hot } from '../../engine/props.js';
import { thing } from '../../engine/search.js';
import { act, game } from '../../engine/game.js';
import { M, FACE, HALF } from './materials.js';
import { group, gear, jack, pendulum, weights, sheets, BENCH, PILE } from './tower.js';
import { look, read, pick, taken, sheet, chest, counter } from './stations.js';
import { hidden, onBench } from './rules.js';

const s = () => game.state, B = (w, h, d, m, x, y, z, p, r = .012) => mesh(box(w, h, d, r), m, x, y, z, p), hold = (o, x, y, z, k, p) => { const g = group(x, y, z, 0, p); g.scale.setScalar(k); g.add(o); return g; }, lathe = (pts, n = 36) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), n);
const std = o => new T.MeshStandardMaterial({ roughness: .4, ...o }), gold = std({ color: 0xf0b84a, metalness: .35, roughness: .32, envMapIntensity: 1.6, emissive: 0x4a2c04 }), rose = std({ color: 0xe88a58, metalness: .35, roughness: .32, envMapIntensity: 1.5, emissive: 0x3a1404 }), scarlet = std({ color: 0xe0301e, emissive: 0x500a04 }), bone = std({ color: 0xe8dfc6, roughness: .55, emissive: 0x3a3020 }), chrome = std({ color: 0xc8ced6, metalness: .35, roughness: .35, envMapIntensity: 1.5 }), felt = std({ color: 0x5a1f2a, roughness: .95 });

// Les objets du sac : chacun tient dans une sphère de rayon 1, sa face vers +z
export const items = {
  key() { const g = new T.Group(); mesh(new T.TorusGeometry(.27, .065, 12, 32), gold, 0, .55, 0, g); mesh(cyl(.065, 1.05, 16), gold, 0, -.22, 0, g); mesh(cyl(.1, .09, 16), gold, 0, .26, 0, g); for (const [y, w] of [[-.68, .32], [-.48, .22]]) B(w, .13, .07, gold, w / 2, y, 0, g); return g; },
  oil() { const g = new T.Group(); mesh(lathe([[0, -.7], [.48, -.7], [.5, -.62], [.42, -.3], [.12, .02], [.1, .12], [0, .12]]), rose, -.1, 0, 0, g); const n = group(-.1, .1, 0, 0, g); n.rotation.z = -.55; mesh(cyl(.022, .85, 14, .075), gold, 0, .42, 0, n); const h = mesh(new T.TorusGeometry(.24, .04, 10, 28, PI * 1.2), gold, -.52, -.28, 0, g); h.rotation.z = PI * .42; return g; },
  wedge() { const g = new T.Group(), w = new T.Shape([[-.62, -.3], [.72, -.3], [.72, -.18], [-.62, .42]].map(p => new T.Vector2(...p))), e = new T.ExtrudeGeometry(w, { depth: .4, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }); e.translate(0, 0, -.2); mesh(e, bone, 0, 0, 0, g); mesh(cyl(.11, .06, 20), scarlet, -.36, -.02, .23, g).rotation.x = PI / 2; return g; },
  handle() { const g = new T.Group(); mesh(cyl(.09, 1.15, 18), chrome, 0, -.12, 0, g); mesh(new T.SphereGeometry(.27, 28, 20), scarlet, 0, .62, 0, g); B(.3, .24, .3, gold, 0, -.72, 0, g, .03); return g; },
  bar() { const g = new T.Group(), q = group(0, 0, 0, 0, g); q.rotation.z = -.55; B(.3, 1.6, .15, rose, 0, 0, 0, q, .04); mesh(new T.SphereGeometry(.17, 22, 16), scarlet, 0, .72, .14, q); mesh(cyl(.09, .18, 18), gold, 0, -.66, .04, q).rotation.x = PI / 2; return g; }
};

// L'établi d'Agathe, contre le mur : la liasse et sa trace dans la poussière, un tiroir fermé à clé
const E = group(BENCH.x, 0, BENCH.z, -PI / 2), H = BENCH.y; export const drawer = group(.12, H - .15, 0, 0, E);
{ B(1.4, .06, .66, M.wood, 0, H - .03, 0, E); for (const x of [-.62, .62]) for (const z of [-.26, .26]) B(.08, H - .06, .08, M.beam, x, (H - .06) / 2, z, E); B(1.24, .04, .52, M.wood, 0, .2, 0, E); for (const x of [-.24, .48]) B(.06, .2, .56, M.beam, x, H - .16, 0, E); B(.36, .2, .03, M.beam, -.46, H - .16, .27, E);
  B(.62, .19, .03, M.wood, 0, 0, .29, drawer); B(.6, .02, .5, felt, 0, -.085, .03, drawer); for (const x of [-.3, .3]) B(.02, .13, .5, M.beam, x, -.03, .03, drawer); mesh(cyl(.03, .02, 22), M.brass, 0, .02, .31, drawer).rotation.x = PI / 2; B(.012, .028, .01, M.black, 0, .02, .322, drawer, .002); mesh(new T.TorusGeometry(.04, .008, 8, 22, PI), M.brass, 0, -.045, .312, drawer).rotation.z = PI;
  const w = gear(.13, 16, .03, 5, M.brass); w.position.set(.2, H + .02, -.14); w.rotation.x = -PI / 2; E.add(w); const k = gear(.08, 12, .025, 4, M.copper); k.position.set(.36, H + .016, -.02); k.rotation.x = -PI / 2; E.add(k); B(.16, .1, .14, M.iron, .56, H + .05, .12, E); B(.05, .12, .16, M.iron, .5, H + .15, .12, E); B(.05, .12, .16, M.iron, .6, H + .15, .12, E); mesh(cyl(.012, .24, 10), M.brass, .7, H + .1, .12, E).rotation.x = PI / 2; mesh(cyl(.05, .13, 20), M.copper, .56, H + .065, -.18, E); for (const a of [-.2, .1, .35]) { const q = mesh(cyl(.007, .26, 8), M.beam, .56 + a * .08, H + .2, -.18, E); q.rotation.z = a; }
  const l = label(.38, .32, 500, (g, w, h) => { const q = g.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, w / 2); q.addColorStop(0, '#8f887aaa'); q.addColorStop(.7, '#857e7080'); q.addColorStop(1, '#857e7000'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.clearRect(w / 2 - 62, h / 2 - 48, 124, 96); }, 0); l.material.transparent = true; l.material.depthWrite = false; l.rotation.set(-PI / 2, 0, -.05); l.position.set(PILE.z - BENCH.z, H + .003, BENCH.x - PILE.x); E.add(l); }
{ const l = new T.PointLight(0xffb468, 3.2, 3, 1.5); l.position.set(.1, 1.75, .25); E.add(l); mesh(new T.ConeGeometry(.13, .13, 24, 1, true), M.brass, .1, 1.86, .25, E).castShadow = false; mesh(cyl(.012, .6, 8), M.iron, .1, 1.94, -.05, E).rotation.x = PI / 2; mesh(new T.SphereGeometry(.035, 14, 10), new T.MeshBasicMaterial({ color: new T.Color(4, 2.4, 1) }), .1, 1.8, .25, E).castShadow = false; }
export const oil = hold(items.oil(), .14, .02, .1, .11, drawer), notice = sheet('wheels', 'bench', drawer, -.13, -.055, .1, 0, .22, .28); notice.rotation.x = -PI / 2 + .25;
export const pile = thing(hot(.42, .14, .42, PILE.z - BENCH.z, H + .06, 0, E), 'bench', 'pile', () => onBench(s().t) ? read('bolts') : look('dust'));
thing(hot(.68, .2, .05, 0, 0, .33, drawer), 'bench', 'drawer', () => look(s().drawer ? 'drawerOpen' : 'drawer')); export const oilZone = hot(.24, .24, .26, .16, .03, .1, drawer, 'bench', () => pick('oil')); thing(hot(.7, .3, .5, .35, H + .13, 0, E), 'bench', 'tools', () => look('tools'));
const flying = sheets.map(o => hot(.3, .4, .12, 0, 0, 0, o, 'decor', () => look('flying')));

// Le volet, dans la pierre, à l'endroit où passe la lentille du balancier
const N = group(2.34, 1.28, FACE.z + .01), hatch = group(-.19, 0, .06, 0, N); { B(.5, .5, .04, M.iron, 0, 0, 0, N); B(.36, .36, .03, std({ color: 0x4a1822, roughness: .95, emissive: 0x2a0a08 }), 0, 0, .012, N); for (const [w, h, x, y] of [[.5, .06, 0, .22], [.5, .06, 0, -.22], [.06, .5, .22, 0], [.06, .5, -.22, 0]]) B(w, h, .1, M.brass, x, y, .04, N); B(.36, .02, .1, felt, 0, -.17, .06, N); B(.38, .38, .025, M.dark, .19, 0, .03, hatch); mesh(new T.TorusGeometry(.04, .009, 8, 24), M.brass, .31, 0, .05, hatch); for (const y of [-.12, .12]) B(.3, .03, .012, M.brass, .17, y, .045, hatch); }
export const wedge = hold(items.wedge(), 0, -.07, .08, .19, N); thing(hot(.5, .5, .16, 0, 0, .06, N), 'niche', 'niche', () => !s().niche ? act('niche') : taken('wedge') ? look('empty') : hidden(s().t) ? look('bob') : act('take', 'wedge'));
thing(hot(.66, .66, .16, 0, -3.95, 0, pendulum), 'niche', 'bob', () => look(hidden(s().t) ? 'bob' : 'pendulum'));

// La main gauche du Jacquemart, grippée sur une poignée rouge
export const handle = hold(items.handle(), 0, .045, 0, .15, jack.hand); thing(hot(.75, 1.75, .5, 0, .95, -.02, jack), 'jack', 'jack', () => look(s().oiled ? 'jackHappy' : 'jack')); thing(hot(.26, .34, .28, 0, .05, 0, jack.hand), 'jack', 'jack', () => s().oiled ? taken('handle') ? look('jackHappy') : act('take', 'handle') : look('fist'));

// Dans le coffre : une barrette de cuivre et une lettre, appuyées sur le couvercle
export const bar = hold(items.bar(), -.26, 1.12, -.02, .16, chest); bar.rotation.x = -.25; bar.children[0].children[0].rotation.z = -.9;
export const letter = group(.24, 1.14, -.04, 0, chest); letter.rotation.x = -.35; { const l = label(.34, .24, 700, (g, w, h) => { g.fillStyle = '#efe8d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#29364aaa'; for (let i = 0; i < 6; i++) g.fillRect(20, 24 + i * 20, (w - 40) * (.7 + .3 * Math.sin(i * 5)), 5); g.fillStyle = '#a62b12'; g.beginPath(); g.arc(w - 36, h - 28, 15, 0, 7); g.fill(); }, .04); l.material.color.setHex(0xb8b8b0); letter.add(l); B(.35, .25, .008, bone, 0, 0, -.008, letter, .002); }
export const inside = [hot(.4, .4, .3, -.27, 1.16, 0, chest, 'sky', () => pick('bar')), hot(.42, .34, .3, .24, 1.16, 0, chest, 'sky', () => read('letter'))];

// Ce qui répond sans rien cacher
hot(1.4, 2.3, .16, .55, 1.15, HALF - .1, scene, 'decor', () => look('door')); hot(.56, .84, .36, 0, .42, 0, counter, 'decor', () => look('counter')); weights.forEach(w => hot(.32, .6, .32, 0, -.25, 0, w, 'decor', () => look('weights')));

mergeInto(E, [drawer]); mergeInto(drawer, [oil, notice]); mergeInto(N, [hatch, wedge]); mergeInto(hatch);
export const station = { bench: { at: V(BENCH.x - .3, .5, BENCH.z), n: V(-1, 1.15, 0), w: 1.35, h: 1.5, max: 2.4 }, niche: { at: V(2.2, 1.1, FACE.z + .1), n: V(-.03, .03, 1), w: 1.7, h: 1.45, min: 2.7, max: 2.9 }, jack: { at: V(-2.6 + .2, 1.02, 2.7 - .16), n: V(Math.sin(PI * .72 + .3), .12, Math.cos(PI * .72 + .3)), w: 1, h: 1.55, max: 2.4 } };
export const moving = [E, drawer, N, hatch], toFind = { oil, wheels: notice, wedge, handle, bar, letter }, v = { drawer: 0, niche: 0, hand: 0 };
const on = (o, k) => o.layers[k ? 'enableAll' : 'disableAll']();
export function showProps(st, now) {
  oil.visible = !!st.drawer && !taken('oil'); notice.visible = !!st.drawer; on(oilZone, oil.visible); wedge.visible = !!st.niche && !taken('wedge'); handle.visible = !taken('handle'); bar.visible = !!st.chest && !taken('bar'); letter.visible = !!st.chest; on(inside[0], bar.visible); on(inside[1], st.chest); flying.forEach(o => on(o, !onBench(st.t)));
  if (now) Object.assign(v, { drawer: st.drawer, niche: st.niche, hand: st.oiled });
}
export function stepProps(d, st) {
  v.drawer = damp(v.drawer, st.drawer, 3, d); v.niche = damp(v.niche, st.niche, 3, d); v.hand = damp(v.hand, st.oiled, 2, d);
  drawer.position.z = v.drawer * .32; hatch.rotation.y = -v.niche * 2.1; jack.fingers.forEach(f => { f.rotation.z = -f.s * (-.12 + v.hand * 1.3); });
}
