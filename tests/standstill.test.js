// Standstill : chaque énigme a-t-elle une solution, une seule, et les textes disent-ils la vérité ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as r from '../episodes/04-standstill/rules.js';
import { LANGS } from '../engine/lang/index.js';

const langs = Object.keys(LANGS), beats = [...Array(r.MIDNIGHT + 1).keys()], texts = Object.fromEntries(langs.map(l => [l, JSON.parse(readFileSync(new URL(`../episodes/04-standstill/lang/${l}.json`, import.meta.url), 'utf8'))]));
const VANE = { fr: ['coq', 'bateau', 'étoile', 'lune'], en: ['rooster', 'boat', 'star', 'moon'] }, numbers = s => (s.match(/\d+/g) || []).map(Number);

test('clé : à portée un seul battement, et pas au départ', () => { assert.deepEqual(beats.filter(r.reachable), [9]); assert.ok(!r.reachable(r.START)); });
test('éclairs : l\'étiquette en désigne trois sans ambiguïté, sur trois girouettes différentes', () => { const at = r.BOLTS.map(b => b[0]); assert.deepEqual(r.WANTED.map(b => b[0]), [6, 24, 15]); assert.notDeepEqual(r.fresh().lock, r.SIGNS); assert.deepEqual([...at].sort((a, b) => a - b), at); assert.equal(new Set(r.SIGNS).size, 3); assert.ok(at.every(t => t > 0 && t < r.MIDNIGHT)); });
test('roues : jamais d\'accord seules, toujours possibles avec la cale, sauf sur la moyenne', () => {
  assert.deepEqual(beats.filter(t => r.aligned(t)), []); const ways = beats.flatMap(t => [0, 1, 2].flatMap(i => beats.filter(at => at <= t && r.aligned(t, [i, at])).map(() => [i, t].join())));
  assert.deepEqual([...new Set(ways)].sort(), ['0,21', '1,16']); for (const t of beats) assert.equal(r.markAt(1, t, [1, 15]) === r.markAt(1, 15), t >= 15 || r.inPlace(1, t), 'la cale ne tient pas avant d\'être posée');
});
test('raccords : une seule suite d\'ouvertures tient jusqu\'à minuit, et chacun a des pièges', () => {
  const ways = new Set(); for (const a of beats) for (const b of beats) for (const c of beats) { const s = { ...r.fresh(), stage: 3 }; let last; for (const [k, t] of [a, b, c].entries()) { s.t = t; last = r.move(s, 'wire', k); } if (last === 'wired') ways.add([a, b, c].map((t, k) => r.OPEN[k].findIndex(([x, y]) => t >= x && t <= y)).join()); } assert.deepEqual([...ways], ['2,2,2']);
});
test('une partie entière, avec les refus', () => {
  const s = r.fresh(), go = (...a) => { const e = r.move(s, ...a); assert.ok(r.valid(s)); return e; }, to = t => go('beat', t);
  assert.equal(go('grab'), 'gone'); to(3); assert.equal(go('grab'), 'high'); to(9); assert.equal(go('grab'), 'key'); r.SIGNS.forEach((v, i) => { while (s.stage < 2 && s.lock[i] !== v) go('sign', i); }); assert.equal(s.stage, 2);
  to(16); assert.equal(go('engage'), 'slip'); assert.equal(go('hold', 1), 'hold'); assert.equal(go('engage'), 'slip'); assert.equal(go('hold', 1), 'free'); assert.equal(s.held, null); to(15); assert.equal(go('hold', 1), 'hold'); assert.equal(go('engage'), 'slip'); to(16); assert.equal(go('engage'), 'engage');
  assert.equal(go('wire', 0), 'shutter'); assert.equal(to(r.MIDNIGHT), 'refuse'); assert.equal(s.t, r.MIDNIGHT - 1); to(19); assert.equal(go('wire', 1), 'spark');
  to(12); assert.equal(go('wire', 0), 'wire'); to(19); assert.equal(go('wire', 1), 'wire'); to(20); assert.equal(go('wire', 2), 'wire', 'tout est posé, mais rien ne tiendra'); assert.equal(to(26), 'loose'); assert.equal(to(r.MIDNIGHT), 'refuse');
  to(17); assert.equal(go('wire', 0), 'unwire'); assert.deepEqual(s.wires, [null, null, null]); for (const [k, t] of [[0, 18], [1, 24], [2, 27]]) { to(t); go('wire', k); } assert.equal(to(r.MIDNIGHT), 'midnight'); assert.equal(s.stage, r.LAST);
});
test('un état abîmé ou un geste impossible est refusé', () => { for (const bad of [null, {}, { ...r.fresh(), t: 31 }, { ...r.fresh(), lock: [4, 0, 0] }, { ...r.fresh(), wires: ['<b>', null, null] }, { ...r.fresh(), held: [3, 0] }]) assert.ok(!r.valid(bad)); assert.ok(r.valid({ ...r.fresh(), held: undefined }), 'une partie enregistrée avant la cale se reprend'); for (const v of [-1, 31, 2.5, '3', null]) assert.equal(r.move(r.fresh(), 'beat', v), undefined); });
for (const l of langs) {
  const { hints, goals, docs } = texts[l];
  test(`indices : les derniers donnent la solution [${l}]`, () => {
    assert.ok(numbers(hints[0].at(-1)).includes(9)); assert.deepEqual(numbers(hints[1][2]), r.WANTED.map(b => b[0])); const last = hints[1][3].toLowerCase(), at = r.SIGNS.map(v => last.indexOf(VANE[l][v])); assert.ok(at.every(i => i > 0) && at[0] < at[1] && at[1] < at[2]);
    assert.deepEqual(numbers(hints[2][2]), beats.filter(t => r.inPlace(1, t))); const [wedge, pull] = numbers(hints[2][3]); assert.ok(r.aligned(pull, [1, wedge]));
    assert.deepEqual(numbers(hints[3][1]), [0, 1, 2].flatMap(k => [k + 1, r.MIDNIGHT - r.HOLD[k]])); assert.deepEqual(numbers(hints[3][3]), [0, 1, 2].flatMap(k => [k + 1, ...r.OPEN[k][2]])); assert.deepEqual([...docs[3].matchAll(/<td>(\d) ?<\/td><td>(\d+)/g)].map(m => +m[2]), r.HOLD);
  });
  test(`chaque étape a un objectif, un document et des indices [${l}]`, () => { for (let i = 0; i < r.LAST; i++) assert.ok(goals[i][1] && docs[i] && hints[i].length >= 3); });
}
