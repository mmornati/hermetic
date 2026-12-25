// La salle : coque, hublot, tuyaux, mobilier, marquages.
import * as T from 'three';
import { V, PI, rnd } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { canvas, tex, mesh, cyl, box, label, halo, decal } from '../../engine/build.js';
import { t } from '../../engine/i18n.js';
import { M } from './materials.js';

export const RR = 2.6, CY = 1.3, L = 8;
{
  const g = new T.CylinderGeometry(RR, RR, L, 96, 1, true); g.rotateX(PI / 2); { const a = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < a.count; i++) u.setXY(i, a.getZ(i) / 3.4, -Math.abs(Math.atan2(a.getX(i), a.getY(i))) * RR / 3.4); }
  const shell = mesh(g, M.wall, 0, CY, 0); shell.castShadow = false;
  mesh(new T.PlaneGeometry(4.6, L), M.floor, 0, 0, 0).rotation.x = -PI / 2;
  for (let i = 0; i < 27; i++) mesh(new T.BoxGeometry(2.2, .02, .035), M.pipe, 0, .015, -3.9 + i * .3); // caillebotis
  for (const x of [-1.12, 1.12]) mesh(box(.08, .05, L), M.dark, x, .02, 0);
  for (let i = 0; i <= 6; i++) { const r = mesh(new T.TorusGeometry(RR - .02, .085, 12, 72), M.dark, 0, CY, -4 + i * L / 6); r.scale.z = 1.5; }
  // tuyaux le long de la coque
  for (const [a, r, m] of [[38, .09, M.pipe], [47, .05, M.brass], [53, .035, M.red], [128, .11, M.blue], [138, .045, M.pipe], [-14, .07, M.pipe], [194, .06, M.brass]]) {
    const t = a * PI / 180, q = RR - .2, p = mesh(cyl(r, L, 18), m, Math.cos(t) * q, CY + Math.sin(t) * q, 0); p.rotation.x = PI / 2;
    for (let k = 0; k < 6; k++) { const f = mesh(cyl(r * 1.45, .07, 18), M.dark, p.position.x, p.position.y, -3.4 + k * 1.35 + r); f.rotation.x = PI / 2; }
  }
  // câbles qui pendent
  for (let k = 0; k < 7; k++) { const x = rnd(1, 0), z = rnd(3, -3), z2 = z + rnd(1.6, .7); mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(x, 3.75, z), V(x + .1, 3.3 - rnd(.3), (z + z2) / 2), V(x + rnd(.4, 0), 3.72, z2)]), 24, .014 + rnd(.012), 7), M.rubber); }
  const disc = (hole, hy) => { const s = new T.Shape(); s.absarc(0, 0, RR, 0, 2 * PI); const h = new T.Path(); h.absarc(0, hy, hole, 0, 2 * PI, true); s.holes.push(h); return new T.ExtrudeGeometry(s, {depth: .2, bevelEnabled: false, curveSegments: 64}); };
  mesh(disc(1.38, .5), M.end, 0, CY, -4.15); const b = mesh(disc(.93, .05), M.end, 0, CY, 4.15); b.rotation.y = PI;
}
export const bolts = (n, r, x, y, z, sz = .035) => { const o = new T.InstancedMesh(cyl(sz, .05, 6), M.brass, n), d = new T.Object3D(); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; d.position.set(x + Math.cos(a) * r, y + Math.sin(a) * r, z); d.rotation.x = PI / 2; d.updateMatrix(); o.setMatrixAt(i, d.matrix); } o.castShadow = true; scene.add(o); };
// hublot
const PY = 1.8;
mesh(new T.TorusGeometry(1.42, .13, 20, 80), M.brass, 0, PY, -3.93); mesh(new T.TorusGeometry(1.36, .06, 14, 80), M.rubber, 0, PY, -4.04); bolts(24, 1.42, 0, PY, -3.79);
const glass = mesh(new T.CircleGeometry(1.37, 64), new T.MeshBasicMaterial({color: 0x9fe8e8, transparent: true, opacity: .012, depthWrite: false}), 0, PY, -4.06); glass.castShadow = false;
{ // fissure
  const c = canvas(512, 512, g => { g.strokeStyle = '#dffcff'; g.lineCap = 'round'; const br = (x, y, a, l, w) => { if (l < 12) return; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 5; i++) { a += rnd(.35, -.35); x += Math.cos(a) * l / 5; y += Math.sin(a) * l / 5; g.lineTo(x, y); } g.stroke(); br(x, y, a + rnd(.7, .2), l * .62, w * .6); if (Math.random() > .35) br(x, y, a - rnd(.9, .3), l * .5, w * .6); }; for (let i = 0; i < 6; i++) br(130, 390, i * 1.05, rnd(110, 60), 2.2); });
  const k = mesh(new T.PlaneGeometry(1.5, 1.5), new T.MeshBasicMaterial({map: tex(c), transparent: true, opacity: .4, depthWrite: false, blending: T.AdditiveBlending}), -.35, PY - .35, -4.05); k.castShadow = k.receiveShadow = false;
}
// accessoires
export const crates = [[-1.35, 2.9, .3], [-1.2, 1.95, -.2], [1.4, 3, .15]].map(([x, z, r], i) => { const o = new T.Group(); scene.add(o); mesh(box(.62, .42, .5, .03), M.crate, 0, 0, 0, o); mesh(box(.66, .05, .54), M.dark, 0, .12, 0, o); mesh(box(.66, .05, .54), M.dark, 0, -.12, 0, o); o.position.set(x, .22, z); o.rotation.y = r; o.k = i; return o; });
{ // casque de scaphandre posé sur la caisse
  const h = new T.Group(); mesh(new T.SphereGeometry(.19, 36, 24), M.brass, 0, .19, 0, h); mesh(cyl(.17, .08, 36, .21), M.brass, 0, .02, 0, h);
  for (const [a, r] of [[0, .085], [1.35, .06], [-1.35, .06]]) { const g = new T.Group(); g.rotation.y = a; h.add(g); mesh(new T.TorusGeometry(r, .016, 12, 32), M.brass, 0, .2, .18, g); mesh(new T.CircleGeometry(r, 32), new T.MeshStandardMaterial({color: 0x05090a, roughness: .05, metalness: .2, envMapIntensity: 3}), 0, .2, .184, g); }
  h.position.set(0, .21, 0); h.rotation.y = -2.5; crates[2].add(h);
}

