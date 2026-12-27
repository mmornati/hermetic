// Le relais et la connexion du jeu, sans navigateur : le vrai protocole passe par de vraies WebSockets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import WebSocket from 'ws';
import { relay } from '../server/node.js';
import { LIMITS } from '../server/room.js';
import { openRoom } from '../engine/net/room.js';
import { isCode, newCode, readCode } from '../engine/net/codes.js';

const ORIGIN = 'https://hermetic.insertnocoin.eu', sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (what, f) => { for (let i = 0; i < 300; i++) { if (f()) return; await sleep(10); } assert.fail(`jamais arrivé : ${what}`); };
class Socket extends WebSocket { constructor(url) { super(url, { origin: ORIGIN }); } }
const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

async function world(t, options) {
  const http = createServer(); let r = relay(http, { origins: [ORIGIN], ...options }); await new Promise(d => http.listen(0, '127.0.0.1', d)); const { port } = http.address(), rooms = [];
  t.after(() => { rooms.forEach(x => x.leave()); r.close(); http.close(); });
  const player = o => { const log = [], on = Object.fromEntries(['joined', 'state', 'msg', 'peer', 'status', 'refused'].map(k => [k, d => log.push([k, d])])); const room = openRoom({ episode: 'essai', url: `ws://127.0.0.1:${port}`, store: memory(), Socket, wait: [20], on, ...o }); rooms.push(room); return { room, log, last: k => log.findLast(e => e[0] === k)?.[1], has: k => log.some(e => e[0] === k) }; };
  const pair = async role => { const a = player({ role }); await until('création', () => a.has('joined')); const store = memory(), b = player({ code: a.room.code, store }); await until('arrivée', () => b.has('joined') && a.last('peer')); return { a, b, store }; };
  const bare = (code, origin = ORIGIN) => new Promise(done => { const ws = new WebSocket(`ws://127.0.0.1:${port}/r/${code}`, { origin }), got = []; ws.on('message', d => got.push(JSON.parse(d))); ws.on('open', () => done({ ws, got })); ws.on('error', e => done({ error: String(e) })); });
  return { player, pair, bare, relay: r };
}

test('codes : tirés au hasard, lisibles, et retrouvés dans un lien', () => {
  const all = new Set(Array.from({ length: 500 }, () => newCode())); assert.equal(all.size, 500); for (const c of all) assert.ok(isCode(c), c);
  const c = newCode(); assert.equal(readCode(`https://hermetic.insertnocoin.eu/x/duo.html#${c}`), c); assert.equal(readCode(` ${c.slice(0, 4).toLowerCase()}-${c.slice(4)} `), c);
  for (const bad of ['', 'ABC', 'ABCDEFG0', '../../etc', null]) assert.equal(readCode(bad), null);
});
test('le second joueur reçoit le rôle qui reste, et les messages passent dans les deux sens', async t => {
  const w = await world(t);
  for (const [role, rest] of [['station', 'surface'], ['surface', 'station']]) {
    const { a, b } = await w.pair(role); assert.equal(a.room.role, role); assert.equal(b.room.role, rest); assert.ok(b.last('joined').peer);
    a.room.send({ n: 1 }); b.room.send({ n: 2 }); await until('messages', () => a.has('msg') && b.has('msg')); assert.deepEqual([a.last('msg'), b.last('msg')], [{ n: 2 }, { n: 1 }]);
  }
});
test('seule la station écrit l\'état, et un joueur qui revient le retrouve', async t => {
  const w = await world(t), { a, b, store } = await w.pair('station');
  a.room.share({ stage: 2 }); await until('état', () => b.has('state')); b.room.leave(); await until('départ vu', () => a.last('peer') === false);
  a.room.share({ stage: 3 }); const back = w.player({ code: a.room.code, store }); await until('retour', () => back.has('joined')); assert.deepEqual(back.last('joined'), { role: 'surface', state: { stage: 3 }, peer: true });
  back.room.share({ stage: 9 }); await until('refus', () => back.last('refused') === 'bad');
});
test('une coupure se répare seule, à la même place', async t => {
  const w = await world(t), { a, b } = await w.pair('station'), r = w.relay.rooms.get(a.room.code);
  a.room.share({ stage: 1 }); await until('état', () => b.has('state')); b.log.length = 0; [...r.conns].find(c => c.role === 'surface').close(1012, 'coupure');
  await until('retour', () => b.has('joined')); assert.deepEqual(b.log.map(e => e[0]), ['status', 'status', 'joined']); assert.equal(b.last('joined').role, 'surface'); assert.deepEqual(b.last('joined').state, { stage: 1 });
});
test('sans jeton, le lien suffit pour reprendre une place vide, jamais une place occupée', async t => {
  const w = await world(t), { a, b } = await w.pair('station');
  const third = w.player({ code: a.room.code }); await until('complet', () => third.last('refused') === 'full');
  b.room.leave(); await until('départ', () => a.last('peer') === false); const other = w.player({ code: a.room.code }); await until('place reprise', () => other.has('joined')); assert.equal(other.room.role, 'surface');
});
test('le même joueur dans un second onglet remplace le premier', async t => {
  const w = await world(t), { a, b, store } = await w.pair('station'), again = w.player({ code: a.room.code, store });
  await until('remplacé', () => again.has('joined') && b.last('refused') === 'moved'); await sleep(50); assert.equal(a.room.peer, true); assert.equal(again.room.role, 'surface');
});
test('salon inconnu, autre épisode, autre version, code déjà pris', async t => {
  const w = await world(t), lost = w.player({ code: newCode() }); await until('inconnu', () => lost.last('refused') === 'gone');
  const { a } = await w.pair('station'), wrong = w.player({ code: a.room.code, episode: 'autre' }); await until('autre épisode', () => wrong.last('refused') === 'episode');
  for (const [m, why] of [[{ v: 99 }, 'version'], [{ v: 1, episode: 'essai', role: 'station', create: true }, 'taken']]) { const { ws, got } = await w.bare(a.room.code); ws.send(JSON.stringify({ t: 'join', ...m })); await until(why, () => got.at(-1)?.why === why); }
});
test('un autre site, un mauvais code, un message invalide, trop gros ou trop fréquent sont refusés', async t => {
  const w = await world(t), code = newCode();
  assert.match((await w.bare(code, 'https://exemple.fr')).error, /403/); assert.match((await w.bare('non')).error, /404/);
  for (const [send, why] of [['{', 'bad'], ['null', 'bad'], ['{"t":"msg","d":1}', 'bad'], ['x'.repeat(LIMITS.size + 1), 'size']]) { const { ws, got } = await w.bare(newCode()); ws.send(send); await until(why, () => got.at(-1)?.why === why); }
  const { a, b } = await w.pair('station'); for (let i = 0; i < LIMITS.burst + 20; i++) a.room.send(i); await until('trop vite', () => a.last('refused') === 'rate'); assert.ok(b.log.filter(e => e[0] === 'msg').length <= LIMITS.burst);
});
test('un salon inactif est effacé', async t => {
  let clock = 1000; const w = await world(t, { now: () => clock }), { a } = await w.pair('station'); clock += LIMITS.idle + 1; w.relay.sweep(); assert.equal(w.relay.rooms.size, 0);
  await until('prévenu', () => a.last('refused') === 'gone');
});
