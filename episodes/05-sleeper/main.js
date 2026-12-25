// Sleeper, épisode 5 : un train de nuit qui ne s'arrête plus. Un jeu à fouiller. Seul dans la voiture, ou à deux : l'un dans la voiture, l'autre aux commandes.
import * as T from 'three';
import { S, V, PI, clamp, damp, later, touch } from '../../engine/core.js';
import { scene, cam, environment, grade } from '../../engine/render.js';
import { C, setup, leave, focus } from '../../engine/player.js';
import { setupHud, say, hush, shut } from '../../engine/hud.js';
import { setupSearch, updateSearch, resetSearch, showBag } from '../../engine/search.js';
import { setupMind } from '../../engine/mind/index.js';
import { sound } from '../../engine/sound.js';
import { launch, act, game, send, DUO } from '../../engine/game.js';
import { t } from '../../engine/i18n.js';
import { rules as makeRules, STOPS, BRIDGES, BRIDGE_LEN, LOOP, DRIVER, SPEEDS, boardAt } from './rules.js';
import { U, wrap, speedAt, makeWorld } from './world.js';
import { makeCarriage, makeSelf } from './carriage.js';
import { GX } from './materials.js';
import { carriagePanels } from './panels.js';
import { makeCab } from './cab.js';
import { furnish, reveal, items } from './berths.js';
import { far, pane, paneU } from './pane.js';
import { mind } from './mind.js';

const role = DUO ? (await import('../../engine/net/session.js')).session.role : 'solo', driver = role === DRIVER, rules = makeRules(DUO ? 'duo' : 'solo'), { set } = rules, me = rules.side(role);
const HOME = driver ? V(0, 1.62, .35) : V(.22, 1.55, .3), W = { pos: 0, v: 17, stop: null };
cam.far = 620; cam.updateProjectionMatrix();
grade({ dark: [.92, .99, 1.1], light: [1.06, 1, .93], sat: 1.1, edge: .95, fringe: .005, exposure: 1.1, glow: .46 });
const PANELS = [0x141210, [[0xffc27a, 5, 0, 6, 0, 2, .1, 6], [0x6f93c8, 2.4, 7, 1.5, 0, .1, 3, 9], [0x5a3620, 1.2, -7, 1, 0, .1, 6, 9], [0x3a1418, .8, 0, -5, 0, 10, .1, 10]], driver ? .35 : .5];
environment(...PANELS); far.environment = scene.environment; far.environmentIntensity = .4;

