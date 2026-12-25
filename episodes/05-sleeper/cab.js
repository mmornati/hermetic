// La locomotive, pour le deuxième joueur : un pupitre, une grande vitre, et la voie devant.
import * as T from 'three';
import { V, PI, damp } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh, box, cyl, label, mergeInto } from '../../engine/build.js';
import { dial } from '../../engine/props.js';
import { t } from '../../engine/i18n.js';
import { makeMaterials } from './materials.js';
import { makePanels } from './panels.js';
import { group, glow } from './carriage.js';

const X = 1.4, Z0 = -1.75, Z1 = 1.3, H = 2.35;
export function makeCab() {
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
  const L = tilt(-.78, .25, 1, .44); L.position.x = -.86; P.levers(group(L, -.1)); const S = tilt(.86, .29, .8, .52); P.switches(group(S), false);
  const speed = group(D, -.12, .2, -.16); speed.rotation.x = -.35; mesh(cyl(.17, .06, 44), M.brass, 0, 0, 0, speed).rotation.x = PI / 2; let shown = -1; const face = label(.3, .3, 1000, (g, w, h) => dial(g, w, h, { v: Math.max(0, shown), name: t('room.speed'), face: '#f3ead2', ink: '#17324a' }), .3); face.material.transparent = true; face.position.z = .033; speed.add(face);
  const K = group(D, .27, .16, .06); K.rotation.x = -.6; K.scale.setScalar(.85); P.brake(K);
  P.sheet(0, root, -.34, 2.13, Z0 + .1, 0, 0, .2, .26); for (const [i, x] of [[1, -.82], [2, .84], [3, -.12]]) { P.sheet(i, D, x, .06, .2, 0, 0, .19, .24); P.papers[i].rotation.set(-1.3, 0, .05 - x * .08); }
  // deux tuyaux, une corde de sifflet, une lampe
  for (const [x, r] of [[-1.2, .03], [-1.1, .02], [1.2, .03]]) mesh(cyl(r, 1.0, 14), M.brass, x, 2.22, .4, root).rotation.x = PI / 2; const bulb = mesh(new T.SphereGeometry(.05, 18, 12), new T.MeshBasicMaterial({ color: new T.Color(3, 1.7, .7) }), 0, H - .1, .1, root); bulb.castShadow = false; mesh(cyl(.09, .04, 24), M.brass, 0, H - .03, .1, root); glow(root, 0xffa040, .6, 0, H - .12, .1).material.opacity = .4;
  const lamp = new T.PointLight(0xffb060, 4, 5, 1.5); lamp.position.set(0, 2.05, .1); const desk = new T.PointLight(0xffc078, .55, 1.9, 1.4); desk.position.set(0, 1.75, -.85); scene.add(lamp, desk);
  mergeInto(root, [...P.papers, ...wipers, P.handle, ...P.parts, L, S, K]);
  P.stations = { signals: { at: V(0, 1.52, Z0), n: V(0, .02, 1), w: 1.7, h: 1.55, max: 1.5 }, line: { at: V(-.8, 1.16, Z0 + .4), n: V(.05, .75, 1), w: 1.15, h: .7, max: 1.5 }, lamps: { at: V(.78, 1.17, Z0 + .4), n: V(-.05, .75, 1), w: 1.1, h: .7, max: 1.5 }, brake: { at: V(.1, 1.26, Z0 + .3), n: V(0, .3, 1), w: 1, h: 1.35, max: 1.6 } };
  P.spots = [['signals', V(0, 1.95, Z0), .1], ['line', V(-.86, 1.36, Z0 + .3), .1], ['lamps', V(.86, 1.42, Z0 + .3), .1], ['brake', V(.25, .92, Z0 + .85), .02]];
  P.steps.push((d, s, v, now) => { wipers.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (Math.sin(now * 1.7) * .75 + .1); }); const q = Math.round(v * 20) / 20; if (q !== shown) { shown = q; face.redraw(); } lamp.intensity = damp(lamp.intensity, 1.6 + (s.stage > 0 ? 2 : 0), 2, d); });
  P.step = (d, s, v, now) => P.steps.forEach(k => k(d, s, v, now)); P.root = root; P.lights = [lamp, desk]; return P;
}
