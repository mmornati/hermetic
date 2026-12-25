// Sleeper : seul ou à deux, chaque énigme a-t-elle une solution, une seule, et les textes disent-ils la vérité ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as r from '../episodes/05-sleeper/rules.js';
import { LANGS } from '../engine/lang/index.js';

const langs = Object.keys(LANGS), json = p => JSON.parse(readFileSync(new URL(`../episodes/05-sleeper/${p}.json`, import.meta.url), 'utf8')), A = 'station', B = r.DRIVER, copy = o => JSON.parse(JSON.stringify(o)), plain = v => v && typeof v === 'object' && !Array.isArray(v), merge = (a, b) => { for (const k in b) a[k] = plain(a[k]) && plain(b[k]) ? merge(a[k], b[k]) : copy(b[k]); return a; };
const COLOR = { fr: ['rouge', 'vert', 'jaune'], en: ['red', 'green', 'yellow'] }, numbers = s => (s.match(/\d+/g) || []).map(Number), lit = set => [...Array(r.BERTHS).keys()].filter(i => r.lamp(set.lamps, i)).map(i => i + 1);
const T = Object.fromEntries(langs.map(l => { const solo = json('lang/' + l), duo = json('duo/lang/' + l); return [l, { solo, station: duo.station, surface: duo.surface, duo }]; }));

