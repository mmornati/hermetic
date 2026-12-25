// Sleeper, épisode 5 : un train de nuit qui ne s'arrête plus. Seul dans la voiture, ou à deux : l'un dans la voiture, l'autre aux commandes.
import * as T from 'three';
import { S, V, PI, clamp, damp, later, touch } from '../../engine/core.js';
import { scene, cam, environment, grade } from '../../engine/render.js';
import { C, setup, leave, focus } from '../../engine/player.js';
import { setupHud, say, hush, speak } from '../../engine/hud.js';
import { setupMind } from '../../engine/mind/index.js';
import { sound } from '../../engine/sound.js';
import { launch, act, game, send, DUO } from '../../engine/game.js';
import { t } from '../../engine/i18n.js';
import { rules as makeRules, STOPS, BRIDGES, BRIDGE_LEN, LOOP, DRIVER, boardAt } from './rules.js';
import { U, wrap, speedAt, makeWorld } from './world.js';
import { makeCarriage, makeSelf } from './carriage.js';
import { GX } from './materials.js';
import { carriagePanels } from './panels.js';
import { makeCab } from './cab.js';
import { far, pane, paneU } from './pane.js';
import { mind } from './mind.js';

const role = DUO ? (await import('../../engine/net/session.js')).session.role : 'solo', driver = role === DRIVER, rules = makeRules(DUO ? 'duo' : 'solo'), { set } = rules;
const HOME = driver ? V(0, 1.62, .35) : V(.22, 1.55, .3), W = { pos: 0, v: 17, stop: null };
cam.far = 620; cam.updateProjectionMatrix();
grade({ dark: [.92, .99, 1.1], light: [1.06, 1, .93], sat: 1.1, edge: .95, fringe: .005, exposure: 1.1, glow: .46 });
const PANELS = [0x141210, [[0xffc27a, 5, 0, 6, 0, 2, .1, 6], [0x6f93c8, 2.4, 7, 1.5, 0, .1, 3, 9], [0x5a3620, 1.2, -7, 1, 0, .1, 6, 9], [0x3a1418, .8, 0, -5, 0, 10, .1, 10]], driver ? .35 : .5];
environment(...PANELS); far.environment = scene.environment; far.environmentIntensity = .4;

