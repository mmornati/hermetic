// Règles et solutions de Whiteout, sans 3D : seul ce fichier décide. Attention, solutions en clair ci-dessous.
// Un jeu à fouiller, seul ou à deux. À deux, l'un est dans la base (0), l'autre dehors, dans la tempête (1).
export const LAST = 1, IN = 0, OUT = 1;

// Le groupe électrogène. Trois cuves, chacune sa vanne (0 à 2), et un tuyau commun qui va vers le moteur, à gauche. Deux vannes le coupent, entre les cuves (3, 4). La dernière (5) est la purge, au bout à droite.
export const VALVES = 6;
// Ce qui arrive au moteur : la liste des cuves reliées, et si la purge fuit.
export function flow(v) { const near = [1, v[3], v[3] && v[4]]; return { tanks: [0, 1, 2].filter(i => near[i] && v[i]), leak: !!(near[2] && v[5]) }; }

// Les stations de la carte. icon : 0 baleine, 1 montagnes, 2 ancre, 3 étoile, 4 ours, 5 soleil. Huit directions, 0 : le nord, dans le sens des aiguilles.
export const STATIONS = [5, 1, 3, 6, 0, 4], DIRS = 8;
// Les quatre tronçons d'une carotte de glace. Une fissure traverse toute la carotte : JOINTS donne sa place à chaque raccord, du haut vers le bas.
export const PIECES = 4, DEPTH = 10, JOINTS = [.3, .74, .22, .58, .4];
// tanks : 0 vide, 1 eau, 2 bon carburant. friend : la station qui répond encore, dessinée sur la vitre. ash : la profondeur des couches de cendre, qui donne le canal. start : l'ordre des tronçons au départ.
export const SETS = {
  solo: { tanks: [1, 0, 2], friend: 2, ash: [3, 4, 8], start: [2, 0, 3, 1] },
  duo: { tanks: [0, 2, 1], friend: 5, ash: [1, 6, 9], start: [1, 3, 0, 2] }
};
export const right = (set, v) => { const { tanks, leak } = flow(v); return !leak && tanks.length === 1 && set.tanks[tanks[0]] === 2; };

export const ITEMS = ['shovel', 'ice', 'key', 'suit', 'crank'], DOCS = [['diary', 'manual', 'cores'], ['cat', 'channel']];
const BITS = ['power', 'lab', 'sled', 'melt', 'locker', 'crank', 'core', 'breath'];
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, some = (l, from) => Array.isArray(l) && new Set(l).size === l.length && l.every(v => from.includes(v)), pair = (l, f) => Array.isArray(l) && l.length === 2 && l.every(f), row = (l, n, max) => Array.isArray(l) && l.length === n && l.every(v => int(v, 0, max));

