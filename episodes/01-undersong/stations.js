// Les quatre postes à manipuler et leurs documents.
import * as T from 'three';
import { V, PI } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh, cyl, box, label, txt, act } from '../../engine/build.js';
import { say, read } from '../../engine/hud.js';
import { t, lang } from '../../engine/i18n.js';
import { S, COL } from './state.js';
import { DUO, FUSES, BALLASTS, KEYPAD, MARKS } from './rules.js';
import { M } from './materials.js';
import { RR, CY, bolts, crates } from './room.js';
import { tapFuse, pull, turn, sing, press } from './puzzles.js';

export const ST = {
  fuse: {at: V(-2.1, 1.5, -.46), n: V(1, .02, 0), w: 1.72, h: 1.45}, valve: {at: V(2.1, 1.5, -.46), n: V(-1, .02, 0), w: 1.72, h: 1.45},
  sonar: {at: V(0, 1.42, -3.5), n: V(0, .16, 1), w: 2.1, h: 2.5}, hatch: {at: V(-1.6, 1.45, 3.75), n: V(0, 0, -1), w: 1.15, h: 1.2, max: 3}
};
const caps = key => t(key).toLocaleUpperCase(lang);
const board = (st, x, ry, w, h) => { const g = new T.Group(); g.position.set(x, 1.5, -.67); g.rotation.y = ry; scene.add(g); act(mesh(box(w, h, .12, .03), M.panel, 0, 0, 0, g), st); for (const a of [-1, 1]) for (const b of [-1, 1]) mesh(cyl(.02, .03, 6), M.brass, a * (w / 2 - .05), b * (h / 2 - .05), .065, g).rotation.x = PI / 2; return g; };

// 1. fusibles
export const fuseObj = [];
const FB = board('fuse', -2.16, PI / 2, 1.12, 1.05), glassM = new T.MeshStandardMaterial({color: 0xbfe8dd, transparent: true, opacity: .35, roughness: .08, metalness: .1, envMapIntensity: 4});
FUSES.forEach((_, i) => {
  const x = -.375 + i * .25; mesh(box(.19, .5, .05), M.dark, x, .14, .07, FB);
  for (const y of [.35, -.07]) mesh(box(.1, .06, .1), M.brass, x, y, .1, FB);
  const l = label(.22, .055, 900, (g, w, h) => { g.fillStyle = '#e8efe6'; g.fillRect(0, 0, w, h); txt(g, caps('room.circuits.' + i), w / 2, h / 2 + 2, 38, '#12282b'); }, .06); l.position.set(x, -.17, .065); FB.add(l);
  const f = new T.Group(); f.position.set(x, .14, .13); FB.add(f); mesh(cyl(.047, .22), glassM, 0, 0, 0, f); mesh(cyl(.007, .24), M.brass, 0, 0, 0, f); for (const y of [-.14, .14]) mesh(cyl(.054, .08), M.brass, 0, y, 0, f);
  f.tag = label(.13, .085, 1000, (g, w, h, a = S.fuses[i]) => { g.fillStyle = '#f4f1e4'; g.fillRect(0, 0, w, h); txt(g, a + ' A', w / 2, h / 2 + 3, 66, '#a62b12'); }, .05); f.tag.material.color.setHex(0xb4b4ac); f.tag.position.z = .058; f.add(f.tag);
  act(f, 'fuse', () => tapFuse(i)); act(mesh(new T.BoxGeometry(.2, .5, .1), new T.MeshBasicMaterial({visible: false}), 0, 0, 0, f), 'fuse', () => tapFuse(i)); fuseObj.push(f);
});
export const lever = new T.Group(); lever.position.set(0, -.36, .08); FB.add(lever); mesh(cyl(.05, .5), M.dark, 0, 0, 0, lever).rotation.z = PI / 2;
{ const a = new T.Group(); lever.add(a); mesh(box(.05, .05, .2), M.pipe, 0, 0, .12, a); mesh(cyl(.035, .3), M.red, 0, 0, .23, a).rotation.z = PI / 2; act(mesh(new T.BoxGeometry(.6, .22, .32), new T.MeshBasicMaterial({visible: false}), 0, 0, .1, a), 'fuse', pull); lever.rotation.x = -.6; }
{ const l = label(.34, .05, 900, (g, w, h) => { g.fillStyle = '#c8371f'; g.fillRect(0, 0, w, h); txt(g, t('room.mainSwitch'), w / 2, h / 2 + 2, 36, '#fff'); }, .08); l.position.set(0, -.475, .065); FB.add(l); }
export const spark = new T.PointLight(0x9fd8ff, 0, 5); spark.position.set(-1.7, 1.6, -.67); scene.add(spark);

