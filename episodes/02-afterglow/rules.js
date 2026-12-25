// Règles et solutions d'Afterglow, sans 3D : seul ce fichier décide. Attention, solutions en clair ci-dessous.
export const LAST = 4;

// 1. L'eau. Chaque tuyau est un masque d'ouvertures : 1 nord, 2 est, 4 sud, 8 ouest. L'eau entre par l'ouest du premier.
// OUTLETS : [tuyau, côté] de chaque sortie, dans l'ordre des bacs A, B, C, D. Le bac D est contaminé et doit rester sec.
export const PIPES = [12, 6, 14, 3, 9, 5, 6, 10, 11], PIPES_START = [3, 3, 7, 6, 6, 10, 9, 5, 14], INLET = [0, 8], OUTLETS = [[2, 2], [8, 2], [6, 4], [5, 2]], DRY = 3;
export const turned = m => (m << 1 | m >> 3) & 15;
const SIDES = [[1, -1, 0, 4], [2, 0, 1, 8], [4, 1, 0, 1], [8, 0, -1, 2]];
// Où va l'eau : tuyaux mouillés, sorties atteintes, et nombre de fuites.
export function flow(p) {
  const wet = new Set(), out = new Set(); let leaks = 0; if (!(p[INLET[0]] & INLET[1])) return { wet, out, leaks: 1 };
  const todo = [INLET[0]]; wet.add(INLET[0]);
  while (todo.length) {
    const i = todo.pop(), r = Math.floor(i / 3), c = i % 3;
    for (const [side, dr, dc, back] of SIDES) {
      if (!(p[i] & side) || (i === INLET[0] && side === INLET[1])) continue; const o = OUTLETS.findIndex(([t, s]) => t === i && s === side); if (o >= 0) { out.add(o); continue; }
      const y = r + dr, x = c + dc, j = y * 3 + x; if (y < 0 || x < 0 || y > 2 || x > 2 || !(p[j] & back)) { leaks++; continue; } if (!wet.has(j)) { wet.add(j); todo.push(j); }
    }
  }
  return { wet, out, leaks };
}
export const watered = p => { const f = flow(p); return !f.leaks && f.wet.size === 9 && !f.out.has(DRY) && f.out.size === OUTLETS.length - 1; };

// 2. Les doses. BLOOMS : fleurs ouvertes la nuit, par espèce : 0 fougère, 1 cœur, 2 rond, 3 étoile. BEDS : l'espèce de chaque bac autour de la salle.
export const BLOOMS = [4, 2, 5, 3], BEDS = [2, 0, 3, 1], DOSE_MAX = 6;
export const dosed = d => d.every((x, i) => x === BLOOMS[i]);

// 3. Les verres. PANES : le signe gravé devant chaque position du soleil, de l'aube au crépuscule (null : verre nu).
export const PANES = [3, 0, null, 2, 0, 1], AIR = PANES.filter(k => k !== null);

// 4. Les volets. Chaque bouton bascule son volet et ses voisins. Un volet fermé vaut 1, et tous doivent l'être.
export const SHUT_START = 1 << 6, SHUT = 511;
export const toggled = i => { const r = Math.floor(i / 3), c = i % 3; return [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([y, x]) => y >= 0 && x >= 0 && y < 3 && x < 3).reduce((m, [y, x]) => m | 1 << (y * 3 + x), 0); };

const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
export const fresh = () => ({ stage: 0, pipes: [...PIPES_START], doses: [0, 0, 0, 0], keys: [], shut: 0, hints: 0 });
export const valid = s => !!s && int(s.stage, LAST) && [[s.pipes, 9, 15], [s.doses, 4, DOSE_MAX]].every(([a, n, max]) => Array.isArray(a) && a.length === n && a.every(v => int(v, max))) && Array.isArray(s.keys) && s.keys.length < AIR.length && s.keys.every(v => int(v, 3)) && int(s.shut, SHUT) && int(s.hints, 999);

export function move(s, name, v) {
  if (name === 'pipe' && s.stage === 0 && int(v, 8)) { s.pipes[v] = turned(s.pipes[v]); if (watered(s.pipes)) { s.stage = 1; return 'water'; } return 'pipe'; }
  if (name === 'dose' && s.stage === 1 && int(v, 3)) { s.doses[v] = (s.doses[v] + 1) % (DOSE_MAX + 1); return 'dose'; }
  if (name === 'feed' && s.stage === 1) { if (dosed(s.doses)) { s.stage = 2; return 'bloom'; } return 'feedBad'; }
  if (name === 'air' && s.stage === 2 && int(v, 3)) {
    s.keys.push(v); if (s.keys.length < AIR.length) return 'air'; const ok = s.keys.every((k, i) => k === AIR[i]), back = s.keys.every((k, i) => k === AIR[AIR.length - 1 - i]); s.keys = [];
    if (ok) { s.stage = 3; s.shut = SHUT_START; return 'breath'; } return back ? 'airBack' : 'airBad';
  }
  if (name === 'shutter' && s.stage === 3 && int(v, 8)) { s.shut ^= toggled(v); if (s.shut === SHUT) { s.stage = 4; return 'dark'; } return 'shutter'; }
}
