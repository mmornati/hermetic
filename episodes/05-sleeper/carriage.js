// La voiture-lits. Construite deux fois en solo comme à deux : la vraie, et celle que montrent les vitres dans le tunnel.
import * as T from 'three';
import { PI, damp } from '../../engine/core.js';
import { mesh, box, cyl, label, txt, canvas, tex, mergeInto } from '../../engine/build.js';
import { HX, HZ, TOP, WIN, vault, makeMaterials } from './materials.js';
import { BERTHS, lamp } from './rules.js';

export const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
export const HOOK = { x: -.665, y: 1.75, z: -1.575 };
export const COLS = [2.36, .79, -.79, -2.36], FRONT = -.74, berthAt = i => ({ z: COLS[i >> 1], y: i % 2 ? 1.36 : .4 }); // couchette 1 à l'arrière, 7 et 8 à l'avant
const glowT = tex(canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.25, '#fff6'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }));
export const glow = (p, color, s, x, y, z) => { const o = new T.Sprite(new T.SpriteMaterial({ map: glowT, color, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); o.scale.setScalar(s); o.position.set(x, y, z); p.add(o); return o; };
// Un rideau : une surface plissée, dont on règle la largeur sans écraser les plis.
export function drape(p, w, h, m, x, y, z, ry = 0, folds = 9) { const g = new T.PlaneGeometry(1, h, folds * 8, 6), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) + .5, v = .5 - a.getY(i) / h; a.setZ(i, Math.sin(u * folds * 2 * PI) * (.018 + .012 * v) + Math.sin(u * 7) * .008); } g.computeVertexNormals(); const o = mesh(g, m, x, y, z, p); o.rotation.y = ry; o.scale.x = w; return o; }

