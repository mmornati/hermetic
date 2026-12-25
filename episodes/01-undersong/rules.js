// Règles et solutions d'Undersong, sans 3D ni interface : seul ce fichier décide. Attention, solutions en clair ci-dessous.
// Un jeu à fouiller. Seul, le joueur est dans la station. À deux, l'autre est sur le navire, avec son sac, ses papiers et d'autres solutions.
// Formes : 0 triangle, 1 rond, 2 carré, 3 losange. MARKS : [forme, chiffre] peints sur les parois. KEYPAD : l'ordre à suivre.
// SEEN : combien de lumières du chant la station peut voir. Le reste s'entend à la surface. FOUND : le calibre du fusible caché dans le casque, puis dans la boîte à outils.
export const SETS = {
  solo: { CIRCUITS: [200, 900, 90, 430], FUSES_START: [40, 0, 0, 10], FOUND: [5, 20], FUSES: [10, 40, 5, 20], VALVES_START: [2, 1, 0], VALVES: [1, 4, 3], BALLASTS: [5, 7, 4], SONG: [2, 0, 3, 1, 3], SEEN: 5, MARKS: [[0, 4], [1, 8], [2, 1], [3, 6]], KEYPAD: [3, 0, 1, 2], CODE: '6481', LIE: '7302' },
  duo: { CIRCUITS: [90, 430, 200, 900], FUSES_START: [20, 0, 0, 5], FOUND: [10, 40], FUSES: [5, 20, 10, 40], VALVES_START: [0, 3, 2], VALVES: [3, 1, 4], BALLASTS: [4, 5, 7], SONG: [1, 3, 0, 2, 0], SEEN: 3, MARKS: [[0, 7], [1, 3], [2, 9], [3, 2]], KEYPAD: [1, 3, 0, 2], CODE: '3279', LIE: '5160' }
};
export const DUO = globalThis.document?.documentElement.dataset.mode === 'duo';
export const VOLTS = 24, VALVE_STEPS = 6, LAST = 4, STATION = 'station', SURFACE = 'surface'; // CIRCUITS en watts : éclairage, pompes, radio, sonar
// À deux : le cadenas du casier de Salomé, sur le navire, et les tours de treuil pour remonter la nacelle.
export const LOCKER = [4, 1, 7], WINCH = 5;
export const FUSE = [5, 10, 20, 40], ITEMS = [[...FUSE.map(a => 'f' + a), 'wheel', 'key'], ['pass', 'jack', 'crank']];

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]), int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
export const pressures = ([a, b, c]) => [a + b, b + c, a + c]; // avant, central, arrière
export const judge = ({ FUSES, BALLASTS, SONG, CODE, LIE }) => ({
  fusesOk: f => same(f, FUSES),
  valvesOk: v => same(pressures(v), BALLASTS),
  songAnswer: keys => same(keys, [...SONG].reverse()) ? 'ok' : same(keys, SONG) ? 'echo' : 'wrong',
  codeAnswer: c => c === CODE ? 'ok' : c === LIE ? 'lie' : 'wrong'
});

const BITS = ['helmet', 'tools', 'crate', 'pillow', 'poster', 'case', 'wheel', 'lied', 'open', 'coat', 'ring', 'locker', 'safe', 'chart', 'breaker', 'fed', 'jack', 'crank'];
// Ce qu'on déplace ou qu'on ouvre d'un geste, dans chaque salle
const FLIPS = [['helmet', 'tools', 'crate', 'pillow', 'poster'], ['coat', 'ring', 'locker', 'chart']];

