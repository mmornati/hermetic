// Understudy, épisode 10 : un théâtre fermé, trois décors qui descendent des cintres, une pièce jamais jouée. Un jeu à fouiller, seul ou à deux.
import * as T from 'three';
import { S, V, PI, damp, later } from '../../engine/core.js';
import { scene, environment, grade } from '../../engine/render.js';
import { mergeStatic, hits, act as touchable } from '../../engine/build.js';
import { hot } from '../../engine/props.js';
import { C, setup, leave, focus } from '../../engine/player.js';
import { makeWalk } from '../../engine/walk.js';
import { setupHud, say, hush, shut } from '../../engine/hud.js';
import { setupMind } from '../../engine/mind/index.js';
import { setupSearch, updateSearch, showBag, resetSearch } from '../../engine/search.js';
import { sound } from '../../engine/sound.js';
import { t } from '../../engine/i18n.js';
import { launch, act, game, DUO } from '../../engine/game.js';
import { rules as makeRules, SETS, STAGE, HOUSE } from './rules.js';
import { mind } from './mind.js';
import { M, BOOTH, ROOM, WING, slope } from './materials.js';
import * as H from './house.js';
import * as D from './sets.js';
import * as P from './places.js';
import { stepCrowd, flowers } from './crowd.js';
import { items, look } from './items.js';

const role = DUO ? (await import('../../engine/net/session.js')).session.role : 'solo', rules = makeRules(DUO ? 'duo' : 'solo'), set = SETS[DUO ? 'duo' : 'solo'], me = rules.bag(role), player = DUO && me === STAGE, usher = DUO && me === HOUSE;
D.setCode(set.code); P.setMetres(set.metres); P.setSeat(set.seat); P.setKey(set.seat); if (DUO) P.addBaskets(me);

// Les endroits où l'on s'arrête, et les passages entre eux
const BY = BOOTH.y, points = { S: V(0, 1.6, -.25), W: V(7, 1.6, -3.4), w: V(5, 1.6, -2.45), d: V(-5.4, 1.6, -4.1), D: V(-8.4, 1.6, -3.75), a: V(1.4, 1.9, 1), H: V(0, .72, 2.35), f: V(3.4, 2.7, 8.4), g: V(0, 5.1, 10.7), B: V(0, BY + 1.6, 13.75) };
const walker = makeWalk({ points, start: usher ? 'H' : 'S', links: ['Sw', 'wW', 'Sd', 'dD', 'Sa', 'aH', 'Hf', 'fg', 'gB'].map(k => [...k]), can: (x, y) => !DUO || !(x + y).includes('a') }), { go, step } = walker;
const floor = (w, d, x, y, z, rx = 0) => { const o = touchable(hot(w, .02, d, x, y, z, scene), 'decor', step); o.rotation.x = rx; return o; }; floor(12.2, 7.6, 0, .012, -3.3); floor(3.6, 6, 7.7, .014, -3.6); floor(ROOM.x1 - ROOM.x0, 4.3, (ROOM.x0 + ROOM.x1) / 2, .014, -3.8); floor(12, 10.2, 0, slope(7) + .06, 7, -Math.atan(.165)); floor(12, 1.4, 0, -.93, 1.7); floor(4, 2.8, 0, BY + .012, 13.5);
// la fenêtre de la régie : de la salle on y monte, de la régie on redescend
touchable(hot(4, 1.9, .06, 0, 5.05, 12.02, scene), 'decor', () => go(walker.here === 'B' ? player ? 'S' : 'H' : 'B')); const wood = touchable(hot(1.05, 2.1, .1, ROOM.x1 - .02, 1.05, -3.9, scene), 'decor', () => go(walker.here === 'D' ? 'S' : 'D')); wood.rotation.y = PI / 2;

