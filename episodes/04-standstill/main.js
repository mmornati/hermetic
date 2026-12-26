// Standstill, épisode 4 : le temps est arrêté, et c'est le joueur qui le pousse, dans un sens ou dans l'autre.
import * as T from 'three';
import { S, V, PI, clamp, damp, later, touch } from '../../engine/core.js';
import { scene, environment, grade } from '../../engine/render.js';
import { mergeStatic, mesh, cyl } from '../../engine/build.js';
import { C, setup, leave } from '../../engine/player.js';
import { setupHud, say, hush, shut } from '../../engine/hud.js';
import { setupSearch, updateSearch, resetSearch, showBag } from '../../engine/search.js';
import { setupMind } from '../../engine/mind/index.js';
import { sound } from '../../engine/sound.js';
import { t } from '../../engine/i18n.js';
import { launch, act, game } from '../../engine/game.js';
import * as rules from './rules.js';
import mind from './mind.js';
import { M, U, FACE, HALF, TOP } from './materials.js';
import { updateStorm, boltTube } from './storm.js';
import { wheels, hands, bell, clapper, pendulum, weights, jack, lantern, door, updateTower } from './tower.js';
import { ST, key, lock, lid, marked, lever, links, note, show, updateStations } from './stations.js';
import * as P from './props.js';
import { setupClock, showClock } from './clock.js';

const HOME = V(-.1, 1.6, 1.45), COLD = new T.Color(0xbfd2ff), DAWN = new T.Color(0xffc890);
export const W = { t: rules.START, run: 0, free: 0, talk: 0, toll: 0, rung: 0 };
grade({ dark: [.9, .97, 1.12], light: [1.05, 1, .94], sat: 1.06, edge: .95, fringe: .006, exposure: 1.08, glow: .46 });
environment(0x0e1218, [[0x8fb0ff, 5, 0, 2.6, -7, 5, 5, .1], [0xffa552, 4, -.5, 5, 2, 1.4, .1, 1.4], [0x40342a, 1, 0, -5, 0, 10, .1, 10], [0x55607a, 1.6, 7, 2, 0, .1, 6, 8], [0x7a604a, 1.6, -7, 2, 0, .1, 6, 8]], .55);
// La lumière du ciel entre par le cadran et dessine ses chiffres sur le plancher. La foudre la multiplie.
const sky = new T.DirectionalLight(0xbfd2ff, 1); sky.position.set(-1.6, 7.6, -10); sky.target.position.set(.2, .6, .6); sky.castShadow = true; sky.shadow.mapSize.setScalar(touch ? 1024 : 2048); Object.assign(sky.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 4, far: 19 }); sky.shadow.bias = -.0007; sky.shadow.normalBias = .02; sky.shadow.radius = 2.5; scene.add(sky, sky.target);
const fill = new T.HemisphereLight(0x8fa6d0, 0x5a4430, .5), out = new T.PointLight(0xffd8a0, 0, 7, 1.4), current = new T.PointLight(0x9fc0ff, 0, 7, 1.5); out.position.set(.55, 1.5, HALF - .7); current.position.set(HALF - .8, 1.8, .75); scene.add(fill, out, current);
// Deux petites lampes d'atelier, au-dessus des roues et des raccords
for (const [x, z] of [[-HALF + .85, .55], [HALF - .85, .75]]) { const s = Math.sign(x), l = new T.PointLight(0xffb468, 5, 4.2, 1.5); l.position.set(x, 2.75, z); scene.add(l); mesh(new T.ConeGeometry(.13, .13, 24, 1, true), M.brass, x, 2.86, z).castShadow = false; mesh(cyl(.012, .8, 8), M.iron, x + s * .42, 2.94, z).rotation.z = PI / 2; mesh(new T.SphereGeometry(.035, 14, 10), new T.MeshBasicMaterial({ color: new T.Color(4, 2.4, 1) }), x, 2.8, z).castShadow = false; }
const shafts = Array.from({ length: touch ? 4 : 7 }, (_, i) => { const from = V(Math.sin(i * 2.4) * (.5 + i * .2), FACE.y + Math.cos(i * 2.4) * (.4 + i * .19), FACE.z), dir = V(1.8, -7, 10.6).normalize(), m = new T.Mesh(new T.CylinderGeometry(.16 + i % 3 * .1, .24 + i % 3 * .13, 6.4, 18, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 0 }, dawn: U.dawn }, vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying vec3 n,v;uniform float k,dawn;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),2.);gl_FragColor=vec4(mix(vec3(.5,.64,1.),vec3(1.,.66,.36),dawn)*k*e*u.y*smoothstep(.3,1.8,length(v)),1.);}' })); m.position.copy(from).addScaledVector(dir, 3.1); m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().negate()); m.renderOrder = 4; scene.add(m); return m; });
// À minuit, la foudre descend : le long du câble, puis dans la terre.
const down = [boltTube(V(HALF - .28, TOP, .75), V(HALF - .28, .02, .75), 9, .02, false, .035), boltTube(V(HALF - .22, TOP, .7), V(HALF - .3, .02, .8), 23, .014, false, .05)];

