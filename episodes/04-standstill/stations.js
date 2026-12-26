// Les mécanismes : la clé qui tombe, le coffre aux girouettes, les trois roues, les raccords du paratonnerre. Ce qu'on fouille est dans props.js.
import * as T from 'three';
import { V, PI, damp, clamp } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh, box, cyl, label, txt, act as touchable } from '../../engine/build.js';
import { paper, hot } from '../../engine/props.js';
import { say, hush, read as open } from '../../engine/hud.js';
import { thing } from '../../engine/search.js';
import { act, game } from '../../engine/game.js';
import { t, lang } from '../../engine/i18n.js';
import { M, FACE, HALF, TOP, sign } from './materials.js';
import { group, gear } from './tower.js';
import { GEARS, markAt, OPEN, set, keyY, KEY, BEAT } from './rules.js';

const caps = k => t(k).toLocaleUpperCase(lang), KX = -1.45, KZ = -1.75;
export const ST = {
  key: { at: V(KX, 1.55, KZ), n: V(.45, .02, 1), w: 1.7, h: 2, max: 2.6 }, sky: { at: V(.1, .86, FACE.z + .5), n: V(0, .42, 1), w: 1.45, h: 1.45, max: 2.6 },
  gears: { at: V(-HALF + .3, 1.42, .55), n: V(1, .02, 0), w: 2.35, h: 1.5, max: 3.1 }, wires: { at: V(HALF - .3, 1.45, .75), n: V(-1, .02, 0), w: 1.75, h: 2.35, max: 3 }
};
const s = () => game.state;
export const look = k => { hush(); say('look.' + k); }, read = k => { open(k); act('read', k); }, taken = i => s().took.includes(i), pick = i => taken(i) ? look('empty') : act('take', i);
export const sheet = (k, st, p, x, y, z, ry = 0, w = .3, h = .42) => { const o = paper(p, { title: () => caps('room.papers.' + k), seed: k.length, x, y, z, w, h, board: M.wood, clip: M.brass, st, open: () => read(k), ink: '#7a2a16' }); o.rotation.y = ry; return o; };

// 1. la clé, la poutre, la grille
export const key = group(KX, 0, KZ); mesh(new T.TorusGeometry(.06, .015, 12, 32), M.brass, 0, .13, 0, key); mesh(cyl(.014, .22, 14), M.brass, 0, 0, 0, key); mesh(cyl(.021, .02, 14), M.brass, 0, .065, 0, key); mesh(box(.07, .03, .014, .003), M.brass, .035, -.09, 0, key); mesh(box(.05, .022, .014, .003), M.brass, .025, -.05, 0, key);
key.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive.setHex(0xffa030); o.material.emissiveIntensity = .5; } }); hot(1.1, .3, 1.1, KX, .1, KZ, scene, 'decor', () => look(s().t > KEY.from && !taken('key') ? 'grate' : 'grateEmpty')); hot(1.5, .5, .5, KX - .4, KEY.top - .1, KZ, scene, 'key', () => look('nail')); hot(.45, .55, .45, 0, 0, 0, key, 'key', () => act('take', 'key'));
mesh(box(1.5, .12, .16), M.beam, KX - .5, KEY.top - .22, KZ); mesh(cyl(.012, .16, 8), M.iron, KX, KEY.top - .1, KZ - .03).rotation.x = .3; { const g = group(KX, .012, KZ); mesh(new T.CircleGeometry(.46, 40), M.black, 0, 0, 0, g).rotation.x = -PI / 2; mesh(new T.TorusGeometry(.47, .03, 8, 44), M.iron, 0, .01, 0, g).rotation.x = PI / 2; for (let i = -3; i <= 3; i++) { if (!i) continue; const l = 2 * Math.sqrt(.2 - (i * .125) ** 2 + .01); mesh(box(.025, .025, l), M.iron, i * .125, .015, 0, g); } }
export const note = sheet('time', 'key', scene, KX - .95, 1.55, KZ - .3, .55); mesh(cyl(.02, 1.55), M.iron, KX - .97, .77, KZ - .33); mesh(cyl(.16, .03, 24), M.iron, KX - .97, .015, KZ - .33);

