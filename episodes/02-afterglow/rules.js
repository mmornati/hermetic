// Règles et solutions d'Afterglow, sans 3D : seul ce fichier décide. Attention, solutions en clair ci-dessous.
// Un jeu à fouiller : plusieurs pistes à la fois, un sac, et aucun ordre imposé.
export const LAST = 1;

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

// Le tuyau droit qui manque : Ilse s'en est servi comme tuteur.
export const GAP = 5;

// 2. Les doses. BLOOMS : fleurs ouvertes la nuit, par espèce : 0 fougère, 1 cœur, 2 rond, 3 étoile. BEDS : l'espèce de chaque bac autour de la salle.
export const BLOOMS = [4, 2, 5, 3], BEDS = [2, 0, 3, 1], DOSE_MAX = 6;
export const dosed = d => d.every((x, i) => x === BLOOMS[i]);

// 3. Les verres. PANES : le signe gravé devant chaque position du soleil, de l'aube au crépuscule (null : verre nu).
export const PANES = [3, 0, null, 2, 0, 1], AIR = PANES.filter(k => k !== null);

// 4. Les volets. Chaque bouton bascule son volet et ses voisins. Un volet fermé vaut 1, et tous doivent l'être.
export const SHUT_START = 1 << 6, SHUT = 511;
export const toggled = i => { const r = Math.floor(i / 3), c = i % 3; return [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([y, x]) => y >= 0 && x >= 0 && y < 3 && x < 3).reduce((m, [y, x]) => m | 1 << (y * 3 + x), 0); };


// 5. Le sas. DOOR : les quatre feuilles qui luisent sur la porte quand il fait tout à fait noir, dans l'ordre.
export const DOOR = [2, 0, 3, 1];

export const ITEMS = ['shears', 'tube', 'crank', 'fruit', 'key'], DOCS = ['sheet', 'notebook', 'card', 'letter'];
const BITS = ['air', 'cut', 'fitted', 'water', 'fed', 'pod', 'drawer', 'handle', 'dark'], REACH = { shears: 'air', tube: 'cut', crank: 'water', fruit: 'fed', key: 'pod' };
// chaque objet, là où il sert
const USES = { shears: ['stake', 'cut'], tube: ['gap', 'fitted'], fruit: ['pod', 'pod'], key: ['drawer', 'drawer'], crank: ['panel', 'handle'] };

const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max, list = (l, from) => Array.isArray(l) && new Set(l).size === l.length && l.every(v => from.includes(v)), line = (l, max, top) => Array.isArray(l) && l.length < top && l.every(v => int(v, max));
export const fresh = () => ({ stage: 0, pipes: [...PIPES_START], doses: [0, 0, 0, 0], keys: [], door: [], shut: SHUT_START, bag: [], took: [], docs: [], ...Object.fromEntries(BITS.map(k => [k, 0])), hints: 0 });
export const valid = s => !!s && int(s.stage, LAST) && [[s.pipes, 9, 15], [s.doses, 4, DOSE_MAX]].every(([a, n, max]) => Array.isArray(a) && a.length === n && a.every(v => int(v, max))) && line(s.keys, 3, AIR.length) && line(s.door, 3, DOOR.length + 1) && int(s.shut, SHUT) && list(s.bag, ITEMS) && list(s.took, ITEMS) && list(s.docs, DOCS) && BITS.every(k => int(s[k], 1)) && int(s.hints, 999);

// La piste que suit le bouton Indice : la première qu'on puisse suivre maintenant.
export function lead(s) {
  const has = i => s.bag.includes(i), took = i => s.took.includes(i);
  return [['air', s.air, 1], ['shears', took('shears'), s.air], ['stake', s.cut, has('shears')], ['tube', took('tube'), s.cut], ['gap', s.fitted, has('tube')], ['water', s.water, s.fitted], ['dose', s.fed, 1], ['fruit', took('fruit'), s.fed], ['pod', s.pod, has('fruit')], ['key', took('key'), s.pod], ['drawer', s.drawer, has('key')], ['crank', took('crank'), s.water], ['panel', s.handle, has('crank')], ['letter', s.docs.includes('letter') || s.dark, s.drawer], ['shut', s.dark, s.handle], ['door', 0, s.dark]].find(([, done, ready]) => !done && ready)[0];
}

export function move(s, name, v) {
  if (name === 'read' && DOCS.includes(v) && (v !== 'letter' || s.drawer)) { if (s.docs.includes(v)) return 'reread'; s.docs.push(v); return 'read'; }
  if (name === 'take' && Object.hasOwn(REACH, v) && s[REACH[v]] && !s.took.includes(v)) { s.took.push(v); s.bag.push(v); return `take.${v}`; }
  if (name === 'use' && Array.isArray(v) && s.bag.includes(v[0])) { const [on, bit] = USES[v[0]]; if (v[1] !== on) return 'nope'; s.bag = s.bag.filter(i => i !== v[0]); s[bit] = 1; return bit; }
  if (name === 'pipe' && !s.water && int(v, 8) && (v !== GAP || s.fitted)) { s.pipes[v] = turned(s.pipes[v]); if (s.fitted && watered(s.pipes)) { s.water = 1; return 'water'; } return 'pipe'; }
  if (name === 'dose' && !s.fed && int(v, 3)) { s.doses[v] = (s.doses[v] + 1) % (DOSE_MAX + 1); return 'dose'; }
  if (name === 'feed' && !s.fed) { if (dosed(s.doses)) { s.fed = 1; return 'fed'; } return 'feedBad'; }
  if (name === 'air' && !s.air && int(v, 3)) {
    s.keys.push(v); if (s.keys.length < AIR.length) return 'key'; const ok = s.keys.every((k, i) => k === AIR[i]), back = s.keys.every((k, i) => k === AIR[AIR.length - 1 - i]); s.keys = [];
    if (ok) { s.air = 1; return 'air'; } return back ? 'airBack' : 'airBad';
  }
  if (name === 'shutter' && s.handle && !s.dark && int(v, 8)) { s.shut ^= toggled(v); if (s.shut === SHUT) { s.dark = 1; return 'dark'; } return 'shutter'; }
  if (name === 'leaf' && s.dark && int(v, 3)) { s.door.push(v); if (s.door.length < DOOR.length) return 'leaf'; if (s.door.every((k, i) => k === DOOR[i])) { s.stage = LAST; return 'leave'; } s.door = []; return 'leafBad'; }
}
