// Les objets du sac. Chacun tient dans une sphère de rayon 1, sa face tournée vers +z.
import * as T from 'three';
import { V, PI } from '../../engine/core.js';
import { mesh, box, cyl, label } from '../../engine/build.js';
import { say, read as open } from '../../engine/hud.js';
import { t, lang } from '../../engine/i18n.js';
import { act } from '../../engine/game.js';
import { M, ice } from './materials.js';
import { group, B } from './shell.js';

export const caps = k => t(k).toLocaleUpperCase(lang), look = k => () => say('look.' + k), read = k => () => { open(k); act('read', k); };
export const sheet = (w, h, draw, p, x, y, z, m = M.cream) => { const g = group(x, y, z, 0, p); B(w + .012, h + .012, .008, m, 0, 0, 0, g, .003); const l = label(w, h, 900, draw, .05); l.position.z = .006; l.material.color.setHex(0xc8c4b8); g.add(l); return g; };
export const lines = (c, w, h, from, n, col = '#3a3a4aaa') => { c.fillStyle = col; for (let k = 0; k < n; k++) c.fillRect(w * .1, h * (from + k * (.94 - from) / n), w * (.5 + .3 * Math.abs(Math.sin(k * 5 + n))), h * .013); };
export const keyModel = (m = M.brass) => { const g = new T.Group(); mesh(new T.TorusGeometry(.3, .07, 14, 36), m, 0, .5, 0, g); mesh(cyl(.07, 1, 16), m, 0, -.2, 0, g); for (const [y, w] of [[-.62, .28], [-.42, .2]]) mesh(box(w, .12, .08, .01), m, w / 2, y, 0, g); return g; };
export const items = {
  shovel() { const g = new T.Group(); mesh(cyl(.035, 1.2, 14), M.wood, 0, .25, 0, g); mesh(cyl(.03, .3, 12), M.wood, 0, .86, 0, g).rotation.z = PI / 2; const s = new T.Shape([[-.26, .1], [.26, .1], [.24, -.45], [.12, -.58], [-.12, -.58], [-.24, -.45]].map(p => new T.Vector2(...p))); const b = mesh(new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1 }), M.red, 0, -.38, 0, g); b.rotation.x = -.12; g.rotation.z = -.5; const o = new T.Group(); o.add(g); return o; },
  ice() { const g = new T.Group(), k = keyModel(); k.scale.setScalar(.6); k.rotation.set(.3, .4, .9); g.add(k); const b = mesh(cyl(.72, 1.1, 40, .6), ice, 0, 0, 0, g); b.renderOrder = 22; for (let i = 0; i < 26; i++) { const o = mesh(new T.SphereGeometry(.015 + i % 3 * .008, 8, 6), ice, Math.sin(i * 7) * .5, Math.cos(i * 3) * .45, Math.sin(i * 4) * .4, g); o.renderOrder = 21; } return g; },
  key() { return keyModel(); },
  suit() { const g = new T.Group(); mesh(new T.TorusGeometry(.5, .16, 16, 40), M.black, 0, .1, 0, g).scale.set(1.35, .8, 1); const l = mesh(new T.SphereGeometry(.5, 32, 20), new T.MeshStandardMaterial({ color: 0xff8a2a, metalness: .8, roughness: .12 }), 0, .1, -.05, g); l.scale.set(1.3, .74, .3); for (const s of [-1, 1]) B(.3, .22, .06, M.orange, s * .82, .1, -.12, g, .02); B(1.3, .14, .08, M.orange, 0, -.52, 0, g, .03); return g; },
  crank() { const g = new T.Group(); mesh(cyl(.08, .8, 18), M.steel, -.5, -.1, 0, g); mesh(box(.24, .24, .24, .02), M.steel, -.5, -.52, 0, g); mesh(box(1.1, .15, .12, .03), M.red, 0, .32, 0, g); mesh(cyl(.09, .5, 18), M.wood, .5, .6, 0, g); return g; }
};
void V;