mergeStatic(M, [...wheels.map(w => w[0].parent).filter(p => p !== scene), ...hands, bell, clapper, pendulum, ...weights, jack, lantern, door, key, ...lock, lid, ...marked, lever, ...links, ...P.moving]);
setup({
  home: HOME, stations: { ...ST, ...P.station },
  onKey(st, k) { const i = k - 1, one = /^[1-3]$/.test(k); if (st === 'key' && k === 'l') act('take', 'key'); else if (st === 'sky' && one) act('sign', i); else if (st === 'gears' && k === 'l') act('engage'); else if (st === 'gears' && one) act('hold', i); else if (st === 'wires' && one) act('wire', i); }
});
setupHud({ quest: { hint: () => rules.lead(game.state), docs: () => game.state.docs } }); setupSearch({ items: P.items, once: true });
setupMind(mind); setupClock();

const SOUND = { take: () => sound.chime(2), high: () => sound.step(), gone: () => sound.step(), nope: () => sound.click(), bob: () => sound.step(), niche: () => { sound.click(); later(.2, () => sound.wood(1)); }, drawer: () => { sound.click(); later(.3, () => sound.wood(0)); }, oiled: () => { sound.drop(); later(.5, () => sound.grind()); later(1.1, () => sound.chime(1)); }, lever: () => sound.clunk(), barred: () => { sound.clunk(); later(.3, () => sound.chime(1)); }, chest: () => { sound.clunk(); later(.6, () => sound.shine()); }, hold: () => sound.click(), free: () => sound.click(), slip: () => sound.grind(), engage: () => { sound.clunk(); sound.servo(); }, still: () => sound.step(), noBar: () => sound.step(), shutter: () => sound.step(), spark: () => sound.zap(), loose: () => sound.clunk(), wire: () => sound.clunk(), unwire: () => sound.clunk(), wired: () => { sound.clunk(); sound.shine(); }, refuse: () => { sound.grind(); sound.low(); } };
let warned = false;
function change(s, prev, ev) {
  const [k] = ev.split('.'); show(s); P.showProps(s); showClock(); if (JSON.stringify(s.bag) !== JSON.stringify(prev.bag)) showBag(); if (k === 'read' || k === 'reread') return; SOUND[k]?.();
  if (k !== 'beat' && k !== 'loose') W.talk = 1;
  if (ev === 'beat' || ev === 'loose') { if (S.stage < rules.LAST) sound.tick(s.t % 2); const [a, b] = [Math.min(prev.t, s.t), Math.max(prev.t, s.t)]; if (rules.BOLTS.some(([at]) => at >= a && at <= b && at !== prev.t)) sound.crack(); if (!warned && s.t >= 28 && !s.geared) { warned = true; hush(); say('near'); } }
  if (ev === 'sign' || ev === 'chest') { const i = s.lock.findIndex((v, i) => v !== prev.lock[i]); lock[i].kick = 1; sound.click(); }
  if (ev === 'slip') lever.rotation.x = .5; if (ev === 'spark') current.kick = 1;
  if (Array.isArray(t('lines.' + ev))) { hush(); say(ev); }
  if (ev === 'midnight') { shut(); resetSearch(); leave(); C.tp.set(-.35, 1.6, 1.9); C.ty = innerWidth < innerHeight ? -1.05 : -.5; C.tx = .12; W.free = 1; W.toll = 1.1; W.rung = 0; }
}
function begin(s) { Object.assign(W, { t: s.t, free: 0, toll: 0, rung: 0, out: 0 }); warned = false; U.dawn.value = 0; show(s, true); P.showProps(s, true); showClock(); resetSearch(); }

