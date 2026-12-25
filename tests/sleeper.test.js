// Sleeper : seul ou à deux, chaque énigme a-t-elle une solution, une seule, et les textes disent-ils la vérité ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as r from '../episodes/05-sleeper/rules.js';
import { LANGS } from '../engine/lang/index.js';

const langs = Object.keys(LANGS), json = p => JSON.parse(readFileSync(new URL(`../episodes/05-sleeper/${p}.json`, import.meta.url), 'utf8')), A = 'station', B = r.DRIVER, copy = o => JSON.parse(JSON.stringify(o));
const COLOR = { fr: ['rouge', 'vert', 'jaune'], en: ['red', 'green', 'yellow'] }, numbers = s => (s.match(/\d+/g) || []).map(Number), lit = set => [...Array(r.BERTHS).keys()].filter(i => r.lamp(set.lamps, i)).map(i => i + 1);
const T = Object.fromEntries(langs.map(l => { const solo = json('lang/' + l), duo = json('duo/lang/' + l); return [l, { solo, station: duo.station, surface: duo.surface, duo }]; }));

test('voie : rien ne se chevauche, et chaque signal vient dans l\'ordre après le tunnel', () => {
  const spans = [[...r.TUNNEL], ...r.STOPS.map(s => [s - r.STOP_LEN / 2, s + r.STOP_LEN / 2]), ...r.BRIDGES.map(b => [b - r.BRIDGE_LEN / 2, b + r.BRIDGE_LEN / 2])].sort((a, b) => a[0] - b[0]); for (let i = 1; i < spans.length; i++) assert.ok(spans[i][0] - spans[i - 1][1] > 8, String(spans[i])); assert.ok(spans.at(-1)[1] < r.LOOP - 26);
  for (const p of [...r.SIGNALS, ...r.STOPS.map((_, i) => r.boardAt(i))]) assert.ok(spans.every(([a, b]) => p < a - 4 || p > b + 4), `${p} dans un tunnel, un pont ou une gare`); assert.ok(r.SIGNALS[0] > r.TUNNEL[1]); assert.deepEqual([...r.SIGNALS].sort((a, b) => a - b), r.SIGNALS);
});
test('ponts : comptés d\'une gare à la suivante', () => { assert.deepEqual(r.counts, [2, 3, 1]); assert.equal(r.counts.reduce((a, b) => a + b), r.BRIDGES.length); });
for (const mode of ['solo', 'duo']) {
  const R = r.rules(mode), { set } = R;
  test(`${mode} : une seule ligne, une seule gare, et les lampes ne partent pas justes`, () => {
    assert.equal(set.table.filter(l => l.join() === r.counts.join()).length, 1); assert.equal(new Set(set.table.map(String)).size, r.LINES); assert.equal(set.clocks.filter(c => c.join() === set.watch.join()).length, 1); assert.notEqual(set.start, set.lamps); assert.equal(lit(set).length, 4); assert.notEqual(R.line, 0);
    let back = 0; for (let i = 0; i < 8; i++) if (r.lamp(set.lamps, i)) back |= 1 << i; assert.notEqual(back, set.lamps, 'à l\'envers, c\'est faux'); for (let c = 0; c < 4; c++) assert.equal(+r.lamp(set.lamps, 2 * c) + +r.lamp(set.lamps, 2 * c + 1), 1);
  });
  test(`${mode} : le frein ne marche que juste après le bon panneau`, () => { const s = { ...R.fresh(), stage: 3 }, ok = []; for (let p = 0; p < r.LOOP; p++) { const c = copy(s); if (['stop', 'brake'].includes(R.move(c, 'brake', p, A))) ok.push(p); } assert.equal(ok.length, r.ZONE + 1); assert.equal(ok[0], r.boardAt(R.stop)); assert.ok(ok.at(-1) < r.STOPS[R.stop] - r.STOP_LEN / 2); });
}
test('solo : une partie entière, avec les refus', () => {
  const R = r.rules('solo'), s = R.fresh(), go = (...a) => { const e = R.move(s, ...a, 'solo'); assert.ok(R.valid(s)); return e; };
  R.set.signals.forEach((c, i) => { for (let k = 0; k <= c; k++) go('signal', i); }); assert.equal(s.stage, 1); assert.equal(go('lever', 0), undefined); assert.equal(go('route'), 'wrongLine'); for (let i = 0; i < R.line; i++) go('line'); assert.equal(go('route'), 'route');
  for (let i = 0; i < 8; i++) if (r.lamp(s.lamps, i) !== r.lamp(R.set.lamps, i)) go('lamp', i); assert.equal(s.stage, 3); assert.equal(go('brake', 100), 'early'); assert.equal(go('brake', r.boardAt(0) + 5), 'wrongStop'); assert.equal(go('brake', r.boardAt(R.stop) + 5), 'stop'); assert.equal(s.stage, r.LAST);
});
test('à deux : chacun ne fait que ce qui est chez lui, et il faut deux freins', () => {
  const R = r.rules('duo'), s = R.fresh(), go = (role, n, v) => { const e = R.move(s, n, v, role); assert.ok(R.valid(s)); return e; };
  assert.equal(go(B, 'signal', 0), undefined); R.set.signals.forEach((c, i) => { for (let k = 0; k <= c; k++) go(A, 'signal', i); }); assert.equal(s.stage, 1); assert.equal(go(A, 'lever', 0), undefined); assert.equal(go(A, 'route'), undefined); assert.equal(go(B, 'line'), undefined); assert.equal(go(B, 'route'), 'wrongLine');
  R.set.levers[R.line].forEach((n, i) => { while (s.levers[i] !== n) go(B, 'lever', i); }); assert.equal(go(B, 'route'), 'route'); assert.equal(go(A, 'lamp', 0), undefined); for (let i = 0; i < 8; i++) if (r.lamp(s.lamps, i) !== r.lamp(R.set.lamps, i)) go(B, 'lamp', i); assert.equal(s.stage, 3);
  const p = r.boardAt(R.stop) + 9; assert.equal(go(A, 'brake', p), 'brake'); assert.equal(go(A, 'brake', p), 'brake'); assert.equal(s.stage, 3); assert.equal(go(A, 'off'), 'off'); assert.equal(go(A, 'off'), undefined); assert.equal(go(B, 'brake', p), 'brake'); assert.equal(go(A, 'brake', p), 'stop');
});
test('un état abîmé ou un geste impossible est refusé', () => { const R = r.rules('duo'); for (const bad of [null, {}, { ...R.fresh(), stage: 9 }, { ...R.fresh(), signals: [3, 0, 0, 0] }, { ...R.fresh(), lamps: 256 }, { ...R.fresh(), hands: '<b>' }]) assert.ok(!R.valid(bad)); for (const v of [-1, 9, '0', null, 1.5]) { assert.equal(R.move(R.fresh(), 'signal', v, A), undefined); assert.equal(R.move({ ...R.fresh(), stage: 3 }, 'brake', v === 9 ? 1e9 : v, A), undefined); } assert.ok(new Set(R.set.levers.map(String)).size === r.LINES); });