// 2. le coffre, sous le cadran
const C = group(.1, 0, FACE.z + .42); mesh(box(1.35, .3, .55), M.stone, 0, .15, 0, C); thing(mesh(box(1.2, .68, .46, .03), M.dark, 0, .66, 0, C), 'sky', 'chest', () => look(s().chest ? 'chestOpen' : 'chest')); mesh(box(1.1, .012, .38), M.black, 0, 1.002, 0, C); for (const [w, d, x, z] of [[1.2, .04, 0, .21], [1.2, .04, 0, -.21], [.04, .4, .58, 0], [.04, .4, -.58, 0]]) mesh(box(w, .05, d, .008), M.dark, x, 1.02, z, C); { const l = label(.66, .13, 700, (c, w, h) => { c.strokeStyle = '#ffd98a'; c.lineWidth = 7; for (let i = 0; i < 3; i++) { const x = w / 2 + (i - 1) * 203, y = h / 2; c.beginPath(); c.moveTo(x + 11, y - 38); c.lineTo(x - 11, y - 3); c.lineTo(x + 11, y - 5); c.lineTo(x - 11, y + 38); c.stroke(); } }, .5); l.material.transparent = true; l.position.set(0, .925, .232); C.add(l); } export const chest = C; for (const x of [-.5, .5]) mesh(box(.07, .76, .5, .01), M.brass, x, .68, 0, C); for (const y of [.36, 1.0]) mesh(box(1.24, .05, .5, .01), M.brass, 0, y, 0, C); export const lid = group(0, 1.04, -.2, 0, C); mesh(box(1.24, .1, .5, .03), M.dark, 0, .05, .2, lid); mesh(box(.2, .06, .06), M.brass, 0, .05, .46, lid);
export const lock = [0, 1, 2].map(i => { const x = -.29 + i * .29, g = group(x, .72, .235, 0, C); mesh(cyl(.125, .05, 44), M.brass, 0, 0, 0, g).rotation.x = PI / 2; const l = label(.21, .21, 800, (c, w, h) => { c.fillStyle = '#ece3c8'; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill(); sign(c, game.state?.lock[i] ?? 0, w / 2, h / 2, w * .6, '#1a2030'); }, .12); l.material.transparent = true; l.position.z = .027; g.add(l); g.show = () => l.redraw(); g.kick = 0; thing(hot(.28, .3, .16, 0, 0, .06, g), 'sky', 'chest', () => s().chest ? look('chestOpen') : act('sign', i)); for (let k = 0; k <= i; k++) mesh(new T.SphereGeometry(.012, 10, 8), M.brass, (k - i / 2) * .04, -.165, .005, g); return g; });

// 3. les trois roues, la cale et l'embrayage
const glow = M.red.clone(); glow.emissive.setHex(0xff3a10);
const G = group(-HALF + .12, 1.62, .55, PI / 2); touchable(mesh(box(2.3, 1.36, .1, .02), M.dark, 0, 0, 0, G), 'gears'); for (const y of [-.66, .66]) mesh(box(2.36, .06, .16, .01), M.brass, 0, y, .02, G); for (const x of [-1.14, 1.14]) mesh(box(.06, 1.36, .16, .01), M.brass, x, 0, .02, G);
const SIZE = [.26, .44, .34], AT = [[-.8, .28], [-.2, -.14], [.47, .25]]; export const marked = GEARS.map((_, i) => { const r = SIZE[i], g = group(AT[i][0], AT[i][1], .13, 0, G), w = gear(r, Math.round(r * 62), .05, 4 + i % 2, i === 1 ? M.copper : M.brass); g.add(w); const m = mesh(cyl(r * .13, .03, 24), M.red, 0, r * .79, .035, w); m.rotation.x = PI / 2; const p = mesh(new T.ConeGeometry(r * .1, r * .22, 3), M.red, 0, r * .55, .035, w); p.scale.z = .3; for (let k = 0; k < 4; k++) mesh(box(.02, .055, .02, .004), M.ivory, Math.sin(k * PI / 2) * (r + .05), Math.cos(k * PI / 2) * (r + .05), -.05, g).rotation.z = -k * PI / 2; w.kick = 0; thing(hot(r * 2, r * 2, .1, 0, 0, 0, g), 'gears', 'gear' + i, () => { w.kick = 1; if (s().geared) look('geared'); else if (s().wedged) act('hold', i); else look('gear'); }); const side = i ? 1 : -1, pin = w.pin = group(side * r * .74, -r * .74, .07, 0, g); mesh(box(r * .5, .07, .05, .008), M.ivory, 0, 0, 0, pin).rotation.z = -side * PI / 4; mesh(cyl(.02, .06, 14), glow, 0, 0, .02, pin).rotation.x = PI / 2; pin.visible = false; return w; });
const E = group(.85, -.42, .1, 0, G); mesh(box(.42, .22, .06, .02), M.iron, 0, 0, 0, E); mesh(box(.3, .03, .02, .005), M.black, 0, 0, .03, E); export const lever = group(0, 0, .03, 0, E); mesh(cyl(.018, .3, 14), M.iron, 0, .13, .04, lever).rotation.x = .25; mesh(new T.SphereGeometry(.055, 20, 14), glow, 0, .28, .08, lever); mesh(cyl(.03, .05, 4), M.iron, 0, 0, .05, E).rotation.x = PI / 2; thing(hot(.5, .5, .24, 0, .08, .1, E), 'gears', 'lever', () => s().geared ? look('geared') : s().lever ? act('engage') : look('stub')); { const l = label(.42, .07, 800, (g, w, h) => txt(g, caps('room.engage'), w / 2, h / 2 + 2, 42, '#f0dfb4'), .5); l.material.transparent = true; l.position.set(0, -.15, .02); E.add(l); }

