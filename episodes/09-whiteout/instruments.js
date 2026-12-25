// La carte des stations et les jauges des cuves : dans la base quand on est seul, dehors quand on est deux.
import * as T from 'three';
import { PI } from '../../engine/core.js';
import { mesh, cyl, label, txt } from '../../engine/build.js';
import { t } from '../../engine/i18n.js';
import { M, sign } from './materials.js';
import { group, B } from './shell.js';
import { STATIONS, DIRS } from './rules.js';

// Une cuve : son niveau au cadran, et un tube de verre qui montre ce qu'il y a dedans. kind : 0 vide, 1 eau, 2 carburant
export function gauge(p, x, y, z, kind, k) {
  const g = group(x, y, z, 0, p); g.scale.setScalar(k); mesh(cyl(.1, .03, 36), M.brass, -.12, 0, 0, g).rotation.x = PI / 2; const l = label(.18, .18, 1000, (c, w, h) => { const X = w / 2; c.fillStyle = '#f0ead8'; c.beginPath(); c.arc(X, X, X, 0, 7); c.fill(); c.lineWidth = 6; for (let i = 0; i <= 8; i++) { const a = PI * (.75 + i / 8 * 1.5); c.strokeStyle = i < 2 ? '#c02a18' : '#22282c'; c.beginPath(); c.moveTo(X + Math.cos(a) * w * .44, X + Math.sin(a) * w * .44); c.lineTo(X + Math.cos(a) * w * .35, X + Math.sin(a) * w * .35); c.stroke(); } const a = PI * (.75 + [.02, .84, .62][kind] * 1.5); c.strokeStyle = '#c02a18'; c.lineWidth = 8; c.beginPath(); c.moveTo(X, X); c.lineTo(X + Math.cos(a) * w * .36, X + Math.sin(a) * w * .36); c.stroke(); void h; }, .06); l.material.transparent = true; l.position.set(-.12, 0, .017); g.add(l);
  mesh(cyl(.034, .26, 20), new T.MeshStandardMaterial({ color: 0xe8f4f8, transparent: true, opacity: .28, roughness: .05, depthWrite: false }), .1, 0, .01, g); for (const s of [-1, 1]) mesh(cyl(.042, .03, 20), M.brass, .1, s * .14, .01, g); const at = (h, y, m) => mesh(cyl(.026, h, 18), m, .1, y, .01, g), oil = new T.MeshStandardMaterial({ color: 0xd8861a, emissive: 0xc05a08, emissiveIntensity: .25, roughness: .2 }), water = new T.MeshStandardMaterial({ color: 0x9fc4cc, emissive: 0x3a6a78, emissiveIntensity: .25, roughness: .2 });
  if (kind === 1) { at(.17, -.045, water); at(.03, .055, oil); for (let i = 0; i < 6; i++) mesh(new T.SphereGeometry(.008, 8, 6), M.cream, .1 + Math.sin(i * 5) * .014, -.1 + i * .02, .036, g); } if (kind === 2) at(.17, -.04, oil); if (!kind) at(.012, -.12, oil); return g;
}
// La carte : la base au milieu, six stations autour, chacune dans une des huit directions
export function chart(p, W, H) {
  B(W + .08, H + .08, .03, M.dark, 0, 0, -.02, p); const l = label(W, H, 760, (c, w, h) => { c.fillStyle = '#b9cdd6'; c.fillRect(0, 0, w, h); const X = w / 2, Y = h * .52, R = h * .36; c.fillStyle = '#eef3f2'; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 2 * PI, q = 1 + .09 * Math.sin(a * 5 + 1) + .06 * Math.sin(a * 11); c.lineTo(X + Math.cos(a) * w * .44 * q, Y + Math.sin(a) * h * .43 * q); } c.fill(); c.strokeStyle = '#8aa4b0'; c.lineWidth = 2; for (const k of [.4, .7, 1]) { c.beginPath(); c.arc(X, Y, R * k, 0, 7); c.stroke(); } c.setLineDash([10, 9]); for (let i = 0; i < DIRS; i++) { const a = i * PI / 4 - PI / 2; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * R * 1.2, Y + Math.sin(a) * R * 1.2); c.stroke(); } c.setLineDash([]);
    c.fillStyle = '#c02a18'; c.beginPath(); c.arc(X, Y, 13, 0, 7); c.fill(); STATIONS.forEach((dir, k) => { const a = dir * PI / 4 - PI / 2, x = X + Math.cos(a) * R * .93, y = Y + Math.sin(a) * R * .93; c.fillStyle = '#eef3f2'; c.beginPath(); c.arc(x, y, 46, 0, 7); c.fill(); sign(c, k, x, y, 36, '#1f3a4a', 11); }); // la rose des vents, dans un coin : le haut de la carte est le nord
    c.save(); c.translate(w * .9, h * .16); c.strokeStyle = '#c02a18'; c.fillStyle = '#c02a18'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 46); c.lineTo(0, -30); c.stroke(); c.beginPath(); c.moveTo(-13, -22); c.lineTo(0, -52); c.lineTo(13, -22); c.fill(); c.restore(); txt(c, t('room.north'), w * .9, h * .3, 44, '#c02a18'); }, .05); l.material.color.setHex(0xc4c4bc); p.add(l); return l;
}
