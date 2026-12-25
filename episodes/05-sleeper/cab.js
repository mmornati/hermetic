// La locomotive, pour le deuxième joueur : un pupitre, une grande vitre, et la voie devant.
import * as T from 'three';
import { V, PI, damp } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh, box, cyl, label, txt, mergeInto } from '../../engine/build.js';
import { hot, paper, dial } from '../../engine/props.js';
import { thing } from '../../engine/search.js';
import { act, game } from '../../engine/game.js';
import { t } from '../../engine/i18n.js';
import { items, look, read, pick, taken, postcards } from './berths.js';
import { makeMaterials } from './materials.js';
import { makePanels } from './panels.js';
import { group, glow } from './carriage.js';

const X = 1.4, Z0 = -1.75, Z1 = 1.3, H = 2.35;
export function makeCab(set) {
  const root = group(scene), M = makeMaterials(), P = makePanels(M), B = (w, h, d, m, x, y, z, p = root, r = .012) => mesh(box(w, h, d, r), m, x, y, z, p);
  const wall = (w, h, x, y, z, ry, m = M.green) => { const o = mesh(new T.PlaneGeometry(w, h), m, x, y, z, root); o.rotation.y = ry; return o; };
  const f = mesh(new T.PlaneGeometry(2 * X, Z1 - Z0), M.hull, 0, 0, (Z0 + Z1) / 2, root); f.rotation.x = -PI / 2; const c = mesh(new T.PlaneGeometry(2 * X, Z1 - Z0), M.cream, 0, H, (Z0 + Z1) / 2, root); c.rotation.x = PI / 2;
  wall(2 * X, H, 0, H / 2, Z1, PI); for (const s of [-1, 1]) { wall(Z1 - Z0, 1.05, s * X, .525, (Z0 + Z1) / 2, -s * PI / 2); wall(Z1 - Z0, .3, s * X, H - .15, (Z0 + Z1) / 2, -s * PI / 2); for (const z of [Z0, -.42, .55, Z1]) B(.1, 1.1, z === -.42 ? .12 : .16, M.green, s * X, 1.55, z); for (const y of [1.06, 2.04]) B(.1, .05, Z1 - Z0, M.dark, s * X, y, (Z0 + Z1) / 2); }
  // le nez : deux vitres, un montant central, des rivets
  wall(2 * X, 1.12, 0, .56, Z0, 0); wall(2 * X, .3, 0, H - .15, Z0, 0); for (const x of [-X + .05, 0, X - .05]) B(x ? .14 : .09, 1, .12, M.green, x, 1.58, Z0); for (const y of [1.1, 2.06]) { B(2 * X, .07, .14, M.dark, 0, y, Z0); for (let i = 0; i < 18; i++) mesh(new T.SphereGeometry(.011, 8, 6), M.brass, -1.3 + i * .153, y, Z0 + .075, root); } B(2.5, .5, 1.3, M.iron, 0, .72, Z0 - .72); B(2.56, .04, 1.36, M.black, 0, .98, Z0 - .72); for (const s of [-1, 1]) { mesh(cyl(.17, .16, 32), M.brass, s * .72, 1.05, Z0 - 1.2, root).rotation.x = PI / 2; glow(root, 0xffe2b0, 1.3, s * .72, 1.05, Z0 - 1.34).material.opacity = .35; }
  const wipers = [-1, 1].map(s => { const w = group(root, s * .64, 1.14, Z0 - .07); B(.012, .62, .012, M.black, 0, .31, 0, w); return w; });
  // le pupitre
  const D = group(root, 0, .92, Z0 + .42); B(2.72, .1, .62, M.dark, 0, -.02, 0, D); B(2.72, .025, .05, M.brass, 0, .02, .31, D); B(2.6, .84, .4, M.green, 0, -.48, -.06, D); for (const x of [-.86, 0, .86]) B(.72, .6, .02, M.hull, x, -.5, .15, D);
  const tilt = (x, y, w, h) => { const g = group(D, x, y, -.04); g.rotation.x = -.72; B(w, h, .06, M.dark, 0, 0, -.05, g); return g; };
  const L = tilt(-.78, .25, 1, .44); L.position.x = -.86; P.levers(group(L, -.1)); P.pace(group(root, 1.05, 1.62, Z0 + .13)); const S = tilt(.86, .29, .8, .52); P.switches(group(S), false);
  const speed = group(D, -.12, .2, -.16); speed.rotation.x = -.35; mesh(cyl(.17, .06, 44), M.brass, 0, 0, 0, speed).rotation.x = PI / 2; let shown = -1; const face = label(.3, .3, 1000, (g, w, h) => dial(g, w, h, { v: Math.min(10, Math.max(0, shown)), name: t('room.speed'), face: '#f3ead2', ink: '#17324a' }), .3); face.material.transparent = true; face.position.z = .033; speed.add(face);
  const K = group(D, .27, .16, .06); K.rotation.x = -.6; K.scale.setScalar(.85); P.brake(K);
  for (const [k, st, x] of [['levers', 'line', -.82], ['rule', 'brake', -.12]]) P.sheet(k, st, D, x, .06, .2, 0, 0, .19, .24).rotation.set(-1.3, 0, .05 - x * .08);
  // deux tuyaux, une corde de sifflet, une lampe
  for (const [x, r] of [[-1.2, .03], [-1.1, .02], [1.2, .03]]) mesh(cyl(r, 1.0, 14), M.brass, x, 2.22, .4, root).rotation.x = PI / 2; const bulb = mesh(new T.SphereGeometry(.05, 18, 12), new T.MeshBasicMaterial({ color: new T.Color(3, 1.7, .7) }), 0, H - .1, .1, root); bulb.castShadow = false; mesh(cyl(.09, .04, 24), M.brass, 0, H - .03, .1, root); glow(root, 0xffa040, .6, 0, H - .12, .1).material.opacity = .4;
  const lamp = new T.PointLight(0xffb060, 4, 5, 1.5); lamp.position.set(0, 2.05, .1); const desk = new T.PointLight(0xffc078, .55, 1.9, 1.4); desk.position.set(0, 1.75, -.85); scene.add(lamp, desk);
    // derrière : une armoire et son carnet de bord, un banc, une cafetière, une caisse à outils
  const back = group(root, 0, 0, Z1 - .02, PI), F = { moving: [] }, k = group(back, .92, 0, .14); B(.6, 1.7, .03, M.iron, 0, .95, -.12, k); for (const s of [-1, 1]) B(.03, 1.7, .26, M.hull, s * .3, .95, 0, k); for (const y of [.1, .85, 1.35, 1.8]) B(.6, .03, .26, M.hull, 0, y, 0, k); const door = group(k, .3, .95, .14); B(.6, 1.68, .025, M.hull, -.3, 0, 0, door); B(.03, .14, .04, M.brass, -.54, 0, .03, door); for (let i = 0; i < 4; i++) B(.3, .012, .01, M.black, -.3, .6 + i * .04, .014, door); F.moving.push(door);
  F.log = paper(k, { title: () => t('room.papers.log'), seed: 3, x: -.08, y: 1.56, z: .04, w: .26, h: .34, board: M.dark, clip: M.brass, st: 'locker', open: read('log'), ink: '#7a2432' }); F.log.rotation.x = -.12; B(.26, .16, .16, M.red, .05, .95, 0, k); mesh(cyl(.05, .26, 20), M.green, -.18, .99, .02, k); const lock = thing(hot(.66, 1.75, .1, 0, .95, .17, k), 'locker', 'locker', () => act('flip', 'locker'));
  const bench = group(back, -.35, 0, .22); B(1.5, .06, .42, M.dark, 0, .74, 0, bench); for (const x of [-.7, .7]) B(.06, .74, .38, M.iron, x, .37, 0, bench); B(1.4, .03, .36, M.iron, 0, .25, 0, bench);
  // la cafetière. Le bouton rouge qui manque y trempe.
  const pot = group(bench, .48, .77, .02), brew = mesh(new T.LatheGeometry([[0, 0], [.13, 0], [.14, .03], [.11, .16], [.085, .25], [.09, .27]].map(p => new T.Vector2(...p)), 36), M.brass, 0, 0, 0, pot); brew.material.side = T.DoubleSide; const spout = mesh(cyl(.018, .18, 12), M.brass, .14, .17, 0, pot); spout.rotation.z = -.7; const ear = mesh(new T.TorusGeometry(.065, .012, 10, 24, PI), M.black, -.11, .15, 0, pot); ear.rotation.z = PI / 2; const lid = group(pot, 0, .275, 0); mesh(cyl(.092, .02, 30), M.brass, 0, 0, 0, lid); mesh(new T.SphereGeometry(.02, 12, 10), M.black, 0, .025, 0, lid); const knob = F.handle = group(pot, 0, .3, .02), kh = items.handle(); kh.scale.setScalar(.11); knob.add(kh); knob.rotation.z = .3; F.moving.push(lid, knob); thing(hot(.42, .46, .34, 0, .2, .04, pot), 'pot', 'pot', () => game.state.hat ? pick('handle')() : act('flip', 'hat'));
  // la caisse à outils et ses trois molettes
  const tb = group(bench, -.32, .77, .02), top = group(tb, 0, .24, -.15); B(.62, .24, .32, M.red, 0, .12, 0, tb); B(.58, .02, .28, M.black, 0, .235, 0, tb); B(.64, .07, .34, M.red, 0, .035, .16, top); B(.24, .025, .03, M.black, 0, .1, .16, top); for (const x of [-.09, .09]) B(.02, .05, .03, M.black, x, .08, .16, top); F.moving.push(top); B(.32, .15, .02, M.iron, 0, .12, .165, tb);
  const wheels = [0, 1, 2].map(i => { const x = (i - 1) * .098, l = label(.075, .1, 900, (g, w, h) => { g.fillStyle = '#efe5c9'; g.fillRect(0, 0, w, h); txt(g, game.state?.wheels[i] ?? 0, w / 2, h / 2 + 4, 72, '#17324a'); }, .35); l.position.set(x, .12, .178); tb.add(l); thing(hot(.1, .2, .08, x, .12, .2, tb), 'box', 'box', () => game.state.box ? look('open')() : act('wheel', i)); return l; });
  F.pliers = group(tb, -.15, .29, .03); { const q = items.pliers(); q.scale.setScalar(.13); F.pliers.add(q); F.pliers.rotation.set(-.6, 0, .5); } F.moving.push(F.pliers); F.cards = group(tb, .14, .3, .02); F.cards.rotation.x = -.75; postcards(F.cards, set.clocks); const ins = [thing(hot(.28, .28, .28, -.16, .33, .02, tb), 'box', 'box', pick('pliers')), thing(hot(.34, .28, .28, .15, .33, .02, tb), 'box', 'cards', read('cards'))]; const shut = thing(hot(.64, .14, .32, 0, .3, 0, tb), 'box', 'box', look('box'));
  const tail = new T.PointLight(0xffc078, .9, 2.6, 1.3); tail.position.set(0, 1.75, .55); scene.add(tail); const v = { locker: 0, hat: 0, box: 0 }, can = (o, on) => o.layers[on ? 'enableAll' : 'disableAll']();
  P.shows.push(s => { can(lock, !s.locker); ins.forEach(o => can(o, s.box)); can(shut, !s.box); knob.visible = !!s.hat && !taken('handle'); F.pliers.visible = !!s.box && !taken('pliers'); F.cards.visible = !!s.box; F.log.visible = !!s.locker; wheels.forEach(l => l.redraw()); }); P.settle = s => Object.assign(v, { locker: s.locker, hat: s.hat, box: s.box });
  P.steps.push((d, s) => { for (const q in v) v[q] = damp(v[q], s[q], 4, d); door.rotation.y = v.locker * 1.9; lid.position.set(v.hat * .17, .275 - v.hat * .25, v.hat * .12); lid.rotation.z = -v.hat * .5; top.rotation.x = -v.box * 1.3; }); P.find = { log: F.log, handle: knob, pliers: F.pliers, cards: F.cards };
  mergeInto(root, [...Object.values(P.papers), ...F.moving, F.cards, F.log, ...wipers, P.handle, ...P.parts, L, S, K]);
  P.stations = { track: { at: V(0, 1.52, Z0), n: V(0, .02, 1), w: 1.7, h: 1.55, max: 1.5 }, line: { at: V(-.8, 1.16, Z0 + .4), n: V(.05, .75, 1), w: 1.15, h: .7, max: 1.5 }, lamps: { at: V(.78, 1.17, Z0 + .4), n: V(-.05, .75, 1), w: 1.1, h: .7, max: 1.5 }, brake: { at: V(.1, 1.26, Z0 + .3), n: V(0, .3, 1), w: 1, h: 1.35, max: 1.6 }, pace: { at: V(1, 1.6, Z0 + .15), n: V(-.25, .05, 1), w: .8, h: .8, max: 1.5 }, locker: { at: V(-.92, 1.45, Z1 - .15), n: V(.12, .03, -1), w: .85, h: 1.15, max: 1.9 }, pot: { at: V(-.13, 1, Z1 - .2), n: V(0, .5, -1), w: .75, h: .75, max: 1.7 }, box: { at: V(.67, 1, Z1 - .2), n: V(0, .6, -1), w: .85, h: .85, max: 1.7 } };
  P.steps.push((d, s, v, now) => { wipers.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (Math.sin(now * 1.7) * .75 + .1); }); const q = Math.round(v * 20) / 20; if (q !== shown) { shown = q; face.redraw(); } lamp.intensity = damp(lamp.intensity, 1.6 + (s.power ? 2 : 0), 2, d); });
  P.step = (d, s, v, now) => P.steps.forEach(k => k(d, s, v, now)); P.root = root; P.lights = [lamp, desk]; return P;
}
