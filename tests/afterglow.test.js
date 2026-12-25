// Afterglow : chaque énigme a-t-elle une solution, une seule, et les textes disent-ils la vérité ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as r from '../episodes/02-afterglow/rules.js';
import { LANGS } from '../engine/lang/index.js';

const langs = Object.keys(LANGS), texts = Object.fromEntries(langs.map(l => [l, JSON.parse(readFileSync(new URL(`../episodes/02-afterglow/lang/${l}.json`, import.meta.url), 'utf8'))]));
const play = () => { const s = r.fresh(); return [s, (...a) => { const e = r.move(s, ...a); assert.ok(r.valid(s), JSON.stringify([a, s])); return e; }]; };
const PIPE = r.PIPES.flatMap((want, i) => { const l = []; for (let m = r.PIPES_START[i]; m !== want; m = r.turned(m)) l.push(['pipe', i]); return l; }), CLOSE = [1, 2, 4, 5];
const SOLVE = [['read', 'card'], ...r.AIR.map(k => ['air', k]), ['take', 'shears'], ['read', 'sheet'], ['use', ['shears', 'stake']], ['take', 'tube'], ['use', ['tube', 'gap']], ...PIPE, ['read', 'notebook'], ...r.BLOOMS.flatMap((n, i) => Array(n).fill(['dose', i])), ['feed'], ['take', 'fruit'], ['use', ['fruit', 'pod']], ['take', 'key'], ['use', ['key', 'drawer']], ['take', 'crank'], ['use', ['crank', 'panel']], ['read', 'letter'], ...CLOSE.map(i => ['shutter', i]), ...r.DOOR.map(k => ['leaf', k])];
const turns = m => { const all = new Set(); for (let i = 0; i < 4; i++) { all.add(m); m = r.turned(m); } return [...all]; };
const SIGN = { fr: ['triangle', 'rond', 'carré', 'losange'], en: ['triangle', 'circle', 'square', 'diamond'] };

