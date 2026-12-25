// La chambre : murs, meubles, lampe, ventilateur. Ce qui se touche est dans things.js.
import * as T from 'three';
import { PI, damp, touch } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh, box, cyl, label, txt } from '../../engine/build.js';
import { M, HX, HZ, TOP, WIN, FAN } from './materials.js';
import { NEON } from './neon.js';
import { SAFE } from './rules.js';

export const group = (x = 0, y = 0, z = 0, ry = 0, p = scene) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
export const B = (w, h, d, m, x, y, z, p = scene, r = .012) => mesh(box(w, h, d, r), m, x, y, z, p);
const pan = (w, h, m, x, y, z, ry = 0, rx = 0, k = .62) => { const g = new T.PlaneGeometry(w, h), u = g.attributes.uv; if (m !== M.carpet) for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w * k, u.getY(i) * h * k); const o = mesh(g, m, x, y, z); o.rotation.set(rx, ry, 0); return o; };

pan(2 * HX, 2 * HZ, M.carpet, 0, 0, 0, 0, -PI / 2); pan(2 * HX, 2 * HZ, M.ceil, 0, TOP, 0, 0, PI / 2); pan(2 * HX, TOP, M.wall, 0, TOP / 2, -HZ); pan(2 * HX, TOP, M.wall, 0, TOP / 2, HZ, PI); pan(2 * HZ, TOP, M.wall, HX, TOP / 2, 0, -PI / 2);
{ // le mur de la fenêtre, percé
  const s = new T.Shape(); s.moveTo(-HZ, 0); s.lineTo(HZ, 0); s.lineTo(HZ, TOP); s.lineTo(-HZ, TOP); const a = -WIN.z - WIN.w / 2, b = -WIN.z + WIN.w / 2, h = new T.Path([[a, WIN.b], [a, WIN.t], [b, WIN.t], [b, WIN.b]].map(p => new T.Vector2(...p))); s.holes.push(h); const g = new T.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false }), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .62, u.getY(i) * .62); const o = mesh(g, M.wall, -HX - .1, 0, 0); o.rotation.y = PI / 2;
  const y = (WIN.t + WIN.b) / 2, H = WIN.t - WIN.b; for (const s2 of [-1, 1]) B(.12, H + .1, .06, M.paint, -HX, y, WIN.z + s2 * WIN.w / 2); for (const v of [WIN.b, WIN.t]) B(.12, .06, WIN.w + .1, M.paint, -HX, v, WIN.z); B(.05, H, .04, M.paint, -HX - .03, y, WIN.z); B(.24, .035, WIN.w + .2, M.paint, -HX + .1, WIN.b - .04, WIN.z);
}
for (const [w, x, z, ry] of [[2 * HX, 0, -HZ, 0], [2 * HX, 0, HZ, 0], [2 * HZ, HX, 0, 1], [2 * HZ, -HX, 0, 1]]) for (const [h, y, d] of [[.11, .055, .03], [.06, TOP - .03, .05]]) { const o = B(w, h, d, M.dark, x, y, z); if (ry) o.rotation.y = PI / 2; }

for (const x of [-1, 1]) for (const z of [-1, 1]) B(.035, TOP, .035, M.dark, x * HX, TOP / 2, z * HZ);

// Le lit
export const bed = group(-.55, 0, -1.14); { const g = bed; B(1.66, .22, 1.95, M.dark, 0, .19, 0, g); B(1.6, .24, 1.92, M.sheet, 0, .4, 0, g, .06); const q = B(1.72, .2, 1.45, M.quilt, 0, .46, .27, g, .07); const u = q.geometry.attributes.uv, p = q.geometry.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) * .6 + .5, p.getZ(i) * .6 + .5); for (const x of [-.4, .4]) { const o = B(.68, .17, .42, M.sheet, x, .6, -.7, g, .08); o.rotation.x = .22; } }
B(1.8, .75, .07, M.wood, -.55, .72, -HZ + .05); for (let i = 0; i < 5; i++) B(.3, .58, .02, M.dark, -1.27 + i * .36, .74, -HZ + .095); B(1.86, .05, .1, M.dark, -.55, 1.11, -HZ + .06);

// Les deux tables de nuit. Celle de droite a un tiroir à serrure.
export const drawer = group(.68, .4, -1.93); for (const x of [-1.78, .68]) { B(.52, .04, .46, M.wood, x, .56, -1.95); for (const s of [-1, 1]) B(.03, .5, .44, M.wood, x + s * .24, .3, -1.95); B(.5, .03, .44, M.wood, x, .2, -1.95); B(.46, .5, .02, M.dark, x, .3, -2.15); for (const s of [-1, 1]) for (const z of [-2.12, -1.77]) mesh(cyl(.016, .12, 10, .01), M.brass, x + s * .2, .06, z); } B(.45, .16, .02, M.dark, -1.78, .44, -1.73); mesh(cyl(.014, .03, 14), M.brass, -1.78, .44, -1.71).rotation.x = PI / 2;
B(.45, .17, .025, M.dark, 0, .05, .2, drawer); B(.42, .015, .38, M.oak, 0, -.02, 0, drawer); for (const s of [-1, 1]) B(.012, .11, .38, M.oak, s * .21, .03, 0, drawer); mesh(cyl(.026, .012, 24), M.brass, 0, .06, .216, drawer).rotation.x = PI / 2; B(.007, .022, .006, M.black, 0, .057, .222, drawer, .001); mesh(new T.TorusGeometry(.03, .006, 8, 20), M.brass, .1, .05, .218, drawer);