const rows = d => [...d.matchAll(/<tr>((?:<td>[^<]*<\/td>)+)<\/tr>/g)].map(m => [...m[1].matchAll(/<td>([^<]*)/g)].map(x => x[1]));
for (const l of langs) {
  const { solo, station, surface, duo } = T[l], clock = ([h, m]) => l === 'fr' ? `${h} h ${m}` : `${h}:${m}`;
  test(`tableaux : les mêmes que dans les règles [${l}]`, () => {
    const s = r.SETS.solo, d = r.SETS.duo, want = t => t.map((x, i) => [i + 1, ...x].map(String)); assert.deepEqual(rows(solo.docs[1]), want(s.table)); assert.deepEqual(rows(station.docs[1]), want(d.table)); assert.deepEqual(rows(surface.docs[1]), want(d.levers.map(x => x.map(n => 'ABC'[n]))));
    const heads = [...solo.docs[1].matchAll(/<th>([^<]*→[^<]*)</g)].map(m => m[1]); assert.deepEqual(heads, solo.room.stops.map((n, i) => `${n} → ${solo.room.stops[(i + 1) % 3]}`));
  });
  test(`indices : les derniers donnent la solution [${l}]`, () => {
    for (const [mode, who] of [['solo', solo], ['duo', station], ['duo', surface]]) {
      const R = r.rules(mode), { set } = R, { hints } = who; assert.ok(hints.length === 4 && hints.every(h => h.length === 4)); const found = [...hints[0][3].toLowerCase().matchAll(new RegExp(COLOR[l].join('|'), 'g'))].map(m => COLOR[l].indexOf(m[0])); assert.deepEqual(found, set.signals);
      if (who === surface) { assert.deepEqual(hints[1][3].match(/\b[ABC]\b/g).map(c => 'ABC'.indexOf(c)), set.levers[R.line]); assert.ok(numbers(hints[1][2]).includes(R.line + 1)); } else assert.ok(numbers(hints[1][3]).includes(R.line + 1));
      assert.deepEqual(numbers(hints[2][3]), lit(set)); const name = solo.room.stops[R.stop]; assert.ok(hints[3][2].includes(name) && hints[3][3].includes(name)); if (who !== surface) assert.ok(hints[3][1].includes(clock(set.watch)));
    }
    assert.ok(solo.room.watch.includes(clock(r.SETS.solo.watch)) && duo.room.watch.includes(clock(r.SETS.duo.watch)));
  });
  test(`les documents ne donnent pas la réponse, ni ce que seul l'autre joueur sait [${l}]`, () => { const all = [...solo.docs, ...station.docs, ...surface.docs].join(' '); for (const s of [r.SETS.solo, r.SETS.duo]) assert.ok(!all.includes(clock(s.watch))); assert.equal(rows(station.docs.join('')).some(x => /[ABC]/.test(x.join(''))), false); assert.doesNotMatch(surface.docs[1], /→/); });
}