test('tuyaux : une seule disposition sans fuite, et pas celle de départ', () => {
  const found = [], p = []; (function go(i) { if (i === 9) { if (r.watered(p)) found.push([...p]); return; } for (const m of turns(r.PIPES_START[i])) { p[i] = m; go(i + 1); } })(0);
  assert.deepEqual(found, [r.PIPES]); assert.ok(!r.watered(r.PIPES_START)); assert.ok(!r.flow(r.PIPES).out.has(r.DRY));
});
test('doses : une espèce par bac, des nombres tous différents', () => { assert.deepEqual([...r.BEDS].sort(), [0, 1, 2, 3]); assert.equal(new Set(r.BLOOMS).size, 4); assert.ok(r.BLOOMS.every(n => n > 0 && n <= r.DOSE_MAX)); });
test('volets : une seule façon de les fermer tous', () => {
  const found = []; for (let p = 0; p < 512; p++) { let s = r.SHUT_START; for (let i = 0; i < 9; i++) if (p >> i & 1) s ^= r.toggled(i); if (s === r.SHUT) found.push([...Array(9).keys()].filter(i => p >> i & 1)); }
  assert.deepEqual(found, [CLOSE]);
});
test('la partie se finit, et chaque indice existe en chemin', () => {
  const [s, go] = play(), met = new Set(); for (const m of SOLVE) { met.add(r.lead(s)); for (const l of langs) assert.ok(texts[l].hints[r.lead(s)]?.length >= 2, r.lead(s)); assert.ok(go(...m), m.join()); }
  assert.equal(s.stage, r.LAST); assert.deepEqual(s.bag, []); assert.deepEqual([...s.docs].sort(), [...r.DOCS].sort()); assert.deepEqual([...met].sort(), Object.keys(texts.fr.hints).sort());
});
test('aucun ordre de fouille ne bloque la partie', () => { // des gestes au hasard, puis la solution : elle doit toujours aboutir
  const pick = l => l[Math.floor(Math.random() * l.length)], n = k => Math.floor(Math.random() * k);
  for (let g = 0; g < 400; g++) {
    const [s, go] = play(); for (let i = 0; i < 200 && !s.stage; i++) go(...pick([['pipe', n(9)], ['dose', n(4)], ['feed'], ['air', n(4)], ['shutter', n(9)], ['leaf', n(4)], ['take', pick(r.ITEMS)], ['read', pick(r.DOCS)], ['use', [pick(r.ITEMS), pick(['stake', 'gap', 'pod', 'drawer', 'panel'])]]]));
    if (s.stage) continue; while (s.keys.length) go('air', 1); r.AIR.forEach(k => go('air', k)); go('take', 'shears'); go('use', ['shears', 'stake']); go('take', 'tube'); go('use', ['tube', 'gap']); r.PIPES.forEach((w, i) => { while (!s.water && s.pipes[i] !== w) assert.ok(go('pipe', i)); }); assert.ok(s.water);
    r.BLOOMS.forEach((w, i) => { while (!s.fed && s.doses[i] !== w) go('dose', i); }); go('feed'); go('take', 'fruit'); go('use', ['fruit', 'pod']); go('take', 'key'); go('use', ['key', 'drawer']); go('take', 'crank'); go('use', ['crank', 'panel']);
    for (let p = 0; p < 512 && !s.dark; p++) { let v = s.shut; const l = [...Array(9).keys()].filter(i => p >> i & 1); for (const i of l) v ^= r.toggled(i); if (v === r.SHUT) l.forEach(i => go('shutter', i)); } assert.ok(s.dark, 'les volets se ferment toujours'); while (s.door.length) go('leaf', 0); r.DOOR.forEach(k => go('leaf', k)); assert.equal(s.stage, r.LAST);
  }
});
test('rien ne s\'obtient avant l\'heure', () => {
  const [s, go] = play(); for (const m of [...r.ITEMS.map(i => ['take', i]), ['read', 'letter'], ['shutter', 1], ['leaf', 0], ['pipe', r.GAP], ['use', ['key', 'drawer']]]) assert.equal(go(...m), undefined, m.join()); r.PIPES.forEach((w, i) => { while (i !== r.GAP && s.pipes[i] !== w) go('pipe', i); }); assert.equal(s.water, 0);
  assert.equal(go('feed'), 'feedBad'); assert.equal([...r.AIR].reverse().map(k => go('air', k)).at(-1), 'airBack'); assert.equal([0, 0, 0, 0, 0].map(k => go('air', k)).at(-1), 'airBad'); r.AIR.forEach(k => go('air', k)); go('take', 'shears'); assert.equal(go('use', ['shears', 'pod']), 'nope'); assert.deepEqual(s.bag, ['shears']);
});
test('la porte ne se devine pas à la lecture d\'une liste', () => { assert.deepEqual([...r.DOOR].sort(), [0, 1, 2, 3]); assert.notDeepEqual(r.DOOR, [0, 1, 2, 3]); const s = { ...r.fresh(), dark: 1 }; [0, 1, 2].forEach(k => r.move(s, 'leaf', k)); assert.equal(r.move(s, 'leaf', 3), 'leafBad'); assert.deepEqual(s.door, []); });
test('un état abîmé, ou d\'avant la fouille, est refusé', () => { const f = r.fresh(); for (const bad of [null, {}, { stage: 2, pipes: f.pipes, doses: f.doses, keys: [], shut: f.shut, hints: 0 }, { ...f, stage: 9 }, { ...f, pipes: [1] }, { ...f, keys: ['<b>'] }, { ...f, door: [9] }, { ...f, bag: ['x'] }, { ...f, bag: ['key', 'key'] }, { ...f, docs: ['x'] }, { ...f, fed: 2 }]) assert.ok(!r.valid(bad)); for (const m of [['pipe', 99], ['pipe', '0'], ['take', '__proto__'], ['use', 'key'], ['read', 'x'], ['air', 4]]) assert.equal(r.move(r.fresh(), ...m), undefined, m.join()); });
const LEAF = { fr: ['fougère', 'cœur', 'ronde', 'étoile'], en: ['fern', 'heart', 'round', 'star'] };
for (const l of langs) {
  const { docs, hints, items, lines } = texts[l], end = s => s.toLowerCase().replace('.', '').split(': ').at(-1).split(', ');
  test(`les derniers indices donnent la solution [${l}]`, () => { assert.ok(hints.dose.at(-1).includes(r.BLOOMS.join(', '))); assert.deepEqual(end(hints.air.at(-1)), r.AIR.map(k => SIGN[l][k])); assert.deepEqual(end(hints.door.at(-1)), r.DOOR.map(k => LEAF[l][k])); });
  test(`tuyaux : le détail des indices est juste [${l}]`, () => {
    const W = l === 'fr' ? { haut: 1, droite: 2, bas: 4, gauche: 8 } : { up: 1, right: 2, down: 4, left: 8 }, parts = hints.water.slice(2).join(' ').split(/[.:]/).filter(s => /puis|then/.test(s)).flatMap(s => s.split(/puis|then/));
    assert.deepEqual(parts.map(s => s.split(/[\s,]+/).reduce((m, w) => m | (W[w] || 0), 0)), r.PIPES);
  });
  test(`chaque objet, document et événement a son texte [${l}]`, () => {
    for (const i of r.ITEMS) assert.ok(items[i].name && items[i].text && lines.take[i]); for (const d of r.DOCS) assert.ok(docs[d]);
    const [, go] = play(); for (const m of SOLVE) { const ev = go(...m); if (!/^(re)?read$|^pipe$|^dose$|^key$|^leaf$/.test(ev)) assert.ok(Array.isArray(ev.split('.').reduce((a, k) => a?.[k], lines)), ev); }
  });
}
