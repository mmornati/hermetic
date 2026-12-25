// Règles et solutions de Sleeper, sans 3D : seul ce fichier décide. Attention, solutions en clair ci-dessous.
// La voie est une boucle de LOOP mètres, parcourue sans fin. Le paysage et les énigmes lisent la même carte.
export const LAST = 4, LOOP = 1540, DRIVER = 'surface';
export const TUNNEL = [0, 215], STOPS = [430, 800, 1280], STOP_LEN = 64, BRIDGES = [555, 670, 900, 955, 1030, 1415], BRIDGE_LEN = 38, SIGNALS = [320, 740, 862, 1355];
export const COLORS = 3, BERTHS = 8, LINES = 6; // couleurs : 0 rouge, 1 vert, 2 jaune
export const BOARD = 150, ZONE = 85; // le panneau d'arrêt précède le quai de BOARD mètres, et le frein doit agir dans les ZONE mètres qui suivent
export const boardAt = i => STOPS[i] - STOP_LEN / 2 - BOARD;
// Nombre de ponts d'une gare à la suivante
export const counts = STOPS.map((a, i) => { const b = STOPS[(i + 1) % 3], to = b > a ? b : b + LOOP; return BRIDGES.filter(p => (p > a && p < to) || (p + LOOP > a && p + LOOP < to)).length; });

// Deux jeux de solutions, sur la même voie.
// signals : la couleur de chaque signal, après le tunnel. table : les ponts de chaque ligne, dans l'ordre des gares. lamps : lampes allumées dans le reflet, couchette 1 en premier. clocks : l'heure de chaque gare ; watch : celle de la montre.
export const SETS = {
  solo: { signals: [1, 0, 2, 0], table: [[1, 3, 2], [3, 2, 1], [2, 1, 3], [2, 3, 1], [3, 1, 2], [1, 2, 3]], lamps: 0b01100101, start: 0b10100010, clocks: [[2, 10], [5, 40], [8, 20]], watch: [5, 40] },
  duo: { signals: [2, 1, 1, 0], table: [[3, 1, 2], [2, 3, 1], [1, 2, 3], [3, 2, 1], [1, 3, 2], [2, 1, 3]], lamps: 0b10010110, start: 0b01001000, clocks: [[4, 35], [7, 15], [10, 50]], watch: [10, 50], levers: [[0, 2, 1], [2, 0, 1], [1, 1, 2], [2, 1, 0], [0, 1, 2], [1, 2, 0]] }
};
export const lamp = (bits, i) => !!(bits >> (BERTHS - 1 - i) & 1);

const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max, same = (a, b) => a.every((v, i) => v === b[i]);
export function rules(mode) {
  const set = SETS[mode], duo = mode === 'duo', line = set.table.findIndex(r => same(r, counts)), stop = set.clocks.findIndex(c => same(c, set.watch));
  const may = (role, driver) => !duo || (role === DRIVER) === driver;
  return {
    LAST, set, line, stop,
    fresh: () => ({ stage: 0, signals: [-1, -1, -1, -1], line: 0, levers: [0, 0, 0], lamps: set.start, hands: 0, hints: 0 }),
    valid: s => !!s && int(s.stage, LAST) && Array.isArray(s.signals) && s.signals.length === 4 && s.signals.every(v => v === -1 || int(v, COLORS - 1)) && int(s.line, LINES - 1) && Array.isArray(s.levers) && s.levers.length === 3 && s.levers.every(v => int(v, 2)) && int(s.lamps, 255) && int(s.hands, 3) && int(s.hints, 999),
    move(s, name, v, role) {
      if (name === 'signal' && s.stage === 0 && int(v, 3) && may(role, false)) { s.signals[v] = (s.signals[v] + 1) % COLORS; if (same(set.signals, s.signals)) { s.stage = 1; return 'lights'; } return 'signal'; }
      if (name === 'line' && s.stage === 1 && !duo) { s.line = (s.line + 1) % LINES; return 'line'; }
      if (name === 'lever' && s.stage === 1 && duo && int(v, 2) && may(role, true)) { s.levers[v] = (s.levers[v] + 1) % 3; return 'lever'; }
      if (name === 'route' && s.stage === 1 && may(role, true)) { if (duo ? same(set.levers[line], s.levers) : s.line === line) { s.stage = 2; return 'route'; } return 'wrongLine'; }
      if (name === 'lamp' && s.stage === 2 && int(v, BERTHS - 1) && may(role, true)) { s.lamps ^= 1 << (BERTHS - 1 - v); if (s.lamps === set.lamps) { s.stage = 3; return 'berth'; } return 'lamp'; }
      if (name === 'brake' && s.stage === 3 && int(v, LOOP)) {
        const at = STOPS.findIndex((_, i) => v >= boardAt(i) && v <= boardAt(i) + ZONE); if (at < 0) return 'early'; if (at !== stop) return 'wrongStop'; if (!duo) { s.stage = 4; return 'stop'; }
        s.hands |= role === DRIVER ? 2 : 1; if (s.hands === 3) { s.stage = 4; return 'stop'; } return 'brake';
      }
      if (name === 'off' && s.stage === 3 && duo) { const k = role === DRIVER ? 2 : 1; if (!(s.hands & k)) return; s.hands &= ~k; return 'off'; }
    }
  };
}