const st = (where, at, n, w, h, more) => ({ at: V(...at), n: V(...n), w, h, home: points[where], where, ...more });
const ST = {
  tree: st('S', [0, 1.05, -3.3], [0, .12, 1], 1.4, 1.9), chest: st('S', [.1, .5, -2.7], [0, .75, 1], 1.1, .9), queen: st('S', [.05, 1.3, -3.9], [0, .1, 1], 1.95, 2.1), prompter: st('S', [0, .16, .5], [0, 1, -.75], .9, .7), ghost: st('S', [1.65, 1.45, -2.1], [-.6, .1, 1], .6, .8), dock: st('S', [-3.1, 1.3, -6.9], [.2, .05, 1], 1.8, 2.5),
  rail: st('W', [WING.x1 - .1, 1.36, -4.35], [-1, .02, 0], 1.75, 2.5, { max: 2.8 }), bags: st('W', [WING.x1 - .1, 1.0, -2.1], [-1, .12, .0], 1.72, 1.75, { max: 2.5 }), props: st('W', [7.6, .9, -6.02], [0, 1.1, 1], 1.7, .7, { max: 2.4 }),
  mirror: st('D', [ROOM.x0 + .1, 1.38, -3.8], [1, .02, 0], 1.45, 1.25), trunk: st('D', [-9.75, .3, ROOM.z0 + .55], [0, .6, 1], 1.15, 1.2), poster: st('D', [-8.05, 1.55, ROOM.z0 + .05], [0, 0, 1], .9, 1.25), rack: st('D', [-8.95, 1.15, ROOM.z1 - .4], [0, .05, -1], 2, 1.5),
  box: st('B', [-BOOTH.x + .16, BY + 1.45, 13.6], [1, .05, 0], .75, .95), beams: st('B', [-1.12, BY + .8, 12.64], [0, .9, 1], 1.05, .6), board: st('B', [.62, BY + .92, 12.6], [0, .45, 1], 1.55, .72), curtain: st('B', [1.5, BY + 1.0, 12.64], [-.15, .5, 1], .6, .75), cues: st('B', [BOOTH.x - .06, BY + 1.5, 13.05], [-1, 0, 0], .42, .5), rigging: st('B', [BOOTH.x - .06, BY + 1.5, 13.75], [-1, 0, 0], .42, .5)
};
for (let k = 0; k < P.HALVES; k++) { const r = P.rowStation(k); ST[r.name] = st('H', r.at, r.n, 2.25, 1.2, { max: 3.7 }); }
if (DUO) ST.sas = player ? st('S', [P.PASS[0].x, P.PASS[0].y, P.PASS[0].z], [.45, .35, -1], .8, .8) : st('B', [P.PASS[1].x, P.PASS[1].y, P.PASS[1].z + .1], [.35, .5, 1], .8, 1.5);
// Ce qui est chez l'autre se regarde de loin
if (DUO) { const theirs = player ? 'HB' : 'SWD'; for (const k of Object.keys(ST)) if (theirs.includes(ST[k].where)) delete ST[k]; for (const o of hits) if (!ST[o.userData.st] && !['decor', 'solid'].includes(o.userData.st)) touchable(o, 'decor', look('yonder')); }

grade({ dark: [.98, .94, 1.08], light: [1.05, 1, .93], sat: 1.14, edge: 1.1, fringe: .005, grain: .007, exposure: 1.15, glow: .4 });
environment(0x0c0a10, [[0xffd8a0, 1.6, 0, 6, 2, 5, .1, 5], [0x6a80ff, .7, -6, 2, 0, .1, 4, 4], [0xff7050, .7, 6, 2, 0, .1, 4, 4], [0x3a2a24, .5, 0, -4, 0, 10, .1, 10]], .42);
mergeStatic(M, [H.disc, ...H.drapes, H.lustre, ...H.seats, ...D.cloths, P.prompter, P.rail, P.shelf, P.trunk, P.desk, P.fusebox, P.key, ...P.baskets, ...flowers]);
const near = new T.PointLight(0xfff0dc, 0, 4.5, 1.3), base = new T.HemisphereLight(0x9aa0d0, 0x5a463c, 1.5); scene.add(near, base);

setup({ home: points[walker.here], stations: ST, onKey(k, c) { if (k === 'beams' && c >= 1 && c <= 3) act('beam', c - 1); if (k === 'board' && c >= 1 && c <= 6) act('cue', c - 1); } });
setupHud({ quest: { hint: () => rules.lead(game.state, role), docs: () => game.state.docs[me] } }); setupSearch({ items, once: true, bag: () => game.state?.bags[me] || [] }); setupMind(mind(role));

