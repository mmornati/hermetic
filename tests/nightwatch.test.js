// Nightwatch : la partie se finit-elle toujours, seul et à deux, et les textes disent-ils la vérité ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as r from '../episodes/08-nightwatch/rules.js';
import { LANGS } from '../engine/lang/index.js';

const langs = Object.keys(LANGS), json = p => JSON.parse(readFileSync(new URL('../episodes/08-nightwatch/' + p, import.meta.url), 'utf8')), plain = v => v && typeof v === 'object' && !Array.isArray(v), merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = plain(o[k]) && plain(b[k]) ? merge(o[k], b[k]) : b[k]; return o; };
const texts = l => ({ solo: json(`lang/${l}.json`), duo: merge(json(`lang/${l}.json`), json(`duo/lang/${l}.json`)) }), numbers = s => (s.match(/\d+/g) || []).map(Number), at = (o, k) => k.split('.').reduce((a, b) => a?.[b], o);
const A = 'station', B = 'surface', G = { solo: r.rules('solo'), duo: r.rules('duo') }, play = mode => { const R = G[mode], s = R.fresh(); return [s, (...a) => { const e = R.move(s, ...a); assert.ok(R.valid(s), JSON.stringify([a, s])); return e; }, R]; };
const wheels = R => R.CODE.flatMap((n, i) => Array(n).fill(['wheel', i, B]));
const punch = R => R.set.order.map(k => ['use', ['clock', r.BOXES[k]], r.SIDES[k] ? B : A]);
const SOLVE = {
  solo: R => [['read', 'leaflet'], ['drawer'], ['take', 'key'], ['use', ['key', 'door']], ['read', 'log'], ['read', 'loans'], ['owl', R.set.blind], ['lamp', -1], ['floor'], ['take', 'bar'], ['use', ['bar', 'crate']], ['read', 'crate'], ['take', 'horn'], ['use', ['horn', 'beast']], ['lamp', r.STANDS.counter], ['tile', r.TILE], ['read', 'stones'], ...wheels(R), ['take', 'clock'], ['lamp', r.STANDS.north], ...punch(R)],
  duo: R => { const list = [['read', 'leaflet', B], ['drawer', , B], ['take', 'key', B], ['use', ['key', 'door'], B], ['read', 'log', B], ['read', 'loans', A], ['owl', R.set.blind, A], ['lamp', -1, B], ['floor', , B], ['take', 'bar', B], ['use', ['bar', 'grille'], B], ['use', ['bar', 'crate'], A], ['read', 'crate', A], ['take', 'horn', A], ['use', ['horn', 'grille'], A], ['use', ['horn', 'beast'], B], ['lamp', r.STANDS.counter, B], ['tile', r.TILE, A], ['read', 'stones', A], ...wheels(R), ['take', 'clock', B], ['lamp', r.STANDS.north, B]]; let who = B; for (const p of punch(R)) { if (p[2] !== who) { list.push(['use', ['clock', 'grille'], who]); who = p[2]; } list.push(p); } return list; }
};