// 4. les raccords, de la terre au paratonnerre
const W = group(HALF - .12, 1.62, .75, -PI / 2), Y = [-.62, 0, .62]; touchable(mesh(box(1.0, 1.95, .1, .02), M.dark, 0, 0, 0, W), 'wires'); for (const x of [-.52, .52]) mesh(box(.06, 2.0, .16, .01), M.brass, x, 0, .02, W);
const cop = (h, y) => mesh(cyl(.035, h, 18), M.copper, 0, y, .13, W); cop(.72, -1.27); for (const y of [-.31, .31]) cop(.3, y); cop(TOP - 2.45, .78 + (TOP - 2.45) / 2);
export const links = Y.map((y, k) => {
  const g = group(0, y, .13, 0, W); for (const s of [-1, 1]) mesh(cyl(.062, .05, 20), M.brass, 0, s * .155, 0, g); const bar = group(0, -.155, .02, 0, g); mesh(box(.055, .33, .03, .008), M.copper, 0, .155, 0, bar); mesh(new T.SphereGeometry(.032, 16, 12), M.red, 0, .31, .03, bar); g.bar = bar; const plate = group(0, 0, .07, 0, g); mesh(box(.44, .44, .025, .02), M.iron, 0, 0, 0, plate); for (const a of [-1, 1]) for (const b of [-1, 1]) mesh(cyl(.014, .02, 10), M.brass, a * .18, b * .18, .015, plate).rotation.x = PI / 2; mesh(box(.36, .035, .012, .004), M.red, 0, 0, .015, plate).rotation.z = .6; mesh(box(1, .022, .03), M.brass, 0, .235, .05, g); mesh(box(1, .022, .03), M.brass, 0, -.235, .05, g); g.plate = plate; plate.at = 0;
  const l = label(.13, .13, 800, (c, w, h) => { c.fillStyle = '#ece3c8'; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill(); txt(c, k + 1, w / 2, h / 2 + 4, 76, '#7a2a16'); }, .15); l.material.transparent = true; l.position.set(-.4, 0, -.065); g.add(l); thing(hot(.62, .5, .16, 0, 0, .1, g), 'wires', 'link' + k, () => act('wire', k)); return g;
});
{ const l = label(.5, .08, 700, (g, w, h) => txt(g, caps('room.sky'), w / 2, h / 2 + 2, 44, '#f0dfb4'), .5); l.material.transparent = true; l.position.set(.2, .9, .056); W.add(l); const b = label(.5, .08, 700, (g, w, h) => txt(g, caps('room.earth'), w / 2, h / 2 + 2, 44, '#f0dfb4'), .5); b.material.transparent = true; b.position.set(.2, -.9, .056); W.add(b); }

// Le compteur de battements, au pied du balancier
export const counter = group(1.55, 0, -2.9); mesh(box(.5, .8, .3, .02), M.beam, 0, .4, 0, counter); mesh(box(.56, .05, .36), M.brass, 0, .82, 0, counter); export const count = label(.38, .26, 700, (g, w, h) => { g.fillStyle = '#ece3c8'; g.fillRect(0, 0, w, h); txt(g, game.state?.t ?? 24, w / 2, h / 2 + 8, 150, '#1a2030'); }, .2); count.position.set(0, .58, .153); counter.add(count);

export const cover = (k, T) => { let o = 0; for (const [a, b] of OPEN[k]) o = Math.max(o, clamp(Math.min(T - a + .75, b + .75 - T) / .5, 0, 1)); return o; }; // volet ouvert, à l'instant T
export function show(s, now) { lock.forEach(g => g.show()); count.redraw(); key.visible = !taken('key'); lever.visible = !!s.lever; links[1].bar.visible = !!s.barred; if (now) { lid.rotation.x = s.chest ? -1.25 : 0; lever.rotation.x = s.geared ? 1.1 : -.35; } }
let pulse = 0;
export function updateStations(d, T, s) {
  const y = keyY(T), u = Math.max(0, (T - KEY.from) * BEAT); key.position.y = y; key.rotation.set(u * 2.2, .4 + u * 1.2, .5 + u * 5);
  marked.forEach((w, i) => { w.kick = damp(w.kick, 0, 5, d); w.rotation.z = -markAt(i, T, s.held) * 2 * PI + Math.sin(w.kick * 12) * w.kick * .05; w.pin.visible = !!s.held && s.held[0] === i && T >= s.held[1] - .01; }); pulse += d; glow.emissiveIntensity = s.lever && !s.geared ? .7 + Math.sin(pulse * 4) * .4 : .1; lid.rotation.x = damp(lid.rotation.x, s.chest ? -1.25 : 0, 3, d); lever.rotation.x = damp(lever.rotation.x, s.geared ? 1.1 : -.35, 5, d); lock.forEach(g => { g.kick = damp(g.kick, 0, 8, d); g.scale.setScalar(1 - g.kick * .08); });
  links.forEach((g, k) => { g.open = damp(g.open || 0, s.geared, 2, d); g.plate.position.x = cover(k, T) * .5 * g.open; const on = set(s.wires, k, s.t); g.bar.rotation.z = damp(g.bar.rotation.z, on ? 0 : -1.25, 9, d); g.on = on; });
}
