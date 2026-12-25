// Curio, épisode 7 : le cabinet d'un ébéniste, plein de meubles à secrets. Un jeu à fouiller, comme Vacancy.
import * as T from 'three';
import { S, V, PI, clamp, damp, later } from '../../engine/core.js';
import { scene, environment, grade } from '../../engine/render.js';
import { mergeStatic, mesh, canvas, tex, act as touchable } from '../../engine/build.js';
import { hot } from '../../engine/props.js';
import { C, setup, leave, focus } from '../../engine/player.js';
import { setupHud, say, hush, shut } from '../../engine/hud.js';
import { setupMind } from '../../engine/mind/index.js';
import { setupSearch, updateSearch, showBag, resetSearch, examine } from '../../engine/search.js';
import { sound } from '../../engine/sound.js';
import { t } from '../../engine/i18n.js';
import { launch, act, game } from '../../engine/game.js';
import * as rules from './rules.js';
import mind from './mind.js';
import { M, HX, HZ, WIN, DOOR, grain } from './materials.js';
import { group, B, outside, sun, fill, updateRoom } from './room.js';
import * as F from './furniture.js';
import { desk, revealDesk, settleDesk, updateDesk, mini, doll } from './desk.js';
import { items } from './items.js';

// La porte : un soleil de marqueterie, en trente-deux carreaux qui savent pivoter
const door = group(DOOR.x, 0, HZ - .01, PI), COLS = 4, ROWS = 8, tw = DOOR.w / COLS, th = DOOR.h / ROWS, art = tex(canvas(1024, 2048, (g, w, h) => {
  grain(g, 0, 0, w, h, '#4a2616', '#1c0b05', 1, 90); const X = w / 2, Y = h * .4; for (let i = 0; i < 32; i++) { g.save(); g.beginPath(); g.moveTo(X, Y); const a = i * PI / 16, L = 1600; g.lineTo(X + Math.cos(a) * L, Y + Math.sin(a) * L); g.lineTo(X + Math.cos(a + PI / 16) * L, Y + Math.sin(a + PI / 16) * L); g.clip(); g.translate(X, Y); g.rotate(a + PI / 32); grain(g, 0, -330, L, 660, ['#b87840', '#7a4020', '#d3a262', '#8d5230'][i % 4], '#2c1408', 0, 60); g.restore(); }
  g.lineWidth = 9; g.strokeStyle = '#d9b45e'; for (const r of [150, 176, 420]) { g.beginPath(); g.arc(X, Y, r, 0, 7); g.stroke(); } g.fillStyle = '#e9efe6'; g.beginPath(); g.arc(X, Y, 146, 0, 7); g.fill(); for (let i = 0; i < 16; i++) { g.save(); g.translate(X, Y); g.rotate(i * PI / 8); g.fillStyle = i % 2 ? '#d9b45e' : '#dfe9e6'; g.beginPath(); g.moveTo(-26, -186); g.lineTo(0, -400); g.lineTo(26, -186); g.fill(); g.restore(); } g.strokeRect(30, 30, w - 60, h - 60);
}));
const tileM = new T.MeshStandardMaterial({ map: art, roughness: .34, envMapIntensity: 1.2 }), tiles = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const g = group((x + .5) * tw - DOOR.w / 2, (y + .5) * th, 0, 0, door); B(tw - .003, th - .003, .03, M.dark, 0, 0, 0, g, .004); const geo = new T.PlaneGeometry(tw - .004, th - .004), u = geo.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (x + u.getX(i)) / COLS, (y + u.getY(i)) / ROWS); mesh(geo, tileM, 0, 0, .0156, g); g.delay = Math.hypot(x - 1.5, (y - 4.6) * .8) * .22; g.x0 = g.position.x; tiles.push(g); }
for (const s of [-1, 1]) B(.1, DOOR.h + .1, .14, M.wood, s * (DOOR.w / 2 + .05), DOOR.h / 2, 0, door); B(DOOR.w + .3, .14, .18, M.wood, 0, DOOR.h + .07, 0, door); B(DOOR.w + .22, .016, .19, M.brass, 0, DOOR.h + .02, 0, door, .002); touchable(hot(DOOR.w, DOOR.h, .1, 0, DOOR.h / 2, .02, door), 'door', F.look('door'));
const dusk = new T.PointLight(0xffc98a, 0, 8, 1.2); dusk.position.set(DOOR.x, 1.5, HZ + .3); scene.add(dusk);
touchable(hot(.2, 1.8, WIN.w, -HX - .05, 1.55, WIN.z, scene), 'window', F.look('window')); touchable(hot(2 * HX - 1, .02, 2 * HZ - 1, 0, -.01, 0, scene), 'decor', F.look('floor'));

