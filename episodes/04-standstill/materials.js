// Matières de la tour, et ce que partagent les shaders : l'instant, la vitesse du temps, l'éclair.
import * as T from 'three';
import { V } from '../../engine/core.js';
import { pbr } from '../../engine/build.js';

// T : l'instant affiché, en battements. run : à quelle vitesse il défile. flash : l'éclat de la foudre à cet instant.
export const U = { T: { value: 24 }, run: { value: 0 }, flash: { value: 0 }, dawn: { value: 0 } };
export const FACE = { z: -3.4, y: 2.62, r: 2.15 }, HALF = 3.5, TOP = 6.4;
export const NOISE = `float h1(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 q){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n2(q);q=mat2(1.6,1.2,-1.2,1.6)*q+3.1;a*=.5;}return s;}`;
const std = o => new T.MeshStandardMaterial({ metalness: .1, roughness: .8, ...o });
export const M = {
  stone: std({ ...pbr('stone', .42), color: 0xb9b3aa, metalness: 0 }), wood: std({ ...pbr('barn', .8), color: 0xc9a27a }), beam: std({ ...pbr('walnut', .5, 1), color: 0x9a7558 }), floor: std({ ...pbr('barn', 1.5), color: 0xb08a66 }),
  brass: std({ ...pbr('steel', .8), color: 0xf0b050, envMapIntensity: 1.7 }), copper: std({ ...pbr('steel', .7), color: 0xe07a48, envMapIntensity: 1.7 }), iron: std({ ...pbr('steel', .8), color: 0x80838c, envMapIntensity: 1.5 }), dark: std({ ...pbr('hull', .7), color: 0x7a7f8a }), bronze: std({ ...pbr('steel', .6), color: 0xd2a35e, envMapIntensity: 2 }),
  black: std({ color: 0x0c0d10, roughness: .6 }), red: std({ color: 0xd42a1c, roughness: .4, emissive: 0xff2a10, emissiveIntensity: .35 }), ivory: std({ color: 0xe8dfc6, roughness: .5 }), paper: std({ color: 0xe9e2cc, roughness: .8, side: T.DoubleSide })
};
export const HOLE = V(-.86, 2.05, FACE.z), BREAK = 23.1; // le trou dans le verre, et l'instant où il s'est fait

// Silhouettes des girouettes, en polygones : elles servent au toit d'en face et au coffre.
export const SHAPES = [
  [[-.1, -.5], [.08, -.5], [.06, -.28], [.3, -.14], [.42, .08], [.62, .42], [.5, .46], [.44, .3], [.36, .36], [.26, .16], [.12, .04], [-.06, .1], [-.16, .3], [-.12, .46], [-.2, .6], [-.27, .5], [-.33, .58], [-.38, .46], [-.46, .47], [-.42, .36], [-.56, .3], [-.42, .25], [-.44, .12], [-.38, -.08], [-.22, -.24], [-.06, -.3]],
  [[-.62, -.2], [.62, -.2], [.42, -.46], [-.42, -.46], [-.62, -.2], [-.05, -.16], [-.05, -.1], [-.5, -.1], [-.05, .56], [-.05, -.1], [.02, -.1], [.02, .62], [.5, .02], [.02, -.1], [-.05, -.16]],
  Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .24 : .58, a = i * Math.PI / 5; return [Math.sin(a) * r, Math.cos(a) * r]; })
];
{ // la lune : un grand arc, puis un plus petit en sens inverse
  const out = []; for (let i = 0; i <= 22; i++) { const a = .75 + i / 22 * (2 * Math.PI - 1.5); out.push([Math.cos(a) * .56 - .05, Math.sin(a) * .56]); } const end = out.at(-1), start = out[0], c = [.2, 0], r = Math.hypot(end[0] - c[0], end[1]), a0 = Math.atan2(end[1], end[0] - c[0]), a1 = Math.atan2(start[1], start[0] - c[0]); for (let i = 1; i < 16; i++) { const a = a0 - i / 16 * (a0 - a1 + 2 * Math.PI) % (2 * Math.PI); out.push([c[0] + Math.cos(a) * r, Math.sin(a) * r]); } SHAPES.push(out);
}
export const sign = (g, k, x, y, s, col) => { g.fillStyle = col; g.beginPath(); for (const [a, b] of SHAPES[k]) g.lineTo(x + a * s, y - b * s); g.closePath(); g.fill(); };