// 2. ballasts
export const wheels = [], gauges = [];
const VB = board('valve', 2.16, -PI / 2, 1.12, 1.05);
BALLASTS.forEach((_, i) => {
  const x = -.35 + i * .35; mesh(new T.TorusGeometry(.135, .02, 14, 48), M.brass, x, .26, .08, VB);
  const g = label(.27, .27, 1000, (c, w, h, v = 0) => {
    c.fillStyle = '#eef3ea'; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill();
    if (DUO) { // cadran noyé : à deux, seule la surface lit les pressions
      c.fillStyle = '#26403f'; c.fill(); c.fillStyle = '#0d2526'; c.beginPath(); c.moveTo(0, h * .42); for (let k = 0; k <= 20; k++) c.lineTo(k / 20 * w, h * (.42 + .02 * Math.sin(k * 1.3 + i))); c.lineTo(w, h); c.lineTo(0, h); c.fill(); c.globalCompositeOperation = 'destination-in'; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
      txt(c, caps('room.ballasts.' + i), w / 2, h * .25, 30, '#b9cbc4'); return;
    }
    for (let k = 0; k <= 10; k++) { const a = (.75 + k * .15) * PI; c.strokeStyle = '#132b2e'; c.lineWidth = 5; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * w * .43, h / 2 + Math.sin(a) * w * .43); c.lineTo(w / 2 + Math.cos(a) * w * .37, h / 2 + Math.sin(a) * w * .37); c.stroke(); txt(c, k, w / 2 + Math.cos(a) * w * .29, h / 2 + Math.sin(a) * w * .29, 30, '#132b2e'); }
    txt(c, caps('room.ballasts.' + i), w / 2, h * .635, 30, '#132b2e'); const a = (.75 + v * .15) * PI; c.strokeStyle = '#d23a1a'; c.lineWidth = 8; c.beginPath(); c.moveTo(w / 2 - Math.cos(a) * 18, h / 2 - Math.sin(a) * 18); c.lineTo(w / 2 + Math.cos(a) * w * .35, h / 2 + Math.sin(a) * w * .35); c.stroke(); c.fillStyle = '#132b2e'; c.beginPath(); c.arc(w / 2, h / 2, 12, 0, 7); c.fill();
  }, .05); g.material.color.setHex(0xb4b8b2); g.material.transparent = true; g.position.set(x, .26, .068); g.v = 0; VB.add(g); gauges.push(g);
  const w = new T.Group(); w.position.set(x, -.2, .15); VB.add(w); mesh(new T.TorusGeometry(.125, .02, 14, 48), M.red, 0, 0, 0, w); for (let k = 0; k < 3; k++) { const s = mesh(cyl(.013, .24, 12), M.red, 0, 0, 0, w); s.rotation.z = k * PI / 3; } mesh(cyl(.035, .07), M.brass, 0, 0, 0, w).rotation.x = PI / 2; mesh(box(.03, .05, .03), M.panel, 0, .125, .012, w);
  mesh(cyl(.025, .16), M.pipe, x, -.2, .08, VB).rotation.x = PI / 2; mesh(cyl(.035, .3), M.pipe, x, .02, .06, VB);
  act(mesh(new T.CylinderGeometry(.17, .17, .1), new T.MeshBasicMaterial({visible: false}), 0, 0, 0, w), 'valve', () => turn(i)).rotation.x = PI / 2; w.a = 0; wheels.push(w);
  const cnt = label(.11, .075, 1000, (c, q, h, v = S.valves[i]) => { c.fillStyle = '#0c1d1f'; c.fillRect(0, 0, q, h); txt(c, v + ' / 5', q / 2, h / 2 + 2, 42, '#dff5ec'); }, .35); cnt.position.set(x, -.42, .067); VB.add(cnt); w.cnt = cnt;
});

