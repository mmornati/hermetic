// Whiteout, épisode 9 : une base polaire sous la neige, une radio, une tempête. Un jeu à fouiller, seul ou à deux.
import * as T from 'three';
import { S, V, PI, clamp, damp, later } from '../../engine/core.js';
import { scene, environment, grade } from '../../engine/render.js';
import { mergeStatic, act as touchable } from '../../engine/build.js';
import { hot } from '../../engine/props.js';
import { C, setup, leave, focus, aim } from '../../engine/player.js';
import { makeWalk } from '../../engine/walk.js';
import { setupHud, say, hush, shut } from '../../engine/hud.js';
import { setupMind } from '../../engine/mind/index.js';
import { setupSearch, updateSearch, showBag, resetSearch, thing } from '../../engine/search.js';
import { sound } from '../../engine/sound.js';
import { t } from '../../engine/i18n.js';
import { launch, act, game, DUO } from '../../engine/game.js';
import { rules as makeRules, SETS, IN, OUT, DIRS } from './rules.js';
import { mind } from './mind.js';
import { M, HUTS, DOME, GROUND, DOORW, DOORH, EXITX } from './materials.js';
import * as B from './shell.js';
import * as I from './rooms.js';
import * as O from './outside.js';
import { items, look } from './items.js';

const role = DUO ? (await import('../../engine/net/session.js')).session.role : 'solo', rules = makeRules(DUO ? 'duo' : 'solo'), set = SETS[DUO ? 'duo' : 'solo'], me = rules.bag(role), far = DUO && me === OUT, home = DUO && me === IN;
I.setCores(set.ash); I.writeOn(set.friend); if (DUO) O.setTanks(set.tanks); else { I.gauges(set.tanks); I.mapHere(); }

// Les endroits où l'on s'arrête, et les passages entre eux
const E = 1.6, H = GROUND + E, P = { G: V(-6.7, E, .25), a: V(-3.7, E, 0), C: V(.1, E, .3), b: V(3.7, E, 0), L: V(7.1, E, .35), c: V(9.9, E + .1, 0), R: V(DOME.x - .35, DOME.y + 1.55, 0), d: V(-9.7, E, 0), h: V(-10.7, 2.7, 0), i: V(-11.5, H + .1, 0), X: V(-13.2, H, .4), M: V(-16.6, H, -1.9), T: V(-13.1, H, -3.0), S: V(-14.3, H, 3.1), V: V(-17.6, H, 2.2) };
const walker = makeWalk({ points: P, start: far ? 'X' : 'C', links: ['Ga', 'aC', 'Cb', 'bL', 'Lc', 'cR', 'Gd', 'dh', 'hi', 'iX', 'XM', 'XT', 'XS', 'XV', 'MT', 'MV', 'SV'].map(k => [...k]), can: (x, y) => { const s = game.state, k = x + y; if (/[bL]{2}/.test(k)) return !!s.lab; if (/[dh]{2}/.test(k)) return !DUO && s.took.includes('suit'); if (k.includes('T')) return DUO; return true; } }), go = walker.go;
const step = walker.step, floor = (w, d, x, y, z) => touchable(hot(w, .02, d, x, y, z, B.inside), 'decor', step);
for (const [a, b, r] of Object.values(HUTS)) floor(b - a, 2 * r - .2, (a + b) / 2, -.005, 0); touchable(hot(2.6, .02, 2.6, DOME.x, DOME.y - .005, 0, B.dome), 'decor', step); const field = touchable(hot(46, .02, 40, -4, GROUND + .02, 0, scene), 'decor', step);
const gate = (x, y, one, two, no) => touchable(hot(.1, DOORH, DOORW, x, y + DOORH / 2, 0, B.inside), 'decor', () => { if (!go(walker.here === one ? two : one)) look(no)(); }); gate(-3.7, 0, 'G', 'C'); const lab = gate(3.7, 0, 'C', 'L', 'drift'); gate(9.75, .1, 'L', 'R');
if (!DUO) { const o = O.hatch; touchable(hot(1.6, .5, 1.6, 0, .1, 0, o), 'decor', () => go('G')); }