test('voie : rien ne se chevauche, et chaque signal vient dans l\'ordre après le tunnel', () => {
  const spans = [[...r.TUNNEL], ...r.STOPS.map(s => [s - r.STOP_LEN / 2, s + r.STOP_LEN / 2]), ...r.BRIDGES.map(b => [b - r.BRIDGE_LEN / 2, b + r.BRIDGE_LEN / 2])].sort((a, b) => a[0] - b[0]); for (let i = 1; i < spans.length; i++) assert.ok(spans[i][0] - spans[i - 1][1] > 8, String(spans[i])); assert.ok(spans.at(-1)[1] < r.LOOP - 26);
  for (const p of [...r.SIGNALS, ...r.STOPS.map((_, i) => r.boardAt(i))]) assert.ok(spans.every(([a, b]) => p < a - 4 || p > b + 4), `${p} dans un tunnel, un pont ou une gare`); assert.ok(r.SIGNALS[0] > r.TUNNEL[1]); assert.deepEqual([...r.SIGNALS].sort((a, b) => a - b), r.SIGNALS);
});
test('ponts : comptés d\'une gare à la suivante', () => { assert.deepEqual(r.counts, [2, 3, 1]); assert.equal(r.counts.reduce((a, b) => a + b), r.BRIDGES.length); });
const G = { solo: r.rules('solo'), duo: r.rules('duo') }, play = mode => { const R = G[mode], s = R.fresh(); return [s, (n, v, role = 'solo') => { const e = R.move(s, n, v, role); assert.ok(R.valid(s), JSON.stringify([n, v, s])); return e; }]; };
const repeat = (n, m) => Array(n).fill(m), change = (from, to) => [...Array(r.BERTHS).keys()].filter(i => r.lamp(from, i) !== r.lamp(to, i));
const SOLVE = mode => {
  const duo = mode === 'duo', R = G[mode], { set } = R, C = duo ? B : A, veil = i => ['veil', i, A];
  return [['read', 'signals', A], veil(r.KEEP.bear), ['read', 'drawing', A], ...duo ? [['flip', 'locker', B], ['read', 'log', B]] : [], ...set.signals.flatMap((c, i) => repeat(c + 1, ['signal', i, A])), ['flip', 'hat', C], ['take', 'handle', C], ['use', ['handle', 'selector'], C], ['read', 'lines', A], veil(r.KEEP.knit), ['read', 'scarf', A],
    ...duo ? [['read', 'levers', B], ...set.levers[R.line].flatMap((n, i) => repeat(n, ['lever', i, B]))] : repeat(R.line, ['line', 0, A]), ['route', 0, C], ['read', 'glass', A], ...change(set.start, set.lamps).map(i => ['lamp', i, C]), ['flip', 'cap', A], ['take', 'key', A], veil(r.KEEP.uniform), ['use', ['key', 'trunk'], A], ...duo ? [['read', 'code', A], ...r.CODE.flatMap((n, i) => repeat(n, ['wheel', i, B]))] : [], ['take', 'pliers', C], ['read', 'cards', C], ['read', duo ? 'rule' : 'stop', C], ['use', ['pliers', 'brake'], C], ['take', 'ticket', A], ['use', ['ticket', 'board'], A], ['ask', R.stop, A], ...duo ? [['read', 'stop', A], ['brake', 0, A]] : [], ['brake', 0, C]];
};
for (const mode of ['solo', 'duo']) {
  const R = G[mode], { set } = R, roles = mode === 'duo' ? [A, B] : [A], text = l => mode === 'solo' ? { [A]: T[l].solo } : { [A]: merge(merge(copy(T[l].solo), T[l].duo), T[l].station), [B]: merge(merge(copy(T[l].solo), T[l].duo), T[l].surface) };
  test(`${mode} : une seule ligne, une seule gare, et les lampes ne partent pas justes`, () => {
    assert.equal(set.table.filter(l => l.join() === r.counts.join()).length, 1); assert.equal(new Set(set.table.map(String)).size, r.LINES); assert.equal(set.clocks.filter(c => c.join() === set.watch.join()).length, 1); assert.notEqual(set.start, set.lamps); assert.equal(lit(set).length, 4); assert.notEqual(R.line, 0);
    let back = 0; for (let i = 0; i < 8; i++) if (r.lamp(set.lamps, i)) back |= 1 << i; assert.notEqual(back, set.lamps, 'à l\'envers, c\'est faux'); for (let c = 0; c < 4; c++) assert.equal(+r.lamp(set.lamps, 2 * c) + +r.lamp(set.lamps, 2 * c + 1), 1);
  });
  test(`${mode} : la partie se finit, et chaque indice existe en chemin`, () => {
    const [s, go] = play(mode), met = new Set(); for (const m of SOLVE(mode)) { for (const w of roles) { const k = R.lead(s, w); met.add(k); for (const l of langs) assert.ok(text(l)[w].hints[k]?.length >= 2, `${k} ${w} ${l}`); } assert.ok(go(...m), m.join()); }
    assert.equal(s.stage, r.LAST); assert.deepEqual(s.bags, [[], []]); roles.forEach((w, i) => assert.deepEqual([...s.docs[i]].sort(), [...R.docs[i]].sort())); assert.ok(met.size > 9, [...met].join());
  });
  test(`${mode} : aucun ordre de fouille ne bloque la partie`, () => { // des gestes au hasard, puis la solution
    const n = k => Math.floor(Math.random() * k), pick = l => l[n(l.length)];
    for (let g = 0; g < 400; g++) {
      const [s, go] = play(mode); for (let i = 0; i < 220 && !s.stage; i++) go(...pick([['veil', n(8)], ['flip', pick(['hat', 'cap', 'locker'])], ['signal', n(4)], ['line'], ['lever', n(3)], ['route'], ['lamp', n(8)], ['wheel', n(3)], ['ask', n(3)], ['brake'], ['speed'], ['take', pick(r.ITEMS)], ['use', [pick(r.ITEMS), pick(['selector', 'trunk', 'brake', 'board'])]], ['read', pick(R.docs.flat())]]), pick(roles));
      if (s.stage) continue; const C = mode === 'duo' ? B : A, turn = (cur, want, f) => want.forEach((v, i) => { for (let k = 0; k < 10 && cur()[i] !== v; k++) f(i); });
      if (!s.power) turn(() => s.signals, set.signals, i => go('signal', i, A)); assert.ok(s.power); go('flip', 'hat', C); go('take', 'handle', C); go('use', ['handle', 'selector'], C); if (!s.route) { if (mode === 'duo') turn(() => s.levers, set.levers[R.line], i => go('lever', i, B)); else while (s.line !== R.line) go('line', 0, A); go('route', 0, C); } assert.ok(s.route);
      if (!s.berth) change(s.lamps, set.lamps).forEach(i => go('lamp', i, C)); go('flip', 'cap', A); go('take', 'key', A); go('use', ['key', 'trunk'], A); if (mode === 'duo' && !s.box) turn(() => s.box ? r.CODE : s.wheels, r.CODE, i => go('wheel', i, B)); go('take', 'pliers', C); go('use', ['pliers', 'brake'], C); go('take', 'ticket', A); go('use', ['ticket', 'board'], A); go('ask', R.stop, A); for (const w of roles) go('brake', 0, w); assert.equal(s.stage, r.LAST);
    }
  });
  for (const l of langs) test(`${mode} : chaque objet, document et événement a son texte [${l}]`, () => {
    const at = (o, k) => k.split('.').reduce((a, b) => a?.[b], o), W = text(l), [, go] = play(mode); for (const w of roles) for (const i of r.ITEMS) assert.ok(W[w].items[i].name && W[w].items[i].text); roles.forEach((w, i) => R.docs[i].forEach(d => assert.ok(W[w].docs[d], d)));
    for (const m of SOLVE(mode)) { const ev = go(...m), k = ev.split('.')[0]; if (!['read', 'veil', 'signal', 'line', 'lever', 'lamp', 'wheel'].includes(k)) assert.ok(Array.isArray(at(W[m[2]].lines, ev)), ev); if (mode === 'duo' && ['power', 'route', 'berth', 'ask', 'brake'].includes(k)) { const o = W[m[2] === A ? B : A].lines; assert.ok(Array.isArray(at(o, 'far.' + ev)), `far.${ev}`); } }
    for (const k of ['wrongLine', 'early', 'wrongStop', 'sealed', 'shuttered', 'nope', 'speed.0', 'speed.1', 'speed.2']) assert.ok(Array.isArray(at(W[roles.at(-1)].lines, k)), k);
  });
}
test('rien ne s\'obtient avant l\'heure', () => {
  const [s, go] = play('solo'); for (const m of [...r.ITEMS.map(i => ['take', i]), ['read', 'drawing'], ['read', 'scarf'], ['read', 'cards'], ['route'], ['lamp', 0], ['ask', 1], ['veil', r.SLEEPER], ['flip', 'locker'], ['wheel', 0], ['lever', 0]]) assert.equal(go(...m), undefined, m.join());
  assert.equal(go('brake'), 'sealed'); s.cut = 1; assert.equal(go('brake'), 'early'); s.bags[0] = ['ticket']; assert.equal(go('use', ['ticket', 'board']), 'shuttered'); assert.equal(go('use', ['ticket', 'trunk']), 'nope'); s.route = 1; assert.equal(go('use', ['ticket', 'board']), 'slot'); go('ask', 0); assert.equal(go('brake'), 'wrongStop'); assert.equal(s.ask, 0);
});
test('personne n\'attend : le train ne dicte jamais le moment d\'agir, et un tour rapide est court', () => { assert.ok(r.LOOP / (17 * r.SPEEDS[2]) < 20); assert.ok((r.TUNNEL[1] - r.TUNNEL[0]) / (17 * r.SPEEDS[0]) > 30); const [s, go] = play('solo'); assert.deepEqual([go('speed'), go('speed'), go('speed')], ['speed.2', 'speed.0', 'speed.1']); assert.equal(s.speed, 1); });
test('à deux : chacun ne fait que ce qui est chez lui, et il faut deux freins', () => {
  const [s, go] = play('duo'); Object.assign(s, { power: 1, handle: 1, slot: 1 }); for (const m of [['speed', 0, A], ['lever', 0, A], ['route', 0, A], ['lamp', 0, A], ['wheel', 0, A], ['flip', 'hat', A], ['flip', 'cap', B], ['veil', 0, B], ['signal', 0, B], ['line', 0, B], ['read', 'log', A], ['read', 'lines', B]]) assert.equal(go(...m), undefined, m.join());
  Object.assign(s, { route: 1, cut: 1 }); assert.equal(go('ask', 0, B), undefined); go('ask', G.duo.stop, A); assert.equal(go('brake', 0, A), 'brake'); assert.equal(go('brake', 0, A), 'brake'); assert.equal(s.stage, 0); assert.equal(go('brake', 0, B), 'leave');
});
test('un état abîmé, ou d\'avant la fouille, est refusé', () => { const f = G.duo.fresh(); for (const bad of [null, {}, { stage: 2, signals: [0, 0, 0, 0], line: 0, levers: [0, 0, 0], lamps: 3, hands: 0, hints: 0 }, { ...f, stage: 9 }, { ...f, signals: [3, 0, 0, 0] }, { ...f, lamps: 256 }, { ...f, hands: '<b>' }, { ...f, bags: [['x'], []] }, { ...f, docs: [[]] }, { ...f, veils: [2] }, { ...f, speed: 3 }, { ...f, ask: 4 }]) assert.ok(!G.duo.valid(bad)); for (const v of [-1, 9, '0', null, 1.5]) assert.equal(G.duo.move(G.duo.fresh(), 'signal', v, A), undefined); for (const m of [['take', '__proto__'], ['use', 'key'], ['read', 'x'], ['flip', 'x']]) assert.equal(G.duo.move(G.duo.fresh(), ...m, A), undefined); assert.ok(new Set(G.duo.set.levers.map(String)).size === r.LINES); });