function step(d, now) {
  const s = game.state, was = W.t; let to = s.t;
  if (W.free) { W.free += d; W.t += d * (W.free < 2 ? 1 : 2); to = W.t; } else { const gap = to - W.t, v = Math.sign(gap) * Math.min(11, Math.abs(gap) * 7 + .25); W.t = Math.abs(gap) < Math.abs(v * d) ? to : W.t + v * d; }
  W.run = damp(W.run, d ? (W.t - was) / d : 0, 9, d); U.run.value = W.run; U.T.value = W.t; if (W.t !== was) sky.shadow.needsUpdate = true;
  updateStorm(W.t); W.talk = damp(W.talk, document.getElementById('say').classList.contains('on') && document.querySelector('#say b') ? 1 : .12, 3, d); updateTower(W.t, now, W.talk); updateStations(d, W.t, s); P.stepProps(d, s); updateSearch(d);
  // le Jacquemart suit le joueur des yeux ; à minuit, il frappe
  const a = Math.atan2(C.p.x - jack.position.x, C.p.z - jack.position.z) - jack.rotation.y; jack.head.rotation.y = damp(jack.head.rotation.y, clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.1, 1.1), 2, d);
  let hit = 0; if (W.free) {
    const k = W.free; hit = k > 1 && k < 2.9 ? Math.abs(Math.sin(k * 31)) * .5 + .6 : Math.max(0, 1 - (k - 2.9) * 2) * +(k > 1); if (k > 1 && k - d <= 1) { sound.crack(); sound.zap(); C.shake = 1; } U.flash.value = Math.max(U.flash.value, hit);
    if (k > 3) { const n = Math.floor((k - 3) / .92); if (n < 12 && n >= W.rung) { W.rung = n + 1; sound.bell(1); W.swing = 1; } } if (k > 7 && !W.out) { W.out = 1; sound.pump(); C.ty = Math.round((C.ty - PI) / (2 * PI)) * 2 * PI + PI + .5; C.tx = 0; } if (k > 11 && W.out < 2) { W.out = 2; C.ty -= .5; C.tp.set(.55, 1.55, 2.3); }
    U.dawn.value = T.MathUtils.smoothstep(k, 5, 12);
  }
  down.forEach((b, i) => b.glow(hit * (Math.sin(now * 47 + i * 2) > -.3 ? 1 : .3))); current.kick = damp(current.kick || 0, 0, 5, d); current.intensity = hit * 30 + current.kick * 18;
  W.swing = damp(W.swing || 0, 0, 2.2, d); jack.arm.rotation.x = -W.swing * 1.9 - .15; bell.rotation.z = Math.sin(now * 7) * W.swing * .05; clapper.rotation.z = Math.sin(now * 7) * W.swing * .5;
  door.leaf.rotation.y = damp(door.leaf.rotation.y, W.out ? -1.9 : 0, 1, d); const o = clamp(-door.leaf.rotation.y / 1.4, 0, 1); door.out.material.color.setRGB(1.5 * o, 1.12 * o, .74 * o); out.intensity = o * 9;
  const f = U.flash.value, day = U.dawn.value; sky.intensity = 2.4 + f * 8 + day * 5; sky.color.copy(COLD).lerp(DAWN, day); fill.intensity = 1.5 + f * 1.1 + day * 1.4; scene.environmentIntensity = .85 + f * .7 + day * .5; shafts.forEach(m => { m.material.uniforms.k.value = .022 + f * .13 + day * .07; }); lantern.lamp.intensity = 15 * (1 - day * .5);
}
sky.shadow.autoUpdate = false; sky.shadow.needsUpdate = true;
await launch({ id: 'standstill', rules, change, begin, ending: 16, step, test: { W, act, toFind: { key, time: note, ...P.toFind } }, savings: [() => { sky.shadow.mapSize.setScalar(1024); sky.shadow.map?.dispose(); sky.shadow.map = null; sky.shadow.needsUpdate = true; }, () => shafts.forEach(m => { m.visible = false; })] });
