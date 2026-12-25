// Matières du salon : les mêmes meubles, neufs en 1923, oubliés en 1983.
import * as T from 'three';
import { PI, rnd } from '../../engine/core.js';
import { pbr, canvas, tex } from '../../engine/build.js';

export const U = { t: { value: 0 }, dawn: { value: 0 } };
const std = o => new T.MeshStandardMaterial({ metalness: .1, roughness: .8, ...o });

// Papier peint : des éventails dorés sur fond vert. En 1983, il est passé, taché, et il se décolle.
const TILE = 128;
function fans(g, w, h, old) {
  g.fillStyle = old ? '#59645a' : '#0f3b33'; g.fillRect(0, 0, w, h); const gold = old ? '#8f8a6c' : '#d2a552';
  for (let r = 0, y = 0; y < h + TILE; r++, y += TILE / 2) for (let x = r % 2 * TILE / 2 - TILE / 2; x < w + TILE; x += TILE) {
    g.fillStyle = old ? '#535e55' : (r % 2 ? '#0d352e' : '#124339'); g.beginPath(); g.arc(x, y, TILE / 2, 0, 7); g.fill(); g.strokeStyle = gold;
    for (const [k, l] of [[.97, 3], [.72, 1.6], [.46, 1.6]]) { g.lineWidth = l; g.beginPath(); g.arc(x, y, TILE / 2 * k, PI, 2 * PI); g.stroke(); }
    g.lineWidth = 1.3; for (let k = 1; k < 8; k++) { const a = PI + k * PI / 8; g.beginPath(); g.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); g.lineTo(x + Math.cos(a) * TILE * .36, y + Math.sin(a) * TILE * .36); g.stroke(); }
  }
}
const wallNew = () => canvas(512, 512, (g, w, h) => { fans(g, w, h, false); g.globalAlpha = .06; for (let i = 0; i < 5000; i++) { g.fillStyle = i % 2 ? '#fff' : '#000'; g.fillRect(rnd(w), rnd(h), 1.5, 3); } });
const wallOld = () => canvas(2048, 768, (g, w, h) => {
  fans(g, w, h, true);
  for (let i = 0; i < 26; i++) { const x = rnd(w), y = rnd(h * .5), r = 40 + rnd(150); g.globalAlpha = .16 + rnd(.2); const q = g.createRadialGradient(x, y, r * .3, x, y, r); q.addColorStop(0, '#2c261b'); q.addColorStop(.85, '#3a3020'); q.addColorStop(.93, '#1c170f'); q.addColorStop(1, '#1c170f00'); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, r, r * (1 + rnd(1.6)), 0, 0, 7); g.fill(); }
  for (let i = 0; i < 90; i++) { g.globalAlpha = .1 + rnd(.16); g.fillStyle = '#1b1710'; g.fillRect(rnd(w), 0, 2 + rnd(7), 100 + rnd(h)); } g.globalAlpha = 1;
  for (let i = 0; i < 6; i++) { const x = rnd(w), y = rnd(30); const wide = 26 + rnd(70), long = 160 + rnd(430); g.fillStyle = ['#6f695a', '#625c4f', '#7a7362'][i % 3]; g.beginPath(); g.moveTo(x, -5); for (let k = 0; k <= 12; k++) g.lineTo(x + wide * (.55 + .45 * Math.sin(k * 1.9 + i)) + rnd(14), y + long * k / 12); for (let k = 12; k >= 0; k--) g.lineTo(x - wide * (.35 + .3 * Math.sin(k * 2.3 + i * 2)) - rnd(14), y + long * k / 12); g.closePath(); g.shadowColor = '#000c'; g.shadowBlur = 16; g.shadowOffsetX = 6; g.fill(); g.shadowColor = '#0000'; g.strokeStyle = '#8d866f'; g.lineWidth = 2; g.stroke(); }
});
// Le tapis : mêmes motifs, avec la trame à nu soixante ans plus tard.
export const rug = old => canvas(1024, 720, (g, w, h) => {
  const C = old ? ['#4c3a35', '#6d6250', '#38423f', '#857a62'] : ['#7c1522', '#d3a24e', '#123f47', '#efdcae']; g.fillStyle = C[0]; g.fillRect(0, 0, w, h); const frame = (m, l, c) => { g.strokeStyle = c; g.lineWidth = l; g.strokeRect(m, m, w - 2 * m, h - 2 * m); };
  frame(22, 12, C[1]); frame(64, 50, C[2]); frame(98, 6, C[1]); frame(114, 3, C[3]);
  for (let i = 0; i < 28; i++) for (const y of [64, h - 64]) { g.fillStyle = i % 2 ? C[1] : C[3]; g.beginPath(); g.arc(64 + i * (w - 128) / 27, y, 11, 0, 7); g.fill(); } for (let i = 1; i < 18; i++) for (const x of [64, w - 64]) { g.fillStyle = i % 2 ? C[1] : C[3]; g.beginPath(); g.arc(x, 64 + i * (h - 128) / 18, 11, 0, 7); g.fill(); }
  g.save(); g.translate(w / 2, h / 2); for (let r = 6; r > 0; r--) { g.fillStyle = C[r % 4]; g.beginPath(); for (let a = 0; a < 64; a++) { const q = (r * 42) * (1 + .12 * Math.cos(a / 64 * 2 * PI * 8)); g.lineTo(Math.cos(a / 32 * PI) * q * 1.35, Math.sin(a / 32 * PI) * q * .95); } g.closePath(); g.fill(); g.strokeStyle = C[1]; g.lineWidth = 3; g.stroke(); } g.restore();
  for (const [x, y] of [[.17, .24], [.83, .24], [.17, .76], [.83, .76]]) for (let r = 4; r > 0; r--) { g.fillStyle = C[(r + 1) % 4]; g.beginPath(); for (let a = 0; a < 40; a++) { const q = r * 21 * (1 + .2 * Math.cos(a / 40 * 2 * PI * 5)); g.lineTo(x * w + Math.cos(a / 20 * PI) * q, y * h + Math.sin(a / 20 * PI) * q); } g.closePath(); g.fill(); }
  g.globalAlpha = .1; for (let y = 0; y < h; y += 3) { g.fillStyle = y % 6 ? '#000' : '#fff'; g.fillRect(0, y, w, 1); } g.globalAlpha = 1;
  if (old) for (let i = 0; i < 60; i++) { g.globalAlpha = .12 + rnd(.3); g.fillStyle = i % 3 ? '#5b564a' : '#211c16'; g.beginPath(); g.ellipse(rnd(w), rnd(h), 14 + rnd(80), 9 + rnd(45), rnd(3), 0, 7); g.fill(); }
});

