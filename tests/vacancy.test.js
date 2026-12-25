// Vacancy : tout est ouvert dès le début. Chaque code se déduit-il des documents, et peut-on toujours finir ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as r from '../episodes/06-vacancy/rules.js';
import { LANGS } from '../engine/lang/index.js';

const langs = Object.keys(LANGS), texts = Object.fromEntries(langs.map(l => [l, JSON.parse(readFileSync(new URL(`../episodes/06-vacancy/lang/${l}.json`, import.meta.url), 'utf8'))])), numbers = s => (s.match(/\d+/g) || []).map(Number);
const play = () => { const s = r.fresh(); return [s, (...a) => { const e = r.move(s, ...a); assert.ok(r.valid(s), JSON.stringify([a, s])); return e; }]; };
const SOLVE = [['flip', 'closet'], ['take', 'coat'], ['take', 'bin'], ['take', 'hook'], ...r.CASE.flatMap((v, i) => Array(v).fill(['wheel', i])), ['read', 'notebook'], ...r.SAFE.map(d => ['safe', d]), ['take', 'vault'], ['use', ['cord', 'phone']], ['use', ['coin', 'box']], ['take', 'frame'], ['use', ['key', 'drawer']], ['read', 'folder'], ['flip', 'lamp'], ['flip', 'curtain'], ['see'], ...r.LEAVE.map(d => ['dial', d]), ['use', ['fob', 'slot']]];

test('la partie se finit, et chaque indice existe en chemin', () => {
  const [s, go] = play(); for (const m of SOLVE) { for (const l of langs) assert.ok(texts[l].hints[r.lead(s)].length >= 2, r.lead(s)); assert.ok(go(...m), m.join()); } assert.equal(s.stage, r.LAST); assert.deepEqual(s.bag, ['coin', 'photo', 'handle']);
});
test('aucun ordre de fouille ne bloque la partie', () => { // des gestes au hasard, puis la solution : elle doit toujours aboutir
  const things = ['box', 'tap', 'drawer', 'phone', 'slot', 'door', 'frame'], pick = l => l[Math.floor(Math.random() * l.length)];
  for (let g = 0; g < 400; g++) {
    const [s, go] = play(); for (let i = 0; i < 120 && s.stage < r.LAST; i++) go(...pick([['flip', pick(['lamp', 'fan', 'curtain', 'tv', 'closet'])], ['take', pick(['coat', 'bin', 'hook', 'frame', 'vault'])], ['read', pick(r.DOCS)], ['channel', pick([1, -1])], ['wheel', pick([0, 1, 2])], ['safe', pick([1, 3, 4, 7])], ['dial', pick([0, 1, 4, 6, 7])], ['hang', 0], ['water'], ['see'], ['use', [pick(r.ITEMS), pick(things)]]]));
    if (!s.closet) go('flip', 'closet'); go('take', 'coat'); go('take', 'hook'); r.CASE.forEach((v, i) => { while (!s.caseOpen && s.wheels[i] !== v) go('wheel', i); }); while (s.safe.length) go('safe', 0); r.SAFE.forEach(d => go('safe', d)); go('take', 'vault'); go('use', ['cord', 'phone']); go('hang', 0); r.LEAVE.forEach(d => go('dial', d)); go('use', ['fob', 'slot']); assert.equal(s.stage, r.LAST);
  }
});
test('rien ne s\'obtient avant l\'heure', () => {
  const [s, go] = play(); for (const m of [['take', 'coat'], ['take', 'frame'], ['take', 'vault'], ['read', 'notebook'], ['read', 'folder'], ['use', ['fob', 'slot']], ['channel', 1], ['see']]) assert.equal(go(...m), undefined, m.join()); assert.equal(go('dial', 7), 'dead'); assert.equal(go('water'), 'noHandle');
  go('take', 'hook'); assert.equal(go('use', ['fob', 'slot']), 'slotShut'); assert.equal(go('use', ['fob', 'door']), 'nope'); assert.equal(go('take', 'hook'), 'empty.hook'); assert.deepEqual(s.bag, ['fob']);
});
test('l\'encre ne se lit qu\'au néon', () => { const [s, go] = play(); s.shook = 1; assert.ok(!r.readable(s)); go('flip', 'curtain'); assert.ok(!r.readable(s)); go('flip', 'lamp'); assert.ok(r.readable(s)); go('flip', 'curtain'); assert.ok(!r.readable(s)); });
test('un état abîmé ou un geste impossible est refusé', () => { const f = r.fresh(); for (const bad of [null, {}, { ...f, ch: 14 }, { ...f, bag: ['<b>'] }, { ...f, bag: ['coin', 'coin'] }, { ...f, wheels: [1, 2] }, { ...f, docs: ['x'] }, { ...f, lamp: 2 }]) assert.ok(!r.valid(bad)); for (const m of [['flip', 'x'], ['flip', 'caseOpen'], ['use', 'coin'], ['use', ['coin', 'box']], ['dial', 12], ['take', '__proto__'], ['wheel', 3], ['channel', 5]]) assert.equal(r.move(r.fresh(), ...m), undefined, m.join()); });
test('les chaînes font le tour, dans les deux sens', () => { const [s, go] = play(); go('flip', 'tv'); s.ch = 13; go('channel', 1); assert.equal(s.ch, 2); go('channel', -1); assert.equal(s.ch, 13); });

