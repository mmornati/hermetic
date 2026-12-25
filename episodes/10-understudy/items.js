// Les objets du sac. Chacun tient dans une sphère de rayon 1, sa face tournée vers +z.
import * as T from 'three';
import { PI } from '../../engine/core.js';
import { mesh, box, cyl, label } from '../../engine/build.js';
import { say, hush, read as open } from '../../engine/hud.js';
import { t, lang } from '../../engine/i18n.js';
import { act } from '../../engine/game.js';
import { M } from './materials.js';

export const caps = k => t(k).toLocaleUpperCase(lang), look = k => () => { hush(); say('look.' + k); }, read = k => () => { open(k); act('read', k); };
const gem = c => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .35, roughness: .1, metalness: .2 }), ruby = gem(0xd01838), sapphire = gem(0x2458e0), copper = new T.MeshStandardMaterial({ color: 0xe08a50, metalness: 1, roughness: .25 });
export const items = {
  fuse() { const g = new T.Group(); mesh(cyl(.3, 1.05, 36), M.white, 0, 0, 0, g); for (const s of [-1, 1]) { mesh(cyl(.33, .3, 36), copper, 0, s * .58, 0, g); mesh(box(.26, .34, .07, .02), copper, 0, s * .82, 0, g); mesh(new T.TorusGeometry(.3, .025, 8, 36), copper, 0, s * .32, 0, g).rotation.x = PI / 2; } const l = label(.42, .5, 400, (c, w, h) => { c.fillStyle = '#c02a18'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(w * .58, h * .12); c.lineTo(w * .26, h * .56); c.lineTo(w * .47, h * .56); c.lineTo(w * .4, h * .9); c.lineTo(w * .74, h * .42); c.lineTo(w * .53, h * .42); c.fill(); }, .05); l.position.z = .305; g.add(l); return g; },
  key() { const g = new T.Group(); for (const s of [-1, 0, 1]) mesh(new T.TorusGeometry(.17, .055, 12, 30), M.gold, s * .2, .58 + (s ? 0 : .22), 0, g); mesh(cyl(.07, 1.15, 16), M.gold, 0, -.15, 0, g); mesh(new T.TorusGeometry(.09, .04, 10, 24), M.gold, 0, .36, 0, g).rotation.x = PI / 2; for (const [y, w] of [[-.62, .34], [-.4, .24]]) mesh(box(w, .13, .08, .01), M.gold, w / 2, y, 0, g); return g; },
  pulley() { const g = new T.Group(); for (const z of [-.16, .16]) mesh(new T.CylinderGeometry(.6, .6, .07, 44), M.oak, 0, -.1, z, g).rotation.x = PI / 2; mesh(new T.TorusGeometry(.42, .1, 14, 44), M.steel, 0, -.1, 0, g); mesh(cyl(.1, .5, 20), M.brass, 0, -.1, 0, g).rotation.x = PI / 2; mesh(box(.2, .5, .42, .03), M.steel, 0, .52, 0, g); const h = mesh(new T.TorusGeometry(.17, .05, 12, 30, PI * 1.5), M.steel, 0, .83, 0, g); h.rotation.z = -PI / 4; return g; },
  crown() { const g = new T.Group(); const band = mesh(new T.CylinderGeometry(.74, .7, .3, 48, 1, true), M.gold, 0, -.35, 0, g); band.material = M.gild ||= Object.assign(M.gold.clone(), { side: T.DoubleSide }); for (const y of [-.5, -.2]) mesh(new T.TorusGeometry(y < -.3 ? .705 : .74, .035, 8, 60), M.gold, 0, y, 0, g).rotation.x = PI / 2; for (let i = 0; i < 8; i++) { const a = i * PI / 4, s = Math.sin(a), c = Math.cos(a), q = mesh(new T.ConeGeometry(.17, i % 2 ? .46 : .7, 4), M.gold, s * .76, i % 2 ? 0 : .12, c * .76, g); q.rotation.y = a; q.scale.z = .3; mesh(new T.SphereGeometry(.07, 14, 10), M.gold, s * .77, i % 2 ? .25 : .5, c * .77, g); mesh(new T.OctahedronGeometry(.1), i % 2 ? sapphire : ruby, s * .75, -.35, c * .75, g).scale.z = .6; } return g; }
};
