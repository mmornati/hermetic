// Matières du train, et les mesures de la voiture. x : largeur, z : longueur (le train avance vers -z).
import * as T from 'three';
import { canvas, tex, pbr } from '../../engine/build.js';

export const HX = 1.45, HZ = 3.3, GX = HX + .02, TOP = 2.2, WIN = { z: [-2.05, 0, 2.05], w: 1.72, b: .98, t: 2.12 };
export const vault = x => TOP + .4 * Math.sqrt(Math.max(0, 1 - (x / (HX + .02)) ** 2)); // hauteur du plafond voûté
const std = o => new T.MeshStandardMaterial({ metalness: .1, roughness: .8, ...o });

const carpet = () => canvas(512, 512, (g, w, h) => {
  g.fillStyle = '#5c1024'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 128 + 64, Y = y * 128 + 64; for (const [r, c] of [[56, '#7d1a30'], [44, '#c79a4a'], [38, '#17324a'], [22, '#c79a4a'], [15, '#5c1024']]) { g.fillStyle = c; g.beginPath(); for (let a = 0; a < 48; a++) { const q = r * (1 + .1 * Math.cos(a / 48 * 16 * Math.PI)); g.lineTo(X + Math.cos(a / 24 * Math.PI) * q, Y + Math.sin(a / 24 * Math.PI) * q); } g.fill(); } }
  g.globalAlpha = .12; for (let y = 0; y < h; y += 3) { g.fillStyle = y % 6 ? '#000' : '#fff'; g.fillRect(0, y, w, 1); }
});
export const makeMaterials = () => ({
  wood: std({ ...pbr('walnut', 1), color: 0xffd9bd, envMapIntensity: 1.5 }), dark: std({ ...pbr('walnut', 1.3), color: 0x9c6246, envMapIntensity: 1.4 }), cream: std({ color: 0xe9dcc0, roughness: .55 }),
  brass: std({ color: 0xffc868, metalness: .95, roughness: .27, envMapIntensity: 1.6 }), iron: std({ ...pbr('steel', .8), color: 0x565b66, envMapIntensity: 1.3 }), hull: std({ ...pbr('hull', .7), color: 0x5d7a84 }), green: std({ ...pbr('paint', .7), color: 0x7fa596 }),
  velvet: std({ ...pbr('velvet', 1.6), color: 0x1f6a63, side: T.DoubleSide, metalness: 0, envMapIntensity: .5 }), red: std({ color: 0xd2241a, roughness: .35, emissive: 0xff2010, emissiveIntensity: .25 }), sheet: std({ ...pbr('velvet', 1.4), color: 0xe9e4da, metalness: 0, envMapIntensity: .5 }), wool: std({ ...pbr('velvet', 1), color: 0x8e2638, metalness: 0 }),
  carpet: std({ map: tex(carpet(), 1.6, 3.6), roughness: .95, metalness: 0 }), black: std({ color: 0x0d1016, roughness: .5 }), ivory: std({ color: 0xf0e6cc, roughness: .45 }), skin: std({ color: 0xc99a7c, roughness: .7 }), hair: std({ color: 0x1b1412, roughness: .8 })
});
