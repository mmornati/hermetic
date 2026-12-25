// Règles et solutions de Nightwatch, sans 3D : seul ce fichier décide. Attention, solutions en clair ci-dessous.
// Un jeu à fouiller, seul ou à deux. À deux, une grille coupe le musée : côté 0 à l'ouest (la galerie), côté 1 à l'est (le squelette, le bureau).
export const LAST = 1, WEST = 0, EAST = 1;

// Les quatre boîtes de la ronde. 0 chouette, 1 scarabée, 2 ammonite, 3 empreinte.
export const BOXES = ['owl', 'beetle', 'tile', 'floor'], SIDES = [WEST, EAST, WEST, EAST];
// order : la ronde, dans l'ordre de la dalle. blind : la chouette dont les yeux ne renvoient pas la lumière.
// stones : la couleur que garde chaque pierre une fois la lampe éteinte (-1 : aucune). beetles : la couleur du scarabée au-dessus de chaque molette.
export const SETS = {
  solo: { order: [3, 0, 2, 1], blind: 4, stones: [-1, 2, -1, 0, -1, 3, 1, -1], beetles: [1, 3, 0, 2] },
  duo: { order: [2, 0, 3, 1], blind: 1, stones: [3, -1, 1, -1, 2, -1, -1, 0], beetles: [2, 0, 3, 1] }
};
export const OWLS = 6, STONES = 8, code = set => set.beetles.map(c => set.stones.indexOf(c) + 1);

// Les supports de lampe : lequel est de quel côté. -1 : lampe éteinte, 0 : en main.
export const STANDS = { counter: 1, north: 2, south: 3, gallery: 4, office: 5 }, STAND_SIDE = [null, EAST, EAST, WEST, WEST, EAST];

// L'ombre de la corne, quand la lampe est sur le comptoir : elle désigne un carreau du mur ouest. Mètres, x vers l'est, z vers l'entrée.
export const LAMP = [3.7, 1.5, .75], HORN = [0, 2.42, 2.05], WALL = -4.44, TILES = { z: 1.5, top: 3.75, size: .6, cols: 5, rows: 3 };
export const shadow = (([lx, ly, lz], [x, y, z]) => { const k = (lx - WALL) / (lx - x); return [ly + (y - ly) * k, lz + (z - lz) * k]; })(LAMP, HORN);
export const TILE = Math.floor((TILES.top - shadow[0]) / TILES.size) * TILES.cols + Math.floor((shadow[1] - TILES.z) / TILES.size);

export const ITEMS = ['key', 'bar', 'horn', 'clock'], DOCS = [['loans', 'stones', 'crate'], ['leaflet', 'log']];
const BITS = ['drawer', 'office', 'crate', 'horn', 'seen', ...BOXES], WHERE = { key: EAST, clock: EAST, bar: EAST, horn: WEST };
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, some = (l, from) => Array.isArray(l) && new Set(l).size === l.length && l.every(v => from.includes(v)), pair = (l, f) => Array.isArray(l) && l.length === 2 && l.every(f);

