// À deux : énigmes différentes de la partie solo, une seule solution, et des textes répartis entre les deux joueurs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SETS, judge, rules, VOLTS, VALVE_STEPS, WINCH, LOCKER, LAST } from '../episodes/01-undersong/rules.js';
import { LANGS } from '../engine/lang/index.js';

const EP = '../episodes/01-undersong/', json = p => JSON.parse(readFileSync(new URL(EP + p, import.meta.url), 'utf8')), { solo, duo } = SETS, ok = judge(duo), R = rules('duo'), A = 'station', B = 'surface', plain = v => v && typeof v === 'object' && !Array.isArray(v), merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = plain(o[k]) && plain(b[k]) ? merge(o[k], b[k]) : b[k]; return o; };
const langs = Object.keys(LANGS), T = Object.fromEntries(langs.map(l => { const base = json(`lang/${l}.json`), two = json(`duo/lang/${l}.json`); return [l, { room: base.room, station: merge(base, two.station), surface: merge(base, two.surface), own: two }]; }));
const inEach = (name, f) => { for (const l of langs) test(`${name} [${l}]`, () => f(T[l])); }, permutations = a => a.length < 2 ? [a] : a.flatMap((x, i) => permutations(a.filter((_, j) => j !== i)).map(p => [x, ...p])), digits = s => s.match(/\d/g).join(''), at = (o, k) => k.split('.').reduce((a, b) => a?.[b], o);

test('rien de la partie solo ne sert à deux', () => { for (const k of ['FUSES', 'VALVES', 'SONG', 'CODE', 'LIE', 'FOUND']) assert.notDeepEqual(duo[k], solo[k], k); assert.ok(!ok.fusesOk(solo.FUSES) && !ok.valvesOk(solo.VALVES)); assert.equal(ok.codeAnswer(solo.CODE), 'wrong'); });
test('fusibles : la règle donne la seule disposition possible', () => {
  const sizes = [...duo.FUSES_START.filter(Boolean), ...duo.FOUND].sort((a, b) => a - b); assert.deepEqual(duo.CIRCUITS.map(w => sizes.find(s => s > w / VOLTS)), duo.FUSES); assert.deepEqual(permutations(sizes).filter(ok.fusesOk), [duo.FUSES]);
});
test('ballasts : une seule combinaison parmi les 216', () => {
  const n = [...Array(VALVE_STEPS).keys()], found = n.flatMap(a => n.flatMap(b => n.map(c => [a, b, c]))).filter(ok.valvesOk); assert.deepEqual(found, [duo.VALVES]); assert.notEqual(duo.VALVES[1], duo.VALVES_START[1]);
});
test('chant et sas : les bonnes réponses, et elles seules', () => {
  assert.equal(ok.songAnswer([...duo.SONG].reverse()), 'ok'); assert.equal(ok.songAnswer(duo.SONG), 'echo'); assert.ok(duo.SEEN > 0 && duo.SEEN < duo.SONG.length, 'chacun entend une partie du chant');
  assert.equal(duo.KEYPAD.map(k => duo.MARKS.find(m => m[0] === k)[1]).join(''), duo.CODE); assert.equal(ok.codeAnswer(duo.CODE), 'ok'); assert.equal(ok.codeAnswer(duo.LIE), 'lie');
});
inEach('chacun a la moitié des chiffres', ({ room, own: { station, surface } }) => {
  for (const [i, w] of duo.CIRCUITS.entries()) { assert.ok(surface.docs.circuits.includes(`<td>${room.circuits[i]}</td><td>${w} W</td>`)); assert.ok(!JSON.stringify(station.docs).includes(`${w} W`)); }
  for (const [i, b] of duo.BALLASTS.entries()) { assert.ok(surface.docs.targets.includes(`<td>${room.ballasts[i]}</td><td>${b} bar</td>`)); assert.ok(!station.docs.ballasts.includes(' bar')); }
  assert.ok(station.docs.badge.includes(LOCKER.join(', '))); assert.ok(!JSON.stringify(surface).includes(LOCKER.join(', '))); assert.ok(surface.docs.plan.includes(WINCH));
});
inEach('les derniers indices mènent aux solutions', ({ own: { station: { hints }, surface } }) => {
  assert.ok(hints.fuses.at(-1).includes(duo.FUSES.join(', '))); assert.ok(hints.valves.at(-1).includes(duo.VALVES.join(', ')));
  const keys = [...duo.SONG].reverse().map(k => k + 1); assert.ok(hints.song.at(-1).includes(keys.join(', '))); assert.ok(surface.hints.listen.at(-1).includes(keys.slice(0, duo.SONG.length - duo.SEEN).join(', '))); assert.equal(digits(hints.code.at(-1)), duo.CODE);
});
inEach('NÉRÉE donne le faux code à la station, et le vrai code à personne', ({ station, own: { surface } }) => { assert.ok(station.lines.eye.join().includes(duo.LIE)); assert.ok(!JSON.stringify([station.lines, station.docs, surface]).includes(duo.CODE)); assert.ok(!JSON.stringify(surface).includes(duo.LIE)); });

