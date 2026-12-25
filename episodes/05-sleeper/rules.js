// Règles et solutions de Sleeper, sans 3D : seul ce fichier décide. Attention, solutions en clair ci-dessous.
// Un jeu à fouiller, seul ou à deux. À deux, l'un est dans la voiture (0), l'autre dans la locomotive (1).
// La voie est une boucle de LOOP mètres, parcourue sans fin. Le paysage et les énigmes lisent la même carte.
export const LAST = 1, LOOP = 1540, CAR = 0, CAB = 1, DRIVER = 'surface';
export const TUNNEL = [0, 215], STOPS = [430, 800, 1280], STOP_LEN = 64, BRIDGES = [555, 670, 900, 955, 1030, 1415], BRIDGE_LEN = 38, SIGNALS = [320, 740, 862, 1355];
export const COLORS = 3, BERTHS = 8, LINES = 6, SLEEPER = 6, SPEEDS = [.32, 1, 5.2]; // couleurs : 0 rouge, 1 vert, 2 jaune. SPEEDS : les trois crans du levier d'allure, pour que personne n'attende
export const BOARD = 150; // le disque jaune précède le quai de BOARD mètres
export const boardAt = i => STOPS[i] - STOP_LEN / 2 - BOARD;
// Nombre de ponts d'une gare à la suivante
export const counts = STOPS.map((a, i) => { const b = STOPS[(i + 1) % 3], to = b > a ? b : b + LOOP; return BRIDGES.filter(p => (p > a && p < to) || (p + LOOP > a && p + LOOP < to)).length; });

// Deux jeux de solutions, sur la même voie.
// signals : la couleur de chaque signal, après le tunnel. table : les ponts de chaque ligne, dans l'ordre des gares. lamps : lampes allumées dans le reflet, couchette 1 en premier. clocks : l'heure de chaque gare ; watch : celle de la montre. code : la caisse à outils de la locomotive, trois numéros de couchettes (KEEP : le tricot, l'uniforme, l'ours).
export const KEEP = { knit: 2, uniform: 4, bear: 0 }, CODE = [KEEP.knit, KEEP.uniform, KEEP.bear].map(i => i + 1);
export const SETS = {
  solo: { signals: [1, 0, 2, 0], table: [[1, 3, 2], [3, 2, 1], [2, 1, 3], [2, 3, 1], [3, 1, 2], [1, 2, 3]], lamps: 0b01100101, start: 0b10100010, clocks: [[2, 10], [5, 40], [8, 20]], watch: [5, 40] },
  duo: { signals: [2, 1, 1, 0], table: [[3, 1, 2], [2, 3, 1], [1, 2, 3], [3, 2, 1], [1, 3, 2], [2, 1, 3]], lamps: 0b10010110, start: 0b01001000, clocks: [[4, 35], [7, 15], [10, 50]], watch: [10, 50], levers: [[0, 2, 1], [2, 0, 1], [1, 1, 2], [2, 1, 0], [0, 1, 2], [1, 2, 0]] }
};
export const lamp = (bits, i) => !!(bits >> (BERTHS - 1 - i) & 1);