// 3. pupitre sonar
export const keys = [];
const SB = new T.Group(); SB.position.set(0, .72, -3.35); scene.add(SB);
act(mesh(box(2.3, .1, .62, .03), M.panel, 0, 0, 0, SB), 'sonar').rotation.x = .42; mesh(box(2.1, .68, .3), M.dark, 0, -.38, -.1, SB);
const tilt = new T.Group(); tilt.rotation.x = .42; SB.add(tilt);
COL.forEach((c, i) => {
  const x = -.39 + i * .26; mesh(cyl(.105, .05, 40), M.dark, x, .06, .03, tilt);
  const m = new T.MeshStandardMaterial({color: c, roughness: .3, emissive: c, emissiveIntensity: .05}), k = mesh(cyl(.085, .07, 40), m, x, .09, .03, tilt); k.lit = 0; act(k, 'sonar', () => sing(i)); keys.push(k);
  for (let d = 0; d <= i; d++) { const p = new T.Mesh(new T.CircleGeometry(.009, 16), new T.MeshBasicMaterial({color: 0x071314})); p.position.set((d - i / 2) * .028, .0365, 0); p.rotation.x = -PI / 2; k.add(p); }
});
export const scr = label(.5, .36, 700, (g, w, h, now = 0) => {
  g.fillStyle = '#021012'; g.fillRect(0, 0, w, h); if (S.stage < 1) return; g.strokeStyle = '#1d6f63'; g.lineWidth = 2; for (let r = 40; r < 170; r += 40) { g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.stroke(); }
  const a = now * 1.6; for (let i = 0; i < 24; i++) { g.strokeStyle = `rgba(120,255,215,${.5 * (1 - i / 24)})`; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a - i * .03) * 120, h / 2 + Math.sin(a - i * .03) * 120); g.stroke(); }
  if (S.stage === 2) { g.fillStyle = '#c8ffe9'; for (let i = 0; i < 14; i++) g.fillRect(w / 2 - 60 + i * 9, h / 2 - 45 + Math.sin(i * .5 + now) * 8, 7, 5 + 9 * Math.sin(i / 13 * PI)); }
  txt(g, S.stage < 2 ? t('screen.fault') : S.stage === 2 ? t('screen.emitter') + ' ' + S.played.map(() => '● ').join('') + '○ '.repeat(5 - S.played.length) : t('screen.contact'), w / 2, h - 20, 26, '#9dffdf');
}, 1.1); scr.position.set(-.82, .058, 0); scr.rotation.x = -PI / 2; tilt.add(scr);
// documents posés dans la salle : chacun ouvre sa fiche sans quitter le poste des yeux
export const papers = [];
function paper(i, p, x, y, z, w = .32, h = .44) {
  const g = new T.Group(); g.position.set(x, y, z); p.add(g); mesh(box(w + .04, h + .04, .025), M.crate, 0, 0, 0, g); mesh(box(.12, .05, .04), M.brass, 0, h / 2, .02, g);
  const l = label(w, h, 900, (c, W, H) => { c.fillStyle = '#efecd9'; c.fillRect(0, 0, W, H); txt(c, t('room.papers.' + i), W / 2, 62, 46, '#a62b12'); c.fillStyle = '#29464a99'; for (let k = 0; k < 9; k++) c.fillRect(30, 112 + k * 30, (W - 60) * (.6 + .4 * Math.abs(Math.sin(k * 7 + i))), 7); }, .04); l.material.color.setHex(0xb8b8b0); l.position.z = .016; g.add(l);
  act(g, ['fuse', 'valve', 'sonar', 'hatch'][i], () => read(i)); papers[i] = g;
}
paper(0, FB, -.86, .05, .04); mesh(box(.3, .05, .03), M.dark, -.65, .05, 0, FB); paper(1, VB, .86, .05, .04); mesh(box(.3, .05, .03), M.dark, .65, .05, 0, VB);
paper(2, tilt, .8, .075, .02, .34, .4); papers[2].rotation.x = -PI / 2;

