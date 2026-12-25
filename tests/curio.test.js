// Curio : chaque mécanisme se déduit-il de ce qu'on voit, et peut-on toujours finir ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as r from '../episodes/07-curio/rules.js';
import { LANGS } from '../engine/lang/index.js';

const langs = Object.keys(LANGS), texts = Object.fromEntries(langs.map(l => [l, JSON.parse(readFileSync(new URL(`../episodes/07-curio/lang/${l}.json`, import.meta.url), 'utf8'))])), numbers = s => (s.match(/\d+/g) || []).map(Number), at = (o, k) => k.split('.').reduce((a, b) => a?.[b], o);
const play = () => { const s = r.fresh(); return [s, (...a) => { const e = r.move(s, ...a); assert.ok(r.valid(s), JSON.stringify([a, s])); return e; }]; };
const out = r.PROFILE.flatMap((v, i) => v ? [i] : []), home = r.HOME.flatMap((v, i) => Array(v).fill(['mini', i]));
const SOLVE = [['flip', 'screen'], ['read', 'frames'], ['drawer', r.MAGNET], ['take', 'magnet'], ['drawer', r.MAGNET], ['drawer', r.TOY], ['take', 'toy'], ['drawer', r.TOY], ...out.map(i => ['drawer', i]), ['take', 'sun'], ['use', ['sun', 'flower']], ['read', 'letter'], ['read', 'ledger'], ['use', ['magnet', 'sq' + r.ODD]], ['take', 'moon'], ['use', ['moon', 'owl']], ['flip', 'chair'], ['read', 'under'], ['take', 'crank'], ['use', ['crank', 'bird']], ['wind'], ...r.SONG.map(n => ['strike', n]), ['take', 'star'], ['use', ['star', 'ship']], ['use', ['toy', 'mini']], ...home];