// Le dehors, puis le lieu où se trouve ce joueur.
const world = makeWorld({ signals: set.signals, clocks: set.clocks, name: i => t('room.stops.' + i), see: !DUO ? 'side' : driver ? 'front' : 'none' }); scene.add(world.root);
let car, ghost, self, P;
if (driver) P = makeCab(); else {
  car = makeCarriage(); ghost = makeCarriage(true); car.time = ghost.time = set.watch; scene.add(car.root); far.add(ghost.root); ghost.root.scale.x = -1; ghost.root.position.x = 2 * GX; self = makeSelf(ghost); ghost.root.traverse(o => { o.castShadow = o.receiveShadow = false; }); far.add(new T.HemisphereLight(0x9fb4d0, 0x40261a, .35)); P = carriagePanels(car.M, DUO);
}
const moon = new T.DirectionalLight(0xa9c8ff, 1), sky = new T.HemisphereLight(0x7fa0cc, 0x35241c, .4), COLD = new T.Color(0xa9c8ff), SUN = new T.Color(0xffb070); moon.position.set(6.2, driver ? 5 : 5.2, -5.5); moon.target.position.set(0, .8, 0); moon.castShadow = true; moon.shadow.mapSize.setScalar(touch ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -4.5, right: 4.5, top: 3.2, bottom: -3.2, near: 1, far: 16 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .02; moon.shadow.radius = 3; moon.shadow.autoUpdate = false; moon.shadow.needsUpdate = true; scene.add(moon, moon.target, sky);

// Les gestes. À deux, chacun tire son propre frein, et la main se relâche au bout de quelques secondes.
let off = 0; P.pull = () => { if (S.stage !== 3) return; act('brake', Math.floor(W.pos)); };
const onKey = (st, k) => { const i = k - 1; if (st === 'signals' && /^[1-4]$/.test(k) && !driver) act('signal', i); else if (st === 'line') { if (k === 'l') act('route'); else if (driver && /^[1-3]$/.test(k)) act('lever', i); else if (!DUO && k === '1') act('line'); } else if (st === 'lamps' && /^[1-8]$/.test(k) && (driver || !DUO)) act('lamp', i); else if (st === 'brake' && k === 'l') P.pull(); };
setup({ home: HOME, stations: P.stations, onKey });
const watch = V(-.55, 1.15, -2.7), look = () => { hush(); sound.click(); C.ty = Math.round(C.ty / (2 * PI)) * 2 * PI + 1.35; C.tx = -.1; C.tp.set(.1, 1.2, -2.35); speak([t('room.watch')]); later(5.5, () => { if (!S.focus && S.stage === 3) C.tp.copy(HOME); }); };
setupHud({ papers: P.papers, spots: P.spots, tools: driver ? [] : [['watch', watch, look, () => S.stage === 3]] });
setupMind(mind(role));

const turn = (yaw, tilt = 0) => { C.ty = Math.round((C.ty - yaw) / (2 * PI)) * 2 * PI + yaw; C.tx = tilt; };
function change(s, prev, ev, who) {
  const me = !DUO || who === role; P.show(s); P.down = DUO ? !!(s.hands & (driver ? 2 : 1)) : ev === 'stop';
  if (ev === 'signal' || ev === 'lamp') sound.click(); if (ev === 'line') sound.ratchet(); if (ev === 'lever') sound.clunk();
  if (ev === 'lights') { sound.power(); say('lights'); later(2.4, () => S.focus === 'signals' && leave()); }
  if (ev === 'wrongLine') { P.kick = 1; sound.grind(); hush(); say(me ? 'wrongLine' : 'wrongLineOther'); }
  if (ev === 'route') { P.kick = 1; sound.clunk(); C.shake = .6; later(.5, () => sound.shine()); say('route'); later(2, () => S.focus === 'line' && leave()); }
  if (ev === 'berth') { sound.shine(); say('berth'); later(1.6, () => { if (S.focus === 'lamps') leave(); if (!driver) look(); }); }
  if (ev === 'early' || ev === 'wrongStop') { P.down = me; later(.7, () => { P.down = false; }); sound.grind(); C.shake = .5; W.v *= .55; hush(); say(ev); }
  if (ev === 'brake') { sound.clunk(); sound.grind(); W.v *= .8; hush(); say(me ? 'brakeMine' : 'brakeTheirs'); clearTimeout(off); if (me) off = setTimeout(() => S.stage === 3 && act('off'), 6000); }
  if (ev === 'stop') { hush(); say('stop'); P.down = true; sound.grind(); sound.pump(); C.shake = 1; halt(); leave(); later(1.4, () => { if (driver) turn(-.3, .02); else { turn(-PI / 2, .03); C.tp.set(.35, 1.55, .1); } }); }
}
// L'arrêt : le train perd sa vitesse jusqu'au milieu du quai.
function halt() { const to = STOPS[rules.stop], from = W.pos; const gap = Math.max(20, wrap(to - from)); W.stop = { from: to - gap, gap, T: clamp(2 * gap / 17, 9, 14), at: 0 }; }
function begin(s) { Object.assign(W, { pos: 158, v: 11, stop: null }); U.dawn.value = 0; P.down = false; P.show(s); if (car) { car.power = ghost.power = s.stage > 0 ? 1 : 0; } }
const fine = p => typeof p === 'number' && p >= 0 && p < LOOP, message = d => { if (d.k === 'pos' && fine(d.p) && !W.stop) W.want = { p: d.p, at: 0 }; };

const passed = (a, b, p) => wrap(p - a) > 0 && wrap(p - b) <= 0; let told = 0;
function step(d, now) {
  const s = game.state, last = W.pos; U.t.value = now;
  if (W.stop) { const o = W.stop; o.at += d; const u = clamp(o.at / o.T, 0, 1), was = W.pos; W.pos = o.from + o.gap * (1 - (1 - u) ** 2); W.v = d ? Math.max(0, W.pos - was) / d : 0; if (W.v > 40) W.v = 17; if (u >= 1 && !o.done) { o.done = 1; C.shake = .5; sound.clunk(); sound.bell(2); } } else { W.v = damp(W.v, speedAt(W.pos), .9, d); W.pos += W.v * d; }
  if (W.want && !game.judge) { const e = wrap(W.want.p - W.pos); W.pos += Math.abs(e) > 40 ? e : e * Math.min(1, d * 1.5); W.want.p = (W.want.p + W.v * d) % LOOP; } W.pos = (W.pos % LOOP + LOOP) % LOOP;
  if (DUO && game.judge && S.on && now - told > 1) { told = now; send({ k: 'pos', p: Math.round(W.pos * 10) / 10 }); }
  U.pos.value = W.pos; U.speed.value = W.v / 17; const dark = world.update(W.pos); U.dark.value = dark; U.beam.value = driver ? 1 - U.dawn.value : 0;
  // ce que le dehors fait entendre : un pont, un quai, une bouche de tunnel
  if (S.on && Math.abs(wrap(W.pos - last)) < 5) { for (const b of BRIDGES) for (const k of [-.5, -.17, .17, .5]) if (passed(last, W.pos, b + k * BRIDGE_LEN)) sound.step(); STOPS.forEach((_, i) => { if (passed(last, W.pos, boardAt(i))) sound.tick(1); }); if (passed(last, W.pos, LOOP - .01)) sound.puff(); }
  U.dawn.value = damp(U.dawn.value, W.stop && W.stop.at > 6 ? 1 : 0, .45, d); const day = U.dawn.value;
  let bars = 1; for (const b of BRIDGES) { const q = wrap(W.pos - b); if (Math.abs(q) < BRIDGE_LEN / 2) bars = .35 + .65 * Math.abs(Math.sin(q / BRIDGE_LEN * 8 * PI)); }
  moon.intensity = (1 - dark) * bars * (driver ? 1 : 1.5 + day * 3); moon.color.copy(COLD).lerp(SUN, day); sky.intensity = .3 + (1 - dark) * .45 + day * 1.6;
  if (car) {
    const on = s.stage > 0 ? 1 : 0, open = s.stage > 2; car.step(d, now, s.lamps, on, open); scene.environmentIntensity = .42 + car.power * .22 + day * .4; paneU.light.value = .5 + (1 - dark) * .7; paneU.k.value = dark * (.25 + .75 * ghost.power);
    if (dark > .01) { ghost.step(d, now, s.stage > 0 ? set.lamps : 0, on, true); far.environmentIntensity = .12 + ghost.power * .34; self.visible = s.stage > 1; self.position.set(Math.min(C.p.x + .25, .72), 0, clamp(C.p.z, -2.9, 2.9)); } else ghost.power = damp(ghost.power, on, 1.4, d);
    ghost.sleeper.visible = false; car.sleeper.visible = !(W.stop && W.stop.at > 8);
  } else scene.environmentIntensity = .3 + day * .6;
  P.step(d, s, W.v * .45, now);
}
await launch({ id: 'sleeper', rules, change, begin, message, ending: 21, step, test: { W, U, world, focus, P }, savings: [() => { pane.scaleOf = .5; }, () => { moon.shadow.mapSize.setScalar(1024); moon.shadow.map?.dispose(); moon.shadow.map = null; moon.shadow.needsUpdate = true; }] });
