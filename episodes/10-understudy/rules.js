// Règles et solutions d'Understudy, sans 3D : seul ce fichier décide. Attention, solutions en clair ci-dessous.
// Un jeu à fouiller, seul ou à deux. À deux, l'un est sur le plateau (0 : scène, coulisses, loge), l'autre dans la salle (1 : fauteuils, régie).
export const LAST = 1, STAGE = 0, HOUSE = 1;

// Les trois décors : 0 la forêt, 1 la mer, 2 le palais. Les trois couleurs de la régie : 0 rouge, 1 vert, 2 bleu.
export const SCENES = 3, COLOURS = 3, ROWS = 5, SEATS = 8;
// Le contrepoids de la mer : un kilo pour deux mètres de toile, plus quatre pour la barre. Les sacs de sable, en kilos.
export const BAGS = [2, 5, 6, 9, 10], weight = metres => metres / 2 + 4, load = on => BAGS.reduce((a, b, i) => a + (on[i] ? b : 0), 0);
// metres : la toile de la mer. code : les chiffres que la forêt montre sous sa couleur. colour : la couleur de chaque décor.
// seat : [rangée, fauteuil], à partir de 0. order : les trois actes, tels que l'auteur les a corrigés. first : l'ordre d'avant, dans le livre du souffleur.
export const SETS = {
  solo: { metres: 36, code: [4, 7, 2], colour: [0, 1, 2], seat: [2, 4], first: [1, 0, 2], order: [2, 1, 0] },
  duo: { metres: 28, code: [8, 3, 6], colour: [2, 0, 1], seat: [3, 1], first: [1, 0, 2], order: [0, 2, 1] }
};
export const cues = set => set.order.flatMap(k => [k, set.colour[k]]);

export const ITEMS = ['fuse', 'key', 'pulley', 'crown'], DOCS = [['script', 'letter', 'page'], ['cues', 'rigging']];
const BITS = ['forest', 'power', 'sea', 'chest', 'trunk', 'pulley', 'queen'], WHERE = { fuse: STAGE, key: HOUSE, pulley: STAGE, crown: STAGE };
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, some = (l, from) => Array.isArray(l) && new Set(l).size === l.length && l.every(v => from.includes(v)), pair = (l, f) => Array.isArray(l) && l.length === 2 && l.every(f), row = (l, n, max) => Array.isArray(l) && l.length === n && l.every(v => int(v, 0, max));

