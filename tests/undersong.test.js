// Undersong, seul : chaque énigme a-t-elle une solution, une seule ? Et la fouille se finit-elle dans n'importe quel ordre ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as r from '../episodes/01-undersong/rules.js';
import { LANGS } from '../engine/lang/index.js';

const langs = Object.keys(LANGS), texts = Object.fromEntries(langs.map(l => [l, JSON.parse(readFileSync(new URL(`../episodes/01-undersong/lang/${l}.json`, import.meta.url), 'utf8'))])), R = r.rules('solo'), at = (o, k) => k.split('.').reduce((a, b) => a?.[b], o);
const inEach = (name, f) => { for (const l of langs) test(`${name} [${l}]`, () => f(texts[l])); }, permutations = a => a.length < 2 ? [a] : a.flatMap((x, i) => permutations(a.filter((_, j) => j !== i)).map(p => [x, ...p]));

test('fusibles : la règle de la fiche donne la seule disposition possible, avec les deux fusibles rangés ailleurs', () => {
  const sizes = [...r.FUSES_START.filter(Boolean), ...r.FOUND].sort((a, b) => a - b); assert.deepEqual(r.CIRCUITS.map(w => sizes.find(s => s > w / r.VOLTS)), r.FUSES);
  assert.deepEqual(permutations(sizes).filter(r.fusesOk), [r.FUSES]); assert.deepEqual([...r.FUSE].sort((a, b) => a - b), sizes);
});
inEach('fusibles : les watts sont sur les plaques, pas sur la fiche', ({ docs, lines, hints }) => {
  ['light', 'pump', 'radio', 'sonar'].forEach((k, i) => { assert.match(lines.plate[k][0], new RegExp(`\\b${r.CIRCUITS[i]}\\b`)); assert.ok(!docs.fuses.includes(r.CIRCUITS[i])); }); assert.ok(docs.fuses.includes(r.VOLTS) && hints.fuses.at(-1).includes(r.FUSES.join(', ')));
});
test('ballasts : une seule combinaison parmi les 216, et la vanne sans volant doit bouger', () => {
  const n = [...Array(r.VALVE_STEPS).keys()], found = n.flatMap(a => n.flatMap(b => n.map(c => [a, b, c]))).filter(r.valvesOk); assert.deepEqual(found, [r.VALVES]); assert.notEqual(r.VALVES[1], r.VALVES_START[1]);
});
inEach('ballasts : les feuilles et le dernier indice sont justes', ({ docs, room, hints }) => { for (const [i, name] of room.ballasts.entries()) { assert.ok(docs.targets.includes(`<td>${name}</td><td>${r.BALLASTS[i]} bar</td>`), name); assert.ok(!docs.ballasts.includes(`${r.BALLASTS[i]} bar`)); } assert.ok(hints.valves.at(-1).includes(r.VALVES.join(', '))); });
test('chant : il faut répondre à rebours', () => { assert.equal(r.songAnswer([...r.SONG].reverse()), 'ok'); assert.equal(r.songAnswer(r.SONG), 'echo'); assert.equal(r.songAnswer([0, 0, 0, 0, 0]), 'wrong'); });
inEach('chant : le dernier indice donne la réponse', ({ hints }) => assert.ok(hints.song.at(-1).includes([...r.SONG].reverse().map(k => k + 1).join(', '))));
test('sas : les marques, lues dans l\'ordre du clavier, donnent le code', () => { assert.equal(r.KEYPAD.map(k => r.MARKS.find(m => m[0] === k)[1]).join(''), r.CODE); assert.equal(r.codeAnswer(r.CODE), 'ok'); assert.equal(r.codeAnswer(r.LIE), 'lie'); assert.equal(r.codeAnswer('0000'), 'wrong'); });
inEach('sas : l\'IA donne le faux code, le dernier indice les vrais chiffres', ({ lines, hints, docs }) => { assert.ok(lines.eye.join().includes(r.LIE)); assert.ok(!JSON.stringify([lines, docs]).includes(r.CODE)); assert.ok(hints.code[0].includes(r.LIE)); assert.equal(hints.code.at(-1).match(/\d/g).join(''), r.CODE); });