const drop = () => { sound.ratchet(); later(.5, () => sound.ratchet()); later(1.1, () => sound.low()); later(2.1, () => sound.clunk()); };
const SOUND = { raise: drop, scene: () => { drop(); later(2.4, () => sound.bloom()); }, light: () => sound.wood(1), heavy: () => { sound.wood(0); later(.3, () => sound.clunk()); }, stuck: () => sound.click(), load: () => sound.drop(), unload: () => sound.drop(), seatNo: () => {}, seat: () => sound.chime(2), beam: () => sound.click(), dial: () => sound.tick(1), trunk: () => { sound.click(); later(.3, () => sound.wood(0)); later(.6, () => sound.chime(2)); }, cue: () => sound.click(), power: () => { sound.clunk(); later(.4, () => sound.power()); }, chest: () => { sound.click(); later(.3, () => sound.wood(0)); }, pulley: () => sound.ratchet(), queen: () => { sound.shine(); later(.8, () => sound.wood(1)); }, early: () => sound.click(), boo: () => sound.low(), nope: () => sound.click(), leave: () => sound.shine() };
const LOCAL = ['read', 'reread', 'light', 'heavy', 'load', 'unload', 'seatNo', 'seat', 'beam', 'dial', 'cue', 'early', 'nope', 'take', 'stuck']; let gone = 0, end = null, match = -1, lit = 0;
const all = s => { D.setSets(s); P.setPlaces(s); match = s.power ? s.light.reduce((a, b) => a + b, 0) === 1 && s.scene >= 0 && s.light[set.colour[s.scene]] ? s.scene : -1 : -1; };
function change(s, prev, ev, who) {
  const [k] = ev.split('.'), my = !DUO || who === role, was = match; all(s); if (JSON.stringify(s.bags[me]) !== JSON.stringify(prev.bags[me])) showBag(); if (k === 'read' || k === 'reread') return;
  if (my || !LOCAL.includes(k)) SOUND[k]?.(); if (k === 'take' && my) sound.chime(2); if (k === 'pass') { P.swing(); sound.ratchet(); later(.6, () => sound.chime(my ? 1 : 3)); }
  if (match >= 0 && match !== was) later(k === 'scene' ? 2.6 : .5, () => sound.chime(3)); if (!my && LOCAL.includes(k)) return;
  const line = my ? ev : 'far.' + ev; if (Array.isArray(t('lines.' + line))) { hush(); say(line); }
  if (ev === 'leave') { shut(); resetSearch(); gone = .001; }
}
const settle = s => { all(s); D.settleSets(s); P.settlePlaces(s); };
function begin(s) { gone = 0; end = null; H.closing.to = H.closing.v = 0; stepCrowd(0, -1); settle(s); resetSearch(); walker.reset(); if (usher) C.y = C.ty = 0; }

// La fin : la salle s'éteint, les trois actes passent, puis le rideau s'ouvre sur un public.
const turnTo = (y, x) => { C.ty = C.y + Math.atan2(Math.sin(y - C.y), Math.cos(y - C.y)); C.tx = x; }, ACT = 3.7, shown = { scene: -1, chest: 1, queen: 1 };
const cue = (k, f) => { if (gone > k && !end[k]) { end[k] = 1; f(); } };
function finale(d) {
  if (!end) { end = {}; leave(); H.closing.to = 1; shown.scene = game.state.scene; C.tp.set(0, 3.1, 8.6); turnTo(0, -.16); for (const k of [0, 1, 2]) later(.1 + k * .3, () => sound.wood(0)); } gone += d;
  for (const a of [0, 1, 2]) { cue(1.5 + a * ACT, () => { shown.scene = D.show.k = set.order[a]; drop(); }); cue(2.3 + a * ACT, () => { if (!a) H.closing.to = 0; sound.bloom(); }); cue(3.2 + a * ACT, () => sound.chime(a + 1)); }
  const z = 2 + 3 * ACT; cue(z, () => { C.tp.set(0, 1.9, -2.2); }); cue(z + .35, () => { turnTo(PI, .02); }); cue(z + 1.3, () => { sound.shine(); }); for (let i = 0; i < 9; i++) cue(z + 1.5 + i * .45, () => { sound.puff(); }); cue(z + 3, () => sound.bell?.(3));
}
function stepAll(d) {
  const s = game.state; if (S.focus && ST[S.focus]) walker.here = ST[S.focus].where; if (gone && S.on) finale(d); const z = 2 + 3 * ACT, bow = gone > z + .9 ? Math.min(1, (gone - z - .9) / 2.2) : 0; stepCrowd(bow, gone - z - 2);
  const turn = gone ? Math.min(2, Math.floor((gone - 1.5) / ACT)) : -1, tint = gone ? [0, 1, 2].map(k => gone < 2 ? 0 : gone > z + .4 ? 1 : +(set.colour[set.order[Math.max(0, turn)]] === k)) : null;
  H.stepHouse(d, { act: gone ? damp(lit, bow, 3, d) : lit = damp(lit, s.power ? .3 : 0, 1.5, d) }); D.stepSets(d, gone ? shown : s, { match: gone ? gone > z ? -1 : D.show.k : match, speed: gone ? 1.7 : 1 }); P.stepPlaces(d, s, C.p, { want: tint, fade: gone ? 0 : 1 });
  if (gone) lit = bow; near.position.copy(C.p); near.position.y += .85; near.intensity = gone ? 0 : 2.2; base.intensity = damp(base.intensity, gone ? .2 + bow * .5 : s.power ? 1 : 1.5, 2, d); updateSearch(d);
}
await launch({ id: 'understudy', rules, change, begin, ending: 21, step: stepAll, test: { focus, go, walker, H, D, P, ST, SETS, settle, toFind: { fuse: D.fuse, crown: D.crown, page: D.page, key: P.key, pulley: P.spare, letter: P.letter, ticket: P.ticket } }, savings: [() => { for (const l of P.spots.slice(1)) l.castShadow = false; }, () => { for (const l of P.spots) l.castShadow = false; }] });
