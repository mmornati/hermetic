// Whiteout : la partie se finit-elle toujours, seul et à deux, et les textes disent-ils la vérité ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as r from '../episodes/09-whiteout/rules.js';
import { LANGS } from '../engine/lang/index.js';

const langs = Object.keys(LANGS), json = p => JSON.parse(readFileSync(new URL('../episodes/09-whiteout/' + p, import.meta.url), 'utf8')), plain = v => v && typeof v === 'object' && !Array.isArray(v), merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = plain(o[k]) && plain(b[k]) ? merge(o[k], b[k]) : b[k]; return o; };
const texts = l => ({ solo: json(`lang/${l}.json`), duo: merge(json(`lang/${l}.json`), json(`duo/lang/${l}.json`)) }), numbers = s => (s.match(/\d+/g) || []).map(Number), at = (o, k) => k.split('.').reduce((a, b) => a?.[b], o);
const A = 'station', B = 'surface', G = { solo: r.rules('solo'), duo: r.rules('duo') }, play = mode => { const R = G[mode], s = R.fresh(); return [s, (...a) => { const e = R.move(s, ...a); assert.ok(R.valid(s), JSON.stringify([a, s])); return e; }, R]; };
const every = n => Array.from({ length: 2 ** n }, (_, i) => Array.from({ length: n }, (_, k) => i >> k & 1)), good = set => every(r.VALVES).filter(v => r.right(set, v));
// Les vannes à tourner, les tronçons à échanger, les crans à donner, par le chemin le plus court
const valves = (set, from) => { const cost = v => v.filter((x, i) => x !== from[i]).length, best = good(set).sort((a, b) => cost(a) - cost(b))[0]; return best.flatMap((x, i) => x === from[i] ? [] : [['valve', i, A]]); };
const swaps = from => { const l = [...from], out = []; for (let i = 0; i < l.length; i++) { const j = l.indexOf(i); if (i === j) continue; [l[i], l[j]] = [l[j], l[i]]; out.push(['swap', [i, j], A]); } return out; };
const turns = R => Array((R.aim - R.fresh().aim + r.DIRS) % r.DIRS).fill(['aim', 0, B]), dials = R => R.set.ash.flatMap((n, i) => Array(n).fill(['dial', i, A]));
const use = (i, on, w) => ['use', [i, on], w], common = R => [['read', 'diary', A], ['breath', 0, A], ['read', 'manual', A], ...valves(R.set, R.fresh().valves), ['start', 0, A], ['take', 'ice', A], use('ice', 'stove', A), ['take', 'key', A], use('key', 'locker', A)], lab = R => [use('shovel', 'drift', A), ['read', 'cores', A], ...swaps(R.set.start), ...dials(R)];
const SOLVE = {
  solo: R => [['take', 'shovel'], ...lab(R).slice(0, 1), ...common(R), ['take', 'suit'], ['take', 'crank'], ...lab(R).slice(1), use('shovel', 'sled'), ['read', 'channel'], ['read', 'cat'], use('crank', 'mast'), ...turns(R), ['call']],
  duo: R => [['take', 'shovel', B], use('shovel', 'sled', B), ['read', 'channel', B], use('shovel', 'sas', B), ...common(R), ['take', 'crank', A], ...lab(R), use('crank', 'sas', A), ['read', 'cat', B], use('crank', 'mast', B), ...turns(R), ['call', 0, A]]
};
for (const mode of ['solo', 'duo']) {
  const roles = mode === 'solo' ? ['solo'] : [A, B], fix = m => mode === 'solo' ? [m[0], m[1], 'solo'] : m;
  test(`Whiteout : la partie se finit, et chaque indice existe en chemin (${mode})`, () => {
    const [s, go, R] = play(mode), met = new Set(); for (const m of SOLVE[mode](R)) { for (const w of roles) { const k = R.lead(s, w); met.add(k); for (const l of langs) assert.ok(texts(l)[mode].hints[k]?.length, k); } assert.ok(go(...fix(m)), JSON.stringify(m)); }
    assert.equal(s.stage, r.LAST); assert.ok(met.size > 9, [...met].join()); for (const w of roles) assert.deepEqual([...s.docs[R.bag(w)]].sort(), [...R.docs(w)].sort()); assert.ok(mode === 'duo' || !met.has('wait') && !met.has('pass'), [...met].join());
  });
  test(`Whiteout : aucun ordre de fouille ne bloque la partie (${mode})`, () => {
    const pick = l => l[Math.floor(Math.random() * l.length)], n = k => Math.floor(Math.random() * k);
    for (let g = 0; g < 200; g++) {
      const [s, go, R] = play(mode); for (let i = 0; i < 250 && !s.stage; i++) go(...pick([['take', pick(r.ITEMS)], ['valve', n(6)], ['start'], ['swap', [n(4), n(4)]], ['aim'], ['dial', n(3)], ['call'], ['breath'], ['read', pick(r.DOCS.flat())], ['use', [pick(r.ITEMS), pick(['sas', 'drift', 'sled', 'stove', 'locker', 'mast'])]]]), pick(roles));
      if (s.stage) continue; const to = side => mode === 'solo' ? 'solo' : side ? B : A, on = (i, x, side) => { const w = roles.find(w => s.bags[R.bag(w)].includes(i)); if (mode === 'duo' && w && w !== to(side)) assert.equal(go('use', [i, 'sas'], w), `pass.${i}`); go('use', [i, x], to(side)); };
      for (const [, v] of s.power ? [] : valves(R.set, s.valves)) go('valve', v, to(0)); go('start', 0, to(0)); assert.ok(s.power); go('take', 'shovel', to(R.where.shovel)); on('shovel', 'drift', 0); go('take', 'ice', to(0)); on('ice', 'stove', 0); go('take', 'key', to(0)); on('key', 'locker', 0); for (const i of ['suit', 'crank']) go('take', i, to(0)); on('shovel', 'sled', 1); on('crank', 'mast', 1); assert.ok(s.lab && s.sled && s.crank);
      if (!s.core) for (const [, v] of swaps(s.cores)) go('swap', v, to(0)); assert.ok(s.core); while (s.aim !== R.aim) go('aim', 0, to(1)); R.set.ash.forEach((v, i) => { while (s.dial[i] !== v) go('dial', i, to(0)); }); assert.equal(go('call', 0, to(0)), 'leave');
    }
  });
  test(`Whiteout : une seule cuve, une seule station, des chiffres distincts (${mode})`, () => {
    const { set } = G[mode]; assert.equal(set.tanks.filter(k => k === 2).length, 1); for (const v of good(set)) assert.deepEqual(r.flow(v).tanks, [set.tanks.indexOf(2)]); assert.ok(!r.right(set, G[mode].fresh().valves)); assert.equal(new Set(r.STATIONS).size, 6); assert.equal(new Set(set.ash).size, 3); assert.ok(set.ash.every((v, i) => v > 0 && v < 10 && (!i || v > set.ash[i - 1]))); assert.ok(set.start.every((v, i) => v !== i)); const J = r.JOINTS; for (let i = 0; i < 5; i++) for (let j = 0; j < i; j++) assert.ok(Math.abs(J[i] - J[j]) > .07, 'des raccords qui se confondent');
  });
}
test('Whiteout : les deux parties n\'ont pas les mêmes réponses', () => { const [a, b] = [r.SETS.solo, r.SETS.duo]; for (const k of ['tanks', 'ash', 'start']) assert.notDeepEqual(a[k], b[k]); assert.notEqual(G.solo.aim, G.duo.aim); });
test('Whiteout : rien ne s\'obtient avant l\'heure', () => { const [, go] = play('solo'); for (const m of [['take', 'key'], ['take', 'suit'], ['take', 'crank'], ['read', 'cores'], ['read', 'channel'], ['read', 'cat'], ['swap', [0, 1]], ['aim'], ['dial', 0], ['call'], ['use', ['shovel', 'drift']]]) assert.equal(go(m[0], m[1], 'solo'), undefined, m.join()); go('take', 'ice', 'solo'); assert.equal(go('use', ['ice', 'stove'], 'solo'), 'cold'); go('take', 'shovel', 'solo'); assert.equal(go('use', ['shovel', 'sled'], 'solo'), 'nope'); });
test('Whiteout : chaque erreur de vannes a sa cause', () => { const [s, go] = play('solo'); for (const [v, e] of [[[1, 0, 0, 0, 1, 0], 'water'], [[0, 0, 0, 1, 1, 0], 'dry'], [[0, 1, 1, 1, 1, 0], 'air'], [[0, 0, 1, 1, 1, 1], 'leak']]) { s.valves = v; assert.equal(go('start', 0, 'solo'), 'stall.' + e); } });
test('Whiteout : à deux, chacun n\'agit que de son côté', () => { const [, go] = play('duo'); for (const m of [['take', 'shovel', A], ['take', 'ice', B], ['valve', 0, B], ['breath', 0, B], ['start', 0, B], ['read', 'cat', A], ['read', 'diary', B]]) assert.equal(go(...m), undefined, m.join()); });
test('Whiteout : un état abîmé ou un geste impossible est refusé', () => { const f = G.solo.fresh(); for (const bad of [null, {}, { ...f, valves: [1] }, { ...f, bags: [['<b>'], []] }, { ...f, bags: [[]] }, { ...f, cores: [0, 0, 1, 2] }, { ...f, aim: 8 }, { ...f, dial: [1, 2, 10] }, { ...f, docs: [['x'], []] }, { ...f, power: 2 }]) assert.ok(!G.solo.valid(bad)); for (const m of [['take', '__proto__'], ['valve', 6], ['valve', '1'], ['swap', 1], ['use', 'key'], ['read', 'x']]) assert.equal(G.solo.move(G.solo.fresh(), ...m, 'solo'), undefined, m.join()); });
for (const l of langs) for (const mode of ['solo', 'duo']) test(`Whiteout : les textes suivent les règles [${l}, ${mode}]`, () => {
  const T = texts(l)[mode], [, go, R] = play(mode); assert.deepEqual(numbers(T.hints.call.at(-1)), R.set.ash); for (const i of r.ITEMS) assert.ok(T.items[i].name && T.items[i].text); for (const d of r.DOCS.flat()) assert.ok(T.docs[d]);
  const way = { fr: { 3: 'entre l\'est et le sud', 4: 'au sud' }, en: { 3: 'between east and south', 4: 'points south' } }[l]; if (way) assert.ok(T.hints.aim.at(-1).includes(way[R.aim])); const cuve = 'ABC'[R.set.tanks.indexOf(2)]; assert.ok(new RegExp(`(vanne|valve) ${cuve}`).test(T.hints.gen.at(-1)));
  for (const m of SOLVE[mode](R)) { const ev = go(...(mode === 'solo' ? [m[0], m[1], 'solo'] : m)); if (!/^(read|valve|swap|aim|dial)$/.test(ev)) assert.ok(Array.isArray(at(T.lines, ev)), ev); if (mode === 'duo' && /^(pass|power|lab|sled|core|mast|locker|leave)/.test(ev)) assert.ok(Array.isArray(at(T.lines, 'far.' + ev)), 'far.' + ev); }
});