const play = () => { const s = R.fresh(), go = (role, ...a) => { const e = R.move(s, a[0], a[1], role); assert.ok(R.valid(s), JSON.stringify([a, s])); return e; }; return { s, go }; }, turns = (n, ...m) => Array(n).fill(m);
const FUSES = duo.FUSES.map((a, i) => [A, 'use', ['f' + a, 'fuse' + i]]), VALVES = duo.VALVES.flatMap((v, i) => turns((v - duo.VALVES_START[i] + VALVE_STEPS) % VALVE_STEPS, A, 'turn', i)), DIALS = LOCKER.flatMap((n, i) => turns(n, B, 'dial', i)), SING = [...duo.SONG].reverse().map(k => [A, 'sing', k]);
const SOLVE = [[A, 'flip', 'helmet'], [A, 'take', 'f' + duo.FOUND[0]], [A, 'flip', 'tools'], [A, 'take', 'f' + duo.FOUND[1]], [A, 'read', 'fuses'], [B, 'flip', 'coat'], [B, 'take', 'pass'], [B, 'use', ['pass', 'breaker']], [B, 'read', 'circuits'], ...[0, 1, 2, 3].filter(i => duo.FUSES_START[i]).map(i => [A, 'fuse', i]), ...FUSES, [B, 'feed'], [A, 'pull'],
  [A, 'flip', 'crate'], [A, 'take', 'wheel'], [A, 'use', ['wheel', 'valve']], [A, 'read', 'ballasts'], [B, 'flip', 'locker'], [B, 'read', 'targets'], ...VALVES, [B, 'flip', 'ring'], [B, 'take', 'crank'], [B, 'use', ['crank', 'winch']], [A, 'flip', 'pillow'], [A, 'read', 'badge'], ...DIALS, [B, 'take', 'jack'], [B, 'use', ['jack', 'hydro']], [B, 'read', 'page'],
  [A, 'take', 'key'], [A, 'use', ['key', 'case']], [A, 'read', 'journal'], ...SING, [A, 'read', 'note'], [A, 'flip', 'poster'], [B, 'flip', 'chart'], [B, 'read', 'plan'], [A, 'code', duo.CODE], ...turns(WINCH, B, 'winch')];
