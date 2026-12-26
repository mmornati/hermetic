// Tain : chaque énigme a-t-elle une solution, une seule, avec ce que disent les deux joueurs ensemble ? Et aucune avec un seul ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as r from '../episodes/03-tain/rules.js';
import { LANGS } from '../engine/lang/index.js';

const langs = Object.keys(LANGS), texts = Object.fromEntries(langs.map(l => [l, JSON.parse(readFileSync(new URL(`../episodes/03-tain/lang/${l}.json`, import.meta.url), 'utf8'))])), A = r.PAST, B = r.AFTER;
const count = f => { let n = 0; for (let i = 0; i < 5; i++) n += r.lit(f, i); return n; }, all = [...Array(32).keys()];
const past = [f => count(f) === 3, f => r.lit(f, 0) !== r.lit(f, 4)], after = [f => !r.lit(f, 0), f => r.lit(f, 2), f => [0, 1, 2, 3].every(i => r.lit(f, i) || r.lit(f, i + 1))];

test('flammes : les cinq règles donnent une seule disposition, une moitié ne suffit pas', () => {
  assert.deepEqual(all.filter(f => [...past, ...after].every(k => k(f))), [r.FLAMES]); assert.ok(all.filter(f => past.every(k => k(f))).length > 5); assert.ok(all.filter(f => after.every(k => k(f))).length > 1);
});
test('flammes : aucune règle n\'est inutile', () => { const rules = [...past, ...after]; for (const k of rules) assert.ok(all.filter(f => rules.every(q => q === k || q(f))).length > 1, String(k)); });
test('horloge : les deux notes, lues dans un miroir, donnent bien l\'heure', () => {
  const [h, m] = r.CLOCK; assert.equal(r.seen(m), 4, 'grande aiguille à la place de vingt minutes'); const small = 12 - (h + m / 12); assert.ok(small > 2 && small < 3, 'petite aiguille entre deux et trois');
  assert.deepEqual([...Array(12).keys()].filter(x => { const s = 12 - (x + m / 12); return s > 2 && s < 3; }), [h]);
});
test('cachettes : une seule répartition protège les trois objets', () => {
  const ok = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) if (new Set([a, b, c]).size === 3 && [a, b, c].every((p, i) => r.safe(i, p))) ok.push([a, b, c]); assert.deepEqual(ok, [[2, 1, 3]]);
});
test('date : la table, la plaque et le sceau ne laissent qu\'une année', () => {
  const sundays = r.LEAPS.filter(y => r.weekday(y) === 0); assert.equal(sundays.length, 2); assert.deepEqual(sundays.filter(y => y <= r.CLOSED), [1900 + r.DATE[3] * 10 + r.DATE[4]]); assert.deepEqual(r.DATE.slice(0, 3), [2, 9, 1]);
});
const play = () => { const s = r.fresh(), go = (role, ...a) => { const e = r.move(s, a[0], a[1], role); assert.ok(r.valid(s), JSON.stringify([a, s])); return e; }; return { s, go }; };
const turns = (n, ...m) => Array(n).fill(m), DATE = r.DATE.flatMap((v, i) => turns((v - r.DATE_START[i] + r.WHEELS[i]) % r.WHEELS[i], i < r.PAST_WHEELS ? A : B, 'wheel', i));
// Une partie entière, dans un ordre possible, avec tout ce qu'on lit et ramasse
const SOLVE = [[A, 'read', 'card'], [B, 'flip', 'sheet'], [B, 'read', 'card'], [B, 'flame', 0], [A, 'flame', 3], [A, 'take', 'crank'], [A, 'use', ['crank', 'clock']], [B, 'take', 'needle'], [B, 'use', ['needle', 'clock']], [A, 'read', 'note'], [B, 'read', 'note'], ...turns(r.CLOCK[0], A, 'wind'), ...turns(r.CLOCK[1], B, 'wind'), [B, 'strike'],
  [A, 'flip', 'vase'], [A, 'take', 'key'], [A, 'use', ['key', 'piano']], [B, 'take', 'key'], [B, 'use', ['key', 'desk']], [B, 'take', 'roller'], [B, 'use', ['roller', 'date']], [A, 'flip', 'desk'], [A, 'read', 'table'], [A, 'read', 'list'], [B, 'read', 'house'],
  ...['letter', 'plate', 'seal'].flatMap((k, i) => [[A, 'take', k], [A, 'use', [k, ['frame', 'piano', 'floor'][i]]], [B, 'take', k]]), ...DATE, [A, 'hand'], [B, 'hand']];
