// Ce qu'on fouille dans le salon, posé dans les deux salles : la manivelle, le livre, le vase, le tiroir, le nid, le drap.
import { PI, damp } from '../../engine/core.js';
import { mesh, box, cyl, label } from '../../engine/build.js';
import { M as shared } from './bag.js';
import { AT } from './size.js';

export { items } from './bag.js';
const sheetOf = (w, h, old) => { const l = label(w, h, 600, (g, W, H) => { g.fillStyle = old ? '#cfc7ae' : '#f3ecd6'; g.fillRect(0, 0, W, H); g.fillStyle = '#3a4a5299'; for (let i = 0; i * 18 < H - 34; i++) g.fillRect(14, 18 + i * 18, (W - 28) * (.6 + .4 * Math.abs(Math.sin(i * 5 + 1))), 5); }, .06); l.material.color.setHex(0xb8b8b0); return l; };

export function dress(R, group) {
  const { root, M, old } = R, K = R.clock, v = { desk: 0, vase: 0, sheet: 0 }; R.find = {};
  // le tiroir du bureau, en haut à droite
  const D = R.drawer = group(R.desk, .54, .6, 0); R.moving.push(D); mesh(box(.32, .19, .03), M.wood, 0, 0, .31, D); mesh(box(.32, .012, .56, .004), M.dark, 0, -.085, .02, D); for (const s of [-1, 1]) mesh(box(.012, .14, .56, .004), M.dark, s * .155, -.02, .02, D); mesh(cyl(.014, .05, 12), M.gold, 0, .03, .34, D).rotation.x = PI / 2; mesh(cyl(.016, .008, 16), M.gold, 0, -.04, .328, D).rotation.x = PI / 2; mesh(box(.006, .014, .004, .001), M.ebony, 0, -.042, .334, D);
  D.keep = []; if (!old) { const p = sheetOf(.22, .3, false); p.rotation.set(-PI / 2 + .12, 0, .06); p.position.set(0, -.05, .1); D.add(p); D.keep.push(p); R.find.table = p; } else { const r = R.roller = group(D, 0, -.02, .12, .3); r.scale.setScalar(.075); r.add(shared.roller()); D.keep.push(r); R.find.roller = r; }
  // l'horloge : le trou de la manivelle en 1923, l'aiguille perdue en 1983
  mesh(cyl(.018, .012, 20), M.gold, .1, 1.79, .19, K).rotation.x = PI / 2; mesh(cyl(.009, .013, 16), M.ebony, .1, 1.79, .1905, K).rotation.x = PI / 2;
  if (!old) {
    const c = R.crank = group(root, -2.96, .52, 3.0, PI * .75); c.scale.setScalar(.17); const q = shared.crank(); q.position.set(-1.9, 0, .2); q.rotation.y = -PI / 2; c.add(q); R.find.crank = c;
    const w = R.winder = group(K, .1, 1.79, .22); w.scale.setScalar(.07); w.add(shared.crank()); R.moving.push(c, w);
    // le livre qui dépasse, et la carte qui lui sert de marque-page
    const L = group(root, -3.17, 1.28, 2.15, PI / 2 + .12); mesh(box(.055, .3, .22, .006), M.red, 0, 0, .06, L); for (const y of [-.1, .1]) mesh(box(.057, .012, .222, .002), M.gold, 0, y, .061, L); const p2 = sheetOf(.12, .1, false); p2.position.set(.04, .13, .176); L.add(p2); R.find.card = L;
    // la note glissée derrière le tableau
    const n = R.slip = sheetOf(.2, .16, false); n.position.set(AT.frame[0] - .22, 1.17, 3.345); n.rotation.set(0, PI, .16); root.add(n); R.moving.push(n); R.find.note = n;
    // la clé, une fois le vase penché, est rendue avec les objets
    R.find.key = R.items[3];
  } else {
    const n = R.needle = group(root, 3.16, 1.36, .82); n.scale.setScalar(.17); const q = shared.needle(); q.rotation.set(-1.1, -PI / 2, .5, 'YXZ'); n.add(q); R.moving.push(n); R.find.needle = n;
    // le fauteuil, sous son drap
    const a = R.chair = group(root, 2.72, 0, 2.7, .7 + PI); for (const [w, h, d, x, y, z, m, rx] of [[.72, .24, .68, 0, .32, 0, M.green, 0], [.72, .74, .2, 0, .68, -.3, M.green, -.14], [.17, .42, .7, -.37, .42, 0, M.green, 0], [.17, .42, .7, .37, .42, 0, M.green, 0], [.5, .13, .5, 0, .48, .04, M.velvet, 0]]) mesh(box(w, h, d, .06), m, x, y, z, a).rotation.x = rx; R.moving.push(a);
  }
  R.props = (s, now) => {
    const [past, after] = s.took; if (now) Object.assign(v, { desk: old ? s.drawer : s.desk, vase: s.vase, sheet: s.sheet });
    if (!old) { R.crank.visible = !past.includes('crank'); R.winder.visible = !!s.wound; R.slip.visible = !s.docs[0].includes('note'); }
    else { R.needle.visible = !after.includes('needle'); K.minute.visible = !!s.needled; R.roller.visible = !after.includes('roller'); R.wheels[4].visible = !!s.rolled; R.chair.visible = !!s.sheet; }
  };
  R.moveProps = (d, s) => {
    v.desk = damp(v.desk, old ? s.drawer : s.desk, 3, d); D.position.z = v.desk * .3; v.vase = damp(v.vase, s.vase, 3, d); v.sheet = damp(v.sheet, s.sheet, 3, d);
    if (R.vase) R.vase.rotation.set(0, 0, v.vase * -.28); if (R.veil) { R.veil.scale.y = 1 - v.sheet * .84; R.veil.position.set(0, 0, v.sheet * .95); }
    if (R.winder) R.winder.rotation.z = (K.h || 0) * -1.2;
  };
}