// La lampe de chevet, seule vraie lumière de la chambre
export const lamp = group(-1.83, .58, -2.0); { mesh(new T.LatheGeometry([[0, 0], [.09, 0], [.095, .02], [.04, .05], [.07, .13], [.085, .2], [.05, .29], [.018, .33], [.014, .42], [0, .42]].map(p => new T.Vector2(...p)), 36), M.avocado, 0, 0, 0, lamp); const shade = new T.MeshStandardMaterial({ color: 0xf0d6a4, emissive: 0xffa94e, emissiveIntensity: 1, roughness: .9, side: T.DoubleSide }); mesh(new T.CylinderGeometry(.11, .19, .25, 40, 1, true), shade, 0, .5, 0, lamp).castShadow = false; lamp.shade = shade; lamp.light = new T.PointLight(0xffa656, 10, 8, 1.35); lamp.light.position.set(0, .52, .02); lamp.light.castShadow = true; lamp.light.shadow.mapSize.setScalar(touch ? 512 : 1024); lamp.light.shadow.bias = -.004; lamp.light.shadow.normalBias = .03; lamp.light.shadow.radius = 4; lamp.light.shadow.camera.near = .2; lamp.add(lamp.light); }
// Un reste de lumière au plafond, pour que la pièce ne soit jamais noire
export const dim = new T.HemisphereLight(0xffdcb4, 0x3a2620, .4); scene.add(dim);

// Le ventilateur. Le dessus des pales ne se voit que d'en haut.
export const fan = group(FAN.x, FAN.y, FAN.z); mesh(cyl(.018, TOP - FAN.y, 12), M.brass, FAN.x, (TOP + FAN.y) / 2, FAN.z); mesh(cyl(.075, .05, 28, .05), M.brass, FAN.x, TOP - .025, FAN.z); { mesh(cyl(.1, .12, 32, .075), M.brass, 0, -.01, 0, fan); for (let k = 0; k < 4; k++) { const b = group(0, 0, 0, k * PI / 2, fan); B(.16, .012, .05, M.brass, .13, 0, 0, b); B(.5, .014, .15, M.oak, .4, 0, 0, b, .006); const top = label(.5, .15, 500, (g, w, h) => { g.fillStyle = '#d9b27c'; g.fillRect(0, 0, w, h); if (!k) { g.fillStyle = '#e02a18'; g.fillRect(w * .74, 0, w * .26, h); } g.save(); g.translate(w * .4, h / 2); g.rotate(PI / 2); txt(g, SAFE[k], 0, 4, 84, '#1a0f0a'); g.restore(); }, .25); top.position.set(.4, .009, 0); top.rotation.x = -PI / 2; b.add(top); } }
let speed = 5; export function updateFan(d, on) { if (on) { speed = damp(speed, 5, 1, d); fan.rotation.y += speed * d; } else { speed = damp(speed, 0, 1.3, d); const q = PI / 2, near = (Math.floor(fan.rotation.y / (4 * q)) + 1) * 4 * q + .35; if (speed > .5) fan.rotation.y += speed * d; else { fan.rotation.y = damp(fan.rotation.y, near - (near - fan.rotation.y > 4 * q ? 4 * q : 0), 1.6, d); } } }

// Les rideaux : deux pans plissés sur une tringle
const drape = side => { const g = new T.PlaneGeometry(1, 1.62, 90, 8), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) + .5, v = .5 - a.getY(i) / 1.62; a.setZ(i, Math.sin(u * 11 * 2 * PI) * (.022 + .014 * v) + Math.sin(u * 6 + side) * .012); } g.computeVertexNormals(); const o = group(-HX + .15, 1.5, WIN.z, PI / 2); mesh(g, M.drape, 0, 0, 0, o); o.side = side; return o; };
export const drapes = [-1, 1].map(drape); { const r = mesh(cyl(.014, WIN.w + .7, 14), M.brass, -HX + .15, 2.33, WIN.z); r.rotation.x = PI / 2; for (const s of [-1, 1]) { mesh(new T.SphereGeometry(.028, 16, 12), M.brass, -HX + .15, 2.33, WIN.z + s * (WIN.w / 2 + .36)); B(.16, .02, .02, M.brass, -HX + .08, 2.33, WIN.z + s * (WIN.w / 2 + .25)); } }
export const heater = group(-HX + .13, .36, WIN.z); { B(.15, .5, 1.2, M.paint, 0, 0, 0, heater, .03); for (let i = 0; i < 11; i++) B(.02, .38, .035, M.black, .07, 0, -.5 + i * .1, heater, .005); }

export function updateRoom(d, s, now) {
  updateFan(d, s.fan); const o = NEON.open; drapes.forEach(c => { const w = 1.12 - o * .76; c.scale.x = w; c.position.z = WIN.z + c.side * (WIN.w / 2 + .3 - w / 2); });
  lamp.on = damp(lamp.on ?? 1, s.lamp, 16, d); lamp.shade.emissiveIntensity = lamp.on * .5; lamp.light.intensity = 5.2 * lamp.on * (1 + Math.sin(now * 37) * .012); dim.intensity = .24 + lamp.on * 1.5; scene.environmentIntensity = .16 + .6 * lamp.on + .12 * o;
}
