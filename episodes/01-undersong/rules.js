// Règles et solutions, sans 3D ni interface : seul ce fichier décide si une énigme est résolue.
// Attention, solutions en clair ci-dessous.
export const VOLTS = 24;
export const CIRCUITS = [['Éclairage', 200], ['Pompes', 900], ['Radio', 90], ['Sonar', 430]];
export const FUSES_START = [40, 5, 20, 10], FUSES = [10, 40, 5, 20];
export const VALVES_START = [2, 1, 0], VALVES = [1, 4, 3], VALVE_STEPS = 6, BALLASTS = [5, 7, 4];
export const SONG = [2, 0, 3, 1, 3];
// Formes : 0 triangle, 1 rond, 2 carré, 3 losange. [forme, chiffre] peints sur les parois, et l'ordre affiché au clavier.
export const MARKS = [[0, 4], [1, 8], [2, 1], [3, 6]], KEYPAD = [3, 0, 1, 2];
export const CODE = '6481', LIE = '7302';

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
export const fusesOk = f => same(f, FUSES);
export const pressures = ([a, b, c]) => [a + b, b + c, a + c]; // avant, central, arrière
export const valvesOk = v => same(pressures(v), BALLASTS);
export const songAnswer = keys => same(keys, [...SONG].reverse()) ? 'ok' : same(keys, SONG) ? 'echo' : 'wrong';
export const codeAnswer = c => c === CODE ? 'ok' : c === LIE ? 'lie' : 'wrong';
