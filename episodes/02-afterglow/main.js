// Afterglow, épisode 2 : le soleil, la nuit, et ce qui se passe quand on touche.
import * as T from 'three';
import { $, S, V, PI, clamp, damp, later, touch } from '../../engine/core.js';
import { scene, environment, grade } from '../../engine/render.js';
import { mergeStatic, canvas, tex } from '../../engine/build.js';
import { glyph, hot } from '../../engine/props.js';
import { C, setup, leave } from '../../engine/player.js';
import { setupHud, say, hush, shut } from '../../engine/hud.js';
import { setupSearch, updateSearch, resetSearch, showBag } from '../../engine/search.js';
import { setupMind } from '../../engine/mind/index.js';
import { sound } from '../../engine/sound.js';
import { t } from '../../engine/i18n.js';
import { launch, act, game } from '../../engine/game.js';
import * as rules from './rules.js';
import mind from './mind.js';
import { M, U, STOPS, sunAt } from './materials.js';
import { updateSky } from './sky.js';
import { RD, BY, shutters, door, beyond, updateBlobs } from './room.js';
import { beds } from './plants.js';
import { ST, pipes, setPipes, knobs, feeder, airKeys, airShow, helm, rim, slats, fitted } from './stations.js';
import * as P from './props.js';

const HOME = V(0, 1.6, .5), S1 = V(0, 0, 0), UP = V(0, 1, 0), WARM = new T.Color(0xff9a50);
export const W = { p: STOPS[1], to: null, day: 1, open: 1, wet: 0, glow: 0, spin: 0, dark: 0, boost: 0 };
grade({ dark: [.95, .98, 1.08], light: [1.06, 1, .92], sat: 1.12, edge: .7, fringe: .005, exposure: 1.02, glow: .42 });
environment(0x2a2620, [[0xffd9a8, 5, 0, 3, -7, 7, 3, .1], [0x9fc4e8, 1.6, 0, 7, 0, 7, .1, 7], [0x4a6a30, 1.2, -6, 0, 0, .1, 2, 7], [0x4a6a30, 1.2, 6, 0, 0, .1, 2, 7], [0x5a3a20, 1, 0, -5, 0, 10, .1, 10]], .5);

const sun = new T.DirectionalLight(0xffdcae, 6); sun.castShadow = true; sun.shadow.mapSize.setScalar(touch ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 26 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 2.5; scene.add(sun, sun.target); sun.target.position.set(0, 1.2, 0);
const giant = new T.DirectionalLight(0xe8a478, .5); giant.position.set(1, 1.5, -8); const fill = new T.HemisphereLight(0xffe6c8, 0x8a7a48, .6); scene.add(giant, fill);
const exit = new T.PointLight(0xfff0d0, 0, 9, 1.3); exit.position.set(0, 1.6, 4.55); scene.add(exit);

// Verres gravés : chaque signe est sur la ligne entre le centre de la salle et une position du soleil.
export const panes = rules.PANES.map((k, i) => {
  const d = sunAt(STOPS[i]), o = HOME.clone().sub(V(0, BY, 0)), b = o.dot(d), s = -b + Math.sqrt(b * b - o.lengthSq() + (RD - .12) ** 2), m = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false, color: 0xd8d0c4, map: tex(canvas(256, 256, g => { if (k === null) return; const q = g.createRadialGradient(128, 128, 60, 128, 128, 127); q.addColorStop(0, '#ffd890'); q.addColorStop(.8, '#ffb860ee'); q.addColorStop(1, '#ff9a4000'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); glyph(g, k, 128, k ? 128 : 138, 58, '#3a1c08', 17); })) });
  const p = new T.Mesh(new T.PlaneGeometry(1, 1), m); p.position.copy(HOME).addScaledVector(d, s); p.lookAt(HOME); p.renderOrder = 6; p.k = k; scene.add(p); return p;
});
// Rayons de soleil : ils prennent sa direction et s'éteignent avec lui.
const beams = Array.from({ length: touch ? 6 : 11 }, (_, i) => { const m = new T.Mesh(new T.CylinderGeometry(.16 + i % 3 * .12, .3 + i % 3 * .16, 9, 20, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 0 }, t: U.t, s: { value: i * 2.3 } }, vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying vec3 n,v;uniform float k,t,s;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),2.2);float f=.7+.3*sin(t*.4+s+u.y*5.);gl_FragColor=vec4(vec3(1.,.78,.48)*k*e*f*smoothstep(0.,.35,u.y)*smoothstep(1.,.7,u.y)*smoothstep(.4,2.2,length(v)),1.);}' })); m.off = V(Math.sin(i * 2.4) * (.8 + i * .28), 0, Math.cos(i * 2.4) * (.8 + i * .28) - .6); m.renderOrder = 5; m.frustumCulled = false; scene.add(m); return m; });

