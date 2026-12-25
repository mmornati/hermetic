// Les objets du sac. Chacun tient dans une sphère de rayon 1, sa face tournée vers +z. Et les boîtes de la ronde.
import * as T from 'three';
import { V, PI } from '../../engine/core.js';
import { mesh, box, cyl, label, txt } from '../../engine/build.js';
import { thing } from '../../engine/search.js';
import { hot } from '../../engine/props.js';
import { say, read as open } from '../../engine/hud.js';
import { t, lang } from '../../engine/i18n.js';
import { act, game } from '../../engine/game.js';
import { M, seal } from './materials.js';
import { group } from './room.js';
import { BOXES } from './rules.js';

export const caps = k => t(k).toLocaleUpperCase(lang), look = k => () => say('look.' + k);
export const items = {
  key() { const g = new T.Group(); mesh(new T.TorusGeometry(.3, .06, 14, 40), M.brass, 0, .55, 0, g); mesh(cyl(.06, 1.1, 18), M.brass, 0, -.25, 0, g); mesh(cyl(.1, .07, 18), M.brass, 0, .2, 0, g); for (const [y, w] of [[-.72, .3], [-.56, .2], [-.4, .26]]) mesh(box(w, .1, .07, .01), M.brass, w / 2, y, 0, g); return g; },
  bar() { const g = new T.Group(), c = new T.CatmullRomCurve3([V(-.75, -.62, 0), V(-.5, -.36, 0), V(.35, .5, 0), V(.55, .66, 0), V(.72, .6, 0), V(.74, .42, 0)]); mesh(new T.TubeGeometry(c, 50, .065, 8), M.red, 0, 0, 0, g); for (const [x, y, r] of [[-.8, -.67, .78], [.74, .36, 0]]) { const o = mesh(box(.17, .05, .16, .01), M.iron, x, y, 0, g); o.rotation.z = r ? .85 : PI / 2; } return g; },
  horn() { const g = new T.Group(); for (let i = 0; i < 9; i++) { const u = i / 9, a = .5 * u, r = .3 * (1 - u) ** .8 + .012, r2 = .3 * (1 - (u + 1 / 9)) ** .8 + .012, o = mesh(cyl(Math.max(r2, .012), .2, 22, r), M.bone, Math.sin(a) * i * .17 - .1, -.62 + i * .165, 0, g); o.rotation.z = -a; } mesh(cyl(.36, .1, 26, .33), M.bone, -.1, -.74, 0, g); return g; },
  clock() {
    const g = new T.Group(); mesh(cyl(.72, .34, 56), M.black, 0, -.08, 0, g).rotation.x = PI / 2; mesh(new T.TorusGeometry(.68, .06, 12, 56), M.brass, 0, -.08, .17, g); mesh(cyl(.09, .14, 18), M.brass, 0, .7, 0, g); mesh(new T.TorusGeometry(.17, .03, 10, 30), M.brass, 0, .88, 0, g);
    const f = label(1.2, 1.2, 400, (c, w, h) => { const X = w / 2, Y = h / 2; c.fillStyle = '#efe6cc'; c.beginPath(); c.arc(X, Y, X, 0, 7); c.fill(); for (let i = 1; i <= 12; i++) { const a = i * PI / 6 - PI / 2; txt(c, i, X + Math.cos(a) * w * .4, Y + Math.sin(a) * w * .4 + 3, 44, '#2a2218'); } for (let k = 0; k < 4; k++) { const a = k * PI / 2 - PI / 4; seal(c, k, X + Math.cos(a) * w * .19, Y + Math.sin(a) * w * .19, 38, '#8a2f1c'); } c.strokeStyle = '#1a1610'; c.lineWidth = 8; for (const [a, l] of [[-2.2, .24], [.35, .34]]) { c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * w * l, Y + Math.sin(a) * w * l); c.stroke(); } }, .12); f.material.transparent = true; f.position.set(0, -.08, .18); g.add(f);
    mesh(box(.06, .16, .05, .01), M.brass, .74, -.08, .02, g); return g;
  }
};
// Une boîte de ronde : son sceau en laiton, et une petite clé au bout d'une chaîne. Le mouchard s'y présente.
export function keybox(k, parent, x, y, z, st) {
  const g = group(x, y, z, 0, parent); mesh(box(.23, .27, .08, .012), M.iron, 0, 0, 0, g); mesh(cyl(.085, .014, 36), M.brass, 0, .03, .043, g).rotation.x = PI / 2; const l = label(.15, .15, 1700, (c, w, h) => seal(c, k, w / 2, h / 2, w * .4, '#23170a'), .08); l.material.transparent = true; l.position.set(0, .03, .0515); g.add(l);
  for (const [a, b] of [[-.1, .12], [.1, .12], [-.1, -.12], [.1, -.12]]) mesh(cyl(.009, .012, 12), M.brass, a, b, .042, g).rotation.x = PI / 2; for (let i = 0; i < 6; i++) { const o = mesh(new T.TorusGeometry(.008, .0022, 6, 14), M.brass, -.03 + i * .008, -.085 - i * .013, .048, g); o.rotation.y = i % 2 * 1.4; } const key = items.key(); key.scale.setScalar(.05); key.position.set(.02, -.185, .055); key.rotation.z = .3; g.add(key);
  g.hot = thing(hot(.26, .34, .1, 0, -.02, .04, g), st, BOXES[k], () => say(game.state.round.includes(k) ? 'again' : 'look.box')); return g;
}
export const read = k => () => { open(k); act('read', k); };
