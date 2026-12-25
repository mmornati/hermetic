// Les quatre postes de la cabine : tableau, cadrans, hydrophone, treuil. Ils montrent l'état envoyé par la station.
import * as T from 'three';
import { V, PI } from '../../../../engine/core.js';
import { scene } from '../../../../engine/render.js';
import { mesh, box, cyl, label, txt, act, halo } from '../../../../engine/build.js';
import { read } from '../../../../engine/hud.js';
import { t, lang } from '../../../../engine/i18n.js';
import { S, duo } from '../../state.js';
import { BALLASTS, KEYPAD, SONG, SEEN, pressures } from '../../rules.js';
import { M, HX } from './cabin.js';
import { close, listen, wind } from './main.js';

export const ST = {
  power: { at: V(-HX + .1, 1.5, -.95), n: V(1, .02, 0), w: 1.6, h: 1.35 }, gauges: { at: V(HX - .1, 1.5, -.95), n: V(-1, .02, 0), w: 1.75, h: 1.35 },
  hydro: { at: V(-.62, 1.12, -1.9), n: V(0, .42, 1), w: 1.7, h: 1.05 }, winch: { at: V(1.32, 1.14, -1.85), n: V(0, .36, 1), w: 1.45, h: 1.05 }
};
const caps = k => t(k).toLocaleUpperCase(lang);
const group = (x, y, z, ry = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); return g; };
export const papers = [], order = Object.keys(ST);
function paper(i, p, x, y, z, w = .32, h = .44) {
  const g = new T.Group(); g.position.set(x, y, z); p.add(g); mesh(box(w + .04, h + .04, .025), M.dark, 0, 0, 0, g); mesh(box(.12, .05, .04), M.brass, 0, h / 2, .02, g);
  const l = label(w, h, 900, (c, W, H) => {
    c.fillStyle = '#efecd9'; c.fillRect(0, 0, W, H); txt(c, t('cabin.papers.' + i), W / 2, 52, 44, '#a62b12'); c.fillStyle = '#29464a99';
    if (i === 3) KEYPAD.forEach((k, j) => glyph(c, k, W / 2, 128 + j * (H - 150) / 4, 26, '#17353a')); else for (let k = 0; k < 9; k++) c.fillRect(30, 104 + k * 30, (W - 60) * (.6 + .4 * Math.abs(Math.sin(k * 7 + i))), 7);
  }, .04); l.material.color.setHex(0xb8b8b0); l.position.z = .016; g.add(l); act(g, order[i], () => read(i)); papers[i] = g; return g;
}
const glyph = (g, k, x, y, r, col) => { g.strokeStyle = col; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); if (k === 1) g.arc(x, y, r, 0, 7); else { const n = [3, 0, 4, 4][k], o = [-PI / 2, 0, PI / 4, 0][k]; for (let i = 0; i < n; i++) g.lineTo(x + Math.cos(o + i * 2 * PI / n) * r * 1.15, y + Math.sin(o + i * 2 * PI / n) * r * 1.15); g.closePath(); } g.stroke(); };

// 1. le tableau d'alimentation du câble
const PB = group(-HX + .07, 1.5, -.95, PI / 2); act(mesh(box(.86, 1, .12, .03), M.steel, .22, 0, 0, PB), 'power');
export const breaker = new T.Group(); breaker.position.set(.22, -.1, .09); PB.add(breaker); mesh(box(.3, .42, .05), M.dark, .22, -.1, .07, PB); for (const x of [-.1, .1]) for (const y of [-.17, .17]) mesh(box(.05, .06, .08), M.brass, .22 + x, -.1 + y, .1, PB);
{ for (const x of [-.1, .1]) mesh(box(.03, .2, .025, .006), M.brass, x, .08, .05, breaker); mesh(box(.26, .035, .03), M.rubber, 0, .17, .05, breaker); mesh(cyl(.028, .34), M.red, 0, .17, .11, breaker).rotation.z = PI / 2; act(mesh(new T.BoxGeometry(.5, .6, .3), new T.MeshBasicMaterial({ visible: false }), .22, -.1, .14, PB), 'power', close); }
export const plate = label(.6, .13, 900, (g, w, h, on = 0) => { g.fillStyle = '#0b1c1e'; g.fillRect(0, 0, w, h); txt(g, `${caps('cabin.breaker')} · ${on ? caps('cabin.fed') : caps('cabin.off')}`, w / 2, h / 2 + 3, 62, on ? '#7dffb8' : '#ffb09c'); }, .8); plate.position.set(.22, .36, .065); PB.add(plate);
export const pilot = mesh(new T.SphereGeometry(.035, 20, 14), new T.MeshStandardMaterial({ color: 0x401008, emissive: 0xff3a1c, emissiveIntensity: 2 }), .54, -.38, .08, PB); pilot.castShadow = false;
paper(0, PB, -.5, .05, .02);

