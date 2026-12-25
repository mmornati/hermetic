// Afterglow : chaque énigme a-t-elle une solution, une seule, et les textes disent-ils la vérité ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as r from '../episodes/02-afterglow/rules.js';
import { LANGS } from '../engine/lang/index.js';

const langs = Object.keys(LANGS), texts = Object.fromEntries(langs.map(l => [l, JSON.parse(readFileSync(new URL(`../episodes/02-afterglow/lang/${l}.json`, import.meta.url), 'utf8'))]));
const turns = m => { const all = new Set(); for (let i = 0; i < 4; i++) { all.add(m); m = r.turned(m); } return [...all]; };
const SIGN = { fr: ['triangle', 'rond', 'carré', 'losange'], en: ['triangle', 'circle', 'square', 'diamond'] };

test('tuyaux : une seule disposition sans fuite, et pas celle de départ', () => {
  const found = [], p = []; (function go(i) { if (i === 9) { if (r.watered(p)) found.push([...p]); return; } for (const m of turns(r.PIPES_START[i])) { p[i] = m; go(i + 1); } })(0);
  assert.deepEqual(found, [r.PIPES]); assert.ok(!r.watered(r.PIPES_START)); assert.ok(!r.flow(r.PIPES).out.has(r.DRY));
});
test('doses : une espèce par bac, des nombres tous différents', () => { assert.deepEqual([...r.BEDS].sort(), [0, 1, 2, 3]); assert.equal(new Set(r.BLOOMS).size, 4); assert.ok(r.BLOOMS.every(n => n > 0 && n <= r.DOSE_MAX)); });
test('volets : une seule façon de les fermer tous', () => {
  const found = []; for (let p = 0; p < 512; p++) { let s = r.SHUT_START; for (let i = 0; i < 9; i++) if (p >> i & 1) s ^= r.toggled(i); if (s === r.SHUT) found.push([...Array(9).keys()].filter(i => p >> i & 1)); }
  assert.deepEqual(found, [[1, 2, 4, 5]]);
});
test('une partie entière, avec les refus', () => {
  const s = r.fresh(), go = (...a) => { const e = r.move(s, ...a); assert.ok(r.valid(s)); return e; }; assert.equal(go('dose', 0), undefined);
  for (let i = 0; i < 9; i++) for (let k = 0; k < 4 && s.pipes[i] !== r.PIPES[i]; k++) go('pipe', i); assert.equal(s.stage, 1);
  assert.equal(go('feed'), 'feedBad'); r.BLOOMS.forEach((n, i) => { for (let k = 0; k < n; k++) go('dose', i); }); assert.equal(go('feed'), 'bloom');
  assert.equal([...r.AIR].reverse().map(k => go('air', k)).at(-1), 'airBack'); assert.equal([0, 0, 0, 0, 0].map(k => go('air', k)).at(-1), 'airBad'); assert.equal(r.AIR.map(k => go('air', k)).at(-1), 'breath');
  assert.equal([1, 2, 4, 5].map(i => go('shutter', i)).at(-1), 'dark'); assert.equal(s.stage, r.LAST); assert.equal(go('shutter', 1), undefined);
});
test('un état abîmé ou un geste impossible est refusé', () => { for (const bad of [null, {}, { ...r.fresh(), stage: 9 }, { ...r.fresh(), pipes: [1] }, { ...r.fresh(), keys: ['<b>'] }]) assert.ok(!r.valid(bad)); assert.equal(r.move(r.fresh(), 'pipe', 99), undefined); assert.equal(r.move(r.fresh(), 'pipe', '0'), undefined); });
for (const l of langs) {
  test(`indices : les derniers donnent la solution [${l}]`, () => { const { hints } = texts[l]; assert.ok(hints[1].at(-1).includes(r.BLOOMS.join(', '))); assert.deepEqual(hints[2].at(-1).toLowerCase().replace('.', '').split(', '), r.AIR.map(k => SIGN[l][k])); });
  test(`tuyaux : le détail des indices est juste [${l}]`, () => {
    const W = l === 'fr' ? { haut: 1, droite: 2, bas: 4, gauche: 8 } : { up: 1, right: 2, down: 4, left: 8 }, parts = texts[l].hints[0].slice(2).join(' ').split(/[.:]/).filter(s => /puis|then/.test(s)).flatMap(s => s.split(/puis|then/));
    assert.deepEqual(parts.map(s => s.split(/[\s,]+/).reduce((m, w) => m | (W[w] || 0), 0)), r.PIPES);
  });
  test(`chaque étape a un objectif, un document et des indices [${l}]`, () => { const { goals, docs, hints } = texts[l]; for (let i = 0; i < r.LAST; i++) assert.ok(goals[i] && docs[i] && hints[i].length >= 3); assert.ok(goals[r.LAST]); });
}