const st = (where, at, n, w, h, more) => ({ at: V(...at), n: V(...n), w, h, home: P[where], where, ...more }), W = (g, x, y, z) => g.localToWorld(V(x, y, z)).toArray(), Rn = (g, x, y, z) => V(x, y, z).applyEuler(g.rotation).toArray(); scene.updateMatrixWorld(true);
const ST = {
  table: st('C', [.6, .85, -.9], [0, .95, 1], 1.5, 1), stove: st('C', [-1.75, .85, -1.35], [.1, .85, 1], 1, .75), bucket: st('C', [-2.55, .24, -.95], [.6, 1.3, 1], .6, .6), locker: st('C', [1.75, .98, -1.05], [-.1, .06, 1], 1.1, 1.75), port: st('C', [1.25, 1.42, 1.72], [0, 0, -1], .9, .95), drift: st('C', [2.75, .95, 0], [-1, .12, .1], 1.5, 1.9),
  motor: st('G', [-8.32, .85, -.75], [.15, .3, 1], 1.2, 1), valves: st('G', [-6.4, 1.14, -1.2], [0, .03, 1], 1.95, 1.35, { max: 2.95 }), bench: st('G', [-6.6, .9, 1.15], [0, 1.1, -.8], .8, .55), exit: st('G', [EXITX, 1.02, 0], [1, .03, 0], 1.2, 1.9), light: st('L', [7.52, .98, -1.05], [0, .62, 1], 1.6, .8, { max: 2.4 }), cores: st('L', [9.27, 1.52, -1], [-1, 0, 0], .5, .6), radio: st('R', [DOME.x + .98, DOME.y + 1.0, .22], [-1, .1, 0], 1.05, .8, { max: 1.7 }),
  mast: st('M', [O.MAST.x, GROUND + .85, O.MAST.z + .42], [.1, 1.5, 1], 1.5, 2), sled: st('S', W(O.sled, -.1, .5, 0), Rn(O.sled, 0, .5, 1), 2.2, 1.2), cat: st('V', W(O.cat, DUO ? -.05 : -.05, 1.36, .82), Rn(O.cat, 0, .05, 1), DUO ? 1.7 : .8, .8)
};
if (!DUO) { ST.map = st('C', [.55, 1.58, -1.62], [0, 0, 1], 1.45, 1); ST.shovel = st('G', [-4.95, .62, 1], [-.75, .25, -.7], 1, 1.7); }
else { ST.tanks = st('T', [-13.1, GROUND + .8, -5.2], [0, .2, 1], 2.5, 1.3, { max: 3.6 }); ST.spade = st('X', [-14.35, GROUND + .65, -3.9], [.35, .4, 1], 1, 1.5); I.tray(B.inside, EXITX + .1, 1.15, 1.02, PI / 2); ST.sas = home ? st('G', [EXITX + .1, 1.15, 1.02], [1, .05, 0], .8, .6) : st('X', [-12.15, GROUND + .74, -1.35], [-Math.sin(.9), .2, Math.cos(.9)], .9, .8); }
thing(hot(.12, DOORH, DOORW, EXITX, DOORH / 2, 0, B.inside), 'exit', 'exit', () => { if (home) return look('exitDuo')(); if (!go('X')) look('exit')(); });
if (far) for (const k of ['table', 'stove', 'bucket', 'locker', 'port', 'drift', 'motor', 'valves', 'bench', 'exit', 'light', 'cores', 'radio']) delete ST[k]; if (home) for (const k of ['mast', 'sled', 'cat', 'tanks', 'spade']) delete ST[k];

grade({ dark: [.86, .97, 1.16], light: [1.06, 1, .92], sat: 1.12, edge: 1.12, fringe: .006, grain: .007, exposure: 1.14, glow: .42 });
environment(0x0c1420, [[0x8ab4f0, 1.8, 0, 6, 0, 6, .1, 6], [0xffb870, .8, 5, 1, 2, .1, 2, 2], [0x3c5470, .6, -6, 1, 0, .1, 5, 8], [0x2a3a50, .5, 0, -5, 0, 10, .1, 10]], .32);
I.mergeRooms(); O.mergeOutside(); mergeStatic(M, [I.table, I.stove, I.bucket, I.locker, I.motor, I.pipes, I.shovel, I.exit, I.light, I.radio, B.drift, O.hatch, O.mast, O.sled, O.heap, O.cat, O.shovel, O.ground, ...(O.tanks ? [O.tanks] : [])]);

