// Matières de la chambre, et ses mesures. x : de la fenêtre (-) à la télévision (+), z : du lit (-) à la porte (+).
import * as T from 'three';
import { PI, rnd } from '../../engine/core.js';
import { canvas, tex, pbr } from '../../engine/build.js';

export const HX = 2.6, HZ = 2.2, TOP = 2.75, WIN = { z: .5, w: 1.9, b: .85, t: 2.2 }, FAN = { x: .2, y: 2.3, z: .3 };
const std = o => new T.MeshStandardMaterial({ metalness: 0, roughness: .85, ...o });

// Papier peint des années soixante-dix : des pétales rouges sur un rose fané. Sous une lumière bleue, le rouge devient presque noir.
const paper = () => canvas(1024, 1024, (g, w, h) => {
  g.fillStyle = '#d9a894'; g.fillRect(0, 0, w, h); const n = 4, s = w / n;
  for (let y = -1; y <= n; y++) for (let x = -1; x <= n; x++) { const X = (x + .5 + (y & 1) / 2) * s, Y = (y + .5) * s; for (let k = 0; k < 8; k++) { g.save(); g.translate(X, Y); g.rotate(k * PI / 4); g.fillStyle = k % 2 ? '#b95a48' : '#a84438'; g.beginPath(); g.moveTo(0, -s * .08); g.bezierCurveTo(s * .17, -s * .2, s * .13, -s * .42, 0, -s * .47); g.bezierCurveTo(-s * .13, -s * .42, -s * .17, -s * .2, 0, -s * .08); g.fill(); g.fillStyle = '#d98a5e'; g.beginPath(); g.ellipse(0, -s * .3, s * .025, s * .09, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#e4b27a'; g.beginPath(); g.arc(X, Y, s * .06, 0, 7); g.fill(); }
  for (let i = 0; i < 9000; i++) { g.globalAlpha = .05; g.fillStyle = i % 2 ? '#000' : '#fff'; g.fillRect(rnd(w), rnd(h), 2, 2 + rnd(6)); } g.globalAlpha = 1;
});
const rugs = () => canvas(1024, 1024, (g, w, h) => {
  g.fillStyle = '#4a2a22'; g.fillRect(0, 0, w, h); const s = w / 4; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) for (const [k, c] of [[.46, '#6d3a26'], [.35, '#8f5a2c'], [.24, '#4a2a22'], [.13, '#a06a34']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo((x + .5) * s + Math.cos(i * PI / 3) * s * k * 1.12, (y + .5) * s + Math.sin(i * PI / 3) * s * k * 1.12); g.fill(); }
  for (let i = 0; i < 60000; i++) { g.globalAlpha = .13; g.fillStyle = i % 2 ? '#000' : '#ffdcae'; g.fillRect(rnd(w), rnd(h), 1.5, 3); } g.globalAlpha = 1;
});
const quilt = () => canvas(1024, 1024, (g, w, h) => {
  const C = ['#b8863f', '#7c3a22', '#d2b27a', '#5a5a34']; for (let i = 0; i < 16; i++) { g.fillStyle = C[i % 4]; g.fillRect(i * 64, 0, 64, h); } g.globalAlpha = .5; for (let i = 0; i < 16; i++) { g.fillStyle = C[(i + 1) % 4]; g.fillRect(0, i * 64, w, 26); } g.globalAlpha = 1;
  g.strokeStyle = '#2a140c55'; g.lineWidth = 3; for (let i = -16; i < 32; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + h, h); g.stroke(); g.beginPath(); g.moveTo(i * 64, h); g.lineTo(i * 64 + h, 0); g.stroke(); }
});
const tiles = () => canvas(512, 512, (g, w) => { g.fillStyle = '#8d9a90'; g.fillRect(0, 0, w, w); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 200 + rnd(26); g.fillStyle = `rgb(${v * .86},${v},${v * .93})`; g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58); } });

const quiltMap = () => { const t = tex(quilt()); return t; };
export const M = {
  wall: std({ map: tex(paper()), roughness: .9 }), carpet: std({ map: tex(rugs(), 2.6, 2.2), roughness: 1 }), ceil: std({ ...pbr('velvet', 2.4), color: 0xd8cbb8, metalness: 0 }),
  wood: std({ ...pbr('walnut', 1), color: 0xffd0a8, envMapIntensity: 1.1 }), dark: std({ ...pbr('walnut', 1.4), color: 0x9a6a4c, envMapIntensity: 1 }), oak: std({ ...pbr('oak', 1), color: 0xd8b184 }),
  quilt: std({ ...pbr('velvet', 2), map: quiltMap(), metalness: 0 }), sheet: std({ ...pbr('velvet', 1.4), color: 0xe9e0d0, metalness: 0 }), drape: std({ ...pbr('velvet', 1.4), color: 0x9a7a3a, metalness: 0, side: T.DoubleSide }), wool: std({ ...pbr('velvet', 1.2), color: 0x6f7480, metalness: 0, side: T.DoubleSide }),
  brass: std({ color: 0xffc56a, metalness: .95, roughness: .3 }), chrome: std({ color: 0xdde4ea, metalness: 1, roughness: .16 }), iron: std({ ...pbr('steel', 1), color: 0xa0a6b0 }), paint: std({ ...pbr('paint', .8), color: 0xd8d2be }), door: std({ ...pbr('paint', .7), color: 0x5e8a86 }),
  leather: std({ ...pbr('velvet', 1), color: 0x9a5432, roughness: .6, metalness: 0 }), black: std({ color: 0x14141a, roughness: .45 }), cream: std({ color: 0xe8d9b4, roughness: .45 }), avocado: std({ color: 0x8c9348, roughness: .35 }), red: std({ color: 0xc8281c, roughness: .4 }), white: std({ color: 0xf2f0ea, roughness: .22 }), tile: std({ map: tex(tiles(), 2.4, 1.2), roughness: .3 }), board: std({ color: 0x7c5f42, roughness: .95 })
};