/* Mobilier et signalétique */
export const screens = [];
const onWall = (o, deg, z, r = RR - .02) => { const a = deg * PI / 180; o.position.set(Math.cos(a) * r, CY + Math.sin(a) * r, z); o.lookAt(0, CY, z); return o; };
{
  const sten = (key, w, col = '#e9e4d2') => decal(w, .3, 340, (g, W, H) => { g.fillStyle = col; g.font = `700 ${H * .92}px "Saira Condensed",Arial Narrow,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t(key), W / 2, H * .55, W * .96); });
  onWall(sten('room.module', 1.1, '#17353a'), 153, .67); onWall(sten('room.module', 1.1, '#17353a'), 27, .67); onWall(sten('room.ballastSign', .9, '#17353a'), 26, -.67); onWall(sten('room.network', .95, '#17353a'), 154, -.67);
  const band = decal(2.62, 2.62, 380, (g, W) => { g.translate(W / 2, W / 2); for (let i = 0; i < 44; i++) { g.fillStyle = i % 2 ? '#131a1a' : '#e2a81c'; g.beginPath(); const a = i * PI / 22, k = .1; g.arc(0, 0, W * .5, a + k, a + PI / 22 + k); g.arc(0, 0, W * .402, a + PI / 22, a, true); g.fill(); } g.setTransform(1, 0, 0, 1, 0, 0); }, 900); band.position.set(0, CY + .05, 3.944); band.rotation.y = PI;
  // baie électronique, à gauche du hublot
  const rack = new T.Group(); rack.position.set(-1.88, 0, -2.0); rack.rotation.y = PI / 2 - .25; scene.add(rack); mesh(box(.98, 1.72, .5, .03), M.dark, 0, .9, 0, rack);
  for (const [y, k] of [[1.42, 0], [.98, 1]]) { mesh(box(.86, .4, .04), M.panel, 0, y, .26, rack); mesh(box(.5, .34, .05, .04), M.rubber, -.13, y, .275, rack);
    const s = label(.43, .28, 500, (g, W, H, t = 0, on = 0) => { g.fillStyle = '#02100f'; g.fillRect(0, 0, W, H); if (!on) return; g.strokeStyle = k ? '#ffb347' : '#6dffd0'; g.lineWidth = 2.5; g.beginPath(); for (let x = 0; x < W; x += 3) { const u = x / W * 9 + t * (k ? 1.4 : 2.2); g.lineTo(x, k ? H * .78 - Math.abs(Math.sin(u * 1.7) * Math.sin(u * .43)) * H * .55 : H * .5 + Math.sin(u * 2) * Math.sin(u * .7) * H * .3); } g.stroke(); g.globalAlpha = .22; g.lineWidth = 1; for (let x = 0; x < W; x += 27) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.moveTo(0, x); g.lineTo(W, x); g.stroke(); } g.globalAlpha = 1; }, 1.2); s.position.set(-.13, y, .303); rack.add(s); screens.push(s);
    for (let i = 0; i < 6; i++) mesh(cyl(.026, .05, 16), i % 3 ? M.pipe : M.red, .22 + (i % 2) * .11, y + .11 - Math.floor(i / 2) * .11, .3, rack).rotation.x = PI / 2; }
  for (let i = 0; i < 9; i++) mesh(box(.8, .02, .03, .006), M.pipe, 0, .22 + i * .055, .26, rack);
  // bouteilles d'oxygène, à droite du hublot
  for (let i = 0; i < 3; i++) { const x = 1.62 + i * .13, z = -2.5 + i * .36, m = [M.blue, M.crate, M.blue][i]; mesh(cyl(.145, 1.05, 32), m, x, .56, z); mesh(new T.SphereGeometry(.145, 32, 14, 0, 2 * PI, 0, PI / 2), m, x, 1.085, z); mesh(cyl(.035, .16, 16), M.brass, x, 1.28, z); mesh(new T.TorusGeometry(.055, .013, 10, 24), M.red, x, 1.37, z).rotation.x = PI / 2; mesh(cyl(.149, .05, 32), M.rubber, x, .82, z); mesh(cyl(.149, .05, 32), M.rubber, x, .36, z);
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(x, 1.3, z), V(x + .15, 1.55, z), V(2.25, 1.75, z), V(2.3, 2.1, z + .1)]), 24, .016, 8), M.rubber); }
  // établi et lampe
  const wb = new T.Group(); wb.position.set(1.86, 0, 1.42); wb.rotation.y = -PI / 2; scene.add(wb); mesh(box(1.15, .05, .58), M.pipe, 0, .82, 0, wb); for (const x of [-.52, .52]) for (const z of [-.24, .24]) mesh(box(.045, .8, .045), M.dark, x, .4, z, wb); mesh(box(1.05, .03, .5), M.dark, 0, .3, 0, wb);
  mesh(box(.42, .2, .22, .03), M.red, -.3, .95, -.05, wb); mesh(cyl(.014, .3), M.pipe, -.3, 1.09, -.05, wb).rotation.z = PI / 2; mesh(cyl(.045, .1, 28), M.panel, .12, .895, .12, wb); mesh(new T.TorusGeometry(.03, .008, 8, 20), M.panel, .17, .9, .12, wb);
  mesh(cyl(.08, .025, 28), M.dark, .4, .857, -.08, wb); const arm = mesh(cyl(.012, .4), M.brass, .36, 1.05, -.08, wb); arm.rotation.z = .2; const hd = mesh(new T.CylinderGeometry(.04, .11, .13, 32, 1, true), M.brass, .3, 1.25, -.04, wb); hd.material = M.brass.clone(); hd.material.side = T.DoubleSide; hd.material.onBeforeCompile = M.brass.onBeforeCompile; hd.rotation.set(.35, 0, -.3); mesh(box(.3, .012, .2, .004), M.cloth, .06, .852, -.08, wb).rotation.y = .3;
  for (let i = 0; i < 4; i++) mesh(cyl(.07, .26, 24), [M.crate, M.panel, M.blue, M.panel][i], -.38 + i * .22, .45, 0, wb);
  // couchette repliée et extincteur à gauche
  mesh(box(.56, .1, 1.7, .04), M.dark, -1.95, .62, 1.6); mesh(box(.5, .14, 1.62, .06), M.cloth, -1.93, .73, 1.6); mesh(box(.42, .12, .36, .055), M.panel, -1.93, .84, 2.2);
  mesh(cyl(.085, .42, 28), M.red, -2.12, 1.05, 3.2); mesh(cyl(.03, .1, 16), M.dark, -2.12, 1.3, 3.2);
  // chemin de câbles au plafond, main courante
  for (const x of [.42, .72]) mesh(box(.02, .07, 7.9, .006), M.pipe, x, 3.42, 0); for (let i = 0; i < 26; i++) mesh(box(.3, .015, .03, .005), M.pipe, .57, 3.395, -3.8 + i * .305); [M.rubber, M.red, M.rubber, M.blue, M.rubber].forEach((m, i) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length: 12}, (_, k) => V(.47 + i * .05 + rnd(.012, -.012), 3.43 + rnd(.02), -3.9 + k * .71))), 80, .018, 8), m));
}
// appliques en cage
export const warm = [[-2.02, 2.42, -.67], [2.02, 2.42, -.67]].map(([x, y, z]) => { const e = new T.MeshStandardMaterial({color: 0xffe0b0, emissive: 0xffa040, emissiveIntensity: 0}), s = Math.sign(x), g = new T.Group(); g.position.set(x, y, z); g.rotation.z = s * .7; scene.add(g); mesh(cyl(.09, .05, 24), M.dark, 0, .07, 0, g); const b = mesh(new T.SphereGeometry(.06, 24, 16), e, 0, 0, 0, g); b.castShadow = false; for (let i = 0; i < 3; i++) { const t = mesh(new T.TorusGeometry(.085, .006, 6, 24), M.dark, 0, 0, 0, g); t.rotation.y = i * PI / 3; t.castShadow = false; } return {e, h: halo(0xff9a3c, x * .97, y - .03, z, .9)}; });
export const deskHalo = halo(0xffb060, 1.88, 1.2, 1.72, .5);