export function makeCarriage(mirror = false) {
  const root = new T.Group(), M = makeMaterials(), R = { root, M, lamps: [], power: 0, moving: [], veil: [] }, B = (w, h, d, m, x, y, z, p = root, r = .012) => mesh(box(w, h, d, r), m, x, y, z, p);
  const flat = (w, h, m, x, y, z, ry = 0, rx = 0, p = root) => { const g = new T.PlaneGeometry(w, h), u = g.attributes.uv; if (m !== M.carpet) for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w + x + z, u.getY(i) * h + y); const o = mesh(g, m, x, y, z, p); o.rotation.set(rx, ry, 0); return o; };
  flat(2 * HX, 2 * HZ, M.carpet, 0, 0, 0, 0, -PI / 2);
  // le plafond voûté, ses nervures et ses trois lampes
  const arch = (len, m, z, dy = 0) => { const g = new T.PlaneGeometry(2 * HX, len, 28, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), l = a.getY(i); a.setXYZ(i, x, vault(x) - dy, z + l); } g.computeVertexNormals(); return mesh(g, m, 0, 0, 0, root); };
  arch(2 * HZ + .1, M.cream, 0); M.cream.side = T.DoubleSide; for (const z of [-3.24, -1.57, 0, 1.57, 3.24]) arch(.1, M.dark, z, .012); for (const x of [-HX + .02, HX - .02]) { B(.05, .12, 2 * HZ, M.dark, x, TOP + .02, 0); B(.03, .02, 2 * HZ, M.brass, x - Math.sign(x) * .03, TOP - .05, 0); }
  R.ceil = new T.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffc27a, emissiveIntensity: 0 }); R.roof = []; for (const z of [-2.36, 0, 2.36]) { mesh(cyl(.13, .03, 32), M.brass, .3, vault(.3) - .02, z, root); const s = mesh(new T.SphereGeometry(.105, 24, 14, 0, 2 * PI, PI / 2, PI / 2), R.ceil, .3, vault(.3) - .03, z, root); s.castShadow = false; R.roof.push(glow(root, 0xffb868, 1.1, .3, vault(.3) - .1, z)); }
  // le mur des fenêtres. Le reflet n'en a pas besoin : il est vu à travers les vitres.
  if (!mirror) {
    flat(2 * HZ, WIN.b, M.wood, HX, WIN.b / 2, 0, -PI / 2); B(.06, TOP + .1 - WIN.t, 2 * HZ, M.dark, HX + .03, (TOP + .1 + WIN.t) / 2, 0); B(.1, .05, 2 * HZ, M.wood, HX - .02, WIN.b - .02, 0); B(.02, .02, 2 * HZ, M.brass, HX - .07, WIN.b - .03, 0); B(.03, .12, 2 * HZ, M.dark, HX - .01, .06, 0);
    const edges = [-HZ, ...WIN.z.flatMap(z => [z - WIN.w / 2, z + WIN.w / 2]), HZ]; for (let i = 0; i < edges.length; i += 2) { const a = edges[i], b = edges[i + 1]; B(.08, WIN.t - WIN.b + .1, b - a, M.wood, HX + .02, (WIN.t + WIN.b) / 2, (a + b) / 2); if (b - a > .2) B(.03, .9, b - a - .12, M.dark, HX - .02, (WIN.t + WIN.b) / 2, (a + b) / 2); }
    for (const z of WIN.z) { for (const s of [-1, 1]) B(.05, WIN.t - WIN.b, .025, M.brass, HX - .005, (WIN.t + WIN.b) / 2, z + s * WIN.w / 2); for (const y of [WIN.b + .01, WIN.t - .01]) B(.05, .025, WIN.w, M.brass, HX - .005, y, z); B(.03, .02, WIN.w, M.brass, HX + .01, WIN.t - .3, z); for (const s of [-1, 1]) drape(root, .17, 1.05, M.velvet, HX - .09, 1.6, z + s * (WIN.w / 2 - .06), PI / 2, 4); for (let k = -1; k <= 1; k++) { B(.02, .56, .44, M.dark, HX - .01, .48, z + k * .56); B(.02, .46, .34, M.wood, HX - .018, .48, z + k * .56); } }
    const rod = mesh(cyl(.014, 2 * HZ, 14), M.brass, HX - .1, WIN.t + .02, 0, root); rod.rotation.x = PI / 2;
  }
  // les deux bouts de la voiture, et leurs portes
  for (const s of [-1, 1]) {
    const g = group(root, 0, 0, s * HZ, s < 0 ? 0 : PI), wall = new T.Shape(); wall.moveTo(-HX, 0); wall.lineTo(HX, 0); for (let i = 0; i <= 24; i++) { const x = HX - i * HX / 12; wall.lineTo(x, vault(x) + .04); } mesh(new T.ShapeGeometry(wall), M.wood, 0, 0, 0, g);
    if (s < 0) { const d = group(g, -.22, 0, .02); for (const x of [-.42, .42]) B(.07, 2.06, .08, M.dark, x, 1.03, .02, d); B(.91, .08, .08, M.dark, 0, 2.07, .02, d); B(.76, 2.02, .05, M.dark, 0, 1.01, 0, d); B(.56, .6, .03, M.wood, 0, .45, .03, d); B(.03, .16, .05, M.brass, .3, 1, .05, d); const w = mesh(new T.PlaneGeometry(.5, .8), new T.MeshStandardMaterial({ color: 0x9fc4d6, emissive: 0x2e5670, emissiveIntensity: .5, roughness: .25, metalness: .3 }), 0, 1.42, .032, d); w.castShadow = false; for (const x of [-.26, .26]) B(.02, .84, .02, M.brass, x, 1.42, .04, d); for (const y of [1.01, 1.83]) B(.54, .02, .02, M.brass, 0, y, .04, d); for (let k = 0; k < 7; k++) { const a = (k - 3) * .32; mesh(cyl(.004, .5, 6), M.brass, Math.sin(a) * .2, 1.12 + Math.cos(a) * .2, .042, d).rotation.z = -a; } R.door = d; }
    else { B(2.3, .1, .05, M.dark, .1, 2.02, .02, g); B(2.3, .8, .02, M.dark, .1, .5, .01, g); for (const x of [-.66, .1, .86]) B(.64, .66, .02, M.wood, x, .5, .025, g); }
  }
  // les huit couchettes, sur deux étages
  for (const z of [-3.2, -1.575, 0, 1.575, 3.2]) { B(.74, 2.3, .07, M.wood, -HX + .36, 1.15, z); B(.03, 2.3, .09, M.dark, FRONT, 1.15, z); B(.012, 1.9, .02, M.brass, FRONT + .02, 1.15, z); } flat(2 * HZ, 2.3, M.dark, -HX + .005, 1.15, 0, PI / 2);
  B(.72, .4, 2 * HZ, M.dark, -HX + .35, .2, 0); B(.02, .02, 2 * HZ, M.brass, FRONT + .02, .4, 0); for (let i = 0; i < 4; i++) { B(1.3, .24, .02, M.wood, FRONT + .01, .2, COLS[i], root).rotation.y = PI / 2; }
  for (let i = 0; i < BERTHS; i++) {
    const { z, y } = berthAt(i), g = group(root, 0, y, z); B(.7, .1, 1.5, M.sheet, -HX + .36, .06, 0, g, .04); B(.05, .17, 1.5, M.dark, FRONT, .02, 0, g); B(.72, .03, 1.5, M.wood, -HX + .36, .94, 0, g); B(.05, .13, 1.52, M.dark, FRONT, .9, 0, g); B(.02, .015, 1.5, M.brass, FRONT + .028, .84, 0, g);
    if (!mirror || i === 6) R.veil.push(...[-1, 1].map(s => { const c = drape(g, .74, .74, M.velvet, FRONT + .005, .46, s * .37, PI / 2, 8); Object.assign(c, { side: s, berth: i, w: .74 }); return c; })); else { const gap = [.06, .3, .1, 0, .42, .05, 0, .2][i], w = 1.48 - gap; drape(g, w, .74, M.velvet, FRONT + .005, .46, (i % 3 - 1) * gap / 2, PI / 2, 15); }
    // la lampe et sa plaque, sous la planche du haut
    const m = new T.MeshStandardMaterial({ color: 0xfff0d2, emissive: 0xffa94e, emissiveIntensity: 0, roughness: .4 }), L = group(g, FRONT + .1, .83, -.02); mesh(cyl(.012, .1, 10), M.brass, -.03, .03, 0, L).rotation.z = PI / 2.4; mesh(cyl(.03, .02, 20), M.brass, 0, .03, 0, L); const s = mesh(new T.CylinderGeometry(.03, .062, .09, 24, 1, true), m, 0, -.02, 0, L); m.side = T.DoubleSide; s.castShadow = false; R.lamps.push({ m, v: 0, halo: glow(g, 0xffa040, .62, FRONT + .13, .79, -.02), z });
    const n = label(.17, .13, 560, (c, w, h) => { c.fillStyle = '#f3ead0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8c6a2c'; c.lineWidth = 7; c.strokeRect(4, 4, w - 8, h - 8); txt(c, i + 1, w / 2, h / 2 + 4, 62, '#20303c'); }, .25); n.position.set(FRONT + .032, .9, .36); n.rotation.y = PI / 2; g.add(n);
  }
  // couchette 7 : quelqu'un dort
  { const { z, y } = berthAt(6), g = group(root, -HX + .38, y + .1, z), S = R.sleeper = group(g); mesh(box(.4, .12, .36, .05), M.sheet, 0, .06, .52, g); const b = mesh(new T.SphereGeometry(1, 32, 20), M.wool, .02, .05, -.12, S); b.scale.set(.27, .17, .62); const sh = mesh(new T.SphereGeometry(1, 28, 18), M.wool, .02, .08, .22, S); sh.scale.set(.24, .17, .24); const f = mesh(box(.5, .02, .16, .01), M.sheet, .02, .2, .3, S); f.rotation.x = .5; const h = mesh(new T.SphereGeometry(.1, 26, 20), M.skin, 0, .17, .5, S); h.scale.set(1.05, .95, 1.15); const a = mesh(new T.SphereGeometry(.112, 26, 18), M.hair, -.025, .185, .535, S); a.scale.set(1, .98, 1.1); R.breath = b;
    // sa montre, pendue à la planche
    const W = R.watch = group(root, FRONT + .1, y + .56, z - .45, PI / 2); W.scale.setScalar(1.1); mesh(cyl(.13, .03, 40), M.brass, 0, 0, 0, W).rotation.x = PI / 2; mesh(new T.TorusGeometry(.03, .007, 8, 20), M.brass, 0, .155, 0, W); mesh(cyl(.004, .1, 6), M.brass, 0, .22, 0, W); W.dial = label(.235, .235, 1100, (c, w) => { const [h, m] = R.time || [0, 0]; c.fillStyle = '#fbf4de'; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, 7); c.fill(); for (let k = 0; k < 12; k++) { const q = k * PI / 6; c.save(); c.translate(w / 2, w / 2); c.rotate(q); c.fillStyle = '#1b2430'; c.fillRect(-3, -w / 2 + 8, 6, k % 3 ? 12 : 22); c.restore(); } for (const [q, l, e] of [[(h + m / 60) / 12, .26, 11], [m / 60, .38, 6]]) { c.fillStyle = '#1b2430'; c.save(); c.translate(w / 2, w / 2); c.rotate(q * 2 * PI); c.fillRect(-e / 2, -l * w, e, l * w + 14); c.restore(); } }, .35); W.dial.material.transparent = true; W.dial.position.z = .017; W.add(W.dial); W.visible = false; }
  // la patère entre les couchettes 5 et 7. Dans la voiture, une casquette y pend ; dans le reflet, on voit ce qu'elle cache.
  B(.02, .16, .1, M.dark, FRONT + .02, 1.72, HOOK.z); mesh(cyl(.009, .07, 12), M.brass, FRONT + .06, 1.75, HOOK.z, root).rotation.z = PI / 2; mesh(new T.SphereGeometry(.014, 12, 10), M.brass, FRONT + .095, 1.753, HOOK.z, root);
  mergeInto(root, [...R.veil, R.watch, R.sleeper, ...(R.door ? [R.door] : [])]);

  // lumières : une par rangée de couchettes, une au plafond
  R.lights = COLS.map(z => { const l = new T.PointLight(0xff9c48, 0, 3.6, 1.5); l.position.set(-.35, 1.35, z); root.add(l); return l; }); R.top = new T.PointLight(0xffc890, 0, 7, 1.3); R.top.position.set(.3, 2.2, 0); root.add(R.top);
  R.step = (d, now, bits, on, veils) => {
    const open = veils[6];
    R.power = damp(R.power, on, on ? 1.4 : 5, d); const p = R.power * (on && R.power < .8 ? .55 + .45 * Math.sign(Math.sin(now * 31)) : 1), f = 1 + .02 * Math.sin(now * 13); R.ceil.emissiveIntensity = .08 + p * 1.5; R.roof.forEach(o => { o.material.opacity = p * .32; }); R.top.intensity = p * 5; const sum = [0, 0, 0, 0];
    R.lamps.forEach((l, i) => { l.v = damp(l.v, lamp(bits, i) ? p : 0, 14, d); l.m.emissiveIntensity = .03 + l.v * 3.2 * f; l.m.color.setScalar(.35 + .65 * l.v); l.halo.material.opacity = l.v * .6; sum[i >> 1] += l.v; }); R.lights.forEach((l, i) => { l.intensity = sum[i] * 1.5 * f; });
    R.veil.forEach(c => { c.scale.x = damp(c.scale.x, veils[c.berth] ? .13 : .74, 3.5, d); c.position.z = c.side * (.74 - c.scale.x / 2); }); R.watch.visible = !!open; R.watch.rotation.z = Math.sin(now * 2.1) * .05; R.breath.scale.y = .17 + Math.sin(now * 1.1) * .007;
  };
  return R;
}
// Celui qui se tient dans le reflet, à la place du joueur : en tenue de nuit, les yeux fermés.
export function makeSelf(R) {
  const g = group(R.root), { M } = R; const body = mesh(new T.LatheGeometry(new T.SplineCurve([[.2, .1], [.19, .5], [.18, .9], [.2, 1.2], [.17, 1.36], [.06, 1.44]].map(([a, b]) => new T.Vector2(a, b))).getPoints(20), 32), M.sheet, 0, 0, 0, g); body.scale.z = .66; mesh(cyl(.048, .1, 16), M.skin, 0, 1.46, 0, g); const h = mesh(new T.SphereGeometry(.105, 28, 22), M.skin, 0, 1.59, 0, g); h.scale.set(.88, 1.13, .96); const a = mesh(new T.SphereGeometry(.113, 28, 20), M.hair, 0, 1.635, -.034, g); a.scale.set(.93, 1.02, .95);
  for (const s of [-1, 1]) { mesh(cyl(.045, .62, 12), M.sheet, s * .225, 1.02, 0, g).rotation.z = s * .09; mesh(new T.SphereGeometry(.04, 14, 10), M.skin, s * .255, .68, 0, g); const e = mesh(new T.TorusGeometry(.017, .0035, 6, 14, PI), M.hair, s * .036, 1.603, .095, g); e.rotation.z = PI; } mesh(new T.SphereGeometry(.013, 10, 8), M.skin, 0, 1.575, .108, g); mesh(box(.034, .005, .01, .002), M.hair, 0, 1.535, .095, g); const l = new T.PointLight(0xffc890, 1.1, 2.4, 1.5); l.position.set(.25, 1.75, .75); g.add(l); g.rotation.y = PI / 2; return g;
}
