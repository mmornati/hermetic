// Règles et solutions de Standstill, sans 3D : seul ce fichier décide. Attention, solutions en clair ci-dessous.
// Le temps est un nombre de battements, de 0 à MIDNIGHT. Tout ce qui bouge dans la tour se calcule à partir de lui, dans les deux sens.
export const LAST = 4, MIDNIGHT = 30, START = 24, BEAT = .5; // un battement dure une demi-seconde

// 1. La clé tombe d'une poutre. Elle n'est à portée de main qu'un instant, puis elle passe à travers la grille.
export const KEY = { from: 8, top: 3.25, floor: -1.1, low: 1.3, high: 2.3 };
export const keyY = t => t <= KEY.from ? KEY.top : Math.max(KEY.floor, KEY.top - 4.9 * ((t - KEY.from) * BEAT) ** 2);
export const reachable = t => keyY(t) >= KEY.low && keyY(t) <= KEY.high;

// 2. Trois éclairs, chacun sur une girouette : 0 coq, 1 bateau, 2 étoile, 3 lune. BOLTS : [battement, girouette].
export const BOLTS = [[5, 3], [13, 1], [24, 0]], VANES = 4, SIGNS = BOLTS.map(b => b[1]);

// 3. Trois roues dentées, chacune avec un repère rouge. turn : battements par tour (négatif : sens inverse). aim : où le repère doit pointer, en quarts de tour depuis le haut.
export const GEARS = [{ turn: 4, aim: 0 }, { turn: -6, aim: 1 }, { turn: 5, aim: 2 }], ENGAGE = 17;
export const markAt = (i, t) => { const g = GEARS[i]; return (((t - ENGAGE) / g.turn + g.aim / 4) % 1 + 1) % 1; }; // en tours, dans le sens des aiguilles
export const aligned = t => GEARS.every((g, i) => Math.abs(markAt(i, t) - g.aim / 4) < .001);

// 4. Trois raccords, de la terre au paratonnerre. Un volet découvre chacun par moments. Un raccord posé tient pour tous les battements suivants, jamais pour ceux d'avant.
export const OPEN = [[[9, 11], [26, 28]], [[5, 7], [18, 20]], [[12, 14], [22, 24]]];
export const open = (k, t) => OPEN[k].some(([a, b]) => t >= a && t <= b), set = (wires, k, t) => wires[k] !== null && wires[k] <= t;

const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
export const fresh = () => ({ stage: 0, t: START, lock: [0, 0, 0], wires: [null, null, null], hints: 0 });
export const valid = s => !!s && int(s.stage, LAST) && int(s.t, MIDNIGHT) && Array.isArray(s.lock) && s.lock.length === 3 && s.lock.every(v => int(v, VANES - 1)) && Array.isArray(s.wires) && s.wires.length === 3 && s.wires.every(v => v === null || int(v, MIDNIGHT)) && int(s.hints, 999);

export function move(s, name, v) {
  if (name === 'beat' && int(v, MIDNIGHT) && v !== s.t) { s.t = v; if (s.stage === 3 && v === MIDNIGHT) { if (s.wires.every(w => w !== null)) { s.stage = 4; return 'midnight'; } s.t = MIDNIGHT - 1; return 'refuse'; } return 'beat'; }
  if (name === 'grab' && s.stage === 0) { if (!reachable(s.t)) return s.t <= KEY.from ? 'high' : 'gone'; s.stage = 1; return 'key'; }
  if (name === 'sign' && s.stage === 1 && int(v, 2)) { s.lock[v] = (s.lock[v] + 1) % VANES; if (s.lock.every((k, i) => k === SIGNS[i])) { s.stage = 2; return 'unlock'; } return 'sign'; }
  if (name === 'engage' && s.stage === 2) { if (aligned(s.t)) { s.stage = 3; return 'engage'; } return 'slip'; }
  if (name === 'wire' && s.stage === 3 && int(v, 2)) {
    if (set(s.wires, v, s.t)) { for (let k = v; k < 3; k++) s.wires[k] = null; return 'unwire'; }
    if (!open(v, s.t)) return 'shutter'; if (v && !(s.wires[v - 1] !== null && s.wires[v - 1] < s.t)) return 'spark';
    s.wires[v] = s.t; for (let k = v + 1; k < 3; k++) if (s.wires[k] !== null && s.wires[k] <= s.t) s.wires[k] = null; return s.wires.every(w => w !== null) ? 'wired' : 'wire';
  }
}