test('une partie entière : elle se finit, et chaque indice, document et événement a son texte', () => {
  const { s, go } = play(), met = [new Set(), new Set()]; for (const m of SOLVE) {
    [A, B].forEach((role, i) => { const k = R.lead(s, role); met[i].add(k); for (const l of langs) assert.ok(T[l][role].hints[k]?.length >= (k === 'wait' ? 1 : 2), `${k} ${role} ${l}`); });
    const ev = go(...m); assert.ok(ev, m.join()); if (!['read', 'fuseIn', 'fuseOut', 'turn', 'note', 'dial', 'winch'].includes(ev)) for (const l of langs) assert.ok(Array.isArray(at(T[l][m[0]].lines, ev)), `${ev} ${m[0]} ${l}`);
  }
  assert.equal(s.stage, LAST); assert.deepEqual(s.bags, [[], []]); R.DOCS.forEach((d, i) => assert.deepEqual([...s.docs[i]].sort(), [...d].sort())); assert.ok(met[0].size > 12 && met[1].size > 12, met.map(m => [...m].join()).join(' | '));
});
test('les refus : grille fermée, câble coupé, treuil bloqué, et chacun reste à sa place', () => {
  const { s, go } = play(); assert.equal(go(B, 'feed'), 'sealed'); assert.equal(go(B, 'winch'), 'noCrank'); for (const m of [[B, 'pull'], [B, 'turn', 0], [B, 'code', duo.CODE], [A, 'feed'], [A, 'winch'], [A, 'dial', 0], [A, 'flip', 'coat'], [B, 'flip', 'helmet'], [B, 'read', 'badge'], [A, 'read', 'badge'], [B, 'read', 'plan'], [B, 'take', 'jack'], [B, 'take', 'key'], [A, 'take', 'pass']]) assert.equal(go(...m), undefined, m.join());
  for (const m of SOLVE.slice(0, SOLVE.findIndex(m => m[1] === 'feed'))) go(...m); assert.equal(go(A, 'pull'), 'noFeed'); assert.equal(go(B, 'feed'), 'fed'); go(A, 'use', ['x', 'fuse0']); go(A, 'fuse', 0); go(A, 'fuse', 1); go(A, 'use', ['f' + duo.FUSES[0], 'fuse1']); go(A, 'use', ['f' + duo.FUSES[1], 'fuse0']); assert.equal(go(A, 'pull'), 'fuseBad'); assert.equal(s.fed, 0, 'le disjoncteur retombe'); go(A, 'fuse', 0); go(A, 'fuse', 1); for (const m of FUSES.slice(0, 2)) go(...m); go(B, 'feed'); assert.equal(go(A, 'pull'), 'power');
  go(B, 'flip', 'ring'); go(B, 'take', 'crank'); assert.equal(go(B, 'use', ['crank', 'hydro']), 'nope'); go(B, 'use', ['crank', 'winch']); assert.equal(go(B, 'winch'), 'locked');
});
test('un état reçu du relais est vérifié avant de servir', () => {
  const f = R.fresh(); assert.ok(R.valid(f)); for (const bad of [null, 'x', {}, { stage: 1, valves: [1, 2, 3], hints: 0, lied: false, open: false, turns: 0, spent: 1 }, { ...f, stage: 9 }, { ...f, valves: [1, 2] }, { ...f, valves: [1, 2, 'x'] }, { ...f, turns: 99 }, { ...f, dials: [10, 0, 0] }, { ...f, bags: [['pass'], []] }, { ...f, bags: [[], ['<b>']] }, { ...f, docs: [[], ['badge']] }]) assert.ok(!R.valid(bad), JSON.stringify(bad));
});
inEach('textes : objets, feuilles et réponses de la cabine', ({ surface: t }) => {
  for (const k of ['pass', 'jack', 'crank']) assert.ok(t.items[k].name && t.items[k].text, k); for (const d of ['targets', 'page', 'plan']) assert.ok(t.docs[d] && t.cabin.papers[d], d);
  for (const k of ['live', 'plugged', 'socket', 'quiet', 'silent', 'empty', 'coat', 'ring', 'locker', 'locker3', 'safe', 'safeOpen', 'chart', 'table']) assert.ok(Array.isArray(t.lines.look[k]), k); for (const k of ['start', 'sealed', 'fed', 'fuseBad', 'noCrank', 'locked', 'nope', 'eye', 'unlocked', 'out']) assert.ok(Array.isArray(t.lines[k]), k);
});