// 2. les cadrans : ce que la station ne peut plus lire
const GB = group(HX - .07, 1.5, -.95, -PI / 2); act(mesh(box(1.12, .62, .12, .03), M.steel, -.17, .06, 0, GB), 'gauges');
export const gauges = BALLASTS.map((_, i) => {
  const x = -.52 + i * .35; mesh(new T.TorusGeometry(.158, .02, 14, 48), M.brass, x, .08, .08, GB);
  const g = label(.31, .31, 900, (c, w, h, v = 0) => {
    c.fillStyle = '#f2ecd8'; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill();
    for (let k = 0; k <= 10; k++) { const a = (.75 + k * .15) * PI; c.strokeStyle = '#132b2e'; c.lineWidth = 5; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * w * .47, h / 2 + Math.sin(a) * w * .47); c.lineTo(w / 2 + Math.cos(a) * w * .41, h / 2 + Math.sin(a) * w * .41); c.stroke(); txt(c, k, w / 2 + Math.cos(a) * w * .345, h / 2 + Math.sin(a) * w * .345, 32, '#132b2e'); }
    txt(c, caps('room.ballasts.' + i), w / 2, h * .66, 30, '#132b2e'); const a = (.75 + v * .15) * PI; c.strokeStyle = '#d23a1a'; c.lineWidth = 8; c.beginPath(); c.moveTo(w / 2 - Math.cos(a) * 18, h / 2 - Math.sin(a) * 18); c.lineTo(w / 2 + Math.cos(a) * w * .29, h / 2 + Math.sin(a) * w * .29); c.stroke(); c.fillStyle = '#132b2e'; c.beginPath(); c.arc(w / 2, h / 2, 12, 0, 7); c.fill();
  }, .08); g.material.transparent = true; g.position.set(x, .08, .068); g.v = 0; GB.add(g); return g;
});
paper(1, GB, .6, .05, .02);

