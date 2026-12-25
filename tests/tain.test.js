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
const play = () => { const s = r.fresh(), go = (role, ...a) => { const e = r.move(s, a[0], a[1], role); assert.ok(r.valid(s)); return e; }; return { s, go }; };
test('une partie entière, avec les refus', () => {
  const { s, go } = play(); assert.equal(go(A, 'wind'), undefined); assert.equal(go(B, 'flame', 0), 'flame'); assert.equal(go(A, 'flame', 3), 'clear');
  assert.equal(go(A, 'strike'), 'strikeBad'); for (let i = 0; i < 2; i++) go(A, 'wind'); for (let i = 0; i < 4; i++) go(B, 'wind'); assert.equal(go(B, 'strike'), 'strikeMirror'); for (let i = 0; i < 7; i++) go(A, 'wind'); for (let i = 0; i < 4; i++) go(B, 'wind'); assert.equal(go(B, 'strike'), 'struck');
  assert.equal(go(B, 'hide', [0, 2]), undefined, 'on ne cache rien depuis 1983'); assert.equal(go(A, 'hide', [0, 1]), 'hideBad'); assert.equal(go(A, 'hide', [1, 1]), 'hideFull'); assert.equal(go(A, 'hide', [0, 2]), 'hideGood'); assert.equal(go(A, 'hide', [1, 1]), 'hideGood'); assert.equal(go(A, 'hide', [2, 3]), 'kept');
  assert.equal(go(A, 'hand'), 'cold'); assert.equal(go(A, 'wheel', 4), undefined); assert.equal(go(B, 'wheel', 0), undefined);
  for (const [role, i] of [[A, 0], [A, 1], [A, 2], [B, 3], [B, 4]]) while (s.date[i] !== r.DATE[i]) go(role, 'wheel', i);
  assert.equal(go(A, 'hand'), 'hand'); assert.equal(go(A, 'hand'), 'hand'); assert.equal(s.stage, 3, 'une seule main ne suffit pas'); assert.equal(go(A, 'off'), 'off'); assert.equal(go(B, 'hand'), 'hand'); assert.equal(go(A, 'hand'), 'through'); assert.equal(s.stage, r.LAST);
});
test('un état abîmé ou un geste impossible est refusé', () => { for (const bad of [null, {}, { ...r.fresh(), stage: 9 }, { ...r.fresh(), clock: [12, 0] }, { ...r.fresh(), hidden: ['<b>', null, null] }, { ...r.fresh(), date: [3, 1, 12, 2, 3] }]) assert.ok(!r.valid(bad)); const { go } = play(); for (const v of [9, '0', null, [0]]) assert.equal(go(A, 'flame', v), undefined); });
for (const l of langs) {
  const T = texts[l];
  test(`textes : chaque rôle a un objectif, un document et des indices par étape [${l}]`, () => { for (const role of [A, B]) for (let i = 0; i < r.LAST; i++) { assert.ok(T[role].goals[i][1] && T[role].docs[i]); assert.equal(T[role].hints[i].length, 4); } });
  test(`table des années : juste dans les textes [${l}]`, () => { const rows = [...T[A].docs[3].matchAll(/<td>(\d{4})<\/td><td>([^<]+)</g)]; assert.deepEqual(rows.map(m => +m[1]), r.LEAPS); const name = new Intl.DateTimeFormat(l, { weekday: 'long', timeZone: 'UTC' }); for (const [, y, d] of rows) assert.equal(d.toLowerCase(), name.format(new Date(Date.UTC(+y, 1, 29))).toLowerCase(), y); });
  test(`mois : douze, dans l'ordre [${l}]`, () => { const name = new Intl.DateTimeFormat(l, { month: 'long', timeZone: 'UTC' }); assert.deepEqual(T.room.months, [...Array(12).keys()].map(m => name.format(new Date(Date.UTC(2020, m, 1))))); });
  test(`aucun joueur ne reçoit la moitié de l'autre dans ses documents [${l}]`, () => { assert.doesNotMatch(T[B].docs.join(), /1948|1976/); assert.doesNotMatch(T[A].docs.join().replace(/<table>.*?<\/table>/g, ''), /1948|1960|29/); });
}