export function rules(mode) {
  const set = SETS[mode], duo = mode === 'duo', { fusesOk, valvesOk, songAnswer, codeAnswer } = judge(set), [inHelmet, inTools] = set.FOUND.map(a => 'f' + a), side = role => +(duo && role === SURFACE);
  // Les papiers de chacun, et quand on peut les lire
  const DOCS = duo ? [['fuses', 'ballasts', 'badge', 'journal', 'note'], ['circuits', 'targets', 'page', 'plan']] : [['fuses', 'ballasts', 'targets', 'journal', 'note'], []];
  const SHOWN = duo ? [{ badge: s => s.pillow, journal: s => s.case, note: s => s.case }, { targets: s => s.locker, page: s => s.safe, plan: s => s.chart }] : [{ targets: s => s.pillow, journal: s => s.case, note: s => s.case }, {}];
  const TAKE = [{ [inHelmet]: s => s.helmet, [inTools]: s => s.tools, wheel: s => s.crate, key: s => s.stage >= 2 }, { pass: s => s.coat, crank: s => s.ring, jack: s => s.safe }];
  const fresh = () => ({ stage: 0, fuses: [...set.FUSES_START], valves: [...set.VALVES_START], played: [], dials: [0, 0, 0], turns: 0, bags: [[], []], took: [[], []], docs: [[], []], ...Object.fromEntries(BITS.map(k => [k, 0])), hints: 0 });
  const some = (l, from) => Array.isArray(l) && new Set(l).size === l.length && l.every(v => from.includes(v)), pair = (l, from) => Array.isArray(l) && l.length === 2 && l.every((x, i) => some(x, from[i])), list = (l, n, max) => Array.isArray(l) && l.length === n && l.every(v => int(v, max));
  const valid = s => !!s && int(s.stage, LAST) && Array.isArray(s.fuses) && s.fuses.length === 4 && s.fuses.every(v => v === 0 || FUSE.includes(v)) && some(s.fuses.filter(Boolean), FUSE) && list(s.valves, 3, VALVE_STEPS - 1) && Array.isArray(s.played) && s.played.length < 5 && s.played.every(v => int(v, 3)) && list(s.dials, 3, 9)
    && int(s.turns, WINCH) && pair(s.bags, ITEMS) && pair(s.took, ITEMS) && pair(s.docs, DOCS) && BITS.every(k => int(s[k], 1)) && int(s.hints, 999);

  // La piste que suit le bouton Indice : la première que ce joueur puisse suivre maintenant.
  const lead = (s, role) => {
    const me = side(role), has = i => s.bags[me].includes(i), took = i => s.took[me].includes(i), read = d => s.docs[me].includes(d), st = s.stage;
    return (me === 0 ? [
      ['helmet', took(inHelmet) || st, 1], ['tools', took(inTools) || st, 1], ['rule', read('fuses') || st, 1], ['fuses', fusesOk(s.fuses) || st, 1], ['feed', s.fed || st, duo], ['pull', st, 1],
      ['crate', took('wheel'), 1], ['fit', s.wheel, has('wheel')], ['link', read('ballasts') || st > 1, !duo], ['pillow', read(duo ? 'badge' : 'targets') || (!duo && st > 1), 1], ['valves', st > 1, st === 1 && s.wheel],
      ['key', took('key'), st > 1], ['case', s.case, has('key')], ['journal', read('journal') || st > 2, s.case], ['song', st > 2, st === 2], ['note', read('note'), s.case && st === 3], ['poster', s.poster, st === 3], ['code', s.open || st > 3, st === 3]
    ] : [
      ['coat', took('pass'), 1], ['unlock', s.breaker, has('pass')], ['circuits', read('circuits') || st, 1], ['feed', s.fed || st, s.breaker], ['power', st, read('circuits')],
      ['locker', read('targets') || st > 1, 1], ['gauges', st > 1, st === 1], ['ring', took('crank'), 1], ['fit', s.crank, has('crank')], ['safe', s.safe, 1], ['jack', took('jack'), s.safe], ['plug', s.jack, has('jack')], ['page', read('page') || st > 2, s.safe], ['listen', st > 2, st === 2],
      ['chart', read('plan'), 1], ['plan', s.open, st === 3], ['winch', st > 3, s.open]
    ]).find(([, done, ready]) => !done && ready)?.[0] || 'wait';
  };

  function move(s, name, v, role) {
    const me = side(role), down = me === 0, bag = s.bags[me]; if (s.stage >= LAST) return;
    if (name === 'read' && DOCS[me].includes(v) && (!SHOWN[me][v] || SHOWN[me][v](s))) { if (s.docs[me].includes(v)) return 'reread'; s.docs[me].push(v); return 'read'; }
    if (name === 'flip' && FLIPS[me].includes(v) && !s[v]) { s[v] = 1; return `flip.${v}`; }
    if (name === 'take' && Object.hasOwn(TAKE[me], v) && TAKE[me][v](s) && !s.took[me].includes(v)) { s.took[me].push(v); bag.push(v); return `take.${v}`; }
    if (name === 'use' && Array.isArray(v) && bag.includes(v[0])) {
      const [item, on] = v, out = () => { s.bags[me] = bag.filter(k => k !== item); }, socket = ['fuse0', 'fuse1', 'fuse2', 'fuse3'].indexOf(on);
      if (item[0] === 'f' && socket >= 0) { if (s.stage) return; out(); if (s.fuses[socket]) s.bags[me].push('f' + s.fuses[socket]); s.fuses[socket] = +item.slice(1); return 'fuseIn'; }
      const [where, bit] = { wheel: ['valve', 'wheel'], key: ['case', 'case'], pass: ['breaker', 'breaker'], jack: ['hydro', 'jack'], crank: ['winch', 'crank'] }[item] || []; if (!bit || where !== on) return 'nope'; out(); s[bit] = 1; return `fit.${bit}`;
    }
    if (down) {
      if (name === 'fuse' && !s.stage && int(v, 3) && s.fuses[v]) { bag.push('f' + s.fuses[v]); s.fuses[v] = 0; return 'fuseOut'; }
      if (name === 'pull' && !s.stage) { if (s.fuses.includes(0)) return 'gap'; if (!fusesOk(s.fuses)) { s.fed = 0; return 'fuseBad'; } if (duo && !s.fed) return 'noFeed'; s.stage = 1; return 'power'; }
      if (name === 'turn' && int(v, 2)) { if (!s.stage) return 'noPower'; if (s.stage > 1) return; if (v === 1 && !s.wheel) return 'noWheel'; s.valves[v] = (s.valves[v] + 1) % VALVE_STEPS; if (valvesOk(s.valves) && s.wheel) { s.stage = 2; return 'dry'; } return 'turn'; }
      if (name === 'sing' && int(v, 3)) { if (s.stage < 2) return 'noSonar'; if (s.stage > 2) return 'note'; s.played.push(v); if (s.played.length < 5) return 'note'; const r = songAnswer(s.played); s.played = []; if (r === 'ok') { s.stage = 3; return 'eye'; } return r === 'echo' ? 'songRaw' : 'songBad'; }
      if (name === 'quiet' && s.played.length) { s.played = []; return 'quiet'; }
      if (name === 'code' && typeof v === 'string' && /^\d{4}$/.test(v) && !s.open) { if (!s.stage) return 'noPower'; const r = codeAnswer(v); if (r === 'lie') { s.lied = 1; return 'lie'; } if (r !== 'ok' || s.stage !== 3) return 'codeBad'; s.open = 1; if (duo) return 'unlocked'; s.stage = LAST; return 'out'; }
    } else {
      if (name === 'feed' && !s.stage) { if (!s.breaker) return 'sealed'; if (s.fed) return; s.fed = 1; return 'fed'; }
      if (name === 'dial' && !s.safe && int(v, 2)) { s.dials[v] = (s.dials[v] + 1) % 10; if (same(s.dials, LOCKER)) { s.safe = 1; return 'safe'; } return 'dial'; }
      if (name === 'winch') { if (!s.crank) return 'noCrank'; if (!s.open) return 'locked'; s.turns++; if (s.turns >= WINCH) { s.stage = LAST; return 'out'; } return 'winch'; }
    }
  }
  return { LAST, DOCS, set, fresh, valid, lead, move };
}
const now = SETS[DUO ? 'duo' : 'solo'];
export const { CIRCUITS, FUSES_START, FOUND, FUSES, VALVES_START, VALVES, BALLASTS, SONG, SEEN, MARKS, KEYPAD, CODE, LIE } = now;
export const { fusesOk, valvesOk, songAnswer, codeAnswer } = judge(now);
export const game = rules(DUO ? 'duo' : 'solo');
