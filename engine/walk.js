// Marcher dans un lieu à plusieurs salles : des points reliés entre eux, et le chemin le plus court de l'un à l'autre.
// points : { nom: V }. links : [['a', 'b'], …]. Un nom en majuscules est un endroit où l'on s'arrête, les autres ne font que passer. can(de, vers) : la porte est-elle ouverte ?
import { S } from './core.js';
import { leave, walk, touched } from './player.js';

export function makeWalk({ points, links, start, can = () => true }) {
  const near = k => links.filter(l => l.includes(k)).map(([a, b]) => a === k ? b : a), stops = Object.keys(points).filter(k => k === k.toUpperCase()), W = { here: start };
  const route = to => { const from = { [W.here]: null }, line = [W.here]; for (const k of line) { if (k === to) { const l = []; for (let q = k; q !== W.here; q = from[q]) l.unshift(q); return l; } for (const n of near(k)) if (!(n in from) && can(k, n)) { from[n] = k; line.push(n); } } };
  // rend faux si aucun chemin n'est ouvert
  W.go = to => { if (to === W.here) { if (S.focus) leave(); return true; } const l = route(to); if (!l) return false; W.here = to; walk(l.map(k => points[k])); return true; };
  W.reach = to => to === W.here || !!route(to);
  // vers l'arrêt le plus proche du point touché, parmi ceux qu'on peut atteindre
  W.step = () => { let best = W.here, d = Infinity; for (const k of stops) { const p = points[k], q = Math.hypot(p.x - touched.x, (p.y - touched.y - 1.6) * 2, p.z - touched.z); if (q < d && W.reach(k)) { d = q; best = k; } } W.go(best); };
  W.reset = () => { W.here = start; walk([points[start]]); };
  return W;
}