// La lampe frontale : elle suit le regard, et s'efface quand la base s'éclaire
const lamp = new T.SpotLight(0xffead0, 0, 0, .7, .85, 1.1), near = new T.PointLight(0xcfe0ff, 0, 5, 1.4), dir = V(0, 0, -1); scene.add(lamp, lamp.target, near); { lamp.castShadow = true; lamp.shadow.mapSize.setScalar(1024); lamp.shadow.bias = -.0008; lamp.shadow.normalBias = .03; lamp.shadow.radius = 4; lamp.shadow.camera.near = .15; lamp.shadow.camera.far = 14; }
const base = new T.HemisphereLight(0x7fa0d0, 0x3a3630, 0); scene.add(base);

setup({ home: P[walker.here], stations: ST, onKey(k, c) { if (k === 'valves' && c >= 1 && c <= 6 && !game.state.power) act('valve', c - 1); if (k === 'radio' && c >= 1 && c <= 3 && game.state.power) act('dial', c - 1); } });
setupHud({ quest: { hint: () => rules.lead(game.state, role), docs: () => game.state.docs[me] } }); setupSearch({ items, once: true, bag: () => game.state?.bags[me] || [] }); setupMind(mind(role));

const SOUND = { breath: () => sound.puff(), valve: () => sound.valve(), power: () => { sound.pump(); later(.5, () => sound.power()); }, stall: () => { sound.grind(); later(.6, () => sound.puff()); }, swap: () => sound.wood(1), core: () => { sound.crack(); later(.4, () => sound.chime(3)); }, aim: () => sound.servo(), dial: () => sound.tick(1), static: () => sound.zap(), faint: () => sound.zap(), lab: () => { sound.puff(); later(.3, () => sound.puff()); later(.7, () => sound.clunk()); }, sled: () => { sound.puff(); later(.4, () => sound.puff()); later(.8, () => sound.wood(1)); }, cold: () => sound.click(), melt: () => { sound.water(); later(2.2, () => sound.chime(1)); }, locker: () => { sound.click(); later(.3, () => sound.clunk()); }, mast: () => sound.ratchet(), nope: () => sound.click(), leave: () => { sound.chime(3); } };
const LOCAL = ['read', 'reread', 'breath', 'valve', 'stall', 'swap', 'dial', 'nope', 'cold', 'take']; let since = 0, gone = 0, end = null, out = 0;
function change(s, prev, ev, who) {
  const [k] = ev.split('.'), my = !DUO || who === role; I.setRooms(s); O.setOutside(s); lab.layers[s.lab ? 'enableAll' : 'disableAll'](); if (JSON.stringify(s.bags[me]) !== JSON.stringify(prev.bags[me])) showBag(); if (k === 'read' || k === 'reread') return; if (k === 'power') since = 0; if (k === 'melt') I.startMelt(); if (k === 'breath') { I.breathe(); } if (k === 'aim') O.swingHandle();
  if (my || !LOCAL.includes(k)) (SOUND[ev] || SOUND[k])?.(); if (k === 'take' && my) sound.chime(2); if (k === 'pass') { sound.clunk(); later(.3, () => sound.chime(my ? 1 : 3)); } if (k === 'stall' && my) C.shake = .15; if (!my && LOCAL.includes(k)) return;
  const line = my ? ev : 'far.' + ev; if (Array.isArray(t('lines.' + line))) { hush(); say(line); }
  if (ev === 'leave') { shut(); resetSearch(); gone = .001; }
}
const settle = s => { since = s.power ? 99 : 0; I.settleRooms(s); O.settleOutside(s); lab.layers[s.lab ? 'enableAll' : 'disableAll'](); };
function begin(s) { gone = 0; end = null; settle(s); resetSearch(); B.cap.material.uniforms.k.value = 0; walker.reset(); }

