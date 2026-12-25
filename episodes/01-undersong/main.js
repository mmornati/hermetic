// Undersong, épisode 1 : la station. Assemblage, animation et ce que chaque événement déclenche. À deux, l'autre joueur est sur le navire (duo/surface/).
import * as T from 'three';
import { $, V, PI, clamp, damp, time, later } from '../../engine/core.js';
import { scene, cam, environment } from '../../engine/render.js';
import { halos, mergeStatic } from '../../engine/build.js';
import { C, aim, setup, leave } from '../../engine/player.js';
import { setupHud } from '../../engine/hud.js';
import { setupSearch, showBag, resetSearch, updateSearch } from '../../engine/search.js';
import { setupMind } from '../../engine/mind/index.js';
import { act, game, launch } from '../../engine/game.js';
import { sound } from '../../engine/sound.js';
import { S } from '../../engine/core.js';
import { W } from './world.js';
import { mind } from './mind.js';
import { DUO, SONG, SEEN, game as rules, pressures } from './rules.js';
import { M, U } from './materials.js';
import { crates, screens, warm, deskHalo } from './room.js';
import { ST, fuseObj, lever, spark, wheels, gauges, keys, scr, door, dw, marks, disp } from './stations.js';
import { items } from './bag.js';
import * as finds from './props.js';
import { onType, press, sing, song, tell } from './hands.js';
import { torch, sea, seaFill, W1, W2, W3, alarm, beacon, lamps, L1, L2, pulse, beyond, outside, shaft } from './lights.js';
import { WU, water, jets } from './water.js';
import { CU, beast, eye, eyeU } from './abyss.js';

environment(0x030a0c, [[0x4fd0e0, 5, 0, 1, -8, 5, 4, .1], [0xe6f0e8, 5, 0, 6, 0, .7, .1, 8], [0xffa050, 4, -6, 2, -1, .1, 1, 1], [0xff5533, 3, 5, 2, 5, .1, 2, 1], [0x2a6a70, 1, 0, -6, 0, 10, .1, 10]]);
mergeStatic(M, [...finds.moving, beast, door]);
setup({
  home: V(0, 1.55, .6), stations: ST,
  onKey(st, k) {
    if (st === 'hatch') { if (/^\d$/.test(k)) press(k); else if (k === 'Backspace') press('C'); }
    else if (st === 'sonar' && /^[1-4]$/.test(k)) sing(k - 1); else if (st === 'valve' && /^[1-3]$/.test(k)) act('turn', k - 1); else if (st === 'fuse' && k === 'l') act('pull');
  }
});
const role = DUO ? 'station' : 'solo';
setupHud({ quest: { hint: () => rules.lead(game.state, role), docs: () => game.state.docs[0] } }); setupSearch({ items, once: true, bag: () => game.state?.bags[0] || [] });
setupMind(mind(role)); onType(() => disp.redraw());

