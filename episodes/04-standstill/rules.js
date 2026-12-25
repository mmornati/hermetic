// Règles et solutions de Standstill, sans 3D : seul ce fichier décide. Attention, solutions en clair ci-dessous.
// Le temps est un nombre de battements, de 0 à MIDNIGHT. Tout ce qui bouge dans la tour se calcule à partir de lui, dans les deux sens.
export const LAST = 4, MIDNIGHT = 30, START = 24, BEAT = .5; // un battement dure une demi-seconde

// 1. La clé tombe d'une poutre. Elle n'est à portée de main qu'un instant, puis elle passe à travers la grille.
export const KEY = { from: 8, top: 3.25, floor: -1.1, low: 1.3, high: 2.3 };
export const keyY = t => t <= KEY.from ? KEY.top : Math.max(KEY.floor, KEY.top - 4.9 * ((t - KEY.from) * BEAT) ** 2);
export const reachable = t => keyY(t) >= KEY.low && keyY(t) <= KEY.high;

// 2. Six éclairs, chacun sur une girouette : 0 coq, 1 bateau, 2 étoile, 3 lune. BOLTS : [battement, girouette]. L'étiquette n'en veut que trois, qu'elle décrit par ce qui se passe dans la tour.
export const BREAK = 23.1; // l'instant où le pigeon traverse la vitre
export const BOLTS = [[2, 1], [6, 3], [11, 0], [15, 2], [19, 3], [24, 0]], VANES = 4;
const before = BOLTS.filter(b => b[0] < KEY.from).at(-1), after = BOLTS.find(b => b[0] > BREAK), middle = BOLTS.find(b => b[0] * 2 === before[0] + after[0]);
export const WANTED = [before, after, middle], SIGNS = WANTED.map(b => b[1]);

// 3. Trois roues dentées, chacune avec un repère rouge. turn : battements par tour (négatif : sens inverse). aim : où le repère doit pointer, en quarts de tour depuis le haut. at : un battement où il y est.
// Les trois ne s'accordent jamais seules. Une cale, une seule, retient une roue à partir du battement où on la pose : held = [roue, battement].
export const GEARS = [{ turn: 4, aim: 0, at: 0 }, { turn: -6, aim: 1, at: 3 }, { turn: 5, aim: 2, at: 1 }];
export const markAt = (i, t, held) => { const g = GEARS[i], at = held && held[0] === i && t >= held[1] ? held[1] : t; return (((at - g.at) / g.turn + g.aim / 4) % 1 + 1) % 1; }; // en tours, dans le sens des aiguilles
export const inPlace = (i, t, held) => Math.abs(markAt(i, t, held) - GEARS[i].aim / 4) < .001, aligned = (t, held) => GEARS.every((g, i) => inPlace(i, t, held));

// 4. Trois raccords, de la terre au paratonnerre. Un volet découvre chacun par moments. Un raccord tient HOLD battements après avoir été posé, puis se desserre. Il faut que les trois tiennent à minuit.
export const OPEN = [[[4, 6], [11, 12], [17, 18], [26, 28]], [[8, 10], [19, 21], [23, 24]], [[12, 14], [20, 22], [26, 27]]], HOLD = [13, 8, 5];
export const open = (k, t) => OPEN[k].some(([a, b]) => t >= a && t <= b), set = (wires, k, t) => wires[k] !== null && wires[k] <= t && t <= wires[k] + HOLD[k];
const joined = wires => wires.every((w, k) => set(wires, k, MIDNIGHT));

const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
export const fresh = () => ({ stage: 0, t: START, lock: [1, 1, 1], held: null, wires: [null, null, null], hints: 0 });
export const valid = s => !!s && int(s.stage, LAST) && int(s.t, MIDNIGHT) && Array.isArray(s.lock) && s.lock.length === 3 && s.lock.every(v => int(v, VANES - 1)) && (s.held == null || Array.isArray(s.held) && s.held.length === 2 && int(s.held[0], 2) && int(s.held[1], MIDNIGHT)) && Array.isArray(s.wires) && s.wires.length === 3 && s.wires.every(v => v === null || int(v, MIDNIGHT)) && int(s.hints, 999);

export function move(s, name, v) {
  if (name === 'beat' && int(v, MIDNIGHT) && v !== s.t) { const from = s.t; s.t = v; if (s.stage === 3 && v === MIDNIGHT) { if (joined(s.wires)) { s.stage = 4; return 'midnight'; } s.t = MIDNIGHT - 1; return 'refuse'; } return s.stage === 3 && s.wires.some((w, k) => w !== null && from <= w + HOLD[k] && v > w + HOLD[k]) ? 'loose' : 'beat'; }
  if (name === 'grab' && s.stage === 0) { if (!reachable(s.t)) return s.t <= KEY.from ? 'high' : 'gone'; s.stage = 1; return 'key'; }
  if (name === 'sign' && s.stage === 1 && int(v, 2)) { s.lock[v] = (s.lock[v] + 1) % VANES; if (s.lock.every((k, i) => k === SIGNS[i])) { s.stage = 2; return 'unlock'; } return 'sign'; }
  if (name === 'hold' && s.stage === 2 && int(v, 2)) { const off = s.held && s.held[0] === v && s.held[1] <= s.t; s.held = off ? null : [v, s.t]; return off ? 'free' : 'hold'; }
  if (name === 'engage' && s.stage === 2) { if (aligned(s.t, s.held)) { s.stage = 3; return 'engage'; } return 'slip'; }
  if (name === 'wire' && s.stage === 3 && int(v, 2)) {
    if (set(s.wires, v, s.t)) { for (let k = v; k < 3; k++) s.wires[k] = null; return 'unwire'; }
    if (!open(v, s.t)) return 'shutter'; if (v && !(set(s.wires, v - 1, s.t) && s.wires[v - 1] < s.t)) return 'spark';
    s.wires[v] = s.t; for (let k = v + 1; k < 3; k++) if (s.wires[k] !== null && !(set(s.wires, k - 1, s.wires[k]) && s.wires[k - 1] < s.wires[k])) s.wires[k] = null; return joined(s.wires) ? 'wired' : 'wire';
  }
}