export const ITEMS = ['handle', 'key', 'pliers', 'ticket'], DOCS = { solo: [['signals', 'drawing', 'lines', 'scarf', 'glass', 'cards', 'stop'], []], duo: [['signals', 'drawing', 'lines', 'scarf', 'glass', 'code', 'stop'], ['log', 'levers', 'cards', 'rule']] };
const BITS = ['hat', 'cap', 'locker', 'power', 'handle', 'route', 'berth', 'trunk', 'box', 'cut', 'slot'];
const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max, same = (a, b) => a.every((v, i) => v === b[i]), row = (l, n, max, min = 0) => Array.isArray(l) && l.length === n && l.every(v => int(v - min, max - min)), some = (l, from) => Array.isArray(l) && new Set(l).size === l.length && l.every(v => from.includes(v)), pair = (l, f) => Array.isArray(l) && l.length === 2 && l.every(f);
export function rules(mode) {
  const set = SETS[mode], duo = mode === 'duo', line = set.table.findIndex(r => same(r, counts)), stop = set.clocks.findIndex(c => same(c, set.watch)), side = role => duo && role === DRIVER ? CAB : CAR, far = duo ? CAB : CAR; // far : ce qui, à deux, se trouve dans la locomotive
  const WHERE = { handle: far, key: CAR, pliers: far, ticket: CAR }, reach = { handle: s => s.hat, key: s => s.cap, pliers: s => duo ? s.box : s.trunk, ticket: s => s.berth }, shown = { drawing: s => s.veils[KEEP.bear], scarf: s => s.veils[KEEP.knit], log: s => s.locker, code: s => s.trunk, cards: reach.pliers };
  // La piste que suit le bouton Indice, pour celui qui le touche. À deux, chacun a la sienne, et 'wait' quand tout est chez l'autre.
  function lead(s, role) {
    const me = side(role), mine = i => s.bags[me].includes(i), took = i => s.took.includes(i), asked = s.ask === stop + 1;
    return [['signals', CAR, s.power, 1], ['log', far, s.power, duo], ['hat', far, took('handle'), 1], ['handle', far, s.handle, mine('handle')], ['line', CAR, s.route, s.handle], ['levers', far, s.route, duo && s.handle], ['lamps', me, s.berth, s.power], ['cap', CAR, took('key'), 1], ['trunk', CAR, s.trunk, mine('key')], ['code', CAR, s.box, duo && s.trunk], ['box', far, s.box, duo && s.trunk], ['pliers', far, took('pliers'), reach.pliers(s)], ['seal', far, s.cut, mine('pliers')], ['ticket', CAR, took('ticket'), s.berth], ['slot', CAR, s.slot, mine('ticket') && s.route], ['ask', CAR, asked, s.slot], ['cards', far, asked, duo && s.slot && s.box], ['brake', me, s.hands >> me & 1, asked && s.cut]].find(([, z, done, ready]) => z === me && !done && ready)?.[0] || 'wait';
  }
  return {
    LAST, set, line, stop, side, lead, docs: DOCS[mode],
    fresh: () => ({ stage: 0, speed: 1, signals: [-1, -1, -1, -1], line: 0, levers: [0, 0, 0], lamps: set.start, veils: Array(BERTHS).fill(0), wheels: [0, 0, 0], ask: 0, hands: 0, bags: [[], []], took: [], docs: [[], []], ...Object.fromEntries(BITS.map(k => [k, 0])), hints: 0 }),
    valid: s => !!s && int(s.stage, LAST) && int(s.speed, 2) && row(s.signals, 4, COLORS - 1, -1) && int(s.line, LINES - 1) && row(s.levers, 3, 2) && int(s.lamps, 255) && row(s.veils, BERTHS, 1) && row(s.wheels, 3, 9) && int(s.ask, 3) && int(s.hands, 3) && pair(s.bags, l => some(l, ITEMS)) && some(s.took, ITEMS) && pair(s.docs, l => some(l, DOCS[mode].flat())) && BITS.every(k => int(s[k], 1)) && int(s.hints, 999),
    move(s, name, v, role) {
      const me = side(role), bag = s.bags[me], car = me === CAR, cab = me === far;
      if (s.stage === LAST) return;
      if (name === 'read' && DOCS[mode][me].includes(v) && (!shown[v] || shown[v](s))) { const l = s.docs[me]; if (l.includes(v)) return 'reread'; l.push(v); return 'read'; }
      if (name === 'take' && Object.hasOwn(WHERE, v) && WHERE[v] === me && reach[v](s) && !s.took.includes(v)) { s.took.push(v); bag.push(v); return `take.${v}`; }
      if (name === 'speed' && cab) { s.speed = (s.speed + 1) % 3; return `speed.${s.speed}`; }
      if (name === 'veil' && car && int(v, BERTHS - 1) && v !== SLEEPER && !s.veils[v]) { s.veils[v] = 1; return 'veil'; }
      if (name === 'flip' && (v === 'hat' && cab || v === 'cap' && car || v === 'locker' && cab && duo) && !s[v]) { s[v] = 1; return `flip.${v}`; }
      if (name === 'signal' && car && !s.power && int(v, 3)) { s.signals[v] = (s.signals[v] + 1) % COLORS; if (same(set.signals, s.signals)) { s.power = 1; return 'power'; } return 'signal'; }
      if (name === 'line' && !duo && !s.route) { s.line = (s.line + 1) % LINES; return 'line'; }
      if (name === 'lever' && duo && cab && !s.route && int(v, 2)) { s.levers[v] = (s.levers[v] + 1) % 3; return 'lever'; }
      if (name === 'route' && cab && s.handle && !s.route) { if (duo ? same(set.levers[line], s.levers) : s.line === line) { s.route = 1; return 'route'; } return 'wrongLine'; }
      if (name === 'lamp' && cab && s.power && !s.berth && int(v, BERTHS - 1)) { s.lamps ^= 1 << (BERTHS - 1 - v); if (s.lamps === set.lamps) { s.berth = s.veils[SLEEPER] = 1; return 'berth'; } return 'lamp'; }
      if (name === 'wheel' && duo && cab && !s.box && int(v, 2)) { s.wheels[v] = (s.wheels[v] + 1) % 10; if (same(CODE, s.wheels)) { s.box = 1; return 'box'; } return 'wheel'; }
      if (name === 'ask' && car && s.route && s.slot && int(v, 2)) { s.ask = v + 1; return `ask.${v}`; }
      if (name === 'brake') { // le frein n'a plus besoin d'être tiré au bon moment : c'est la demande d'arrêt qui compte
        if (cab && !s.cut) return 'sealed'; if (!s.ask) return 'early'; if (s.ask !== stop + 1) { s.ask = s.hands = 0; return 'wrongStop'; }
        s.hands |= duo ? 1 << me : 3; if (s.hands === 3) { s.stage = LAST; return 'leave'; } return 'brake';
      }
      if (name === 'use' && Array.isArray(v) && bag.includes(v[0])) {
        const [item, on] = v, fits = { handle: ['selector', 'handle'], key: ['trunk', 'trunk'], pliers: ['brake', 'cut'], ticket: ['board', 'slot'] }[item]; if (on !== fits[0]) return 'nope'; if (item === 'ticket' && !s.route) return 'shuttered';
        s.bags[me] = bag.filter(i => i !== item); s[fits[1]] = 1; return fits[1];
      }
    }
  };
}
