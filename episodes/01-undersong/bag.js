// Les objets du sac, en bas comme sur le navire : chacun tient dans une sphère de rayon 1, sa face vers +z.
import * as T from 'three';
import { PI } from '../../engine/core.js';
import { mesh, box, cyl, label, txt } from '../../engine/build.js';
import { FUSE } from './rules.js';

const std = o => new T.MeshStandardMaterial({ roughness: .4, ...o }), gold = std({ color: 0xf0b050, metalness: .35, roughness: .32, envMapIntensity: 1.6, emissive: 0x3a2004 }), chrome = std({ color: 0xc4ccd0, metalness: .35, roughness: .35, envMapIntensity: 1.5 }), red = std({ color: 0xe04022, emissive: 0x2a0602 }), black = std({ color: 0x2a3438, roughness: .6 });
const glass = new T.MeshStandardMaterial({ color: 0xbfe8dd, transparent: true, opacity: .4, roughness: .08, metalness: .1, envMapIntensity: 3 });
const keyShape = (g, m, teeth) => { mesh(new T.TorusGeometry(.24, .07, 12, 32), m, 0, .6, 0, g); mesh(cyl(.065, 1.1, 16), m, 0, -.15, 0, g); for (const [y, w] of teeth) mesh(box(w, .12, .08, .01), m, w / 2, y, 0, g); return g; };
export const M = {
  fuse(a) {
    const g = new T.Group(); mesh(cyl(.25, 1.15, 28), glass, 0, 0, 0, g); mesh(cyl(.035, 1.2, 10), gold, 0, 0, 0, g); for (const y of [-.7, .7]) mesh(cyl(.29, .4, 28), gold, 0, y, 0, g);
    const l = label(.72, .46, 260, (c, w, h) => { c.fillStyle = '#f4f1e4'; c.fillRect(0, 0, w, h); txt(c, a + ' A', w / 2, h / 2 + 3, 84, '#a62b12'); }, .1); l.material.color.setHex(0xc4c4bc); l.position.z = .31; g.add(l); return g;
  },
  wheel() { const g = new T.Group(); mesh(new T.TorusGeometry(.72, .12, 14, 48), red, 0, 0, 0, g); for (let k = 0; k < 3; k++) mesh(cyl(.075, 1.4, 12), red, 0, 0, 0, g).rotation.z = k * PI / 3; mesh(cyl(.2, .4, 20), gold, 0, 0, 0, g).rotation.x = PI / 2; mesh(box(.17, .28, .17), chrome, 0, .72, .07, g); return g; },
  key() { return keyShape(new T.Group(), gold, [[-.62, .3], [-.42, .2]]); },
  pass() { const g = keyShape(new T.Group(), chrome, [[-.6, .24], [-.44, .32], [-.28, .18]]); mesh(box(.42, .62, .08, .03), red, .32, .2, 0, g).rotation.z = -.5; return g; },
  jack() { const g = new T.Group(); mesh(cyl(.2, .75, 24), black, 0, .2, 0, g); mesh(cyl(.22, .12, 24), gold, 0, -.2, 0, g); mesh(cyl(.075, .6, 16), chrome, 0, -.5, 0, g); mesh(new T.SphereGeometry(.09, 16, 12), chrome, 0, -.8, 0, g); mesh(new T.TorusGeometry(.4, .06, 10, 40, 4.2), black, .38, .62, 0, g).rotation.z = 2.4; return g; },
  crank() { const g = new T.Group(); mesh(box(.2, 1.35, .14, .04), chrome, 0, 0, 0, g); mesh(cyl(.2, .3, 20), gold, 0, -.6, -.1, g).rotation.x = PI / 2; mesh(cyl(.11, .7, 20), red, 0, .58, .4, g).rotation.x = PI / 2; return g; }
};
export const items = { ...Object.fromEntries(FUSE.map(a => ['f' + a, () => M.fuse(a)])), wheel: M.wheel, key: M.key, pass: M.pass, jack: M.jack, crank: M.crank };