hot(.8, .8, .3, helm.position.x, helm.position.y, helm.position.z, scene, 'decor', () => steer()); // le volant se touche aussi dans la salle
mergeStatic(M, [helm, rim, door, ...door.children, P.coat, P.table, P.vent, P.stake, P.pod, P.fruit, P.drop, P.lock]);
// Le volant : il amène le soleil à la position suivante, puis la serre reprend sa dérive. Un nouveau coup pendant qu'elle tourne va une position plus loin.
export function steer() { if (S.stage >= rules.LAST || game.state.dark) return; const from = W.to ?? W.p, lap = Math.floor(from), n = lap + (STOPS.find(p => p > from - lap + .025) ?? STOPS[0] + 1); if (n - W.p > .95) return; W.to = n; W.spin += PI / 2; sound.servo(); }
setup({
  home: HOME, stations: ST,
  onKey(st, k) { const i = k - 1; if (st === 'water' && /^[1-9]$/.test(k)) act('pipe', i); else if (st === 'dose') { if (/^[1-4]$/.test(k)) act('dose', i); else if (k === 'l') act('feed'); } else if (st === 'air' && /^[1-4]$/.test(k)) act('air', i); else if (st === 'shut' && /^[1-9]$/.test(k)) act('shutter', i); else if (st === 'door' && /^[1-4]$/.test(k)) act('leaf', i); }
});
addEventListener('keydown', e => { if (e.key === 'h' && S.on && !e.metaKey && !e.ctrlKey && $('docs-all').hidden) steer(); });
setupHud({ quest: { hint: () => rules.lead(game.state), docs: () => game.state.docs }, tools: [['helm', null, steer, () => S.stage < rules.LAST && !game.state?.dark, true]] }); setupSearch({ items: P.items, once: true });
setupMind(mind);

const isDay = () => sunAt(W.p, S1).y > .03;
function show(s, now) { setPipes(s.pipes, now, s.fitted); knobs.forEach(k => k.show()); airShow.redraw(); slats.forEach(g => g.l.redraw()); fitted.visible = !!s.handle; shutters.forEach((o, i) => { o.want = s.shut >> i & 1; if (now) o.set(o.want); }); P.showProps(s, now); }
const SOUND = { pipe: () => sound.valve(), dose: () => sound.click(), feedBad: () => { sound.clunk(); sound.low(); }, fed: () => { sound.clunk(); sound.bloom(); }, airBad: () => sound.low(), airBack: () => sound.low(), air: () => { sound.pump(); later(1.1, () => sound.puff()); later(1.6, () => sound.clunk()); }, water: () => { sound.valve(); sound.water(); }, cut: () => { sound.click(); later(.2, () => sound.wood(1)); }, fitted: () => { sound.clunk(); later(.3, () => sound.chime(1)); }, pod: () => { sound.low(); later(.7, () => sound.wood(2)); later(1.3, () => sound.chime(2)); }, drawer: () => { sound.click(); later(.3, () => sound.wood(0)); }, handle: () => sound.ratchet(), shutter: () => sound.servo(), dark: () => { sound.servo(); later(1, () => sound.low()); later(2.4, () => sound.shine()); }, take: () => sound.chime(2), nope: () => sound.click(), leafBad: () => sound.low(), leave: () => sound.shine() };
function change(s, prev, ev) {
  const [k] = ev.split('.'); show(s); if (JSON.stringify(s.bag) !== JSON.stringify(prev.bag)) showBag(); if (k === 'read' || k === 'reread') return; SOUND[k]?.();
  if (ev === 'pipe' && rules.flow(s.pipes).wet.size > rules.flow(prev.pipes).wet.size) sound.drop(); if (ev === 'fed' || ev === 'feedBad') feeder.push = 1; if (ev === 'fed') W.boost = 1; if (ev === 'leaf' || ev === 'leafBad' || ev === 'leave') { const n = s.door.at(-1) ?? 0; if (ev === 'leaf') P.flash(n); sound.chime(n); }
  if (ev === 'key' || ev === 'air' || ev === 'airBad' || ev === 'airBack') { const n = ev === 'key' ? s.keys.at(-1) : rules.AIR.at(-1); airKeys[n].lit = 1; sound.chime(n); }
  const line = ev === 'feedBad' && isDay() ? 'feedDay' : ev; if (Array.isArray(t('lines.' + line)) && (ev !== 'shutter' || prev.shut === rules.SHUT_START)) { hush(); say(line); }
  if (ev === 'leave') { shut(); resetSearch(); leave(); later(.3, () => { C.tp.copy(HOME); C.ty = Math.round((C.ty - .4) / (2 * PI)) * 2 * PI + .4; C.tx = .18; W.boost = 1; }); later(5.4, () => { sound.pump(); W.exit = 1; C.ty += PI - .4; C.tx = 0; }); later(9, () => { C.tp.set(0, 1.55, 2.6); }); }
}
function begin(s) { Object.assign(W, { p: STOPS[1], to: null, exit: 0, gate: 0, dark: 0, boost: 0 }); show(s, true); W.wet = s.water; resetSearch(); }

