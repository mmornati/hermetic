// Matières du cabinet, et ses mesures. x : de la fenêtre (-) à l'établi (+), z : du bureau (-) à la porte (+).
import * as T from 'three';
import { PI, rnd } from '../../engine/core.js';
import { canvas, tex, pbr } from '../../engine/build.js';

export const HX = 3.2, HZ = 2.8, TOP = 3, WIN = { z: .55, w: 1.5, b: .7, t: 2.45 }, DOOR = { x: .1, w: 1.12, h: 2.24 };
const std = o => new T.MeshStandardMaterial({ metalness: 0, roughness: .6, ...o });

// Du bois tracé fil à fil : base, veines, et le sens du fil (0 en long, 1 en travers)
export function grain(g, x, y, w, h, base, vein, across, n = 46) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = base; g.fillRect(x, y, w, h); g.strokeStyle = vein; const L = across ? h : w, D = across ? w : h, ph = rnd(9);
  for (let i = 0; i < n; i++) { const d = (i + rnd(.8)) / n * D; g.globalAlpha = .16 + rnd(.42); g.lineWidth = .8 + rnd(2.4); g.beginPath(); for (let k = 0; k <= 12; k++) { const l = k / 12 * L, o = d + Math.sin(k * .55 + ph) * D * .025 * Math.sin(d / D * PI); if (across) g.lineTo(x + o, y + l); else g.lineTo(x + l, y + o); } g.stroke(); } g.restore();
}
// Parquet en point de Hongrie
const parquet = () => canvas(1024, 1024, (g, w) => {
  const C = [['#7d4d2a', '#3c200f'], ['#8d5a33', '#472713'], ['#704324', '#351b0c'], ['#96633a', '#4b2b15']], n = 4, W = w / n, H = 128;
  for (let c = 0; c < n; c++) for (let r = -3; r < 12; r++) { g.save(); g.beginPath(); g.rect(c * W, 0, W, w); g.clip(); g.translate(c * W, r * H); g.transform(1, c % 2 ? -.5 : .5, 0, 1, 0, c % 2 ? W * .5 : 0); const k = C[((r + 12) * 5 + c * 3) % 4]; grain(g, 0, 0, W, H, k[0], k[1], 0, 20); g.strokeStyle = '#1c0d06'; g.lineWidth = 3; g.strokeRect(0, 0, W, H); g.restore(); }
});
// Nacre : des écailles aux reflets changeants
const pearl = () => canvas(512, 512, (g, w) => {
  g.fillStyle = '#dfe6e2'; g.fillRect(0, 0, w, w); for (let i = 0; i < 260; i++) { const x = rnd(w), y = rnd(w), r = 30 + rnd(80), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, ['#f6d9e4aa', '#cdeee6aa', '#d8dcf8aa', '#fbf2d6aa'][i % 4]); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.lineWidth = 1.5; for (let i = 0; i < 90; i++) { g.strokeStyle = i % 2 ? '#ffffff55' : '#8fa8a838'; g.beginPath(); const y = i * 6; for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * .02 + i * .13) * 18); g.stroke(); }
});
// Lambris laqués, vert sombre et filets dorés
const panels = () => canvas(1024, 1024, (g, w, h) => {
  g.fillStyle = '#1d4a42'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.globalAlpha = .05; g.fillStyle = i % 2 ? '#000' : '#7fd0b8'; g.fillRect(rnd(w), 0, 1 + rnd(3), h); } g.globalAlpha = 1;
  for (const [y, H] of [[60, 620], [760, 210]]) { g.strokeStyle = '#0c241f'; g.lineWidth = 14; g.strokeRect(60, y, w - 120, H); g.strokeStyle = '#c59a4a'; g.lineWidth = 5; g.strokeRect(74, y + 14, w - 148, H - 28); g.strokeStyle = '#c59a4a88'; g.lineWidth = 2; g.strokeRect(92, y + 32, w - 184, H - 64); }
  g.strokeStyle = '#c59a4a'; g.lineWidth = 4; for (const [x, y, a] of [[92, 92, 0], [w - 92, 92, 1], [w - 92, 648, 2], [92, 648, 3]]) { g.save(); g.translate(x, y); g.rotate(a * PI / 2); g.beginPath(); g.moveTo(0, 90); g.quadraticCurveTo(10, 10, 90, 0); g.moveTo(18, 52); g.arc(36, 36, 17, 2.4, 7.4); g.stroke(); g.restore(); }
});
export const M = {
  wall: std({ map: tex(panels()), roughness: .42 }), floor: std({ map: tex(parquet(), 2.6, 2.3), roughness: .4 }), ceil: std({ color: 0xd9c9a4, roughness: .9 }),
  wood: std({ ...pbr('walnut', 1), color: 0xffbe86, roughness: .62, metalness: 0, envMapIntensity: 1.3 }), dark: std({ ...pbr('walnut', 1.4), color: 0x7a4a34, metalness: 0, roughness: .6 }), oak: std({ ...pbr('oak', 1), color: 0xe0b27e, metalness: 0 }), rose: std({ ...pbr('walnut', 1.2), color: 0xe08058, metalness: 0, roughness: .55, envMapIntensity: 1.3 }), ebony: std({ color: 0x17120f, roughness: .3 }),
  brass: std({ color: 0xffc566, metalness: 1, roughness: .24 }), iron: std({ ...pbr('steel', 1), color: 0x9aa0a8 }), steel: std({ color: 0xc6ccd2, metalness: 1, roughness: .28 }), red: std({ color: 0xb2281c, roughness: .4 }), black: std({ color: 0x120f10, roughness: .35 }), velvet: std({ ...pbr('velvet', 1.4), color: 0x9a2436, metalness: 0, roughness: .95 }), cream: std({ color: 0xefe3c6, roughness: .8 }), wax: std({ color: 0xf4e7c8, roughness: .5, emissive: 0xff9a40, emissiveIntensity: .25 }),
  pearl: new T.MeshPhysicalMaterial({ map: tex(pearl()), roughness: .18, metalness: .15, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [180, 620], envMapIntensity: 1.8 }),
  enamel: std({ color: 0x1f6f9a, metalness: .35, roughness: .22 })
};