for (const l of langs) {
  const { docs, hints, items, lines } = texts[l];
  test(`les documents mènent aux trois codes [${l}]`, () => {
    const names = Object.keys(r.PHOTO.ages), at = r.ORDER.map(n => docs.tag.toLowerCase().indexOf(n)); assert.equal(names.length, 3); assert.ok(at.every(i => i > 0) && at[0] < at[1] && at[1] < at[2]); assert.ok(numbers(docs.paper).includes(r.PAPER)); assert.ok(r.CASE.every(v => v > 0 && v < 10));
    const listed = numbers(docs.channels.replace(/<\/?h3>/g, '')); assert.ok(!listed.includes(r.EYE)); for (let c = r.CHANNELS[0]; c <= r.CHANNELS[1]; c++) if (c !== r.EYE) assert.ok(listed.includes(c), `canal ${c}`);
    const rooms = numbers(docs.plan.replace(/h3/g, '')); assert.ok(!rooms.includes(r.ROOM) && docs.plan.indexOf('5') < docs.plan.indexOf('●') && docs.plan.indexOf('●') < docs.plan.indexOf('7')); assert.ok(docs.folder.includes(`<b>${r.OUT}</b>`));
    assert.equal(new Set(r.SAFE).size, 4); assert.ok(!r.SAFE.some(d => d === 6 || d === 9), 'un 6 et un 9 se confondent sur une pale'); assert.equal(r.NIGHTS, r.MARKS + 1);
  });
  test(`les derniers indices donnent la solution [${l}]`, () => { assert.deepEqual(numbers(hints.case.at(-1)).slice(-3), r.CASE); assert.deepEqual(numbers(hints.safe.at(-1)), r.SAFE); assert.deepEqual(numbers(hints.dial.at(-1)).slice(-4), r.LEAVE); assert.ok(numbers(hints.safe[2]).includes(r.EYE)); });
  test(`chaque objet, document et événement a son texte [${l}]`, () => {
    for (const i of r.ITEMS) assert.ok(items[i].name && items[i].text); for (const d of r.DOCS) assert.ok(docs[d]);
    const [, go] = play(); for (const m of SOLVE) { const ev = go(...m); if (/^(take|empty|water)\.|^(caseOpen|safeOpen|cord|shake|drawer|out|leave)$/.test(ev)) assert.ok(ev.split('.').reduce((o, k) => o?.[k], lines), ev); }
  });
}