const play = () => { const s = R.fresh(), go = (...a) => { const e = R.move(s, a[0], a[1], 'solo'); assert.ok(R.valid(s), JSON.stringify([a, s])); return e; }; return { s, go }; };
const turns = (n, ...m) => Array(n).fill(m), VALVES = r.VALVES.flatMap((v, i) => turns((v - r.VALVES_START[i] + r.VALVE_STEPS) % r.VALVE_STEPS, 'turn', i)), FUSES = r.FUSES.map((a, i) => ['use', ['f' + a, 'fuse' + i]]), SING = [...r.SONG].reverse().map(k => ['sing', k]);
const SOLVE = [['flip', 'helmet'], ['take', 'f' + r.FOUND[0]], ['flip', 'tools'], ['take', 'f' + r.FOUND[1]], ['read', 'fuses'], ...[0, 1, 2, 3].filter(i => r.FUSES_START[i]).map(i => ['fuse', i]), ...FUSES, ['pull'], ['flip', 'crate'], ['take', 'wheel'], ['use', ['wheel', 'valve']], ['read', 'ballasts'], ['flip', 'pillow'], ['read', 'targets'], ...VALVES, ['take', 'key'], ['use', ['key', 'case']], ['read', 'journal'], ...SING, ['read', 'note'], ['flip', 'poster'], ['code', r.CODE]];
test('une partie entière : elle se finit, et chaque indice, document et événement a son texte', () => {
  const { s, go } = play(), met = new Set(); for (const m of SOLVE) {
    const k = R.lead(s, 'solo'); met.add(k); for (const l of langs) assert.ok(texts[l].hints[k]?.length >= 2, `${k} ${l}`);
    const ev = go(...m); assert.ok(ev, m.join()); if (!['read', 'fuseIn', 'fuseOut', 'turn', 'note'].includes(ev)) for (const l of langs) assert.ok(Array.isArray(at(texts[l].lines, ev)), `${ev} ${l}`);
  }
  assert.equal(s.stage, r.LAST); assert.deepEqual(s.bags, [[], []]); assert.deepEqual([...s.docs[0]].sort(), [...R.DOCS[0]].sort()); assert.ok(met.size > 13, [...met].join());
});
test('les refus : panneau incomplet, vanne sans volant, tiroirs fermés, code trop tôt', () => {
  const { s, go } = play(); assert.equal(go('pull'), 'gap'); assert.equal(go('turn', 0), 'noPower'); assert.equal(go('code', r.CODE), 'noPower'); assert.equal(go('sing', 0), 'noSonar'); for (const m of [['take', 'f' + r.FOUND[0]], ['take', 'wheel'], ['take', 'key'], ['read', 'targets'], ['read', 'journal'], ['fuse', 1], ['feed'], ['winch'], ['flip', 'coat']]) assert.equal(go(...m), undefined, m.join());
  for (const m of SOLVE.slice(0, 4)) go(...m); go('use', ['f' + r.FOUND[0], 'fuse1']); go('use', ['f' + r.FOUND[1], 'fuse2']); assert.equal(go('pull'), 'fuseBad'); assert.equal(s.stage, 0); for (const i of [0, 1, 2, 3]) go('fuse', i); for (const m of FUSES) assert.equal(go(...m), 'fuseIn'); assert.equal(go('pull'), 'power'); assert.equal(go('turn', 1), 'noWheel');
  go('flip', 'crate'); go('take', 'wheel'); assert.equal(go('use', ['wheel', 'case']), 'nope'); go('use', ['wheel', 'valve']); for (const m of VALVES) go(...m); assert.equal(s.stage, 2); for (const k of r.SONG) go('sing', k); assert.equal(s.stage, 2); go('sing', 1); assert.equal(go('quiet'), 'quiet'); assert.equal(go('code', r.CODE), 'codeBad'); for (const m of SING) go(...m); assert.equal(s.stage, 3); assert.equal(go('code', r.LIE), 'lie'); assert.equal(s.lied, 1); assert.equal(go('code', r.CODE), 'out');
});
test('aucun ordre de fouille ne bloque la partie', () => { // des gestes au hasard, puis la solution
  const n = k => Math.floor(Math.random() * k), pick = l => l[n(l.length)], items = R.ITEMS?.[0] || ['f5', 'f10', 'f20', 'f40', 'wheel', 'key'];
  for (let g = 0; g < 300; g++) {
    const { s, go } = play(); for (let i = 0; i < 300 && !s.stage; i++) go(...pick([['flip', pick(['helmet', 'tools', 'crate', 'pillow', 'poster'])], ['take', pick(items)], ['fuse', n(4)], ['pull'], ['use', [pick(items), pick(['fuse0', 'fuse1', 'fuse2', 'fuse3', 'valve', 'case', 'x'])]], ['turn', n(3)], ['read', pick(R.DOCS[0])], ['code', '1234']]));
    if (!s.stage) { for (const m of SOLVE.slice(0, 4)) go(...m); for (const i of [0, 1, 2, 3]) go('fuse', i); for (const m of FUSES) assert.equal(go(...m), 'fuseIn'); go('pull'); } assert.equal(s.stage, 1); go('flip', 'crate'); go('take', 'wheel'); go('use', ['wheel', 'valve']); assert.ok(s.wheel);
    for (let i = 0; i < 3; i++) while (s.stage < 2 && s.valves[i] !== r.VALVES[i]) go('turn', i); assert.equal(s.stage, 2); for (const m of SING) go(...m); go('code', r.CODE); assert.equal(s.stage, r.LAST);
  }
});
test('un état abîmé, ou d\'avant la fouille, est refusé', () => {
  const f = R.fresh(); assert.ok(R.valid(f)); for (const bad of [null, 'x', {}, { stage: 1, fuses: [40, 5, 20, 10], valves: [2, 1, 0], hints: 0 }, { ...f, stage: 9 }, { ...f, fuses: [40, 40, 0, 0] }, { ...f, fuses: ['<b>', 0, 0, 0] }, { ...f, valves: [1, 2] }, { ...f, valves: [1, 2, 'x'] }, { ...f, bags: [['x'], []] }, { ...f, docs: [[]] }, { ...f, helmet: 2 }]) assert.ok(!R.valid(bad), JSON.stringify(bad));
  const { go } = play(); for (const m of [['take', '__proto__'], ['use', 'key'], ['read', 'x'], ['flip', 'constructor'], ['turn', '0'], ['sing', 9], ['fuse', null], ['code', 6481]]) assert.equal(go(...m), undefined, String(m));
});
inEach('textes : objets, feuilles et réponses de la pièce', T => {
  for (const k of ['f5', 'f10', 'f20', 'f40', 'wheel', 'key']) assert.ok(T.items[k].name && T.items[k].text, k); for (const d of R.DOCS[0]) assert.ok(T.docs[d] && T.room.papers[d], d); assert.ok(T.hints.wait.length);
  for (const k of ['noPower', 'empty', 'live', 'socket', 'steady', 'helmet', 'bench', 'crate', 'pillow', 'locked', 'bunk', 'posterDown', 'mark', 'bare']) assert.ok(Array.isArray(T.lines.look[k]), k); for (const k of ['start', 'gap', 'fuseBad', 'noPower', 'noWheel', 'nope', 'noSonar', 'songRaw', 'songBad', 'lie', 'codeBad']) assert.ok(Array.isArray(T.lines[k]), k);
});
