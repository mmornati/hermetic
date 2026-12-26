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
  const ways = new Set(); for (const a of beats) for (const b of beats) for (const c of beats) { const s = { ...r.fresh(), geared: 1, barred: 1 }; let last; for (const [k, t] of [a, b, c].entries()) { s.t = t; last = r.move(s, 'wire', k); } if (last === 'wired') ways.add([a, b, c].map((t, k) => r.OPEN[k].findIndex(([x, y]) => t >= x && t <= y)).join()); } assert.deepEqual([...ways], ['2,2,2']);
});
const party = () => { const s = r.fresh(), go = (...a) => { const e = r.move(s, ...a); assert.ok(r.valid(s)); return e; }; return { s, go, to: t => go('beat', t), take: i => go('take', i), use: (i, on) => go('use', [i, on]) }; };
test('le volet et la liasse : un battement sur deux, et avant que la vitre casse', () => { assert.ok(r.hidden(r.START)); assert.ok(beats.some(t => !r.hidden(t))); assert.ok(!r.onBench(r.START)); assert.ok(r.onBench(23)); });
test('une partie entière, avec les refus', () => {
  const { s, go, to, take, use } = party();
  // ce qui résiste au début
  assert.equal(take('key'), 'gone'); to(3); assert.equal(take('key'), 'high'); for (const i of ['oil', 'wedge', 'handle', 'bar']) assert.equal(take(i), undefined); assert.equal(go('hold', 1), undefined); assert.equal(go('engage'), undefined); assert.equal(go('wire', 0), 'still'); assert.equal(to(30), 'refuse'); assert.equal(s.t, 29); for (const d of ['wheels', 'letter', 'bolts']) assert.equal(go('read', d), undefined);
  // la clé, le tiroir, la main du Jacquemart, le levier
  to(9); assert.equal(take('key'), 'take.key'); assert.equal(use('key', 'jack'), 'nope'); assert.equal(use('key', 'drawer'), 'drawer'); assert.equal(go('read', 'wheels'), 'read'); assert.equal(take('oil'), 'take.oil'); assert.equal(use('oil', 'jack'), 'oiled'); take('handle'); assert.equal(use('handle', 'lever'), 'lever');
  // la cale, derrière le balancier
  to(10); assert.equal(go('niche'), 'bob'); to(11); assert.equal(go('niche'), 'niche'); to(12); assert.equal(take('wedge'), undefined); to(13); assert.equal(take('wedge'), 'take.wedge'); to(16); assert.equal(use('wedge', 'link1'), 'nope'); assert.equal(use('wedge', 'gear1'), 'hold'); assert.equal(go('engage'), 'slip'); assert.equal(go('hold', 1), 'free'); assert.equal(s.held, null); to(15); assert.equal(go('hold', 1), 'hold'); assert.equal(go('engage'), 'slip'); to(16); assert.equal(go('engage'), 'engage');
  // le coffre
  assert.equal(go('read', 'bolts'), 'read'); r.SIGNS.forEach((v, i) => { while (!s.chest && s.lock[i] !== v) go('sign', i); }); assert.equal(s.chest, 1); assert.equal(go('read', 'letter'), 'read'); assert.equal(go('wire', 1), 'noBar'); take('bar'); assert.equal(use('bar', 'link0'), 'nope'); assert.equal(use('bar', 'link1'), 'barred'); assert.deepEqual(s.bag, []);
  // les raccords
  assert.equal(go('wire', 0), 'shutter'); to(19); assert.equal(go('wire', 1), 'spark'); to(12); assert.equal(go('wire', 0), 'wire'); to(19); assert.equal(go('wire', 1), 'wire'); to(20); assert.equal(go('wire', 2), 'wire', 'tout est posé, mais rien ne tiendra'); assert.equal(to(26), 'loose'); assert.equal(to(r.MIDNIGHT), 'refuse');
  to(17); assert.equal(go('wire', 0), 'unwire'); assert.deepEqual(s.wires, [null, null, null]); for (const [k, t] of [[0, 18], [1, 24], [2, 27]]) { to(t); go('wire', k); } assert.equal(r.lead(s), 'midnight'); assert.equal(to(r.MIDNIGHT), 'midnight'); assert.equal(s.stage, r.LAST); assert.equal(to(3), undefined);
});
test('plusieurs pistes : le coffre ou les roues, dans l\'ordre qu\'on veut', () => { const { s, go, to, take } = party(); to(21); go('niche'); assert.equal(take('wedge'), 'take.wedge'); r.SIGNS.forEach((v, i) => { while (!s.chest && s.lock[i] !== v) go('sign', i); }); assert.equal(take('bar'), 'take.bar'); assert.equal(r.lead(s), 'key'); });
test('l\'indice suit une piste possible, jusqu\'à la fin', () => {
  const { s, go, to, take, use } = party(), DO = { key: () => { to(9); take('key'); }, drawer: () => use('key', 'drawer'), oil: () => take('oil'), jack: () => use('oil', 'jack'), handle: () => take('handle'), lever: () => use('handle', 'lever'), bolts: () => { to(20); go('read', 'bolts'); }, chest: () => r.SIGNS.forEach((v, i) => { while (!s.chest && s.lock[i] !== v) go('sign', i); }), niche: () => { to(21); go('niche'); take('wedge'); }, wedge: () => { to(15); use('wedge', 'gear1'); }, gears: () => { to(16); go('engage'); }, bar: () => take('bar'), link: () => use('bar', 'link1'), letter: () => go('read', 'letter'), wires: () => [17, 23, 26].forEach((t, k) => { to(t); go('wire', k); }), midnight: () => to(30) }, seen = [];
  while (!s.stage) { const k = r.lead(s); assert.ok(DO[k], k); assert.ok(!seen.includes(k), k + ' revient'); seen.push(k); DO[k](); } assert.equal(seen.length, Object.keys(DO).length); for (const l of langs) assert.deepEqual(Object.keys(texts[l].hints).sort(), [...seen].sort());
});
test('un état abîmé ou un geste impossible est refusé', () => { for (const bad of [null, {}, { ...r.fresh(), t: 31 }, { ...r.fresh(), lock: [4, 0, 0] }, { ...r.fresh(), wires: ['<b>', null, null] }, { ...r.fresh(), held: [3, 0] }, { ...r.fresh(), bag: ['<b>'] }, { ...r.fresh(), took: ['key', 'key'] }, { ...r.fresh(), docs: ['constructor'] }, { ...r.fresh(), geared: 2 }, { stage: 2, t: 24, lock: [1, 1, 1], held: null, wires: [null, null, null], hints: 0 }]) assert.ok(!r.valid(bad)); for (const v of [-1, 31, 2.5, '3', null]) assert.equal(r.move(r.fresh(), 'beat', v), undefined); for (const v of ['constructor', '__proto__', null, 3]) { assert.equal(r.move(r.fresh(), 'take', v), undefined); assert.equal(r.move(r.fresh(), 'read', v), undefined); assert.equal(r.move(r.fresh(), 'use', [v, 'drawer']), undefined); } });
for (const l of langs) {
  const { hints, items, lines, docs, room } = texts[l];
  test(`indices : les derniers donnent la solution [${l}]`, () => {
    assert.ok(numbers(hints.key.at(-1)).includes(9)); assert.deepEqual(numbers(hints.chest[2]), r.WANTED.map(b => b[0])); const last = hints.chest[3].toLowerCase(), at = r.SIGNS.map(v => last.indexOf(VANE[l][v])); assert.ok(at.every(i => i > 0) && at[0] < at[1] && at[1] < at[2]);
    assert.deepEqual(numbers(hints.gears[2]), beats.filter(t => r.inPlace(1, t))); const [wedge, pull] = numbers(hints.gears[3]); assert.ok(r.aligned(pull, [1, wedge])); assert.ok(numbers(hints.bolts[2]).includes(23));
    assert.deepEqual(numbers(hints.wires[1]), [0, 1, 2].flatMap(k => [k + 1, r.MIDNIGHT - r.HOLD[k]])); assert.deepEqual(numbers(hints.wires[3]), [0, 1, 2].flatMap(k => [k + 1, ...r.OPEN[k][2]])); assert.deepEqual([...docs.letter.matchAll(/<td>(\d) ?<\/td><td>(\d+)/g)].map(m => +m[2]), r.HOLD);
  });
  test(`chaque objet, document et refus a son texte [${l}]`, () => { for (const i of r.ITEMS) assert.ok(items[i].name && items[i].text && lines.take[i].length); for (const d of r.DOCS) assert.ok(docs[d] && room.papers[d]); for (const k of ['high', 'gone', 'nope', 'bob', 'niche', 'drawer', 'oiled', 'lever', 'barred', 'chest', 'still', 'noBar', 'shutter', 'spark', 'slip', 'refuse', 'midnight']) assert.ok(Array.isArray(lines[k]), k); });
}