function step(d, now) {
  U.t.value = now; const s = game.state;
  // l'heure ne change que d'un coup de volant : personne n'attend, et rien ne s'efface tout seul
  if (W.to !== null) { W.p += Math.min(d * .16, Math.max(.0004, (W.to - W.p) * d * 3.2)); if (W.p > W.to - .001) { W.p = W.to % 1; W.to = null; } }
  sunAt(W.p, U.sun.value); rim.rotation.z = damp(rim.rotation.z, -W.spin, 4, d);
  shutters.forEach(o => o.set(damp(o.fold < 0 ? 0 : o.fold, o.want, 3.2, d))); const shut = shutters.reduce((a, o) => a + o.fold, 0) / 9; W.open = 1 - shut; U.open.value = clamp(1 - shut * 1.06, 0, 1);
  const y = U.sun.value.y, day = T.MathUtils.smoothstep(y, -.06, .16); W.day = day; const lit = day * W.open; U.day.value = lit;
  sun.position.copy(U.sun.value).multiplyScalar(13).add(sun.target.position); sun.intensity = 4.2 * day; sun.color.setHex(0xffe9cc).lerp(WARM, 1 - T.MathUtils.smoothstep(y, .05, .5)); sun.castShadow = day > .01;
  W.dark = damp(W.dark, s.dark, .8, d); W.boost = damp(W.boost, 0, .35, d); W.glow = damp(W.glow, Math.max((1 - day), 1 - W.open), 1.4, d); U.glow.value = W.glow * (s.water ? 1 : .55) * (1 + W.boost * 1.4 + W.dark * .9);
  giant.intensity = W.open * (.35 + .5 * (1 - day)); fill.intensity = .06 + lit * 1.7 + (1 - day) * W.open * .2; scene.environmentIntensity = .06 + lit * 1.15 + (1 - day) * W.open * .12;
  for (const b of beds) { const night = clamp(W.glow * 1.25 - .15, 0, 1); b.bloom.value = damp(b.bloom.value, night, 1.6, d); const g = b.bloom.value * (.75 + W.boost * 1.2 + W.dark * .8) * (1 + .06 * Math.sin(now * 1.3 + b.k)); b.m.emissiveIntensity = g * 1.5; b.light.intensity = g * 3.2; b.group.forEach(({ f, h }, i) => { h.material.opacity = g * .30; f.rotation.y += Math.sin(now * .5 + i) * .0003; }); }
  panes.forEach((p, i) => { const q = Math.max(0, 1 - Math.abs(W.p - STOPS[i]) / .028); p.material.opacity = p.k === null ? 0 : Math.min(1, q * 1.6) * W.open; }); beams.forEach((b, i) => { b.material.uniforms.k.value = lit * .034; b.visible = lit > .02; b.quaternion.setFromUnitVectors(UP, U.sun.value); b.position.copy(b.off).addScaledVector(U.sun.value, 3.6); b.position.y += .4 + i % 2 * .3; });
  W.wet = damp(W.wet, s.water, .7, d); P.stepProps(d, s, 1 - lit, s.dark); updateSearch(d); updateBlobs(now, W.wet); updateSky(now);
  // pièces mobiles
  pipes.forEach(g => { g.turn.rotation.z = damp(g.turn.rotation.z, g.k * PI / 2, 12, d); g.water.opacity = damp(g.water.opacity, g.wet * .9, 6, d); g.water.emissiveIntensity = g.water.opacity * (.55 + .12 * Math.sin(now * 3)); });
  knobs.forEach((k, i) => { k.rotation.z = damp(k.rotation.z, -s.doses[i] * PI / 3.5, 12, d); }); feeder.push = damp(feeder.push || 0, 0, 5, d); feeder.b.position.z = .03 - feeder.push * .03;
  airKeys.forEach(k => { k.lit = damp(k.lit, 0, 3, d); k.material.emissiveIntensity = k.lit * 2; k.position.y = .075 - k.lit * .02; });
  W.gate = damp(W.gate || 0, W.exit ? 1 : 0, 1.1, d); door.children.forEach(g => { g.position.x = g.s * (.36 + W.gate * .72); }); exit.intensity = W.gate * 7; beyond.material.color.setRGB(1.25 * W.gate, 1.05 * W.gate, .78 * W.gate);
}
await launch({ id: 'afterglow', rules, change, begin, ending: 14, step, test: { W, steer, STOPS, P, toFind: { shears: P.shears, tube: P.stake.tube, crank: P.crank, fruit: P.fruit, key: P.key, letter: P.letter, card: P.card, book: P.book, marks: P.marks } }, savings: [() => { sun.shadow.mapSize.setScalar(1024); sun.shadow.map?.dispose(); sun.shadow.map = null; }, () => beams.forEach(b => { b.material.uniforms.k = { value: 0 }; })] });
