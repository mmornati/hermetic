// Les énigmes ont-elles une solution, une seule, et les documents du jeu disent-ils la vérité ?
import test from 'node:test';
import assert from 'node:assert/strict';
import * as r from '../episodes/01-undersong/rules.js';
import { readFileSync } from 'node:fs';
import { LANGS } from '../engine/lang/index.js';

const at = p => new URL('../' + p, import.meta.url), json = p => JSON.parse(readFileSync(at(p), 'utf8'));
const langs = Object.keys(LANGS), EP = 'episodes/01-undersong/', texts = Object.fromEntries(langs.map(l => [l, json(`${EP}lang/${l}.json`)]));
const inEach = (name, f) => { for (const l of langs) test(`${name} [${l}]`, () => f(texts[l])); };

const permutations = a => a.length < 2 ? [a] : a.flatMap((x, i) => permutations(a.filter((_, j) => j !== i)).map(p => [x, ...p]));

inEach('fusibles : la règle de la fiche donne la solution', ({ docs, room, hints }) => {
  const sizes = [...r.FUSES_START].sort((a, b) => a - b);
  assert.deepEqual(r.CIRCUITS.map(w => sizes.find(s => s > w / r.VOLTS)), r.FUSES);
  for (const [i, watts] of r.CIRCUITS.entries()) assert.ok(docs[0].includes(`<td>${room.circuits[i]}</td><td>${watts} W</td>`), room.circuits[i]);
  assert.ok(hints[0].at(-1).includes(r.FUSES.join(', ')));
});
test('fusibles : une seule disposition fonctionne, et pas celle de départ', () => {
  assert.equal(permutations(r.FUSES_START).filter(r.fusesOk).length, 1); assert.ok(!r.fusesOk(r.FUSES_START));
});
test('ballasts : une seule combinaison parmi les 216', () => {
  const n = [...Array(r.VALVE_STEPS).keys()], found = n.flatMap(a => n.flatMap(b => n.map(c => [a, b, c]))).filter(r.valvesOk);
  assert.deepEqual(found, [r.VALVES]); assert.ok(!r.valvesOk(r.VALVES_START));
});
inEach('ballasts : la fiche et le dernier indice sont justes', ({ docs, room, hints }) => {
  for (const [i, name] of room.ballasts.entries()) assert.ok(docs[1].includes(`<td>${name}</td><td>${r.BALLASTS[i]} bar</td>`), name);
  assert.ok(hints[1].at(-1).includes(r.VALVES.join(', ')));
});
inEach('chant : le dernier indice donne la réponse', ({ hints }) => assert.ok(hints[2].at(-1).includes([...r.SONG].reverse().map(k => k + 1).join(', '))));
test('chant : il faut répondre à rebours', () => {
  assert.equal(r.songAnswer([...r.SONG].reverse()), 'ok'); assert.equal(r.songAnswer(r.SONG), 'echo'); assert.equal(r.songAnswer([0, 0, 0, 0, 0]), 'wrong');
});
test('sas : les marques, lues dans l\'ordre du clavier, donnent le code', () => {
  assert.equal(r.KEYPAD.map(k => r.MARKS.find(m => m[0] === k)[1]).join(''), r.CODE);
  assert.equal(r.codeAnswer(r.CODE), 'ok'); assert.equal(r.codeAnswer(r.LIE), 'lie'); assert.equal(r.codeAnswer('0000'), 'wrong');
});
inEach('sas : l\'IA donne le faux code, le dernier indice les vrais chiffres', ({ lines, hints }) => {
  assert.ok(lines.eye.join().includes(r.LIE)); assert.ok(!lines.eye.join().includes(r.CODE)); assert.ok(hints[3][0].includes(r.LIE));
  assert.equal(hints[3].at(-1).match(/\d/g).join(''), r.CODE);
});
inEach('chaque étape a un objectif, un document et des indices', ({ goals, docs, hints }) => { for (let i = 0; i < 4; i++) assert.ok(goals[i] && docs[i] && hints[i].length >= 3); });
test('la version de three est la même dans la page et dans les tests', async () => {
  const { readFile } = await import('node:fs/promises'), read = p => readFile(new URL(p, import.meta.url), 'utf8');
  const { version } = JSON.parse(await read('../node_modules/three/package.json'));
  assert.equal((await read('../episodes/01-undersong/index.html')).match(/three@([\d.]+)/)[1], version);
});