export function rules(mode) {
  const set = SETS[mode], duo = mode === 'duo', CODE = code(set), side = role => duo ? +(role !== 'station') : null, bag = role => duo ? side(role) : 0;
  const docs = role => duo ? DOCS[side(role)] : DOCS.flat();
  const reach = { key: s => s.drawer, clock: s => s.office, bar: s => s.office, horn: s => s.crate };
  // La piste que suit le bouton Indice, pour celui qui le touche. À deux, chacun a la sienne, et 'wait' quand tout est chez l'autre.
  function lead(s, role) {
    const me = side(role), here = z => !duo || z === me, mine = i => s.bags[bag(role)].includes(i), found = BOXES.every(k => s[k]);
    if (duo) { const next = set.order[s.round.length]; if (me === EAST && mine('bar') || me === WEST && mine('horn') || found && mine('clock') && SIDES[next] !== me) return 'pass'; }
    const steps = [['drawer', EAST, s.took.includes('key'), 1], ['door', EAST, s.office, 1], ['owl', WEST, s.owl, 1], ['floor', EAST, s.floor, s.office], ['bar', EAST, s.took.includes('bar'), s.office], ['crate', WEST, s.crate, mine('bar')], ['horn', WEST, s.took.includes('horn'), s.crate], ['nose', EAST, s.horn, mine('horn')], ['shadow', EAST, s.seen, s.horn], ['tile', WEST, s.tile, s.seen], ['beetle', EAST, s.beetle, 1], ['clock', EAST, s.took.includes('clock'), s.office], ['round', me ?? WEST, 0, found && mine('clock')], ['slab', WEST, 0, found], ['stones', WEST, s.beetle, duo]];
    return steps.find(([, z, done, ready]) => here(z) && !done && ready)?.[0] || 'wait';
  }
  return {
    LAST, set, CODE, bag, side, docs, lead,
    fresh: () => ({ stage: 0, bags: [[], []], took: [], docs: [[], []], lamps: [0, 0], wheels: [0, 0, 0, 0], round: [], ...Object.fromEntries(BITS.map(k => [k, 0])), hints: 0 }),
    valid: s => !!s && int(s.stage, 0, LAST) && BITS.every(k => int(s[k], 0, 1)) && pair(s.bags, l => some(l, ITEMS)) && pair(s.docs, l => some(l, DOCS.flat())) && some(s.took, ITEMS) && pair(s.lamps, v => int(v, -1, 5)) && Array.isArray(s.wheels) && s.wheels.length === 4 && s.wheels.every(v => int(v, 0, 9)) && some(s.round, [0, 1, 2, 3]) && int(s.hints, 0, 999),
    move(s, name, v, role) {
      const me = side(role), here = z => !duo || z === me, mine = s.bags[bag(role)], at = s.lamps[bag(role)];
      const lit = ev => { if (s.horn && !s.seen && s.lamps[bag(duo ? 'surface' : null)] === STANDS.counter) { s.seen = 1; return 'seen'; } return ev; };
      if (name === 'lamp' && int(v, -1, 5)) { if (v > 0 && !here(STAND_SIDE[v]) || v === at) return; s.lamps[bag(role)] = v; return lit(v > 0 ? 'set' : v ? 'dark' : at > 0 ? 'back' : 'light'); }
      if (name === 'read' && docs(role).includes(v)) { if (v === 'log' && !s.office) return; const l = s.docs[bag(role)]; if (l.includes(v)) return 'reread'; l.push(v); return 'read'; }
      if (name === 'drawer' && here(EAST)) { s.drawer = +!s.drawer; return s.drawer ? 'pull' : 'push'; }
      if (name === 'take' && Object.hasOwn(WHERE, v) && here(WHERE[v]) && reach[v](s) && !s.took.includes(v)) { s.took.push(v); mine.push(v); return `take.${v}`; }
      if (name === 'owl' && int(v, 0, OWLS - 1) && here(WEST) && !s.owl) { if (v !== set.blind) return 'owlNo'; s.owl = 1; return 'box.owl'; }
      if (name === 'tile' && int(v, 0, TILES.cols * TILES.rows - 1) && here(WEST) && !s.tile) { if (v !== TILE || !s.seen) return 'tileNo'; s.tile = 1; return 'box.tile'; }
      if (name === 'floor' && here(EAST) && s.office && !s.floor) { s.floor = 1; return 'box.floor'; }
      if (name === 'wheel' && int(v, 0, 3) && here(EAST) && !s.beetle) { s.wheels[v] = s.wheels[v] % 9 + 1; if (!CODE.every((c, i) => c === s.wheels[i])) return 'wheel'; s.beetle = 1; return 'box.beetle'; }
      if (name === 'use' && Array.isArray(v) && mine.includes(v[0])) {
        const [item, on] = v, gone = () => { s.bags[bag(role)] = mine.filter(i => i !== item); }, box = BOXES.indexOf(on);
        if (duo && on === 'grille') { gone(); s.bags[1 - me].push(item); return `pass.${item}`; }
        if (item === 'key' && on === 'door' && here(EAST)) { gone(); s.office = 1; return 'office'; }
        if (item === 'bar' && on === 'crate' && here(WEST)) { gone(); s.crate = 1; return 'crate'; }
        if (item === 'horn' && on === 'beast' && here(EAST)) { gone(); s.horn = 1; return lit('nose'); }
        if (item === 'clock' && box >= 0 && here(SIDES[box]) && s[on]) {
          if (s.round.includes(box)) return 'again'; if (set.order[s.round.length] !== box) { s.round = []; return 'roundNo'; } s.round.push(box); if (s.round.length < 4) return `round.${s.round.length}`; s.stage = LAST; return 'leave';
        }
        return 'nope';
      }
    }
  };
}
