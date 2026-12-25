// Règles et solutions, sans 3D ni interface : seul ce fichier décide si une énigme est résolue.
// Attention, solutions en clair ci-dessous.
// Formes : 0 triangle, 1 rond, 2 carré, 3 losange. MARKS : [forme, chiffre] peints sur les parois. KEYPAD : l'ordre à suivre.
// SEEN : combien de lumières du chant la station peut voir. Le reste s'entend à la surface.
export const SETS = {
  solo: { CIRCUITS: [200, 900, 90, 430], FUSES_START: [40, 5, 20, 10], FUSES: [10, 40, 5, 20], VALVES_START: [2, 1, 0], VALVES: [1, 4, 3], BALLASTS: [5, 7, 4], SONG: [2, 0, 3, 1, 3], SEEN: 5, MARKS: [[0, 4], [1, 8], [2, 1], [3, 6]], KEYPAD: [3, 0, 1, 2], CODE: '6481', LIE: '7302' },
  duo: { CIRCUITS: [90, 430, 200, 900], FUSES_START: [20, 40, 5, 10], FUSES: [5, 20, 10, 40], VALVES_START: [0, 3, 2], VALVES: [3, 1, 4], BALLASTS: [4, 5, 7], SONG: [1, 3, 0, 2, 0], SEEN: 3, MARKS: [[0, 7], [1, 3], [2, 9], [3, 2]], KEYPAD: [1, 3, 0, 2], CODE: '3279', LIE: '5160' }
};
export const DUO = globalThis.document?.documentElement.dataset.mode === 'duo';
export const VOLTS = 24, VALVE_STEPS = 6; // CIRCUITS en watts : éclairage, pompes, radio, sonar
// À deux : la surface alimente le câble pendant FEED secondes, puis remonte la nacelle en WINCH tours.
export const FEED = 6, WINCH = 8;

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
export const pressures = ([a, b, c]) => [a + b, b + c, a + c]; // avant, central, arrière
export const judge = ({ FUSES, BALLASTS, SONG, CODE, LIE }) => ({
  fusesOk: f => same(f, FUSES),
  valvesOk: v => same(pressures(v), BALLASTS),
  songAnswer: keys => same(keys, [...SONG].reverse()) ? 'ok' : same(keys, SONG) ? 'echo' : 'wrong',
  codeAnswer: c => c === CODE ? 'ok' : c === LIE ? 'lie' : 'wrong'
});
const now = SETS[DUO ? 'duo' : 'solo'];
export const { CIRCUITS, FUSES_START, FUSES, VALVES_START, VALVES, BALLASTS, SONG, SEEN, MARKS, KEYPAD, CODE, LIE } = now;
export const { fusesOk, valvesOk, songAnswer, codeAnswer } = judge(now);
