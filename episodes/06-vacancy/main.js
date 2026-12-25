// Vacancy, épisode 6 : une chambre de motel à fouiller. Aucun objectif affiché, aucun repère, et plusieurs pistes ouvertes à la fois.
import { S, V, PI, clamp, later } from '../../engine/core.js';
import { scene, environment, grade, R } from '../../engine/render.js';
import { mergeStatic, canvas, tex } from '../../engine/build.js';
import { C, setup, leave, focus } from '../../engine/player.js';
import { setupHud, say, hush, shut } from '../../engine/hud.js';
import { setupMind } from '../../engine/mind/index.js';
import { setupSearch, updateSearch, showBag, resetSearch, examine, hand } from '../../engine/search.js';
import { sound } from '../../engine/sound.js';
import { t } from '../../engine/i18n.js';
import { launch, act, game } from '../../engine/game.js';
import * as rules from './rules.js';
import mind from './mind.js';
import { M, HZ } from './materials.js';
import { NEON, beam, updateNeon } from './neon.js';
import { bed, drawer, lamp, fan, drapes, heater, dim, updateRoom } from './room.js';
import { ST, frame, vault, doors, top, wheels, hotTap, loose, hung, door, leaf, flap, bulb, lever, you, reveal, settle, shake, updateThings, toFind } from './things.js';
import { items } from './items.js';
import * as T from 'three';

const HOME = V(.35, 1.58, .62), dawn = new T.PointLight(0xffd2a0, 0, 9, 1.2); dawn.position.set(-1.1, 1.5, HZ + .6); scene.add(dawn);
// Derrière la porte : l'aube, la mer, le phare du tableau
const morning = canvas(1024, 1956, (g, w, h) => {
  const q = g.createLinearGradient(0, 0, 0, h * .56); q.addColorStop(0, '#5d7f9c'); q.addColorStop(.55, '#d8a98e'); q.addColorStop(1, '#ffd9a0'); g.fillStyle = q; g.fillRect(0, 0, w, h * .56); const m = g.createLinearGradient(0, h * .56, 0, h * .7); m.addColorStop(0, '#e9b98a'); m.addColorStop(1, '#3d6470'); g.fillStyle = m; g.fillRect(0, h * .56, w, h * .14);
  g.fillStyle = '#ffedc4'; g.beginPath(); g.arc(w * .3, h * .55, 60, PI, 2 * PI); g.fill(); for (let i = 0; i < 160; i++) { g.globalAlpha = .4; g.fillStyle = i % 2 ? '#ffe3b0' : '#2f5560'; const y = h * (.565 + .13 * Math.random()); g.fillRect(w * .3 + (Math.random() - .5) * w * (i % 2 ? .3 : 1.6), y, 30 + Math.random() * 90, 3); } g.globalAlpha = 1;
  g.fillStyle = '#2c3438'; g.beginPath(); g.moveTo(w, h * .52); g.quadraticCurveTo(w * .78, h * .53, w * .56, h * .6); g.lineTo(w, h * .62); g.fill(); g.fillStyle = '#f3ead6'; g.beginPath(); g.moveTo(w * .765, h * .54); g.lineTo(w * .775, h * .4); g.lineTo(w * .815, h * .4); g.lineTo(w * .825, h * .54); g.fill(); g.fillStyle = '#a8392c'; g.fillRect(w * .772, h * .43, w * .046, h * .025); g.fillRect(w * .77, h * .485, w * .05, h * .025); g.fillRect(w * .774, h * .38, w * .042, h * .02);
  const r = g.createLinearGradient(0, h * .7, 0, h); r.addColorStop(0, '#6b5f58'); r.addColorStop(1, '#2e2a2c'); g.fillStyle = r; g.fillRect(0, h * .7, w, h * .3); g.fillStyle = '#ffd9a055'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(Math.random() * w, h * (.74 + .24 * Math.random()), 60 + Math.random() * 130, 8 + Math.random() * 16, 0, 0, 7); g.fill(); }
});
const beyond = new T.Mesh(new T.PlaneGeometry(1.1, 2.1), new T.MeshBasicMaterial({ color: 0x000000, map: tex(morning) })); beyond.position.set(-1.1, 1.05, HZ - .012); beyond.rotation.y = PI; scene.add(beyond);
grade({ dark: [.94, .93, 1.12], light: [1.06, 1, .93], sat: 1.12, edge: 1.0, fringe: .008, exposure: 1.1, glow: .5 });
environment(0x120d14, [[0xffb070, 4, -2, 1.5, -2, 1, 1, 1], [0xff5070, 2.4, -6, 1, 1, .1, 2, 3], [0x4aa0ff, 2.4, -6, -1.5, 1, .1, 1.6, 3], [0x5a4a44, 1, 0, 5, 0, 8, .1, 8], [0x3a2a28, 1, 0, -4, 0, 8, .1, 8]], .5);
mergeStatic(M, [bed, drawer, lamp, fan, heater, frame, vault, doors[0], doors[1], top, ...wheels, hotTap, loose, hung, door, leaf, flap, you, ...drapes, bulb, lever, beyond]);