export function matter(old) {
  const wood = old ? 0xa8a198 : 0xffe2cc, paint = old ? 0x8b887c : 0xf3ead4, W = tex(old ? wallOld() : wallNew()); if (old) W.repeat.set(.17, .42); else W.repeat.set(.85, .85);
  return {
    old, wall: std({ map: W, roughness: old ? .95 : .62, metalness: old ? 0 : .12 }), wood: std({ ...pbr('walnut', .9), color: wood, envMapIntensity: old ? .3 : 1.2 }), dark: std({ ...pbr('walnut', 1.3), color: old ? 0x6f6962 : 0x9a5f42, envMapIntensity: old ? .3 : 1.3 }),
    floor: std({ ...pbr(old ? 'barn' : 'oak', 1), color: old ? 0xb5ab9c : 0xffdcb4, envMapIntensity: old ? .3 : 1.1 }), plaster: std({ map: tex(canvas(512, 512, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < (old ? 60 : 0); i++) { g.globalAlpha = rnd(.3); g.fillStyle = i % 2 ? '#5a4c34' : '#2c2a24'; g.beginPath(); g.ellipse(rnd(w), rnd(h), rnd(70, 5), rnd(50, 5), rnd(3), 0, 7); g.fill(); } if (old) { g.globalAlpha = .7; g.strokeStyle = '#1d1a16'; for (let i = 0; i < 9; i++) { let x = rnd(w), y = rnd(h); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += rnd(40, -30), y += rnd(36, -20)); g.stroke(); } } }), .22, .22), color: paint, metalness: 0 }), marble: std({ map: tex(canvas(512, 512, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.globalAlpha = rnd(.5, .1); g.strokeStyle = i % 3 ? '#6a7470' : '#a88a58'; g.lineWidth = rnd(5, .6); let x = rnd(w), y = 0; g.beginPath(); g.moveTo(x, y); while (y < h) g.lineTo(x += rnd(44, -30), y += rnd(50, 8)); g.stroke(); } })), color: old ? 0x8f8c84 : 0xbdb6a8, roughness: old ? .7 : .22, envMapIntensity: old ? .3 : 1.2 }), brick: std({ ...pbr('stone', 1.4), color: old ? 0x4a4642 : 0x8f5a48 }),
    gold: std({ color: old ? 0x7d6c48 : 0xffcf7e, metalness: old ? .7 : .95, roughness: old ? .62 : .3, envMapIntensity: old ? 1 : 1.5 }), iron: std({ ...pbr('steel'), color: old ? 0x4c4440 : 0x33302e }), velvet: std({ ...pbr('velvet', 2), color: old ? 0x4e4340 : 0x8f1626, side: T.DoubleSide, metalness: 0, envMapIntensity: .4 }), green: std({ ...pbr('velvet', 1.5), color: old ? 0x5a6058 : 0x1d6a5a, metalness: 0, envMapIntensity: .5 }),
    sheet: std({ ...pbr('velvet', 1.2), color: 0xd9d6cc, metalness: 0, side: T.DoubleSide, envMapIntensity: .4 }), ivory: std({ color: old ? 0xa89e84 : 0xf6efdc, roughness: .35 }), ebony: std({ color: 0x14110f, roughness: .3 }), wax: std({ color: old ? 0xb9b29c : 0xf8edd2, roughness: .5, emissive: 0xff9a40, emissiveIntensity: old ? .02 : .1 }), glass: std({ color: 0xfff6e0, roughness: .08, metalness: .2, emissive: old ? 0 : 0xffc98a, emissiveIntensity: .25, envMapIntensity: old ? 1.5 : 4 }),
    rug: std({ map: tex(rug(old)), roughness: .95, metalness: 0 }), leaf: std({ color: old ? 0x3b4a30 : 0x3f7a44, roughness: .7, side: T.DoubleSide }), red: std({ color: 0xb01c28, roughness: .4 }), petal: std({ color: old ? 0x4a3a2c : 0xf4e4e4, roughness: .7, side: T.DoubleSide })
  };
}
// Une matière de lumière qui bruisse : le feu de la cheminée.
export const fire = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: U.t }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 u;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec2 p=u*vec2(4.,3.);p.y-=t*2.4;float w=n(p)*.6+n(p*2.1+3.)*.4,x=abs(u.x-.5)*2.;float f=smoothstep(.0,.35,(1.-u.y)*(1.-x*x*.8)-.62*(1.-w)*(.35+u.y));f*=smoothstep(0.,.08,u.y);gl_FragColor=vec4(mix(vec3(1.3,.22,.03),vec3(2.4,1.5,.5),f*(1.-u.y))*f*.8,1.);}` });
export const drop = tex(canvas(64, 128, g => { const q = g.createRadialGradient(32, 88, 2, 32, 84, 40); q.addColorStop(0, '#fff'); q.addColorStop(.35, '#ffe7a8'); q.addColorStop(.75, '#ff9a3a88'); q.addColorStop(1, '#ff600000'); g.fillStyle = q; g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(40, 40, 58, 66, 52, 96); g.bezierCurveTo(48, 122, 16, 122, 12, 96); g.bezierCurveTo(6, 66, 24, 40, 32, 2); g.fill(); }));
