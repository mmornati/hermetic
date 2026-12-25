// Standstill : chaque énigme a-t-elle une solution, une seule, et les textes disent-ils la vérité ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as r from '../episodes/04-standstill/rules.js';
import { LANGS } from '../engine/lang/index.js';

const langs = Object.keys(LANGS), beats = [...Array(r.MIDNIGHT + 1).keys()], texts = Object.fromEntries(langs.map(l => [l, JSON.parse(readFileSync(new URL(`../episodes/04-standstill/lang/${l}.json`, import.meta.url), 'utf8'))]));
const VANE = { fr: ['coq', 'bateau', 'étoile', 'lune'], en: ['rooster', 'boat', 'star', 'moon'] }, numbers = s => (s.match(/\d+/g) || []).map(Number);

test('clé : à portée un seul battement, et pas au départ', () => { assert.deepEqual(beats.filter(r.reachable), [9]); assert.ok(!r.reachable(r.START)); });
test('éclairs : trois battements distincts, dans l\'ordre, sur trois girouettes différentes', () => { const at = r.BOLTS.map(b => b[0]); assert.deepEqual([...at].sort((a, b) => a - b), at); assert.equal(new Set(r.SIGNS).size, 3); assert.ok(at.every(t => t > 0 && t < r.MIDNIGHT)); });
test('roues : un seul battement convient aux trois, jamais à deux près', () => {
  assert.deepEqual(beats.filter(r.aligned), [r.ENGAGE]); const each = r.GEARS.map((g, i) => beats.filter(t => Math.abs(r.markAt(i, t) - g.aim / 4) < .001)); assert.ok(each.every(l => l.length > 3)); assert.deepEqual(each[1], [5, 11, 17, 23, 29]);
});
test('raccords : une seule suite d\'ouvertures mène à minuit', () => {
  const ways = new Set(); for (const a of beats) for (const b of beats) for (const c of beats) if (a < b && b < c && [a, b, c].every((t, k) => r.open(k, t))) ways.add([a, b, c].map((t, k) => r.OPEN[k].findIndex(([x, y]) => t >= x && t <= y)).join()); assert.deepEqual([...ways], ['0,1,1']);
});
test('une partie entière, avec les refus', () => {
  const s = r.fresh(), go = (...a) => { const e = r.move(s, ...a); assert.ok(r.valid(s)); return e; }, to = t => go('beat', t);
  assert.equal(go('grab'), 'gone'); to(3); assert.equal(go('grab'), 'high'); to(9); assert.equal(go('grab'), 'key'); r.SIGNS.forEach((v, i) => { for (let k = 0; k < v; k++) go('sign', i); }); assert.equal(s.stage, 2);
  assert.equal(go('engage'), 'slip'); to(r.MIDNIGHT); to(17); assert.equal(go('engage'), 'engage'); assert.equal(go('wire', 0), 'shutter'); assert.equal(to(r.MIDNIGHT), 'refuse'); assert.equal(s.t, r.MIDNIGHT - 1);
  to(18); assert.equal(go('wire', 1), 'spark'); to(10); assert.equal(go('wire', 0), 'wire'); to(6); assert.equal(go('wire', 1), 'spark', 'posé plus tard, donc pas encore là'); to(19); assert.equal(go('wire', 1), 'wire'); to(13); assert.equal(go('wire', 2), 'spark'); to(23); assert.equal(go('wire', 2), 'wired');
  assert.equal(go('wire', 0), 'unwire'); assert.deepEqual(s.wires, [null, null, null]); for (const [k, t] of [[0, 11], [1, 20], [2, 22]]) { to(t); go('wire', k); } assert.equal(to(r.MIDNIGHT), 'midnight'); assert.equal(s.stage, r.LAST);
});
test('un état abîmé ou un geste impossible est refusé', () => { for (const bad of [null, {}, { ...r.fresh(), t: 31 }, { ...r.fresh(), lock: [4, 0, 0] }, { ...r.fresh(), wires: ['<b>', null, null] }]) assert.ok(!r.valid(bad)); for (const v of [-1, 31, 2.5, '3', null]) assert.equal(r.move(r.fresh(), 'beat', v), undefined); });
for (const l of langs) {
  const { hints, goals, docs } = texts[l];
  test(`indices : les derniers donnent la solution [${l}]`, () => {
    assert.ok(numbers(hints[0].at(-1)).includes(9)); assert.deepEqual(numbers(hints[1][2]), r.BOLTS.map(b => b[0])); const last = hints[1][3].toLowerCase(), at = r.SIGNS.map(v => last.indexOf(VANE[l][v])); assert.ok(at.every(i => i > 0) && at[0] < at[1] && at[1] < at[2]);
    assert.deepEqual(numbers(hints[2][1]), beats.filter(t => Math.abs(r.markAt(1, t) - r.GEARS[1].aim / 4) < .001)); assert.deepEqual(numbers(hints[2][3]), [r.ENGAGE]); assert.deepEqual(numbers(hints[3][3]), [0, 1, 2].flatMap(k => [k + 1, ...r.OPEN[k][[0, 1, 1][k]]]));
  });
  test(`chaque étape a un objectif, un document et des indices [${l}]`, () => { for (let i = 0; i < r.LAST; i++) assert.ok(goals[i][1] && docs[i] && hints[i].length >= 3); });
}