test('la partie se finit, et chaque indice existe en chemin', () => {
  const [s, go] = play(), met = new Set(); for (const m of SOLVE) { met.add(r.lead(s)); for (const l of langs) assert.ok(texts[l].hints[r.lead(s)]?.length >= 2, r.lead(s)); assert.ok(go(...m), m.join()); } assert.equal(s.stage, r.LAST); assert.deepEqual(s.bag, []); assert.deepEqual([...s.docs].sort(), [...r.DOCS].sort()); assert.ok(met.size > 7);
});
test('aucun ordre de fouille ne bloque la partie', () => { // des gestes au hasard, puis la solution : elle doit toujours aboutir
  const pick = l => l[Math.floor(Math.random() * l.length)], n = k => Math.floor(Math.random() * k);
  for (let g = 0; g < 400; g++) {
    const [s, go] = play(); for (let i = 0; i < 150 && s.stage < r.LAST; i++) go(...pick([['flip', pick(['screen', 'chair'])], ['drawer', n(7)], ['take', pick(r.ITEMS)], ['read', pick(r.DOCS)], ['wind'], ['strike', n(6)], ['mini', n(4)], ['use', [pick(r.ITEMS), pick(['bird', 'mini', 'chair', 'sq3', 'sq' + r.ODD, ...r.SLOTS])]]]));
    if (s.stage) continue; for (const [k, i] of [['magnet', r.MAGNET], ['toy', r.TOY]]) if (!s.took.includes(k)) { if (!s.drawers[i]) go('drawer', i); go('take', k); } r.PROFILE.forEach((v, i) => { if (!s.chest && s.drawers[i] !== v) go('drawer', i); }); assert.ok(s.chest); if (!s.chair) go('flip', 'chair'); go('take', 'crank'); go('use', ['magnet', 'sq' + r.ODD]); r.SONG.forEach(k => go('strike', k)); assert.ok(s.blades);
    for (const m of r.MEDALS) { go('take', m); go('use', [m, r.FITS[m]]); } go('use', ['toy', 'mini']); r.HOME.forEach((v, i) => { while (!s.stage && s.places[i] !== v) go('mini', i); }); assert.equal(s.stage, r.LAST);
  }
});
test('rien ne s\'obtient avant l\'heure', () => {
  const [s, go] = play(); for (const m of [...r.ITEMS.map(i => ['take', i]), ['read', 'under'], ['read', 'frames'], ['read', 'letter'], ['mini', 0], ['use', ['sun', 'flower']]]) assert.equal(go(...m), undefined, m.join()); assert.equal(go('wind'), 'mute');
  go('drawer', r.TOY); go('take', 'toy'); assert.equal(go('use', ['toy', 'mini']), 'nope'); assert.equal(go('use', ['toy', 'flower']), 'nope'); assert.deepEqual(s.bag, ['toy']);
});
test('un médaillon ne tient que dans son creux, et l\'aimant sur une seule case', () => {
  for (const m of r.MEDALS) for (const k of r.SLOTS) { const s = r.fresh(); s.bag = [m]; assert.equal(r.move(s, 'use', [m, k]), r.FITS[m] === k ? 'desk.1' : 'slotNo'); }
  let n = 0; for (let i = 0; i < r.SIDE ** 2; i++) { const s = r.fresh(); s.bag = ['magnet']; if (r.move(s, 'use', ['magnet', 'sq' + i]) === 'table') n++; else assert.deepEqual(s.bag, ['magnet']); } assert.equal(n, 1);
});
test('l\'air se retrouve même après des fausses notes, et ses longueurs sont sans ambiguïté', () => { const [s, go] = play(); for (const k of [3, 5, 0, 3, ...r.SONG]) go('strike', k); assert.equal(s.blades, 1); for (const l of [r.TUBES, r.BLADES]) assert.deepEqual([...l].sort(), [0, 1, 2, 3, 4, 5]); assert.notDeepEqual(r.TUBES, r.BLADES); });
test('les meubles ne partent pas déjà à leur place, et ne se chevauchent pas', () => {
  r.HOME.forEach(v => assert.ok(v > 0)); const R = { screen: .3, table: .42, stand: .26, chair: .27 }; // le paravent est fin : on mesure son milieu
  for (const list of [[0, 0, 0, 0], r.HOME]) for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) { const [a, b] = [i, j].map(k => r.PLACES[r.PIECES[k]][list[k]]); assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > R[r.PIECES[i]] + R[r.PIECES[j]], r.PIECES[i] + r.PIECES[j]); }
});
test('un état abîmé ou un geste impossible est refusé', () => { const f = r.fresh(); for (const bad of [null, {}, { ...f, drawers: [1] }, { ...f, bag: ['<b>'] }, { ...f, bag: ['sun', 'sun'] }, { ...f, notes: [9] }, { ...f, places: [0, 0, 0, 3] }, { ...f, docs: ['x'] }, { ...f, sun: 2 }]) assert.ok(!r.valid(bad)); for (const m of [['flip', 'x'], ['flip', 'chest'], ['use', 'toy'], ['drawer', 7], ['take', '__proto__'], ['strike', 6], ['mini', 4]]) assert.equal(r.move(r.fresh(), ...m), undefined, m.join()); });

for (const l of langs) {
  const T = texts[l], { docs, hints, items, lines, room } = T;
  test(`les derniers indices donnent la solution [${l}]`, () => { assert.deepEqual(numbers(hints.chest.at(-1)), out.map(i => i + 1)); assert.ok(numbers(hints.magnet.at(-1)).includes(r.MAGNET + 1)); const said = hints.song.at(-1).toLowerCase(), where = r.SONG.map(k => said.indexOf(room.woods[k].toLowerCase())); assert.ok(where.every((v, i) => v > 0 && (!i || v > where[i - 1])), said); });
  test(`chaque objet, document et événement a son texte [${l}]`, () => {
    for (const i of r.ITEMS) assert.ok(items[i].name && items[i].text); for (const d of r.DOCS) assert.ok(docs[d]); assert.equal(room.days.length, 7); assert.equal(room.woods.length, 6);
    const [, go] = play(); for (const m of SOLVE) { const ev = go(...m); if (!/^(re)?read$|^pull$|^push$|^strike$|^sing$/.test(ev)) assert.ok(Array.isArray(at(lines, ev)), ev); }
  });
}