export function rules(mode) {
  const set = SETS[mode], duo = mode === 'duo', side = role => duo ? +(role !== 'station') : null, bag = role => duo ? side(role) : 0, docs = role => duo ? DOCS[side(role)] : DOCS.flat(), CUES = cues(set);
  const reach = { fuse: s => s.scene === 0, key: s => s.found, pulley: s => s.trunk, crown: s => s.chest && s.scene === 1 };
  // La piste que suit le bouton Indice, pour celui qui le touche. À deux, chacun a la sienne, et 'wait' quand tout est chez l'autre.
  function lead(s, role) {
    const me = side(role), here = z => !duo || z === me, mine = i => s.bags[bag(role)].includes(i), took = i => s.took.includes(i); if (duo && (me === STAGE && mine('fuse') || me === HOUSE && mine('key'))) return 'pass';
    const steps = [['forest', STAGE, s.forest, 1], ['tree', STAGE, took('fuse'), s.forest], ['fuse', HOUSE, s.power, mine('fuse')], ['seat', HOUSE, took('key'), 1], ['weights', STAGE, s.sea, 1], ['chest', STAGE, s.chest, mine('key') && s.sea], ['crown', STAGE, took('crown'), s.chest], ['light', HOUSE, s.trunk, duo && s.power && s.forest], ['trunk', STAGE, s.trunk, s.power], ['pulley', STAGE, took('pulley'), s.trunk], ['palace', STAGE, s.pulley, mine('pulley')], ['queen', STAGE, s.queen, s.pulley && mine('crown')], ['page', STAGE, s.docs[bag(role)].includes('page'), s.queen], ['board', HOUSE, 0, s.power && s.queen]];
    return steps.find(([, z, done, ready]) => here(z) && !done && ready)?.[0] || 'wait';
  }
  return {
    LAST, set, CUES, side, bag, docs, lead,
    fresh: () => ({ stage: 0, scene: -1, bags: [[], []], took: [], docs: [[], []], on: [0, 0, 0, 0, 0], light: [1, 1, 1], dial: [0, 0, 0], board: [0, 0, 0, 0, 0, 0], found: 0, ...Object.fromEntries(BITS.map(k => [k, 0])), hints: 0 }),
    valid: s => !!s && int(s.stage, 0, LAST) && int(s.scene, -1, 2) && int(s.found, 0, 1) && BITS.every(k => int(s[k], 0, 1)) && pair(s.bags, l => some(l, ITEMS)) && pair(s.docs, l => some(l, DOCS.flat())) && some(s.took, ITEMS) && row(s.on, BAGS.length, 1) && row(s.light, 3, 1) && row(s.dial, 3, 9) && row(s.board, 6, 2) && int(s.hints, 0, 999),
    move(s, name, v, role) {
      const me = side(role), here = z => !duo || z === me, mine = s.bags[bag(role)];
      if (name === 'read' && docs(role).includes(v)) { if (v === 'letter' && !s.trunk || v === 'page' && !(s.queen && s.scene === 2)) return; const l = s.docs[bag(role)]; if (l.includes(v)) return 'reread'; l.push(v); return 'read'; }
      if (name === 'take' && Object.hasOwn(WHERE, v) && here(WHERE[v]) && reach[v](s) && !s.took.includes(v)) { s.took.push(v); mine.push(v); return `take.${v}`; }
      if (name === 'pull' && int(v, 0, SCENES - 1) && here(STAGE)) {
        if (s.scene === v) { s.scene = -1; return 'raise'; }
        if (v === 1 && !s.sea) { const d = load(s.on) - weight(set.metres); if (d) return d < 0 ? 'light' : 'heavy'; s.sea = 1; }
        if (v === 2 && !s.pulley) return 'stuck'; if (v === 0) s.forest = 1; s.scene = v; return `scene.${v}`;
      }
      if (name === 'bag' && int(v, 0, BAGS.length - 1) && here(STAGE) && !s.sea) { s.on[v] = +!s.on[v]; return s.on[v] ? 'load' : 'unload'; }
      if (name === 'seat' && int(v, 0, ROWS * SEATS - 1) && here(HOUSE) && !s.found) { if (v !== set.seat[0] * SEATS + set.seat[1]) return 'seatNo'; s.found = 1; return 'seat'; }
      if (name === 'beam' && int(v, 0, 2) && here(HOUSE) && s.power) { s.light[v] = +!s.light[v]; return 'beam'; }
      if (name === 'dial' && int(v, 0, 2) && here(STAGE) && !s.trunk) { s.dial[v] = (s.dial[v] + 1) % 10; if (!s.dial.every((n, i) => n === set.code[i])) return 'dial'; s.trunk = 1; return 'trunk'; }
      if (name === 'cue' && int(v, 0, 5) && here(HOUSE) && s.power) { s.board[v] = (s.board[v] + 1) % 3; return 'cue'; }
      if (name === 'curtain' && here(HOUSE) && s.power) { if (!s.forest || !s.sea || !s.pulley) return 'early'; if (!s.board.every((n, i) => n === CUES[i])) return 'boo'; s.stage = LAST; return 'leave'; }
      if (name === 'use' && Array.isArray(v) && mine.includes(v[0])) {
        const [item, on] = v, gone = () => { s.bags[bag(role)] = mine.filter(i => i !== item); };
        if (duo && on === 'basket') { gone(); s.bags[1 - me].push(item); return `pass.${item}`; }
        if (item === 'fuse' && on === 'box' && here(HOUSE)) { gone(); s.power = 1; return 'power'; }
        if (item === 'key' && on === 'chest' && here(STAGE) && s.scene === 1) { gone(); s.chest = 1; return 'chest'; }
        if (item === 'pulley' && on === 'rail' && here(STAGE)) { gone(); s.pulley = 1; return 'pulley'; }
        if (item === 'crown' && on === 'queen' && here(STAGE) && s.scene === 2) { gone(); s.queen = 1; return 'queen'; }
        return 'nope';
      }
    }
  };
}