const rows = d => [...d.matchAll(/<tr>((?:<td>[^<]*<\/td>)+)<\/tr>/g)].map(m => [...m[1].matchAll(/<td>([^<]*)/g)].map(x => x[1]));
for (const l of langs) {
  const { solo, station, surface, duo } = T[l], clock = ([h, m]) => l === 'fr' ? `${h} h ${m}` : `${h}:${m}`, NAMES = { fr: ['sapin', 'étoile', 'lune', 'cœur'], en: ['fir tree', 'star', 'moon', 'heart'] }[l];
  test(`tableaux : les mêmes que dans les règles [${l}]`, () => {
    const s = r.SETS.solo, d = r.SETS.duo, want = t => t.map((x, i) => [i + 1, ...x].map(String)); assert.deepEqual(rows(solo.docs.lines), want(s.table)); assert.deepEqual(rows(duo.docs.lines), want(d.table)); assert.deepEqual(rows(duo.docs.levers), want(d.levers.map(x => x.map(n => 'ABC'[n]))));
    for (const [D, set] of [[solo.docs, s], [duo.docs, d]]) { assert.deepEqual(rows(D.cards), solo.room.stops.map((n, i) => [n, clock(set.clocks[i])])); assert.deepEqual([...D.lines.matchAll(/<th>([^<]*→[^<]*)</g)].map(m => m[1]), solo.room.stops.map((n, i) => `${n} → ${solo.room.stops[(i + 1) % 3]}`)); }
    for (const [name, colour] of rows(duo.docs.log)) assert.equal(COLOR[l].indexOf(colour), d.signals[NAMES.findIndex(x => name.endsWith(x))], name); assert.equal(rows(duo.docs.log).length, 4);
  });
  test(`indices : les derniers donnent la solution [${l}]`, () => {
    const colours = s => [...s.toLowerCase().matchAll(new RegExp(COLOR[l].join('|'), 'g'))].map(m => COLOR[l].indexOf(m[0]));
    for (const [mode, H] of [['solo', solo.hints], ['duo', merge(copy(solo.hints), merge(copy(duo.hints), station.hints))]]) { const R = G[mode], { set } = R; assert.deepEqual(colours(H.signals.at(-1)), set.signals); assert.ok(numbers(H.line.at(-1)).includes(R.line + 1)); assert.deepEqual(numbers(H.lamps.at(-1)), lit(set)); assert.ok(H.ask.at(-1).includes(clock(set.watch)) && H.ask.at(-1).includes(solo.room.stops[R.stop])); }
    const d = G.duo, H = surface.hints; assert.deepEqual(H.levers.at(-1).match(/\b[ABC]\b/g).map(c => 'ABC'.indexOf(c)), d.set.levers[d.line]); assert.deepEqual(numbers(H.lamps.at(-1)), lit(d.set)); assert.deepEqual(numbers(H.box.at(-1)), r.CODE); assert.ok(H.cards.at(-1).includes(clock(d.set.watch))); assert.deepEqual(r.CODE, [r.KEEP.knit, r.KEEP.uniform, r.KEEP.bear].map(i => i + 1));
  });
  test(`un document ne dit jamais à l'un ce que seul l'autre voit [${l}]`, () => { const mine = i => G.duo.docs[i].map(k => ({ ...solo.docs, ...duo.docs })[k]).join(' '); assert.ok(!mine(0).includes(clock(r.SETS.duo.watch))); assert.doesNotMatch(mine(1), /→/); assert.deepEqual(rows(mine(0)).some(x => COLOR[l].includes(x[1])), false); assert.ok(!Object.values(solo.docs).some(d => /<b>5 h 40|<b>5:40/.test(d))); });
}