// 3 et 4. la console sous les vitres
const CB = group(0, .92, -1.95); mesh(box(4.3, .84, .5), M.dark, 0, -.5, -.08, CB); const top = new T.Group(); top.rotation.x = .42; CB.add(top);
act(mesh(box(2.4, .09, .72, .03), M.steel, -.9, 0, 0, top), 'hydro'); act(mesh(box(1.8, .09, .72, .03), M.steel, 1.22, 0, 0, top), 'winch'); for (let i = 0; i < 7; i++) mesh(cyl(.022, .03, 16), i % 3 ? M.pipe : M.red, -1.82 + (i % 2) * .1, .055, -.2 + Math.floor(i / 2) * .1, top);
const L = 5, B = 4;
export const scope = label(1.02, .52, 760, (g, w, h, now = 0) => {
  g.fillStyle = '#02100f'; g.fillRect(0, 0, w, h); const x0 = 92, y0 = 54, cw = (w - x0 - 18) / L, rh = (h - y0 - 16) / B, y = k => y0 + (B - 1 - k) * rh; g.strokeStyle = '#1c5a50'; g.lineWidth = 2;
  for (let k = 0; k <= B; k++) { g.beginPath(); g.moveTo(x0, y0 + k * rh); g.lineTo(w - 18, y0 + k * rh); g.stroke(); } for (let i = 0; i <= L; i++) { g.beginPath(); g.moveTo(x0 + i * cw, y0); g.lineTo(x0 + i * cw, y0 + B * rh); g.stroke(); }
  g.fillStyle = '#9dffdf'; for (let k = 0; k < B; k++) for (let d = 0; d <= k; d++) { g.beginPath(); g.arc(x0 / 2 + (d - k / 2) * 17, y(k) + rh / 2, 6, 0, 7); g.fill(); }
  const st = S.stage, on = st >= 1; txt(g, !on ? '' : st === 1 ? caps('cabin.noise') : st === 2 ? `${caps('cabin.listen')} · ${t('cabin.depth')}` : caps('cabin.contact'), w / 2, 28, 34, '#9dffdf'); if (!on) return;
  const fuzz = (i, a) => { for (let n = 0; n < 60; n++) { const r = Math.sin(n * 91.7 + i * 13.1 + Math.floor(now * 9) * 7.7) * 4375.5, q = Math.sin(n * 47.3 + i * 5.3 + Math.floor(now * 9) * 3.1) * 9871.3; g.globalAlpha = a; g.fillRect(x0 + (i + r - Math.floor(r)) * cw, y0 + (q - Math.floor(q)) * B * rh, 9, 3); } g.globalAlpha = 1; };
  for (let i = 0; i < L; i++) {
    if (st < 2 || (st === 2 && i < SEEN)) { g.fillStyle = '#58b39d'; fuzz(i, .5); if (st === 2) { g.save(); g.translate(x0 + (i + .5) * cw, y0 + B * rh / 2); g.rotate(-PI / 2); txt(g, caps('cabin.lost'), 0, 0, 30, '#58b39d'); g.restore(); } continue; }
    if (st !== 2) continue; const beat = Math.floor(now / .85) % 8 === i, k = SONG[i]; g.shadowColor = '#8dffe0'; g.shadowBlur = beat ? 30 : 8; g.fillStyle = beat ? '#eafff8' : '#4fd0b0'; g.beginPath(); g.ellipse(x0 + (i + .5) * cw, y(k) + rh / 2, cw * .38, rh * .3, 0, 0, 7); g.fill(); g.shadowBlur = 0;
  }
}, 1.15); scope.position.set(-.72, .05, 0); scope.rotation.x = -PI / 2; top.add(scope); mesh(box(1.1, .03, .6, .012), M.rubber, -.72, .034, 0, top); act(scope, 'hydro', listen); export const scopeHalo = halo(0x3ad0b0, -.72, 1.05, -1.85, 1.3);
{ const p = paper(2, top, .06, .06, .02, .3, .4); p.rotation.x = -PI / 2; }
// le treuil : tambour, câble et manivelle
export const drum = new T.Group(); drum.position.set(1.0, .2, -.04); top.add(drum); { const d = mesh(cyl(.13, .5, 32), M.pipe, 0, 0, 0, drum); d.rotation.z = PI / 2; for (let i = 0; i < 9; i++) mesh(new T.TorusGeometry(.135, .012, 8, 28), M.rubber, -.2 + i * .05, 0, 0, drum).rotation.y = PI / 2; for (const x of [-.27, .27]) mesh(cyl(.2, .03, 36), M.red, x, 0, 0, drum).rotation.z = PI / 2; mesh(cyl(.025, .24, 14), M.brass, .36, 0, 0, drum).rotation.z = PI / 2; mesh(box(.03, .3, .05), M.brass, .47, .12, 0, drum); mesh(cyl(.024, .14, 14), M.red, .54, .25, 0, drum).rotation.z = PI / 2; }
for (const x of [.68, 1.32]) mesh(box(.05, .3, .14), M.dark, x, .13, -.04, top); act(mesh(new T.BoxGeometry(1.05, .62, .5), new T.MeshBasicMaterial({ visible: false }), 1.12, .22, 0, top), 'winch', wind);
export const latch = mesh(new T.SphereGeometry(.03, 20, 14), new T.MeshStandardMaterial({ color: 0x401008, emissive: 0xff3a1c, emissiveIntensity: 2 }), .56, .07, .22, top); latch.castShadow = false;
{ const p = paper(3, top, 1.78, .06, .02, .28, .4); p.rotation.x = -PI / 2; }
export const targets = () => S.stage ? pressures(S.valves) : [0, 0, 0];
export const unlocked = () => duo.open || S.stage > 3;
