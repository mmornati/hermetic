// Nightwatch, épisode 8 : un muséum après la fermeture, une panne de courant, une lampe. Un jeu à fouiller, seul ou à deux.
import * as T from 'three';
import { S, V, PI, clamp, damp, later } from '../../engine/core.js';
import { scene, environment, grade } from '../../engine/render.js';
import { mergeStatic, act as touchable } from '../../engine/build.js';
import { hot } from '../../engine/props.js';
import { C, setup, leave, focus, walk, touched } from '../../engine/player.js';
import { setupHud, say, hush, shut } from '../../engine/hud.js';
import { setupMind } from '../../engine/mind/index.js';
import { setupSearch, updateSearch, showBag, resetSearch, examine, thing } from '../../engine/search.js';
import { sound } from '../../engine/sound.js';
import { t } from '../../engine/i18n.js';
import { launch, act, game, send, DUO } from '../../engine/game.js';
import { rules as makeRules, SETS, STANDS, EAST, WEST } from './rules.js';
import { mind } from './mind.js';
import { M, HALL, ROOMS, roomAt, ARCH, DOOR, GRID } from './materials.js';
import { dim, gates, town, dawn, grille, makeGrille, updateRoom } from './room.js';
import { items, look } from './items.js';
import { makeLamp } from './lamp.js';
import * as H from './hall.js';
import * as W from './wings.js';
import { pose } from './beast.js';

const role = DUO ? (await import('../../engine/net/session.js')).session.role : 'solo', rules = makeRules(DUO ? 'duo' : 'solo'), set = SETS[DUO ? 'duo' : 'solo'], me = rules.bag(role), east = DUO && me === EAST, west = DUO && me === WEST;
H.whose(() => me); H.engrave(set.order); H.pin(set.beetles); W.setStones(set.stones); W.hideBox(set.blind);

// Où l'on marche : une file de points, de la galerie au bureau. À deux, la grille la coupe.
const P = { G: V(-7.6, 1.6, -1.75), a: V(-4.75, 1.6, ARCH.z), W: V(-3.05, 1.6, -.6), w: V(-2.9, 1.6, 3.5), S: V(.35, 1.6, 4.15), e: V(2.3, 1.6, 3.3), E: V(2.55, 1.6, -.9), o: V(4.75, 1.6, DOOR.z), O: V(6.75, 1.6, -2.55) }, LINE = west ? 'GaWw' : east ? 'eEoO' : 'GaWwSeEoO', stop = [...LINE].filter(k => k !== 'a' && k !== 'o'), START = west ? 'w' : east ? 'e' : 'S'; let here = START;
const go = k => { const i = LINE.indexOf(here), j = LINE.indexOf(k); if (i === j) { if (S.focus) leave(); return; } if (k === 'O' && !game.state.office) return look('door')(); const path = []; for (let n = i; n !== j;) { n += Math.sign(j - i); path.push(P[LINE[n]]); } here = k; walk(path); };
const stepTo = () => { let best = here, d = 9; for (const k of stop) { const q = Math.hypot(P[k].x - touched.x, P[k].z - touched.z); if (q < d) { d = q; best = k; } } go(best); };
for (const [a, b, c, d] of ROOMS) touchable(hot(b - a, .02, d - c, (a + b) / 2, -.005, (c + d) / 2, scene), 'decor', stepTo);
touchable(hot(.1, ARCH.h, ARCH.w, -4.68, ARCH.h / 2, ARCH.z, scene), 'decor', () => go(here === 'G' ? 'W' : 'G')); { const o = touchable(hot(.1, DOOR.h, DOOR.w, 4.82, DOOR.h / 2, DOOR.z, scene), 'decor', () => go(here === 'O' ? 'E' : 'O')); H.door.way = o; }