const BEAT = .85, BIO = new T.Color(0x2a7dff), off = V(0, 0, 0), look = new T.Vector2(); let frames = 0;
function step(d) {
  const s = game.state; U.t.value = time.now; updateSearch(d); finds.step(d, s);
  torch.position.copy(cam.position).add(off.set(.16, -.16, 0).applyQuaternion(cam.quaternion)); torch.target.position.copy(torch.position).add(aim); torch.target.updateMatrixWorld(); WU.tp.value.copy(torch.position); WU.td.value.copy(aim);
  // courant : retour zone par zone
  const st = S.stage, on = st > 0; W.power = damp(W.power, on ? 1 : 0, 1.2, d); const since = time.now - (S.t || -99);
  lamps.forEach((l, i) => { let k = on ? 1 : 0; if (st === 1 && since < 4) k = since < .5 + i * .8 ? 0 : since < 1.3 + i * .8 ? +(Math.sin(time.now * 60 + i * 9) > .1) : 1; if (i === 1 && on) k *= Math.sin(time.now * 1.7) + Math.sin(time.now * 31) > 1.75 ? .25 : 1; l.k = k; l.material.emissiveIntensity = k * 3.2; });
  const dim = 1 - W.eye * .78, red0 = st < 2 ? 1 : 0;
  const lk = damp(jets[0].material.uniforms.k.value, red0, .8, d); jets.forEach(j => { j.material.uniforms.k.value = lk; j.visible = lk > .02; }); WU.leak.value = lk;
  const wk = lamps[0].k * (1 - W.eye * .35); warm.forEach(w => { w.e.emissiveIntensity = wk * 5; w.h.material.opacity = wk * .5; }); W1.intensity = W2.intensity = wk * (S.focus === 'fuse' || S.focus === 'valve' ? .9 : 2.6); W3.intensity = wk * 4; deskHalo.material.opacity = wk * .35; halos.slice(3).forEach((h, i) => h.material.opacity = lamps[i].k * .3 * dim); if ((frames & 3) === 1) screens.forEach(s => s.redraw(time.now, on));
  L1.intensity = lamps[0].k * 5.5 * dim; L2.intensity = (lamps[1].k + lamps[2].k) * 2.6 * dim; WU.lamp.value = W.power * dim; scene.environmentIntensity = .14 + W.power * .3 * dim;
  W.reach = damp(W.reach, S.focus ? C.tp.distanceTo(ST[S.focus].at) : 4, 4, d); torch.intensity = (34 - W.power * 20) * Math.pow(clamp(W.reach / 4, .2, 1), 1.9); pulse.intensity = red0 * 5 * Math.pow(.5 + .5 * Math.sin(time.now * 3), 2); shaft.material.uniforms.k.value = damp(shaft.material.uniforms.k.value, S.focus === 'sonar' ? .15 : 1, 3, d);
  alarm.intensity = damp(alarm.intensity, red0 * (on ? 22 : 30), 3, d); beacon.material.emissiveIntensity = red0 * (2 + 2 * Math.sin(time.now * 3)); alarm.target.position.set(Math.cos(time.now * 2) * 3, 1.2, 2.7 + Math.sin(time.now * 2) * 3); alarm.target.updateMatrixWorld();
  // eau
  W.level = damp(W.level, st < 2 ? .2 + Math.min(.35, (S.on ? (Date.now() - S.t0) / 1000 : 0) / 480 * .35) : -.12, st < 2 ? 1 : .35, d); U.water.value = water.position.y = W.level; water.visible = W.level > -.03; crates.forEach((c, i) => { const f = Math.max(0, W.level - .12); c.position.y = .22 + f + (f > .02 ? Math.sin(time.now * 1.1 + i * 2) * .025 : 0); c.rotation.z = f * Math.sin(time.now * .8 + i) * .16; });
  // pièces mobiles
  spark.intensity = damp(spark.intensity, 0, 9, d); lever.rotation.x = damp(lever.rotation.x, lever.down ? .75 : -.6, 12, d); fuseObj.forEach((f, i) => { f.position.z = damp(f.position.z, .13, 9, d); f.visible = s.fuses[i] > 0; });
  const b = pressures(s.valves); gauges.forEach((g, i) => { const to = on ? b[i] + Math.sin(time.now * 9 + i) * .03 : 0; if (Math.abs(g.v - to) > .02) { g.v = damp(g.v, to, 5, d); g.redraw(g.v); } }); wheels.forEach((w, i) => w.rotation.z = w.a = damp(w.a, -s.valves[i] * PI / 3, 6, d));
  keys.forEach(k => { k.lit = damp(k.lit, 0, 3.5, d); k.material.emissiveIntensity = (on ? .22 : .02) + k.lit * 3; k.position.y = .09 - k.lit * .02; }); if ((frames & 3) === 0) scr.redraw(time.now);
  // créature
  const li = [0, 0, 0, 0]; W.idle += d; if (st === 2) { if (W.idle > 5) { if (s.played.length && W.idle > 9) { W.idle = 5.1; act('quiet'); } const o = Math.floor(W.song / BEAT); W.song += d; if (since > 5 && !s.played.length) { const n = Math.floor(W.song / BEAT), u = W.song / BEAT - n; if (n >= 0 && n < SEEN) { li[SONG[n]] = Math.sin(PI * Math.min(1, u * 1.25)); if (n !== o) sound.note(SONG[n], .5); } if (n > 7) W.song = -.001; } else W.song = -.4; } else W.song = -.6; }
  CU.lit.value.fromArray(li);
  let bx = 60; const tz = time.now - W.tease; if (tz >= 0 && tz < 14) bx = -26 + tz * 4; if (st === 2) bx = -32 * Math.exp(-Math.max(0, since) * .75) ; if (st === 3) bx = since * since * 1.6; beast.position.set(bx, 2.1 + Math.sin(time.now * .4) * .25, st === 1 ? -11 : -13.5); beast.visible = Math.abs(bx) < 40;
  // l'œil
  W.eye = damp(W.eye, st === 3 && since > 3 ? 1 : 0, .9, d); eye.visible = W.eye > .01; eye.position.y = -9 + W.eye * 10.9; const bl = (time.now % 7) < .28 ? Math.abs(Math.cos((time.now % 7) / .28 * PI)) : 1; eyeU.open.value = clamp((W.eye - .75) * 4.5, 0, 1) * bl; eyeU.look.value.lerp(look.set(clamp(C.p.x * .12 - Math.sin(C.y) * .06, -.13, .13), Math.sin(time.now * .3) * .03), 1 - Math.exp(-3 * d));
  U.bio.value = W.eye * (1 + .25 * Math.sin(time.now * 1.3)); U.caus.value = .55 + W.power * .25; sea.intensity = 60 + U.bio.value * 80; seaFill.intensity = 2.5 + U.bio.value * 5; seaFill.color.copy(sea.color); sea.color.setHex(0x35b8c8).lerp(BIO, W.eye * .5); marks.forEach(m => m.material.opacity = clamp(W.eye * 1.3 - .4, 0, 1) * (.8 + .2 * Math.sin(time.now * 2)));
  // sas
  const o = st === 4 ? clamp((since - .8) / 1.4, 0, 1) : 0, o2 = st === 4 ? clamp((since - 2.4) / 2.6, 0, 1) : 0; dw.rotation.z = o * PI * 2; door.rotation.y = -(o2 * o2 * (3 - 2 * o2)) * 1.9 * -1; beyond.intensity = o2 * 9; outside.material.color.setRGB(.75 * o2, 1.25 * o2, 1.2 * o2); if (st === 4 && since > 4) C.tp.z = 3.2;
  crates.forEach(c => { c.kick = damp(c.kick || 0, 0, 5, d); c.rotation.x = Math.sin(time.now * 22) * .05 * c.kick; }); frames++;
}