// 4. sas
export const door = new T.Group(); door.position.set(-.95, CY + .05, 3.98); scene.add(door);
act(mesh(cyl(.95, .16, 64), M.dark, .95, 0, 0, door), 'hatch').rotation.x = PI / 2; act(mesh(new T.SphereGeometry(.9, 48, 20, 0, 2 * PI, 0, .5), M.panel, .95, 0, .72, door), 'hatch').rotation.x = -PI / 2;
mesh(new T.TorusGeometry(.97, .07, 16, 72), M.brass, 0, CY + .05, 3.93); bolts(16, 1.12, 0, CY + .05, 3.93, .03);
export const dw = new T.Group(); dw.position.set(.95, 0, -.24); door.add(dw); act(mesh(new T.TorusGeometry(.3, .03, 14, 56), M.red, 0, 0, 0, dw), 'hatch'); for (let k = 0; k < 3; k++) mesh(cyl(.018, .6, 12), M.red, 0, 0, 0, dw).rotation.z = k * PI / 3; mesh(cyl(.05, .2), M.brass, 0, 0, .06, dw).rotation.x = PI / 2;
const KP = new T.Group(); KP.position.set(-1.42, 1.5, 3.86); KP.rotation.y = PI; scene.add(KP); act(mesh(box(.56, .78, .1, .03), M.panel, 0, 0, 0, KP), 'hatch');
const glyph = (g, k, x, y, r, col, w = 6) => { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); if (k === 1) g.arc(x, y, r, 0, 7); else { const n = [3, 0, 4, 4][k], o = [-PI / 2, 0, PI / 4, 0][k]; for (let i = 0; i < n; i++) g.lineTo(x + Math.cos(o + i * 2 * PI / n) * r * 1.15, y + Math.sin(o + i * 2 * PI / n) * r * 1.15); g.closePath(); } g.stroke(); };
export const disp = label(.46, .2, 1000, (g, w, h, bad) => { g.fillStyle = '#031113'; g.fillRect(0, 0, w, h); KEYPAD.forEach((k, i) => { const x = 62 + i * 112; if (DUO) txt(g, i + 1, x, 50, 40, S.stage < 1 ? '#0c2c2c' : '#3f8a7c'); else glyph(g, k, x, 48, 24, S.stage < 1 ? '#0c2c2c' : '#7fe8d2'); txt(g, bad ? '×' : S.typed[i] || '–', x, 138, 90, bad ? '#ff6a4d' : '#d9fff2'); }); }, 1); disp.position.set(0, .25, .056); KP.add(disp);
paper(3, KP, .5, .02, 0, .26, .34);
['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].forEach((s, i) => { const g = new T.Group(); g.position.set(-.15 + (i % 3) * .15, .07 - Math.floor(i / 3) * .125, .06); KP.add(g); mesh(box(.13, .105, .04), M.dark, 0, 0, 0, g); const l = label(.11, .085, 800, (c, w, h) => { txt(c, s, w / 2, h / 2 + 3, 58, '#eafff6'); }, .5); l.material.transparent = true; l.position.z = .022; g.add(l); act(g, 'hatch', () => press(s, g)); });
// marques phosphorescentes, visibles seulement à la lumière de la créature
export const marks = MARKS.map(([k, d], i) => {
  const [deg, z] = [[172, 2], [109, -2], [12, 2], [62, 2]][i];
  const o = label(.72, .5, 500, (g, w, h) => { g.shadowColor = '#4ff'; g.shadowBlur = 22; glyph(g, k, w * .29, h * .53, 58, '#9ffcff', 13); txt(g, d, w * .72, h * .53, 190, '#9ffcff'); });
  o.material = new T.MeshBasicMaterial({map: o.material.map, transparent: true, opacity: 0, depthWrite: false, color: new T.Color(1.7, 2.5, 2.8)}); const a = deg * PI / 180, r = RR - .32; o.position.set(Math.cos(a) * r, CY + Math.sin(a) * r, z);
  o.lookAt(0, 1.55, .6); scene.add(o); return o;
});

crates.forEach((c, i) => act(c, 'decor', () => { c.kick = 1; say(i === 2 ? 'helmet' : 'crate'); }));