export function rules(mode) {
  const set = SETS[mode], duo = mode === 'duo', side = role => duo ? +(role !== 'station') : null, bag = role => duo ? side(role) : 0, aim = STATIONS[set.friend];
  const docs = role => duo ? DOCS[side(role)] : DOCS.flat(), where = { shovel: duo ? OUT : IN, ice: IN, key: IN, suit: IN, crank: IN };
  const reach = { shovel: () => 1, ice: () => 1, key: s => s.melt, suit: s => !duo && s.locker, crank: s => s.locker };
  const tuned = s => s.dial.every((v, i) => v === set.ash[i]);
  function lead(s, role) {
    const me = side(role), here = z => !duo || z === me, mine = i => s.bags[bag(role)].includes(i), out = duo || s.took.includes('suit');
    if (duo && (mine('shovel') && (me === OUT ? s.sled && !s.lab : s.lab && !s.sled) || me === IN && mine('crank'))) return 'pass';
    const steps = [['shovel', where.shovel, s.took.includes('shovel'), 1], ['gen', IN, s.power, 1], ['sled', OUT, s.sled, out && mine('shovel')], ['tanks', OUT, s.power, duo], ['drift', IN, s.lab, mine('shovel')], ['ice', IN, s.took.includes('ice'), 1], ['melt', IN, s.melt, s.power && mine('ice')], ['key', IN, s.took.includes('key'), s.melt], ['locker', IN, s.locker, mine('key')], ['take', IN, s.took.includes('crank') && (duo || s.took.includes('suit')), s.locker], ['crank', OUT, s.crank, mine('crank') && out], ['window', IN, s.breath, 1], ['aim', OUT, s.aim === aim, s.crank], ['cores', IN, s.core, s.lab && s.power], ['call', IN, 0, s.power && s.lab && s.aim === aim && s.core && s.sled]];
    return steps.find(([, z, done, ready]) => here(z) && !done && ready)?.[0] || 'wait';
  }
  return {
    LAST, set, aim, side, bag, docs, lead, where,
    fresh: () => ({ stage: 0, bags: [[], []], took: [], docs: [[], []], valves: [1, 0, 0, 0, 1, 1], cores: [...set.start], aim: (aim + 3) % DIRS, dial: [0, 0, 0], ...Object.fromEntries(BITS.map(k => [k, 0])), hints: 0 }),
    valid: s => !!s && int(s.stage, 0, LAST) && BITS.every(k => int(s[k], 0, 1)) && pair(s.bags, l => some(l, ITEMS)) && pair(s.docs, l => some(l, DOCS.flat())) && some(s.took, ITEMS) && row(s.valves, VALVES, 1) && row(s.cores, PIECES, PIECES - 1) && some(s.cores, [0, 1, 2, 3]) && int(s.aim, 0, DIRS - 1) && row(s.dial, 3, 9) && int(s.hints, 0, 999),
    move(s, name, v, role) {
      const me = side(role), here = z => !duo || z === me, mine = s.bags[bag(role)], out = duo ? me === OUT : s.took.includes('suit');
      if (name === 'read' && docs(role).includes(v)) { if (v === 'cores' && !s.lab || v === 'channel' && !s.sled || v === 'cat' && !out) return; const l = s.docs[bag(role)]; if (l.includes(v)) return 'reread'; l.push(v); return 'read'; }
      if (name === 'take' && Object.hasOwn(where, v) && here(where[v]) && reach[v](s) && !s.took.includes(v)) { s.took.push(v); mine.push(v); return `take.${v}`; }
      if (name === 'breath' && here(IN)) { s.breath = 1; return 'breath'; }
      if (name === 'valve' && int(v, 0, VALVES - 1) && here(IN) && !s.power) { s.valves[v] = +!s.valves[v]; return 'valve'; }
      if (name === 'start' && here(IN) && !s.power) { if (right(set, s.valves)) { s.power = 1; return 'power'; } const f = flow(s.valves); return f.leak ? 'stall.leak' : !f.tanks.length ? 'stall.dry' : f.tanks.some(i => set.tanks[i] === 0) ? 'stall.air' : 'stall.water'; }
      if (name === 'swap' && here(IN) && s.lab && !s.core && Array.isArray(v) && v.length === 2 && v.every(i => int(i, 0, PIECES - 1)) && v[0] !== v[1]) { const [a, b] = v; [s.cores[a], s.cores[b]] = [s.cores[b], s.cores[a]]; if (!s.cores.every((c, i) => c === i)) return 'swap'; s.core = 1; return 'core'; }
      if (name === 'aim' && here(OUT) && out && s.crank) { s.aim = (s.aim + 1) % DIRS; return 'aim'; }
      if (name === 'dial' && int(v, 0, 2) && here(IN) && s.lab && s.power) { s.dial[v] = (s.dial[v] + 1) % 10; return 'dial'; }
      if (name === 'call' && here(IN) && s.lab && s.power) { if (s.aim !== aim) return 'static'; if (!tuned(s)) return 'faint'; s.stage = LAST; return 'leave'; }
      if (name === 'use' && Array.isArray(v) && mine.includes(v[0])) {
        const [item, on] = v, gone = () => { s.bags[bag(role)] = mine.filter(i => i !== item); };
        if (duo && on === 'sas') { gone(); s.bags[1 - me].push(item); return `pass.${item}`; }
        if (item === 'shovel' && on === 'drift' && here(IN) && !s.lab) { s.lab = 1; return 'lab'; }
        if (item === 'shovel' && on === 'sled' && here(OUT) && out && !s.sled) { s.sled = 1; return 'sled'; }
        if (item === 'ice' && on === 'stove' && here(IN)) { if (!s.power) return 'cold'; gone(); s.melt = 1; return 'melt'; }
        if (item === 'key' && on === 'locker' && here(IN)) { gone(); s.locker = 1; return 'locker'; }
        if (item === 'crank' && on === 'mast' && here(OUT) && out) { gone(); s.crank = 1; return 'mast'; }
        return 'nope';
      }
    }
  };
}