// Le miroir de l'état : ce qui se voit. now : tout de suite, sans animation.
function show(s, now) {
  finds.show(s, now); lever.down = s.stage > 0 ? 1 : 0; fuseObj.forEach(f => f.tag.redraw()); wheels.forEach((w, i) => { w.cnt.redraw(); if (now) w.a = -s.valves[i] * PI / 3; }); if (s.open) W.typed = rules.set.CODE; disp.redraw();
}
const front = () => { C.ty = Math.round(C.ty / (2 * PI)) * 2 * PI; C.tx = .05; };
const wrong = () => { disp.redraw(true); sound.zap(); C.shake = .4; later(.9, () => disp.redraw()); };
const DO = {
  fuseIn: () => sound.clunk(), fuseOut: () => sound.click(), nope: () => sound.click(), noPower: () => sound.click(), noWheel: () => sound.click(), turn: () => sound.valve(), noSonar: () => sound.low(), quiet() { W.song = -.4; },
  'fit.wheel': () => sound.valve(), 'fit.case': () => { sound.click(); later(.3, () => sound.clunk()); }, gap() { lever.down = 1; sound.clunk(); later(.5, () => { lever.down = 0; }); },
  fuseBad() { lever.down = 1; sound.clunk(); later(.35, () => { spark.intensity = 60; C.shake = .5; sound.zap(); }); later(.85, () => { lever.down = 0; }); }, noFeed() { lever.down = 1; sound.clunk(); later(.35, () => sound.low()); later(.85, () => { lever.down = 0; }); },
  power() { sound.clunk(); sound.power(); C.shake = .3; later(1.4, () => { if (S.focus === 'fuse') leave(); }); W.tease = time.now + 3; }, dry() { sound.pump(); later(1.6, () => { if (S.focus === 'valve') { leave(); front(); } }); }, eye() { sound.whale(); },
  songRaw() { sound.low(); W.song = -1.5; }, songBad() { sound.low(); W.song = -1.5; }, codeBad: wrong, lie: wrong, unlocked() { sound.power(); }, winch() { sound.valve(); C.shake = .15; }, fed: () => sound.clunk(),
  out() { sound.pump(); sound.power(); C.tp.set(0, 1.5, 1.4); C.ty = Math.round((C.ty - PI) / (2 * PI)) * 2 * PI + PI; C.tx = 0; }
};
function change(s, prev, ev, who) {
  show(s); if (JSON.stringify(s.bags[0]) !== JSON.stringify(prev.bags[0])) showBag(); if (ev === 'read' || ev === 'reread' || ev === 'sync') return;
  const mine = !DUO || who === 'station', [k, v] = ev.split('.'); if (!mine && !['fed', 'winch', 'out'].includes(ev)) return;
  if (ev === 'note' || ['eye', 'songRaw', 'songBad'].includes(ev)) { W.idle = 0; keys[song.last].lit = 1; sound.note(song.last); }
  if (k === 'flip') { if (v === 'pillow' || v === 'poster') sound.step(); else sound.wood ? sound.wood(0) : sound.clunk(); } if (k === 'take') sound.chime ? sound.chime(2) : sound.click();
  DO[ev]?.(); tell(ev);
}
function begin(s) { W.eye = W.power = 0; W.tease = -99; W.typed = ''; W.level = s.stage < 2 ? .2 : -.1; W.song = 0; W.idle = 99; show(s, true); resetSearch(); $('fade').style.opacity = 0; }

await launch({ id: 'undersong', rules, change, begin, ending: 7.4, step, test: { W, press, lit: () => Math.max(...CU.lit.value.toArray()), toFind: finds.toFind }, savings: [() => { W.mirror = false; WU.mir.value = 0; }, () => { torch.castShadow = sea.castShadow = false; }] });