const st = (home, at, n, w, h, more) => ({ at: V(...at), n: V(...n), w, h, home: P[home], where: home, ...more });
const ST = {
  counter: st('E', [3.55, 1.1, 1.1], [-1, .75, 0], 2.1, 1.1), till: st('E', [3.36, .8, 1.15], [-1, 1.15, 0], .78, .6), tiles: st('W', [-4.4, 2.8, 3], [1, -.12, 0], 3.3, 2.3, { max: 3.1 }), slab: st('W', [-2.95, 1.78, -5.9], [0, 0, 1], 2.5, 1.6), north: st('E', [1.35, 1.7, -5.7], [.1, .15, 1], .9, .8), south: st('W', [-4.2, 1.5, .55], [.8, .1, 1], .9, .8), bugs: st('E', [3.05, 1.42, -5.6], [0, .06, 1], 1.8, 1.5), beast: st('E', [0, 1.75, 1.5], [1, .02, .62], 1.7, 1.2, { min: 1.7 }), door: st('E', [4.7, 1.2, DOOR.z], [-1, 0, 0], 1.1, 2),
  owls: st('G', [-9.75, 1.6, -2.72], [1, 0, 0], 3.3, 2, { max: 3.9 }), stones: st('G', [-7.45, 1.3, -4.95], [0, .5, 1], 1.95, 1.5), crate: st('G', [-5.75, .36, -.78], [0, 1, -1], 1.2, 1.15), desk: st('G', [-7.9, 1.08, -.62], [0, 1.6, -1], .75, .55), hook: st('G', [-9.86, 1.55, -.62], [1, .1, -.7], .9, .8),
  bureau: st('O', [7.75, .95, -1.2], [0, .85, -1], 1.5, .95), rack: st('O', [7.55, 1.3, -4.5], [0, .05, 1], 1.4, 1.2), tools: st('O', [8.75, 1.45, -1.95], [-1, 0, 0], 1.15, .85), plan: st('O', [8.75, 1.5, -3.5], [-1, 0, 0], 1.25, .95), boards: st('O', [5.55, .03, -4.1], [.35, 1.3, .55], .8, .7), gate: st(START, [0, 1.6, HALL.z1], [0, 0, -1], 2.4, 3)
};
if (DUO) { makeGrille(); ST.grille = st(west ? 'W' : 'E', [GRID, 1.5, west ? 1.2 : 3.6], [west ? -1 : 1, 0, 0], 1.6, 1.3); thing(hot(.06, 2.4, 1.6, GRID, 1.4, west ? 1.2 : 3.6, scene), 'grille', 'grille', look('grille')); thing(hot(.06, 2.4, 1.6, GRID, 1.4, west ? 3.4 : -1.6, scene), 'grille', 'grille', look('grille')); }
grade({ dark: [.9, .98, 1.12], light: [1.05, 1, .93], sat: 1.12, edge: 1.15, fringe: .006, grain: .007, exposure: 1.14, glow: .42 });
environment(0x0a0d12, [[0x7aa4e0, 2.2, 0, 6, 0, 3, .1, 7], [0xffb870, .9, 5, 1, 2, .1, 2, 2], [0x2c4448, .5, -6, 1, 0, .1, 5, 8], [0x3a2415, .4, 0, -5, 0, 10, .1, 10]], .3);
H.mergeHall(); W.mergeWings(); mergeStatic(M, [...gates, grille, H.beast.root, H.ghost.root, H.till, H.door, H.bugs, H.panel, ...H.tiles, W.perch, W.crate, W.rack, W.tools, W.plan, W.boards]);

const mine = makeLamp(true), other = DUO ? makeLamp(true) : null, lampNow = () => game.state.lamps[me];
setup({ home: P[START], stations: ST, onKey(k, c) { if (k === 'bugs' && c >= 1 && c <= 4) act('wheel', c - 1); if (c === 'l') lampKey(); } });
const lampKey = () => act('lamp', lampNow() === 0 ? -1 : 0);
setupHud({ quest: { hint: () => rules.lead(game.state, role), docs: () => game.state.docs[me] }, tools: [['lamp', null, lampKey, () => true, true]] }); setupSearch({ items, bag: () => game.state?.bags[me] || [] }); setupMind(mind(role));

const SOUND = { pull: () => sound.puff(), push: () => sound.clunk(), set: () => sound.click(), dark: () => sound.click(), light: () => sound.click(), back: () => sound.click(), seen: () => { sound.click(); later(.8, () => sound.whale()); }, office: () => { sound.ratchet(); later(.4, () => sound.puff()); }, crate: () => { sound.crack(); }, nose: () => { sound.clunk(); later(.4, () => sound.low()); }, owlNo: () => sound.tick(), tileNo: () => sound.tick(), wheel: () => sound.tick(1), nope: () => sound.click(), again: () => sound.click(), roundNo: () => { sound.grind(); later(.3, () => sound.low()); }, round: () => { sound.ratchet(); later(.3, () => sound.bell(1)); }, leave: () => { sound.ratchet(); later(.3, () => sound.bell(3)); } };
const LOCAL = ['read', 'reread', 'dark', 'light', 'back', 'set', 'nope', 'owlNo', 'tileNo', 'again']; let gone = 0, end = null;
function change(s, prev, ev, who) {
  const [k] = ev.split('.'), my = !DUO || who === role; H.setHall(s); W.setWings(s); if (JSON.stringify(s.bags[me]) !== JSON.stringify(prev.bags[me])) showBag(); if (k === 'read' || k === 'reread') return;
  if (my || !LOCAL.includes(k)) (SOUND[ev] || SOUND[k])?.(); if (k === 'box') { sound.clunk(); later(.4, () => sound.chime(3)); } if (k === 'take' && my) sound.chime(2); if (k === 'pass') sound.chime(my ? 1 : 3); if (k === 'crate' || k === 'nose' || k === 'roundNo') C.shake = .15;
  H.door.way.layers[s.office ? 'enableAll' : 'disableAll'](); if (!my && LOCAL.includes(k)) return;
  const far = 'far.' + ev, line = !my && Array.isArray(t('lines.' + far)) ? far : !my && k === 'take' ? null : ev; if (line && Array.isArray(t('lines.' + line))) { hush(); say(line); }
  if (ev === 'office' && my) later(.9, () => S.focus === 'door' && go('O')); if (ev === 'leave') { shut(); resetSearch(); gone = .001; }
}

