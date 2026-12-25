// Les objets du sac. Chacun tient dans une sphère de rayon 1, sa face tournée vers +z.
import * as T from 'three';
import { PI } from '../../engine/core.js';
import { mesh, box, cyl, label, txt } from '../../engine/build.js';
import { t, lang } from '../../engine/i18n.js';
import { M } from './materials.js';

export const caps = k => t(k).toLocaleUpperCase(lang);
const shape = (points, depth, m, p, z = 0) => { const s = new T.Shape(points.map(q => new T.Vector2(...q))), g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }); return mesh(g, m, 0, 0, z, p); };
const medal = draw => () => { const g = new T.Group(); mesh(cyl(.9, .16, 72), M.brass, 0, 0, 0, g).rotation.x = PI / 2; mesh(cyl(.8, .02, 72), M.ebony, 0, 0, .08, g).rotation.x = PI / 2; mesh(new T.TorusGeometry(.85, .05, 12, 72), M.brass, 0, 0, .08, g); draw(g); const back = label(1.2, 1.2, 300, (c, w, h) => txt(c, 'Q', w / 2, h / 2 + 8, 190, '#6b4a1c'), .1); back.material.transparent = true; back.rotation.y = PI; back.position.z = -.084; g.add(back); return g; };
const ray = (a, r0, r1, w) => [[Math.cos(a - w) * r0, Math.sin(a - w) * r0], [Math.cos(a) * r1, Math.sin(a) * r1], [Math.cos(a + w) * r0, Math.sin(a + w) * r0]];

export const items = {
  magnet() { const g = new T.Group(), arc = mesh(new T.TorusGeometry(.5, .19, 18, 40, PI), M.red, 0, .1, 0, g); arc.scale.z = .8; for (const s of [-1, 1]) { mesh(cyl(.19, .45, 28), M.red, s * .5, -.12, 0, g).scale.z = .8; mesh(cyl(.19, .28, 28), M.steel, s * .5, -.48, 0, g).scale.z = .8; } return g; },
  toy() { return chairModel(1.55, -.75); },
  crank() { const g = new T.Group(); mesh(cyl(.08, 1.1, 20), M.brass, -.35, 0, 0, g); mesh(box(.24, .2, .2, .02), M.brass, -.35, -.6, 0, g); mesh(box(.8, .13, .1, .03), M.brass, 0, .5, 0, g); mesh(cyl(.05, .3, 16), M.brass, .35, .62, 0, g); mesh(new T.SphereGeometry(.15, 24, 18), M.pearl, .35, .8, 0, g); return g; },
  sun: medal(g => { mesh(new T.SphereGeometry(.3, 32, 20), M.pearl, 0, 0, .08, g).scale.z = .35; for (let i = 0; i < 12; i++) shape(ray(i * PI / 6, .36, i % 2 ? .58 : .72, .15), .02, i % 2 ? M.pearl : M.brass, g, .08); }),
  moon: medal(g => { const p = []; for (let i = 0; i <= 28; i++) { const a = -1.9 + i / 28 * 3.8 + PI; p.push([Math.cos(a) * .6 + .1, Math.sin(a) * .6]); } for (let i = 28; i >= 0; i--) { const a = -1.62 + i / 28 * 3.24 + PI; p.push([Math.cos(a) * .47 + .3, Math.sin(a) * .565]); } shape(p, .03, M.pearl, g, .08); for (const [x, y] of [[.42, .2], [.3, -.28], [.5, -.05]]) mesh(new T.SphereGeometry(.04, 14, 10), M.brass, x, y, .1, g); }),
  star: medal(g => { const p = []; for (let i = 0; i < 16; i++) { const a = PI / 2 + i * PI / 8, r = i % 2 ? .2 : i % 4 ? .42 : .7; p.push([Math.cos(a) * r, Math.sin(a) * r]); } shape(p, .03, M.pearl, g, .08); mesh(new T.SphereGeometry(.08, 18, 12), M.brass, 0, 0, .13, g); })
};
// La chaise, en grand dans la pièce et en petit dans le tiroir
export function chairModel(k = 1, y = 0) {
  const g = new T.Group(), b = (w, h, d, m, x, Y, z, r = .012) => mesh(box(w * k, h * k, d * k, r * k), m, x * k, Y * k + y, z * k, g);
  b(.46, .05, .44, M.wood, 0, .45, 0); b(.4, .05, .38, M.velvet, 0, .485, 0, .02); for (const x of [-.2, .2]) { b(.04, .45, .04, M.wood, x, .225, .19); b(.04, .95, .04, M.wood, x, .475, -.2); } b(.36, .07, .03, M.wood, 0, .9, -.2); b(.36, .04, .025, M.wood, 0, .6, -.2); for (const x of [-.09, 0, .09]) b(.03, .28, .018, M.brass, x, .75, -.2, .004); b(.36, .025, .025, M.dark, 0, .2, -.2); for (const x of [-.2, .2]) b(.025, .025, .36, M.dark, x, .16, 0);
  return g;
}
