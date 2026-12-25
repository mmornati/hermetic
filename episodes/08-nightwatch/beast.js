// Le squelette : un grand carnivore à corne. Le même dessin sert deux fois, une fois en os, une fois en ombre seule.
import * as T from 'three';
import { V, PI } from '../../engine/core.js';
import { mesh, cyl, mergeInto } from '../../engine/build.js';
import { M } from './materials.js';
import { HORN } from './rules.js';

const UP = V(0, 1, 0), ball = new T.SphereGeometry(1, 14, 10), hide = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
export function makeBeast(ghost) {
  const m = ghost ? hide : M.bone, root = new T.Group(), joint = (x, y, z, p = root) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const bone = (a, b, r, p, r2 = r, k = 1.75) => { const d = b.clone().sub(a), o = mesh(cyl(r2 * .8, d.length(), 9, r * .8), m, 0, 0, 0, p); o.position.copy(a).lerp(b, .5); o.quaternion.setFromUnitVectors(UP, d.normalize()); for (const [q, s] of [[a, r * k], [b, r2 * k]]) { const e = mesh(ball, m, q.x, q.y, q.z, p); e.scale.setScalar(s); } };
  const vert = (p, s, spine, side) => { const c = mesh(cyl(.5, 1, 10), m, 0, 0, 0, p); c.rotation.x = PI / 2; c.scale.set(s, s * .85, s); const b = mesh(cyl(.5, 1, 5, .62), m, 0, spine / 2 + s * .3, -s * .15, p); b.scale.set(s * .16, spine, s * .62); if (side) { const w = mesh(cyl(.5, 1, 6), m, 0, s * .2, 0, p); w.rotation.z = PI / 2; w.scale.set(s * .3, side, s * .3); } };
  const rib = (p, x, h, r) => { for (const s of [-1, 1]) mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(0, .04, 0), V(s * x * .75, -.02, -.02), V(s * x, -h * .45, -.09), V(s * x * .72, -h * .85, -.06), V(s * x * .28, -h, .02)]), 14, r, 6), m, 0, 0, 0, p); };
  // la colonne, des hanches vers la tête, puis des hanches vers la queue
  const hips = joint(0, 2.12, -1.3), N = 9; let p = hips; const spine = [];
  for (let i = 0; i < N; i++) { p = joint(0, i ? (i < 4 ? .035 : -.03) : 0, i ? .195 : 0, p); vert(p, .125, .2 - Math.abs(i - 3) * .012, .24); if (i > 1) rib(p, .26 + .13 * Math.sin((i - 1) / 7 * PI), .55 + .34 * Math.sin((i - .4) / 8 * PI), .017); spine.push(p); }
  const chest = p, neck = []; for (let i = 0; i < 7; i++) { p = joint(0, [.02, .05, .05, .02, -.03, -.07, -.09][i], [.17, .13, .12, .14, .15, .14, .12][i], p); vert(p, .115 - i * .006, .085, .13); if (i < 4) rib(p, .1, .15, .009); neck.push(p); }
  const tail = []; p = hips; for (let i = 0; i < 20; i++) { p = joint(0, i < 4 ? -.035 : i > 12 ? .022 : -.012, i ? -.185 : -.17, p); const k = 1 - i / 21; vert(p, .03 + .1 * k, .17 * k * k + .01, .2 * k * k); if (i < 13) { const c = mesh(cyl(.5, 1, 5), m, 0, -.15 * k - .03, -.05, p); c.scale.set(.025, .24 * k, .035); c.rotation.x = .5; } tail.push(p); }
  // le bassin et les épaules
  for (const s of [-1, 1]) { const w = new T.Shape([[-.3, .02], [-.22, .22], [.05, .27], [.3, .16], [.27, -.02], [.06, -.08]].map(q => new T.Vector2(...q))), o = mesh(new T.ExtrudeGeometry(w, { depth: .03, bevelSize: .012, bevelThickness: .012, bevelSegments: 1 }), m, s * .12, 0, 0, hips); o.rotation.set(0, -PI / 2, s * .16); bone(V(s * .13, -.05, .06), V(s * .05, -.52, .36), .034, hips); bone(V(s * .13, -.05, -.06), V(s * .04, -.42, -.42), .024, hips); bone(V(s * .3, -.1, -.3), V(s * .27, -.42, .06), .024, chest); }
  bone(V(-.06, -.52, .36), V(.06, -.52, .36), .05, hips);
  // les pattes : cuisse, tibia, pied, trois griffes
  const legs = [-1, 1].map(s => {
    const hip = joint(s * .2, -.05, .02, hips), knee = joint(s * .02, -.68, .3, hip), ankle = joint(0, -.7, -.42, knee), toes = joint(0, -.38, .2, ankle); bone(V(0, 0, 0), V(s * .02, -.68, .3), .052, hip, .058); bone(V(0, 0, 0), V(0, -.7, -.42), .042, knee, .036); bone(V(s * .05, -.03, 0), V(s * .045, -.6, -.37), .018, knee); for (const k of [-1, 0, 1]) bone(V(k * .035, 0, 0), V(k * .055, -.38, .2), .021, ankle);
    for (const k of [-1, 0, 1]) { const f = joint(0, 0, 0, toes); f.rotation.y = k * .42; bone(V(k * .02, 0, 0), V(0, -.035, .15), .023, f); bone(V(0, -.035, .15), V(0, -.045, .27), .02, f, .017); const c = mesh(cyl(.001, .12, 8, .022), m, 0, -.045, .33, f); c.rotation.x = 1.9; } return { hip, knee, ankle, toes };
  });
  const arms = [-1, 1].map(s => { const a = joint(s * .27, -.4, .06, chest), b = joint(0, -.24, -.1, a); bone(V(0, 0, 0), V(0, -.24, -.1), .021, a); bone(V(0, 0, 0), V(0, -.13, .17), .014, b); bone(V(.02, 0, 0), V(.02, -.14, .15), .01, b); for (const k of [-1, 0, 1]) { const c = mesh(cyl(.001, .12, 6, .014), m, k * .03, -.18, .22, b); c.rotation.x = 2.5; } return a; });
  // le crâne : deux flancs percés, un toit, des dents
  const head = joint(0, -.02, .1, neck.at(-1)), side = (pts, holes) => { const w = new T.Shape(pts.map(q => new T.Vector2(...q))); for (const [x, y, a, b, r] of holes) { const h = new T.Path(); h.absellipse(x, y, a, b, 0, 2 * PI, false, r); w.holes.push(h); } return new T.ExtrudeGeometry(w, { depth: .022, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1, curveSegments: 16 }); };
  const skull = side([[-.04, .06], [.03, .17], [.2, .205], [.29, .225], [.36, .16], [.55, .13], [.64, .15], [.72, .12], [.81, .05], [.84, -.05], [.8, -.1], [.5, -.12], [.3, -.1], [.16, -.18], [.05, -.16], [.02, -.04]], [[.115, .03, .045, .085, -.15], [.262, .1, .052, .062, 0], [.45, .035, .078, .058, .1], [.72, .03, .035, .024, .5]]), jawG = side([[-.03, .05], [.06, .03], [.2, .05], [.42, -.02], [.76, -.01], [.78, -.05], [.7, -.105], [.4, -.12], [.16, -.11], [0, -.05]], [[.17, -.035, .05, .02, 0]]), jaw = joint(0, -.13, .06, head);
  for (const s of [-1, 1]) for (const [g, q] of [[skull, head], [jawG, jaw]]) { const o = mesh(g, m, s * .125, 0, 0, q); o.rotation.y = -PI / 2 + s * .105; } mesh(ball, m, 0, .02, 0, head).scale.set(.11, .1, .08);
  for (const [z, y, w, d] of [[.12, .19, .2, .16], [.3, .16, .17, .14], [.5, .125, .11, .22], [.68, .12, .07, .14], [.8, .0, .05, .09]]) { const o = mesh(ball, m, 0, y, z, head); o.scale.set(w / 2 + .012, .026, d / 2 + .02); }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const u = i / 8, x = s * (.105 - u * .062), l = .1 - Math.abs(u - .55) * .07, a = mesh(cyl(.013, l, 6, .001), m, x, -.115 - l * .42, .36 + u * .43, head), b = mesh(cyl(.001, l * .75, 6, .011), m, x * .85, .0 + l * .25, .4 + u * .33, jaw); a.rotation.x = b.rotation.x = .12; if (i < 1) { const h = mesh(cyl(.001, .09, 8, .03), m, s * .085, .245, .27, head); h.rotation.z = -s * .25; } }
  jaw.rotation.x = .3; root.updateMatrixWorld(true);
  // la corne manquante : sa pointe est au point que rules.js utilise pour calculer l'ombre
  const nose = head.localToWorld(V(0, .135, .64)), horn = joint(0, 0, 0, head), tip = V(...HORN), len = tip.distanceTo(nose); { const o = mesh(cyl(.002, len, 14, .055), m, 0, 0, 0, horn), a = head.worldToLocal(nose.clone()), b = head.worldToLocal(tip.clone()); o.position.copy(a).lerp(b, .5); o.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); }
  horn.visible = false; if (!ghost) mergeInto(root, [horn]);
  const base = { hips: hips.position.clone(), x: new Map([...spine, ...neck, ...tail, jaw, head, ...arms, ...legs.flatMap(l => Object.values(l))].map(o => [o, o.rotation.x])) };
  return { root, horn, nose, head, jaw, hips, legs, arms, neck, tail, base };
}
// La marche, jouée par l'ombre seule. w : avancée dans le pas, k : 0 à l'arrêt, 1 en marche.
export function pose(b, w, k, look = 0) {
  const at = (o, v) => { o.rotation.x = b.base.x.get(o) + v * k; };
  b.legs.forEach((l, i) => { const a = w + i * PI, s = Math.sin(a), c = Math.max(0, Math.cos(a)); at(l.hip, -s * .5); at(l.knee, c * .75); at(l.ankle, -c * .3 + s * .22); at(l.toes, s * .28 - c * .45); });
  b.hips.position.y = b.base.hips.y + k * (Math.abs(Math.cos(w)) * .07 - .05); b.tail.forEach((o, i) => { o.rotation.y = Math.sin(w - i * .22) * .035 * k; }); b.neck.forEach((o, i) => at(o, Math.sin(w * 2 - i * .3) * .03 - look * .07)); b.arms.forEach((o, i) => at(o, Math.sin(w * 2 + i) * .2)); b.jaw.rotation.x = b.base.x.get(b.jaw) + look * .3 + Math.sin(w * 2) * .03 * k; b.head.rotation.x = b.base.x.get(b.head) + look * .25;
}
