// À deux : énigmes différentes de la partie solo, une seule solution, et des textes répartis entre les deux joueurs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SETS, judge, VOLTS, VALVE_STEPS, FEED, WINCH } from '../episodes/01-undersong/rules.js';
import { valid } from '../episodes/01-undersong/duo/shared.js';
import { LANGS } from '../engine/lang/index.js';

const EP = '../episodes/01-undersong/', json = p => JSON.parse(readFileSync(new URL(EP + p, import.meta.url), 'utf8')), { solo, duo } = SETS, ok = judge(duo);
const inEach = (name, f) => { for (const l of Object.keys(LANGS)) test(`${name} [${l}]`, () => { const { room } = json(`lang/${l}.json`), { station, surface } = json(`duo/lang/${l}.json`); f({ room, station, surface }); }); };
const permutations = a => a.length < 2 ? [a] : a.flatMap((x, i) => permutations(a.filter((_, j) => j !== i)).map(p => [x, ...p]));
const digits = s => s.match(/\d/g).join('');

test('rien de la partie solo ne sert à deux', () => { for (const k of ['FUSES', 'VALVES', 'SONG', 'CODE', 'LIE']) assert.notDeepEqual(duo[k], solo[k], k); assert.ok(!ok.fusesOk(solo.FUSES) && !ok.valvesOk(solo.VALVES)); assert.equal(ok.codeAnswer(solo.CODE), 'wrong'); });
test('fusibles : la règle donne la seule disposition possible', () => {
  const sizes = [...duo.FUSES_START].sort((a, b) => a - b); assert.deepEqual(duo.CIRCUITS.map(w => sizes.find(s => s > w / VOLTS)), duo.FUSES);
  assert.deepEqual(permutations(duo.FUSES_START).filter(ok.fusesOk), [duo.FUSES]); assert.ok(!ok.fusesOk(duo.FUSES_START));
});
test('ballasts : une seule combinaison parmi les 216', () => {
  const n = [...Array(VALVE_STEPS).keys()], found = n.flatMap(a => n.flatMap(b => n.map(c => [a, b, c]))).filter(ok.valvesOk); assert.deepEqual(found, [duo.VALVES]); assert.ok(!ok.valvesOk(duo.VALVES_START));
});
test('chant et sas : les bonnes réponses, et elles seules', () => {
  assert.equal(ok.songAnswer([...duo.SONG].reverse()), 'ok'); assert.equal(ok.songAnswer(duo.SONG), 'echo'); assert.ok(duo.SEEN > 0 && duo.SEEN < duo.SONG.length, 'chacun entend une partie du chant');
  assert.equal(duo.KEYPAD.map(k => duo.MARKS.find(m => m[0] === k)[1]).join(''), duo.CODE); assert.equal(ok.codeAnswer(duo.CODE), 'ok'); assert.equal(ok.codeAnswer(duo.LIE), 'lie');
});
inEach('la surface a les chiffres, la station ne les a pas', ({ room, station, surface }) => {
  for (const [i, w] of duo.CIRCUITS.entries()) { assert.ok(surface.docs[0].includes(`<td>${room.circuits[i]}</td><td>${w} W</td>`)); assert.ok(!station.docs[0].includes(`${w} W`)); }
  for (const [i, b] of duo.BALLASTS.entries()) { assert.ok(surface.docs[1].includes(`<td>${room.ballasts[i]}</td><td>${b} bar</td>`)); assert.ok(!station.docs[1].includes(' bar')); }
  for (const s of [surface.docs[0], surface.tips.power, surface.hints[0].join()]) assert.ok(s.includes(FEED), s); assert.ok(surface.docs[3].includes(WINCH));
});
inEach('les derniers indices mènent aux solutions', ({ station: { hints }, surface }) => {
  assert.ok(hints[0].at(-1).includes(duo.FUSES.join(', '))); assert.ok(hints[1].at(-1).includes(duo.VALVES.join(', ')));
  const keys = [...duo.SONG].reverse().map(k => k + 1); assert.ok(hints[2].at(-1).includes(keys.join(', '))); assert.ok(surface.hints[2].at(-1).includes(keys.slice(0, duo.SONG.length - duo.SEEN).join(', '))); assert.equal(digits(hints[3].at(-1)), duo.CODE);
});
inEach('NÉRÉE donne le faux code à la station, et le vrai code à personne', ({ station, surface }) => { assert.ok(station.lines.eye.join().includes(duo.LIE)); assert.ok(!JSON.stringify([station.lines, station.docs, surface]).includes(duo.CODE)); assert.ok(!JSON.stringify(surface).includes(duo.LIE)); });
inEach('chaque étape a un objectif, un document et des indices pour les deux', ({ station, surface }) => { for (const r of [station, surface]) for (let i = 0; i < 4; i++) assert.ok(r.goals[i] && r.docs[i] && r.hints[i].length >= 2); });
test('un état reçu du relais est vérifié avant de servir', () => {
  const s = { stage: 1, valves: [1, 2, 3], hints: 0, lied: false, open: false, turns: 0, spent: 1 }; assert.ok(valid(s));
  for (const bad of [null, 'x', {}, { ...s, stage: 9 }, { ...s, valves: [1, 2] }, { ...s, valves: [1, 2, 'x'] }]) assert.ok(!valid(bad), JSON.stringify(bad));
});