setup({ home: HOME, stations: ST, onKey(st, k) { if (!/^\d$/.test(k)) return; if (st === 'phone') act('dial', +k); else if (st === 'safe') act('safe', +k); else if (st === 'case' && k >= 1 && k <= 3) act('wheel', k - 1); } });
setupHud({ quest: { hint: () => rules.lead(game.state), docs: () => game.state.docs } }); setupSearch({ items }); setupMind(mind);

const SOUND = { press: () => sound.chime(1), wheel: () => sound.ratchet(), channel: () => sound.zap(), eye: () => sound.zap(), caseOpen: () => { sound.clunk(); sound.click(); }, safeNo: () => sound.low(), safeOpen: () => { sound.chime(4); later(.3, () => sound.clunk()); }, drawer: () => sound.clunk(), cord: () => { sound.click(); later(.4, () => sound.note(3)); }, reception: () => sound.note(2), dialNo: () => sound.low(), out: () => sound.shine(), nope: () => sound.click(), dead: () => sound.click(), noHandle: () => sound.grind(), slotShut: () => sound.grind(), leave: () => sound.clunk() };
let gone = 0, awake = 0;
function change(s, prev, ev) {
  reveal(s); showBag(); (SOUND[ev] || SOUND[ev.split('.')[0]])?.();
  if (/^(lamp|fan|tv)\./.test(ev)) sound.click(); if (ev.startsWith('curtain') || ev.startsWith('closet')) sound.puff(); if (ev.startsWith('take')) sound.chime(2); if (ev.startsWith('water.1')) sound.water();
  if (ev === 'wheel' || ev === 'caseOpen') s.wheels.forEach((v, i) => { if (v !== prev.wheels[i]) wheels[i].kick = 1; });
  if (ev === 'shake' || ev === 'shakeAgain') { shake(); sound.servo(); later(1, () => sound.servo()); hand.item = null; showBag(); if (ev === 'shake') C.shake = .5; }
  if (Array.isArray(t('lines.' + ev))) { hush(); say(ev); }
  if (ev === 'leave') { shut(); resetSearch(); leave(); C.tp.set(-.75, 1.58, .35); C.ty = C.y + Math.atan2(Math.sin(PI + .12 - C.y), Math.cos(PI + .12 - C.y)); C.tx = 0; gone = .01; }
}
function begin(s) { gone = 0; awake = 0; NEON.vacant = 0; NEON.open = s.curtain; dawn.intensity = 0; beyond.material.color.setRGB(0, 0, 0); reveal(s); settle(s); resetSearch(); }
function step(d, now) {
  const s = game.state; updateNeon(now, d, s); updateRoom(d, s, now); updateThings(d, now, s, { x: C.p.x, z: C.p.z, ry: C.y + PI }); updateSearch(d);
  // les yeux s'ouvrent : la chambre sort du noir
  awake = Math.min(1, awake + (S.on ? d * .5 : 1)); R.toneMappingExposure = 1.1 * awake;
  if (S.on && S.focus === 'wall' && !s.seen && rules.readable(s) && NEON.blue > .85 && NEON.open > .8) act('see');
  if (gone) { gone += d; NEON.vacant = clamp((gone - 3) * 2, 0, 1); const o = clamp((gone - 4.2) / 4, 0, 1), e = o * o * (3 - 2 * o); leaf.rotation.y = -e * 1.7; beyond.material.color.setRGB(1.9 * e, 1.75 * e, 1.6 * e); dawn.intensity = 22 * e; dim.intensity += e * .7; if (gone > 9) C.tp.set(-1.05, 1.58, 1.25); }
}
await launch({ id: 'vacancy', rules, change, begin, ending: 14, step, test: { focus, examine, NEON, toFind }, savings: [() => { beam.shadow.mapSize.setScalar(1024); beam.shadow.map?.dispose(); beam.shadow.map = null; }, () => { lamp.light.castShadow = false; }] });