// La fin : on répond, la neige glisse du dôme, la tempête tombe, et le ciel s'allume.
const turnTo = (y, x) => { C.ty = C.y + Math.atan2(Math.sin(y - C.y), Math.cos(y - C.y)); C.tx = x; };
function finale(d) {
  gone += d; const smooth = T.MathUtils.smoothstep; if (!end) { end = {}; leave(); if (far) { C.tp.set(-13.4, H + .1, 2.2); later(.8, () => turnTo(-PI / 2 - .1, .12)); } else { C.tp.set(DOME.x - .5, DOME.y + 1.55, 0); later(1.4, () => turnTo(-.9, .75)); } }
  B.cap.material.uniforms.k.value = smooth(gone, 2.6, 6.2); if (gone > 2.6 && !end.slide) { end.slide = 1; sound.puff(); later(.5, () => sound.low()); C.shake = .12; } if (gone > 6.2 && !end.sky) { end.sky = 1; sound.bloom(); if (far) turnTo(-PI / 2 + .25, .42); }
  if (gone > 9 && !end.rise) { end.rise = 1; if (!far) { C.tp.set(DOME.x - 5.2, GROUND + 3.6, 5.6); turnTo(-.95, .3); } } if (gone > 11.5 && !end.bell) { end.bell = 1; sound.shine(); }
}
const plane = new T.Group(); scene.add(plane); { const m = c => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(4), fog: false }), s = new T.SphereGeometry(.14, 12, 8); for (const [c, x] of [[0xffffff, 0], [0xff3020, -1], [0x30ff60, 1]]) { const o = new T.Mesh(s, m(c)); o.position.x = x * .9; plane.add(o); } }
function stepAll(d) {
  const s = game.state; if (S.focus && ST[S.focus]) walker.here = ST[S.focus].where; if (s.power) since += d; if (gone && S.on) finale(d);
  const up = C.p.y > GROUND + .15 ? 1 : 0, smooth = T.MathUtils.smoothstep; field.layers[up ? 'enableAll' : 'disableAll'](); out = damp(out, up, 6, d); if (Math.abs(out - up) < .02) out = up; const calmed = gone ? smooth(gone, 4.5, 8.5) : 0, storm = 1 - calmed, power = B.lamps[0].on;
  B.stepShell(d, s, since); B.inside.visible = !up || C.p.y < GROUND + 1.2; const strength = s.aim === rules.aim ? .6 + .2 * s.dial.filter((v, i) => v === set.ash[i]).length : .12 + .05 * (Math.min((s.aim - rules.aim + DIRS) % DIRS, (rules.aim - s.aim + DIRS) % DIRS) < 2 ? 2 : 0);
  I.stepRooms(d, s, power, s.crank || s.aim === rules.aim ? strength : .1); O.stepOutside(d, s, { storm, aurora: gone ? smooth(gone, 6, 10) : 0, out: gone && !far ? Math.max(up, calmed) : up });
  dir.lerp(aim, 1 - Math.exp(-10 * d)).normalize(); const k = up ? 1 : 1 - power * .9, f = S.focus && ST[S.focus] ? clamp(C.p.distanceTo(ST[S.focus].at) / 3.4, .2, 1) : 1; lamp.position.copy(C.p); lamp.position.y += .12; lamp.target.position.copy(lamp.position).addScaledVector(dir, 4); lamp.intensity = damp(lamp.intensity, (up ? 4.5 : 8.5) * k * f * (gone > 5 ? 0 : 1), 5, d); near.position.copy(C.p).addScaledVector(dir, .3); near.intensity = lamp.intensity * .06;
  base.intensity = damp(base.intensity, up ? 0 : .5 + power * .35, 2, d); plane.visible = gone > 10; if (plane.visible) { const u = (gone - 10) / 9; plane.position.set(DOME.x + 34 - u * 38, GROUND + 15 + u * 3, -34 + u * 9); plane.children.forEach((o, i) => { o.visible = !i ? gone % 1.1 < .16 || u > .7 : 1; }); } updateSearch(d);
}
await launch({ id: 'whiteout', rules, change, begin, ending: 17.5, step: stepAll, test: { focus, go, walker, P, I, O, B, ST, SETS, settle, toFind: { key: I.key, block: I.block, crank: I.crank, suit: I.suit, shovel: DUO ? O.shovel : I.shovel } }, savings: [() => { lamp.shadow.mapSize.setScalar(512); lamp.shadow.map?.dispose(); lamp.shadow.map = null; }] });