function begin(s) {
  gone = 0; end = null; here = START; H.setHall(s); H.settleHall(s); W.setWings(s); W.settleWings(s); H.door.way.layers[s.office ? 'enableAll' : 'disableAll'](); resetSearch(); H.beast.root.traverse(o => { o.castShadow = o.isMesh; }); H.ghost.root.visible = false; H.ghost.root.position.set(0, 0, 0); H.ghost.root.rotation.y = 0; pose(H.ghost, 0, 0); gates.forEach(g => { g.rotation.y = 0; }); town.material.color.setRGB(0, 0, 0); dawn.intensity = 0; walk([P[here]]);
}
// La fin : la lampe revient au comptoir, et l'ombre de la Dame quitte son squelette.
function finale(d) {
  gone += d; const T0 = 3.2, u = gone - T0, g = H.ghost; if (!end) { end = {}; leave(); const at = west ? V(-2.2, 1.7, -3.4) : V(1.6, 1.75, 4.1); walk([at]); C.tp.copy(at); later(1.2, () => { C.ty = C.y + Math.atan2(Math.sin(PI / 2 - .12 - C.y), Math.cos(PI / 2 - .12 - C.y)); if (west) C.ty = C.y + Math.atan2(Math.sin(PI / 2 + .9 - C.y), Math.cos(PI / 2 + .9 - C.y)); C.tx = .1; }); }
  if (u > 0 && !end.walk) { end.walk = 1; g.horn.visible = true; g.root.visible = true; H.beast.root.traverse(o => { o.castShadow = false; }); sound.whale(); }
  if (u > 0) { const look = T.MathUtils.smoothstep(u, .3, 1.6) * (1 - T.MathUtils.smoothstep(u, 2, 3)), k = T.MathUtils.smoothstep(u, 2.6, 3.6); end.w = (end.w || 0) + d * 3.6 * k; pose(g, end.w, k, look); g.root.position.z += d * .62 * k; const n = Math.floor(end.w / PI); if (k > .5 && n !== end.n && u < 11) { end.n = n; sound.step(); C.shake = .1; } }
  grille.position.y = 3.6 * T.MathUtils.smoothstep(u, 3, 7); const open = T.MathUtils.smoothstep(u, 5.2, 9); gates[0].rotation.y = open * 1.7; gates[1].rotation.y = -open * 1.7; town.material.color.setRGB(1.5 * open, 1.4 * open, 1.3 * open); dawn.intensity = 34 * open; if (u > 5.4 && !end.turn) { end.turn = 1; sound.crack(); C.ty = C.y + Math.atan2(Math.sin(PI - C.y + (west ? -.5 : .05)), Math.cos(PI - C.y + (west ? -.5 : .05))); C.tx = .02; } if (u > 7.6 && !end.out) { end.out = 1; C.tp.set(0, 1.6, 2.9); }
}
let told = 0, last = ''; const L3 = v => [v.x, v.y, v.z].map(n => Math.round(n * 100) / 100), ok3 = a => Array.isArray(a) && a.length === 3 && a.every(n => typeof n === 'number' && Math.abs(n) < 20), message = d => { if (other && d.k === 'lamp' && ok3(d.p) && ok3(d.d)) other.remote = { p: d.p, d: d.d }; };
function step(d, now) {
  const s = game.state, mode = gone ? (DUO && west ? -1 : STANDS.counter) : s.lamps[me], theirs = gone ? (west ? STANDS.counter : -1) : s.lamps[1 - me]; if (S.focus && ST[S.focus]) { here = ST[S.focus].where; mine.point = ST[S.focus].at; }
  mine.step(d, mode, true); other?.step(d, theirs, false); if (gone && S.on) finale(d);
  const lit = (roomAt(mine.at.x) === roomAt(C.p.x) ? mine.on : 0) + (other && roomAt(other.at.x) === roomAt(C.p.x) ? other.on : 0); updateRoom(now, mine); H.stepHall(d, s, [s.lamps[0], s.lamps[1]].includes(STANDS.north) ? 1 : 0); W.stepWings(d, s, mine, mode === 0 ? 1 : 0, clamp(1 - lit * 1.4, 0, 1)); dim.intensity = damp(dim.intensity, Math.abs(C.p.x) > 4.7 ? .5 : .36, 2, d);
  if (DUO && S.on && performance.now() - told > 200) { told = performance.now(); const m = { k: 'lamp', p: L3(mine.at), d: L3(mine.dir) }, k = JSON.stringify(m); if (k !== last) { last = k; send(m); } } updateSearch(d);
}
await launch({ id: 'nightwatch', rules, change, begin, message, ending: 16.5, step, test: { focus, examine, go, P, H, W, ST, mine, other, SETS, toFind: { key: H.key, horn: W.horn, clock: W.clock, bar: W.bar, tile: H.tileBox, owl: W.owlBox, beetle: H.bugBox, floor: W.floorBox } }, savings: [() => { for (const l of [mine, other]) if (l) { l.light.shadow.mapSize.setScalar(1024); l.light.shadow.map?.dispose(); l.light.shadow.map = null; } }] });