const HOME = V(.05, 1.62, .4), near = (o, y, n, w, h, z = 0) => ({ body: o, y, dir: V(...n), z, at: V(0, y, 0), n: V(...n), w, h });
const ST = {
  desk: { at: V(0, 1.0, -HZ + .75), n: V(0, .3, 1), w: 1.55, h: 1.35 }, chest: near(F.chest, .72, [0, .4, 1], .98, 1.95, .3), table: near(F.table, .76, [0, 1.5, 1], .86, .7), stand: near(F.stand, 1.12, [0, .12, 1], .62, 1.15), bench: near(F.bench, .9, [0, 1, 1], .9, .6, .05), blades: near(F.bench, 1.5, [0, 0, 1], 1.2, .84, -.25),
  chair: near(F.chair, .5, [0, .75, 1], .7, 1.05), screen: near(F.screen, .95, [0, .1, 1], 1.1, 1.7), frames: { at: V(1.5, 1.38, HZ), n: V(0, 0, -1), w: 1.08, h: .7 }, door: { at: V(DOOR.x, 1.15, HZ), n: V(0, 0, -1), w: 1.3, h: 2.2 }, window: { at: V(-HX, 1.55, WIN.z), n: V(1, 0, 0), w: 1.5, h: 1.7 }, mini: { at: V(0, .98, -HZ + .77), n: V(0, 1.25, 1), w: .96, h: .84 }
};
const UP = V(0, 1, 0); function aimStations() { for (const s of Object.values(ST)) if (s.body) { const r = s.body.rotation.y, p = s.body.position; s.at.set(p.x + Math.sin(r) * s.z, s.y, p.z + Math.cos(r) * s.z); s.n.copy(s.dir).applyAxisAngle(UP, r); } }
grade({ dark: [1.02, .96, .94], light: [1.05, 1, .92], sat: 1.12, edge: .95, fringe: .006, exposure: 1.08, glow: .34 });
environment(0x2a1c12, [[0xffd08a, 7, -6, 2, 1, .1, 3, 3], [0xffe6b8, 1.6, 0, 5, 0, 8, .1, 7], [0x3f8f7c, .8, 6, 1, 0, .1, 6, 8], [0xffa860, 1.3, 0, 2, -6, 5, 2, .1], [0x5a3018, 1, 0, -4, 0, 9, .1, 9]], .55);
F.settle(game.state ?? rules.fresh()); mergeStatic(M, [desk, F.chest, F.bench, F.screen, F.table, F.stand, F.chair, F.frames, door, ...tiles, outside.window, outside.door]);

setup({ home: HOME, stations: ST, onKey(st, k) { if (st === 'chest' && k >= 1 && k <= 7) act('drawer', k - 1); if (st === 'blades' && k >= 1 && k <= 6) act('strike', rules.BLADES[k - 1]); } });
setupHud({ quest: { hint: () => rules.lead(game.state), docs: () => game.state.docs } }); setupSearch({ items }); setupMind(mind);

const SOUND = { pull: () => sound.puff(), push: () => sound.clunk(), chest: () => { sound.clunk(); sound.ratchet(); later(.5, () => sound.chime(3)); }, table: () => { sound.click(); later(.25, () => sound.ratchet()); later(.8, () => sound.chime(2)); }, magnetNo: () => sound.tick(), crank: () => sound.ratchet(), mute: () => sound.click(), blades: () => { later(.5, () => sound.bloom()); }, slotNo: () => sound.low(), nope: () => sound.click(), slide: () => sound.grind(), toy: () => { sound.click(); later(.3, () => sound.chime(1)); }, missing: () => sound.click() };
let gone = 0;
function change(s, prev, ev) {
  F.reveal(s); revealDesk(s); showBag(); const [k] = ev.split('.'); (SOUND[ev] || SOUND[k])?.();
  if (k === 'screen' || k === 'chair') sound.puff(); if (k === 'take') sound.chime(2); if (k === 'desk') { sound.clunk(); later(.4, () => sound.ratchet()); later(1, () => sound.shine()); if (S.focus) focus('desk'); if (ev === 'desk.3') later(2.6, () => { if (S.on && S.focus === 'desk') focus('mini'); }); }

  if (ev === 'sing' || ev === 'crank') { F.sing(); sound.ratchet(); } if (ev === 'slide' || ev === 'leave') C.shake = .18;
  if (Array.isArray(t('lines.' + ev))) { hush(); say(ev); }
  if (ev === 'leave') { shut(); resetSearch(); later(1.6, () => { leave(); C.tp.set(DOOR.x, 1.6, .1); C.ty = C.y + Math.atan2(Math.sin(PI - C.y), Math.cos(PI - C.y)); C.tx = 0; }); gone = .01; }
}
function strike(r) { const b = F.blades.find(o => o.rank === r); b.kick = 1; sound.wood(r); }
F.blades.forEach(b => { const h = b.children.find(o => o.userData.st === 'blades'), f = h.userData.f; h.userData.f = () => { strike(b.rank); f(); }; });
function begin(s) { gone = 0; tiles.forEach(g => { g.rotation.y = 0; g.scale.setScalar(1); g.position.x = g.x0; }); outside.door.material.color.setRGB(0, 0, 0); dusk.intensity = 0; F.reveal(s); F.settle(s); revealDesk(s); settleDesk(s); aimStations(); resetSearch(); }
function step(d, now) {
  const s = game.state; updateRoom(now); F.updateFurniture(d, now, s); aimStations(); updateDesk(d, now, s, C.y + PI); updateSearch(d);
  fill.intensity = damp(fill.intensity, 1.9, 2, d);
  if (gone) { gone += d; let e = 0; for (const g of tiles) { const k = clamp((gone - 3.6 - g.delay) / 1.5, 0, 1), v = k * k * (3 - 2 * k); g.rotation.y = v * PI * .5; g.position.x = g.x0 + (Math.sign(g.x0) * (DOOR.w / 2 - (Math.abs(g.x0) > tw ? .02 : .055)) - g.x0) * v; e += v / tiles.length; } outside.door.material.color.setRGB(1.6 * e, 1.5 * e, 1.3 * e); dusk.intensity = 16 * e; if (gone > 8) C.tp.set(DOOR.x, 1.58, 1.7); }
}
await launch({ id: 'curio', rules, change, begin, ending: 14, step, test: { focus, examine, toFind: { frames: F.frames, ledger: F.toRead.ledger, under: F.toRead.under, magnet: F.magnet, toy: F.toy, crank: F.strapped, sun: F.sunMedal, moon: F.moonMedal, star: F.starMedal }, F, mini, doll }, savings: [() => { sun.shadow.mapSize.setScalar(1024); sun.shadow.map?.dispose(); sun.shadow.map = null; }] });