// Le dehors, puis le lieu où se trouve ce joueur.
const world = makeWorld({ signals: set.signals, clocks: set.clocks, name: i => t('room.stops.' + i), see: !DUO ? 'side' : driver ? 'front' : 'none' }); scene.add(world.root);
let car, ghost, self, P, F;
if (driver) P = makeCab(set); else {
  car = makeCarriage(); ghost = makeCarriage(true); car.time = ghost.time = set.watch; scene.add(car.root); far.add(ghost.root); ghost.root.scale.x = -1; ghost.root.position.x = 2 * GX; self = makeSelf(ghost); ghost.root.traverse(o => { o.castShadow = o.receiveShadow = false; }); far.add(new T.HemisphereLight(0x9fb4d0, 0x40261a, .35)); P = carriagePanels(car.M, DUO); F = furnish(car, set, DUO); reveal(ghost); Object.assign(P.stations, F.stations);
}
const moon = new T.DirectionalLight(0xa9c8ff, 1), sky = new T.HemisphereLight(0x7fa0cc, 0x35241c, .4), COLD = new T.Color(0xa9c8ff), SUN = new T.Color(0xffb070); moon.position.set(6.2, driver ? 5 : 5.2, -5.5); moon.target.position.set(0, .8, 0); moon.castShadow = true; moon.shadow.mapSize.setScalar(touch ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -4.5, right: 4.5, top: 3.2, bottom: -3.2, near: 1, far: 16 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .02; moon.shadow.radius = 3; moon.shadow.autoUpdate = false; moon.shadow.needsUpdate = true; scene.add(moon, moon.target, sky);

const near = new T.PointLight(0xffe2c0, 0, 3.2, 1.2); if (car) scene.add(near);

const onKey = (st, k) => { const i = k - 1; if (st === 'signals' && /^[1-4]$/.test(k)) act('signal', i); else if (st === 'line') { if (k === 'l') act('route'); else if (driver && /^[1-3]$/.test(k)) act('lever', i); else if (!DUO && k === '1') act('line'); } else if (st === 'lamps' && /^[1-8]$/.test(k)) act('lamp', i); else if (st === 'brake' && k === 'l') act('brake'); };
setup({ home: HOME, stations: P.stations, onKey });
const pace = !DUO || driver; setupHud({ quest: { hint: () => rules.lead(game.state, role), docs: () => game.state.docs[me] }, tools: pace ? [['pace', null, () => act('speed'), () => S.stage < rules.LAST, true]] : [] });
setupSearch({ items, once: true, bag: () => game.state?.bags[me] || [] }); setupMind(mind(role));

const turn = (yaw, tilt = 0) => { C.ty = Math.round((C.ty - yaw) / (2 * PI)) * 2 * PI + yaw; C.tx = tilt; };
const SOUND = { veil: () => sound.puff(), signal: () => sound.click(), lamp: () => sound.click(), line: () => sound.ratchet(), lever: () => sound.clunk(), wheel: () => sound.tick(1), speed: () => sound.ratchet(), flip: () => sound.wood(1), power: () => sound.power(), handle: () => sound.clunk(), wrongLine: () => { P.kick = 1; sound.grind(); }, route: () => { P.kick = 1; sound.clunk(); C.shake = .6; later(.5, () => sound.shine()); }, berth: () => sound.shine(), trunk: () => { sound.click(); later(.3, () => sound.wood(0)); }, box: () => { sound.click(); later(.3, () => sound.clunk()); }, cut: () => { sound.click(); later(.2, () => sound.chime(1)); }, slot: () => { sound.click(); later(.4, () => sound.bell(1)); }, ask: () => { sound.click(); later(.3, () => sound.bell(2)); }, sealed: () => sound.click(), shuttered: () => sound.click(), nope: () => sound.click(), take: () => sound.chime(2) };
// À deux, ce que l'autre fait chez lui ne se dit pas, sauf ce qui change le train.
const LOCAL = ['read', 'reread', 'veil', 'flip', 'signal', 'line', 'lever', 'lamp', 'wheel', 'sealed', 'shuttered', 'nope', 'take', 'handle', 'trunk', 'box', 'cut', 'slot'], show = s => { P.show(s); F?.show(s); };
function change(s, prev, ev, who) {
  const [k] = ev.split('.'), my = !DUO || who === role; show(s); if (JSON.stringify(s.bags[me]) !== JSON.stringify(prev.bags[me])) showBag(); P.down = !!(s.hands >> me & 1); if (k === 'read' || k === 'reread' || !my && LOCAL.includes(k)) return; SOUND[k]?.();
  if (k === 'early' || k === 'wrongStop') { P.down = my; later(.7, () => { P.down = false; }); sound.grind(); C.shake = .5; W.v *= .55; } if (k === 'brake') { sound.clunk(); sound.grind(); W.v *= .8; }
  const line = my ? ev : 'far.' + ev; if (Array.isArray(t('lines.' + line))) { hush(); say(line); }
  if (ev === 'leave') { P.down = true; shut(); resetSearch(); sound.grind(); sound.pump(); C.shake = 1; halt(); leave(); later(1.4, () => { if (driver) turn(-.3, .02); else { turn(-PI / 2, .03); C.tp.set(.35, 1.55, .1); } }); }
}
// L'arrêt : le train perd sa vitesse jusqu'au milieu du quai demandé. S'il en est loin, la secousse cache un raccourci.
function halt() { const to = STOPS[rules.stop], ahead = ((to - W.pos) % LOOP + LOOP) % LOOP, gap = clamp(ahead, 60, 260); W.stop = { from: to - gap, gap, T: clamp(2 * gap / 17, 9, 14), at: 0 }; }
function begin(s) { Object.assign(W, { pos: 158, v: 11, stop: null }); U.dawn.value = 0; P.down = !!(s.hands >> me & 1); P.settle?.(s); P.show(s); F?.show(s, true); resetSearch(); if (car) { car.power = ghost.power = s.power; car.veil.forEach(c => { c.scale.x = s.veils[c.berth] ? .13 : .74; }); } }
const fine = p => typeof p === 'number' && p >= 0 && p < LOOP, message = d => { if (d.k === 'pos' && fine(d.p) && !W.stop) W.want = { p: d.p, at: 0 }; };

const OPEN = [0, 0, 0, 0, 0, 0, 1, 0], passed = (a, b, p) => wrap(p - a) > 0 && wrap(p - b) <= 0; let told = 0;
function step(d, now) {
  const s = game.state, last = W.pos; U.t.value = now;
  if (W.stop) { const o = W.stop; o.at += d; const u = clamp(o.at / o.T, 0, 1), was = W.pos; W.pos = o.from + o.gap * (1 - (1 - u) ** 2); W.v = d ? Math.max(0, W.pos - was) / d : 0; if (W.v > 40) W.v = 17; if (u >= 1 && !o.done) { o.done = 1; C.shake = .5; sound.clunk(); sound.bell(2); } } else { W.v = damp(W.v, speedAt(W.pos) * SPEEDS[s.speed], 1.6, d); W.pos += W.v * d; }
  if (W.want && !game.judge) { const e = wrap(W.want.p - W.pos); W.pos += Math.abs(e) > 40 + W.v ? e : e * Math.min(1, d * 1.5); W.want.p = (W.want.p + W.v * d) % LOOP; } W.pos = (W.pos % LOOP + LOOP) % LOOP;
  if (DUO && game.judge && S.on && now - told > 1) { told = now; send({ k: 'pos', p: Math.round(W.pos * 10) / 10 }); }
  U.pos.value = W.pos; U.speed.value = Math.min(2.6, W.v / 17); const dark = world.update(W.pos); U.dark.value = dark; U.beam.value = driver ? 1 - U.dawn.value : 0;
  // ce que le dehors fait entendre : un pont, un quai, une bouche de tunnel
  if (S.on && Math.abs(wrap(W.pos - last)) < 12) { for (const b of BRIDGES) for (const k of [-.5, -.17, .17, .5]) if (passed(last, W.pos, b + k * BRIDGE_LEN)) sound.step(); STOPS.forEach((_, i) => { if (passed(last, W.pos, boardAt(i))) sound.tick(1); }); if (passed(last, W.pos, LOOP - .01)) sound.puff(); }
  U.dawn.value = damp(U.dawn.value, W.stop && W.stop.at > 6 ? 1 : 0, .45, d); const day = U.dawn.value;
  let bars = 1; for (const b of BRIDGES) { const q = wrap(W.pos - b); if (Math.abs(q) < BRIDGE_LEN / 2) bars = .35 + .65 * Math.abs(Math.sin(q / BRIDGE_LEN * 8 * PI)); }
  moon.intensity = (1 - dark) * bars * (driver ? 1 : 1.5 + day * 3); moon.color.copy(COLD).lerp(SUN, day); sky.intensity = .3 + (1 - dark) * .45 + day * 1.6;
  if (car) {
    const on = s.power; car.step(d, now, s.lamps, on, s.veils); near.position.copy(C.p); near.position.y += .3; near.intensity = damp(near.intensity, W.stop ? 0 : (on ? .35 : .8) * (S.focus ? .3 : 1), 2, d); F.step(d, s, S.focus); scene.environmentIntensity = .42 + car.power * .22 + day * .4; paneU.light.value = .5 + (1 - dark) * .7; paneU.k.value = dark * (.25 + .75 * ghost.power);
    if (dark > .01) { ghost.step(d, now, on ? set.lamps : 0, on, OPEN); far.environmentIntensity = .12 + ghost.power * .34; self.visible = !!on; self.position.set(Math.min(C.p.x + .25, .72), 0, clamp(C.p.z, -2.9, 2.9)); } else ghost.power = damp(ghost.power, on, 1.4, d);
    ghost.sleeper.visible = false; car.sleeper.visible = !(W.stop && W.stop.at > 8);
  } else scene.environmentIntensity = .3 + day * .6;
  P.step(d, s, W.v * .16, now); updateSearch(d);
}
await launch({ id: 'sleeper', rules, change, begin, message, ending: 21, step, test: { W, U, world, focus, P, F, C, toFind: { ...F?.find, ...P.find } }, savings: [() => { pane.scaleOf = .5; }, () => { moon.shadow.mapSize.setScalar(1024); moon.shadow.map?.dispose(); moon.shadow.map = null; moon.shadow.needsUpdate = true; }] });