const at = (o, k) => k.split('.').reduce((a, b) => a?.[b], o), W = (T, role) => ({ lines: { ...T.lines, ...T[role].lines, flip: { ...T.lines.flip, ...T[role].lines.flip }, take: { ...T.lines.take, ...T[role].lines.take }, look: { ...T.lines.look, ...T[role].lines.look } }, hints: T[role].hints, docs: T[role].docs });
test('une partie entière : elle se finit, et chaque indice, document et événement a son texte', () => {
  const { s, go } = play(), met = [new Set(), new Set()]; for (const m of SOLVE) {
    for (const role of [A, B]) { const k = r.lead(s, role); met[r.side(role)].add(k); for (const l of langs) assert.ok(texts[l][role].hints[k]?.length >= (k === 'wait' ? 1 : 2), `${k} ${role} ${l}`); }
    const ev = go(...m); assert.ok(ev, m.join()); if (!['read', 'flame', 'wind', 'wheel', 'hand'].includes(ev)) for (const l of langs) assert.ok(Array.isArray(at(W(texts[l], m[0]).lines, ev)), `${ev} ${l}`);
  }
  assert.equal(s.stage, r.LAST); assert.deepEqual(s.bags, [[], ['letter', 'plate', 'seal']]); [A, B].forEach((_, i) => assert.deepEqual([...s.docs[i]].sort(), [...r.DOCS[i]].sort())); assert.ok(met[0].size > 9 && met[1].size > 9, met.map(m => [...m].join()).join(' | '));
});
test('les refus : l\'heure à l\'envers, une cachette pleine, une seule main', () => {
  const { s, go } = play(); for (const m of [[A, 'wind'], [B, 'wind'], [A, 'take', 'key'], [A, 'take', 'letter'], [B, 'take', 'letter'], [B, 'take', 'roller'], [A, 'take', 'needle'], [A, 'read', 'list'], [A, 'read', 'table'], [B, 'read', 'card'], [A, 'read', 'house'], [B, 'wheel', 3], [B, 'wheel', 0], [A, 'wheel', 4], [B, 'back', 1], [A, 'back', 1]]) assert.equal(go(...m), undefined, m.join());
  assert.equal(go(A, 'strike'), 'mute'); assert.equal(go(A, 'hand'), 'cold'); go(A, 'take', 'crank'); assert.equal(go(A, 'use', ['crank', 'piano']), 'nope'); go(A, 'use', ['crank', 'clock']); assert.equal(go(B, 'strike'), 'mute'); go(B, 'take', 'needle'); go(B, 'use', ['needle', 'clock']); assert.equal(go(A, 'strike'), 'strikeBad');
  for (let i = 0; i < 2; i++) go(A, 'wind'); for (let i = 0; i < 4; i++) go(B, 'wind'); assert.equal(go(B, 'strike'), 'strikeMirror'); for (let i = 0; i < 7; i++) go(A, 'wind'); for (let i = 0; i < 4; i++) go(B, 'wind'); assert.equal(go(B, 'strike'), 'struck');
  go(A, 'take', 'letter'); go(A, 'take', 'plate'); assert.equal(go(A, 'use', ['letter', 'piano']), 'hide'); assert.equal(go(A, 'use', ['plate', 'piano']), 'hideFull'); assert.equal(go(B, 'take', 'letter'), undefined, 'les souris l\'ont mangée'); assert.equal(go(A, 'back', 1), 'back'); assert.ok(s.bags[0].includes('letter')); assert.equal(go(A, 'use', ['letter', 'frame']), 'hide'); assert.equal(go(B, 'take', 'letter'), 'take.letter'); assert.equal(go(A, 'back', 2), undefined, 'déjà trouvée en 1983');
  assert.equal(go(A, 'use', ['plate', 'chimney']), 'hide'); assert.equal(go(B, 'take', 'plate'), undefined); s.clear = 1; s.rolled = 1; for (const m of DATE) assert.equal(go(...m), 'wheel'); assert.equal(go(A, 'hand'), 'hand'); assert.equal(go(A, 'hand'), 'hand'); assert.equal(s.stage, 0, 'une seule main ne suffit pas'); assert.equal(go(A, 'off'), 'off'); assert.equal(go(B, 'hand'), 'hand'); assert.equal(go(A, 'hand'), 'through'); assert.equal(s.stage, r.LAST);
});
test('la clé survit au piano et au tableau, comme le disent les indices', () => assert.deepEqual([0, 1, 2, 3].map(p => r.safe(3, p)), [false, true, true, false]));
test('aucun ordre de fouille ne bloque la partie', () => { // des gestes au hasard, puis la solution
  const n = k => Math.floor(Math.random() * k), pick = l => l[n(l.length)], things = [...r.ITEMS, 'crank', 'needle', 'roller'];
  for (let g = 0; g < 400; g++) {
    const { s, go } = play(); for (let i = 0; i < 260 && !s.stage; i++) go(pick([A, B]), ...pick([['flame', n(5)], ['wind'], ['strike'], ['wheel', n(5)], ['hand'], ['off'], ['back', n(4)], ['flip', pick(['vase', 'desk', 'sheet'])], ['take', pick(things)], ['use', [pick(things), pick([...r.PLACES, 'clock', 'desk', 'date'])]], ['read', pick(r.DOCS.flat())]]));
    if (s.stage) continue; for (let i = 0; i < 5 && !s.clear; i++) if (r.lit(s.flames, i) !== r.lit(r.FLAMES, i)) go(A, 'flame', i); assert.ok(s.clear);
    go(A, 'take', 'crank'); go(A, 'use', ['crank', 'clock']); go(B, 'take', 'needle'); go(B, 'use', ['needle', 'clock']); if (!s.struck) { [A, B].forEach((w, i) => { while (s.clock[i] !== r.CLOCK[i]) go(w, 'wind'); }); go(A, 'strike'); } assert.ok(s.struck);
    go(A, 'flip', 'vase'); for (const k of r.ITEMS) go(A, 'take', k); for (let p = 0; p < 4; p++) go(A, 'back', p); for (const [k, p] of [['key', 'piano'], ['letter', 'frame'], ['plate', 'piano'], ['seal', 'floor']]) { go(A, 'use', [k, p]); go(B, 'take', k); assert.ok(s.took[1].includes(k), k); }
    go(B, 'use', ['key', 'desk']); go(B, 'take', 'roller'); go(B, 'use', ['roller', 'date']); r.DATE.forEach((v, i) => { while (s.date[i] !== v) assert.ok(go(i < r.PAST_WHEELS ? A : B, 'wheel', i)); }); go(A, 'hand'); go(B, 'hand'); assert.equal(s.stage, r.LAST);
  }
});
test('un état abîmé, ou d\'avant la fouille, est refusé', () => {
  const f = r.fresh(); for (const bad of [null, {}, { stage: 2, flames: 31, clock: [0, 0], hidden: [null, null, null], date: [3, 1, 11, 2, 3], hands: 0, hints: 0 }, { ...f, stage: 9 }, { ...f, clock: [12, 0] }, { ...f, hidden: ['<b>', null, null, null] }, { ...f, date: [3, 1, 12, 2, 3] }, { ...f, bags: [['x'], []] }, { ...f, docs: [[]] }, { ...f, vase: 2 }]) assert.ok(!r.valid(bad));
  const { go } = play(); for (const v of [9, '0', null, [0]]) assert.equal(go(A, 'flame', v), undefined); for (const m of [['take', '__proto__'], ['use', 'key'], ['read', 'x'], ['flip', 'x'], ['back', 9]]) assert.equal(go(A, ...m), undefined);
});
for (const l of langs) {
  const T = texts[l];
  test(`textes : objets, titres des feuilles et réponses de la pièce pour chaque rôle [${l}]`, () => {
    for (const [i, role] of [A, B].entries()) { for (const k of r.ITEMS) assert.ok(T.items[k].name && (T[role].items[k]?.text || T.items[k].text), k); for (const d of r.DOCS[i]) assert.ok(T[role].docs[d] && T.room.papers[d], d); for (const k of ['empty', ...r.PLACES, 'candles', 'ticking', 'clock', 'case', 'wheelOther', 'jammed', 'veil', 'cold', 'shelf', 'table', 'door', 'window', 'chair', ...i ? ['drawer'] : ['vase']]) assert.ok(Array.isArray(W(T, role).lines.look[k]), `${k} ${role}`); }
    for (const k of ['crank', 'needle', 'roller']) assert.ok(T.items[k].name && T.items[k].text); for (const p of r.PLACES) assert.ok(Array.isArray(T.lines.lost?.[p] || T[B].lines.lost?.[p]), p); for (const k of ['nope', 'hideFull', 'back', 'mute', 'strikeBad', 'strikeMirror', 'handMine', 'handTheirs']) assert.ok(Array.isArray(T.lines[k]), k); assert.ok(Array.isArray(T[B].lines.kept));
  });
  test(`table des années : juste dans les textes [${l}]`, () => { const rows = [...T[A].docs.table.matchAll(/<td>(\d{4})<\/td><td>([^<]+)</g)]; assert.deepEqual(rows.map(m => +m[1]), r.LEAPS); const name = new Intl.DateTimeFormat(l, { weekday: 'long', timeZone: 'UTC' }); for (const [, y, d] of rows) assert.equal(d.toLowerCase(), name.format(new Date(Date.UTC(+y, 1, 29))).toLowerCase(), y); });
  test(`mois : douze, dans l'ordre [${l}]`, () => { const name = new Intl.DateTimeFormat(l, { month: 'long', timeZone: 'UTC' }); assert.deepEqual(T.room.months, [...Array(12).keys()].map(m => name.format(new Date(Date.UTC(2020, m, 1))))); });
  test(`aucun joueur ne reçoit la moitié de l'autre dans ses documents [${l}]`, () => { assert.doesNotMatch(Object.values(T[B].docs).join(), /1948|1976/); assert.doesNotMatch(Object.values(T[A].docs).join().replace(/<table>.*?<\/table>/g, ''), /1948|1960|29/); });
}