for (const mode of ['solo', 'duo']) {
  const roles = mode === 'solo' ? ['solo'] : [A, B], fix = m => mode === 'solo' ? [m[0], m[1], 'solo'] : m;
  test(`la partie se finit, et chaque indice existe en chemin (${mode})`, () => {
    const [s, go, R] = play(mode), met = new Set(); for (const m of SOLVE[mode](R)) { for (const w of roles) { const k = R.lead(s, w); met.add(k); for (const l of langs) assert.ok(texts(l)[mode].hints[k]?.length, k); } assert.ok(go(...fix(m)), JSON.stringify(m)); }
    assert.equal(s.stage, r.LAST); assert.ok(met.size > 9, [...met].join()); for (const w of roles) assert.deepEqual([...s.docs[R.bag(w)]].sort(), [...R.docs(w)].sort()); assert.ok(!mode.startsWith('solo') || !met.has('wait') && !met.has('pass'));
  });
  test(`aucun ordre de fouille ne bloque la partie (${mode})`, () => { // des gestes au hasard, puis ce qui reste de la solution
    const pick = l => l[Math.floor(Math.random() * l.length)], n = k => Math.floor(Math.random() * k);
    for (let g = 0; g < 300; g++) {
      const [s, go, R] = play(mode); for (let i = 0; i < 200 && !s.stage; i++) go(...pick([['drawer'], ['take', pick(r.ITEMS)], ['owl', n(6)], ['tile', n(15)], ['floor'], ['wheel', n(4)], ['lamp', n(7) - 1], ['read', pick(r.DOCS.flat())], ['use', [pick(r.ITEMS), pick(['door', 'crate', 'beast', 'grille', 'bird', ...r.BOXES])]]]), pick(roles));
      if (s.stage) continue; const has = i => roles.find(w => s.bags[R.bag(w)].includes(i)), give = (i, to) => { const w = has(i); if (mode === 'duo' && w && w !== to) assert.equal(go('use', [i, 'grille'], w), `pass.${i}`); }, to = side => mode === 'solo' ? 'solo' : side ? B : A, on = (i, x, side) => { give(i, to(side)); go('use', [i, x], to(side)); };
      if (!s.drawer) go('drawer', 0, to(1)); go('take', 'key', to(1)); on('key', 'door', 1); assert.ok(s.office); for (const i of ['bar', 'clock']) go('take', i, to(1)); on('bar', 'crate', 0); go('take', 'horn', to(0)); on('horn', 'beast', 1); go('lamp', 0, to(1)); go('lamp', r.STANDS.counter, to(1)); go('tile', r.TILE, to(0)); go('owl', R.set.blind, to(0)); go('floor', 0, to(1));
      R.CODE.forEach((c, i) => { while (!s.beetle && s.wheels[i] !== c) go('wheel', i, to(1)); }); assert.ok(r.BOXES.every(k => s[k]), JSON.stringify(s)); for (let k = 0; k < 8 && !s.stage; k++) { const b = R.set.order[s.round.length]; on('clock', r.BOXES[b], r.SIDES[b]); } assert.equal(s.stage, r.LAST);
    }
  });
  test(`les solutions sont uniques (${mode})`, () => { const { set, CODE } = G[mode]; assert.deepEqual([...set.order].sort(), [0, 1, 2, 3]); assert.deepEqual([...set.beetles].sort(), [0, 1, 2, 3]); for (const c of set.beetles) assert.equal(set.stones.filter(v => v === c).length, 1); assert.equal(set.stones.length, r.STONES); assert.ok(set.blind < r.OWLS && CODE.every(v => v >= 1 && v <= 9)); });
}
test('les deux parties n\'ont pas les mêmes réponses', () => { const [a, b] = [r.SETS.solo, r.SETS.duo]; assert.notDeepEqual(a.order, b.order); assert.notEqual(a.blind, b.blind); assert.notDeepEqual(G.solo.CODE, G.duo.CODE); });
test('l\'ombre de la corne tombe nettement sur un seul carreau', () => { const [y, z] = r.shadow, c = (z - r.TILES.z) / r.TILES.size % 1, l = (r.TILES.top - y) / r.TILES.size % 1; assert.ok(c > .2 && c < .8 && l > .2 && l < .8, `${c} ${l}`); assert.ok(r.TILE >= 0 && r.TILE < 15); });
test('rien ne s\'obtient avant l\'heure, et une fausse ronde se refait', () => {
  const [s, go, R] = play('solo'); for (const m of [...r.ITEMS.map(i => ['take', i]), ['read', 'log'], ['floor'], ['use', ['key', 'door']]]) assert.equal(go(...m, 'solo'), undefined, m.join()); assert.equal(go('tile', r.TILE, 'solo'), 'tileNo');
  for (const m of SOLVE.solo(R).slice(0, -4)) go(...fixSolo(m)); const [a, b, c] = R.set.order; assert.equal(go('use', ['clock', r.BOXES[a]], 'solo'), 'round.1'); assert.equal(go('use', ['clock', r.BOXES[a]], 'solo'), 'again'); assert.equal(go('use', ['clock', r.BOXES[c]], 'solo'), 'roundNo'); assert.deepEqual(s.round, []); assert.equal(go('use', ['clock', r.BOXES[b]], 'solo'), 'roundNo'); assert.deepEqual(s.bags[0], ['clock']);
});
const fixSolo = m => [m[0], m[1], 'solo'];
test('à deux, chacun n\'agit que de son côté', () => { const [, go] = play('duo'); for (const m of [['drawer', 0, A], ['wheel', 0, A], ['lamp', r.STANDS.counter, A], ['owl', 1, B], ['tile', 3, B], ['lamp', r.STANDS.gallery, B], ['read', 'loans', B], ['read', 'leaflet', A]]) assert.equal(go(...m), undefined, m.join()); assert.ok(go('lamp', r.STANDS.south, A)); assert.ok(go('lamp', -1, B)); });
test('un état abîmé ou un geste impossible est refusé', () => { const f = G.solo.fresh(); for (const bad of [null, {}, { ...f, wheels: [1] }, { ...f, bags: [['<b>'], []] }, { ...f, bags: [[]] }, { ...f, lamps: [9, 0] }, { ...f, round: [1, 1] }, { ...f, docs: [['x'], []] }, { ...f, owl: 2 }]) assert.ok(!G.solo.valid(bad)); for (const m of [['take', '__proto__'], ['wheel', 4], ['owl', 6], ['tile', 15], ['lamp', 6], ['use', 'key'], ['read', 'x']]) assert.equal(G.solo.move(G.solo.fresh(), ...m), undefined, m.join()); });

for (const l of langs) for (const mode of ['solo', 'duo']) test(`les textes suivent les règles [${l}, ${mode}]`, () => {
  const T = texts(l)[mode], [, go, R] = play(mode); assert.deepEqual(numbers(T.hints.beetle.at(-1)), R.CODE); for (const i of r.ITEMS) assert.ok(T.items[i].name && T.items[i].text); for (const d of r.DOCS.flat()) assert.ok(T.docs[d]);
  const nth = { fr: ['', 'deuxième', '', '', 'cinquième'], en: ['', 'second', '', '', 'fifth'] }[l]; if (nth) { assert.ok(T.hints.owl.at(-1).includes(nth[R.set.blind])); const names = { fr: ['chouette', 'scarabées', 'mur aux fossiles', 'parquet'], en: ['owl', 'beetles', 'fossil wall', 'office floor'] }[l], w = R.set.order.map(k => T.hints.round.at(-1).indexOf(names[k])); assert.ok(w.every((v, i) => v >= 0 && (!i || v > w[i - 1])), w.join()); }
  for (const m of SOLVE[mode](R)) { const ev = go(...(mode === 'solo' ? fixSolo(m) : m)); if (!/^read$|^pull$|^wheel$|^dark$/.test(ev)) assert.ok(Array.isArray(at(T.lines, ev)), ev); if (mode === 'duo' && /^(pass|box|round|office|crate)/.test(ev)) assert.ok(Array.isArray(at(T.lines, 'far.' + ev)), 'far.' + ev); }
});
