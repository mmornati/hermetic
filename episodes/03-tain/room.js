// Le salon, construit deux fois : tel qu'il est en 1923, et tel qu'il est resté en 1983. Même plan, même place pour chaque meuble.
import * as T from 'three';
import { V, PI, rnd, damp, touch } from '../../engine/core.js';
import { mesh, box, cyl, canvas, tex, mergeInto } from '../../engine/build.js';
import { SIZE } from './size.js';
import { matter, U, fire, drop } from './materials.js';
import { furnish } from './furniture.js';

const { W, Z0, Z1, H, MW, MB, MT } = SIZE, up = V(0, 1, 0);
const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
export const flameTo = (p, x, y, z, s = .09) => { const o = new T.Sprite(new T.SpriteMaterial({ map: drop, color: new T.Color(2.6, 1.9, 1.2), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); o.position.set(x, y + s * .75, z); o.s = s; o.k = rnd(9); o.scale.set(s, s * 2, 1); o.center.set(.5, .4); p.add(o); return o; };
export const flicker = (o, on, now, d) => { o.v = damp(o.v ?? on, on, 7, d); const f = 1 + .12 * Math.sin(now * 11 + o.k) + .08 * Math.sin(now * 23 + o.k * 3); o.scale.set(o.s * o.v, o.s * 2 * o.v * f, 1); o.visible = o.v > .02; };

export function makeRoom(old) {
  const root = new T.Group(), M = matter(old), R = { root, M, old, moving: [], flames: [], lights: {} };
  // un pan de mur ou de sol, avec une matière posée au mètre
  const pan = (w, h, m, x, y, z, ry = 0, rx = 0) => { const g = new T.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w + x + z, (u.getY(i) - 1) * h); const o = mesh(g, m, x, y, z, root); o.rotation.set(rx, ry, 0); return o; };
  const L = Z1 - Z0, zc = (Z0 + Z1) / 2, BASE = 1.02, WIN = { z: -1.15, w: 1.5, b: .75, t: 2.85 };
  pan(2 * W, L, M.floor, 0, 0, zc, 0, -PI / 2); pan(2 * W, L, M.plaster, 0, H, zc, 0, PI / 2);
  // murs : devant (percé pour le miroir), derrière, gauche (cheminée), droite (fenêtre)
  pan(W - MW, H, M.wall, -(W + MW) / 2, H / 2, Z0); pan(W - MW, H, M.wall, (W + MW) / 2, H / 2, Z0); pan(2 * MW, H - MT, M.wall, 0, (H + MT) / 2, Z0); pan(2 * MW, MB, M.dark, 0, MB / 2, Z0);
  pan(2 * W, H, M.wall, 0, H / 2, Z1, PI); pan(L, H, M.wall, -W, H / 2, zc, PI / 2);
  const za = WIN.z - WIN.w / 2, zb = WIN.z + WIN.w / 2; pan(za - Z0, H, M.wall, W, H / 2, (za + Z0) / 2, -PI / 2); pan(Z1 - zb, H, M.wall, W, H / 2, (Z1 + zb) / 2, -PI / 2); pan(WIN.w, WIN.b, M.wall, W, WIN.b / 2, WIN.z, -PI / 2); pan(WIN.w, H - WIN.t, M.wall, W, (H + WIN.t) / 2, WIN.z, -PI / 2);
  // lambris, plinthe, corniche
  const run = (x0, z0, x1, z1, skip = []) => {
    const len = Math.hypot(x1 - x0, z1 - z0), g = group(root, (x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0)), n = Math.round(len / .78), s = len / n;
    mesh(box(len, .13, .05), M.dark, 0, .065, .025, g); mesh(box(len, .06, .07), M.wood, 0, BASE, .03, g); mesh(box(len, .02, .085, .008), M.gold, 0, BASE + .035, .03, g); mesh(new T.PlaneGeometry(len, BASE), M.wood, 0, BASE / 2, .012, g);
    for (let i = 0; i < n; i++) { const x = -len / 2 + s * (i + .5), wx = x0 + (x1 - x0) * (i + .5) / n, wz = z0 + (z1 - z0) * (i + .5) / n; if (skip.some(([a, b, r]) => Math.hypot(wx - a, wz - b) < r)) continue; mesh(box(s - .14, .66, .03, .012), M.dark, x, .55, .02, g); mesh(box(s - .26, .54, .03, .012), M.wood, x, .55, .035, g); }
    mesh(box(len, .13, .13, .03), M.plaster, 0, H - .06, .06, g); mesh(box(len, .05, .2, .02), M.plaster, 0, H - .02, .1, g); mesh(box(len, .025, .05, .01), M.gold, 0, H - .16, .03, g);
  };
  run(-W, Z0, -MW, Z0); run(MW, Z0, W, Z0); run(W, Z1, -W, Z1, [[0, Z1, .7]]); run(-W, Z1, -W, Z0, [[-W, -.3, 1]]); run(W, Z0, W, zb); run(W, zb, W, Z1);
  // le cadre doré du miroir, à gradins
  const F = group(root, 0, 0, Z0); for (const [k, m] of [[0, M.gold], [1, M.ebony], [2, M.gold]]) { const o = .05 + k * .055, d = .11 - k * .03, hh = MT - MB + 2 * o; for (const s of [-1, 1]) mesh(box(.055, hh, d, .012), m, s * (MW + o - .02), (MT + MB) / 2, d / 2, F); for (const y of [MT + o - .02, MB - o + .02]) mesh(box(2 * MW + 2 * o, .055, d, .012), m, 0, y, d / 2, F); }
  for (let k = -5; k <= 5; k++) { const r = mesh(box(.035, .34 - Math.abs(k) * .022, .05, .01), k % 2 ? M.ebony : M.gold, Math.sin(k * .22) * .22, MT + .13 + Math.cos(k * .22) * .16, .06, F); r.rotation.z = -k * .22; } mesh(cyl(.09, .08, 32), M.gold, 0, MT + .12, .06, F).rotation.x = PI / 2;
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) mesh(box(.05, .22 - k * .05, .06, .01), k % 2 ? M.ebony : M.gold, s * (MW + .02 - k * .06), MT + .16 - k * .02, .05, F);
  // la tablette des bougies
  mesh(box(3.5, .06, .3, .02), M.marble, 0, MB - .04, Z0 + .16, root); for (const x of [-1.5, -.5, .5, 1.5]) mesh(box(.09, MB - .06, .2, .02), M.gold, x, (MB - .06) / 2, Z0 + .13, root);
  // rosace et lustre
  mesh(new T.TorusGeometry(.52, .035, 10, 48), M.plaster, 0, H - .02, .35, root).rotation.x = PI / 2; mesh(new T.TorusGeometry(.38, .05, 10, 48), M.plaster, 0, H - .02, .35, root).rotation.x = PI / 2;
  const C = group(root, old ? .05 : 0, 2.62, .35); if (old) C.rotation.set(.03, .3, .11); mesh(cyl(.012, .8), M.gold, 0, .4, 0, C); mesh(new T.SphereGeometry(.09, 24, 18), M.gold, 0, 0, 0, C); for (const [r, y] of [[.44, -.02], [.27, .16]]) mesh(new T.TorusGeometry(r, .014, 8, 48), M.gold, 0, y, 0, C).rotation.x = PI / 2;
  const pend = new T.InstancedMesh(new T.OctahedronGeometry(.022), M.glass, 150), q = new T.Matrix4(); let n = 0; for (const [r, y, c, drops] of [[.44, -.05, 30, 3], [.27, .13, 18, 2], [.12, -.1, 12, 2]]) for (let i = 0; i < c; i++) for (let k = 0; k < drops; k++) if (n < 150 && !(old && rnd() < .3)) pend.setMatrixAt(n++, q.makeScale(.7, 1.5, .7).setPosition(Math.sin(i / c * 2 * PI) * r, y - k * .058, Math.cos(i / c * 2 * PI) * r)); pend.count = n; C.add(pend);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4, x = Math.sin(a) * .44, z = Math.cos(a) * .44; mesh(cyl(.028, .02, 16, .012), M.gold, x, .02, z, C); if (old && i % 3 === 1) continue; const b = mesh(cyl(.011, .1, 10), M.wax, x, .08, z, C); b.castShadow = false; if (!old) R.flames.push(flameTo(C, x, .13, z, .05)); }
  // la fenêtre, ses rideaux, et le dehors
  const N = group(root, W, 0, WIN.z, -PI / 2), wh = WIN.t - WIN.b, wy = (WIN.t + WIN.b) / 2; for (const s of [-1, 1]) mesh(box(.09, wh + .1, .14), M.wood, s * WIN.w / 2, wy, 0, N); for (const y of [WIN.b, WIN.t]) mesh(box(WIN.w + .2, .09, .16), M.wood, 0, y, 0, N); mesh(box(.05, wh, .06), M.wood, 0, wy, -.02, N); for (const y of [.35, .68]) mesh(box(WIN.w, .035, .05), M.wood, 0, WIN.b + wh * y, -.02, N);
  const night = tex(canvas(512, 700, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); (old ? ['#1a3146', '#45718a', '#8fb0b4'] : ['#060d22', '#14264a', '#33456a']).forEach((c, i) => s.addColorStop(i / 2, c)); g.fillStyle = s; g.fillRect(0, 0, w, h);
    if (old) { const m = g.createRadialGradient(330, 170, 20, 330, 170, 210); m.addColorStop(0, '#ffffff'); m.addColorStop(.17, '#f2fbff'); m.addColorStop(.2, '#bfe0ee77'); m.addColorStop(1, '#bfe0ee00'); g.fillStyle = m; g.fillRect(0, 0, w, h); }
    g.fillStyle = old ? '#16242a' : '#0a1326'; for (let i = 0; i < 9; i++) { const x = i * 64 - 10, y = h * .62 + rnd(60); g.fillRect(x, y, 60, h); g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 30, y - 45); g.lineTo(x + 65, y); g.fill(); if (!old) for (let k = 0; k < 6; k++) { g.fillStyle = rnd() < .6 ? '#ffc767' : '#1b2942'; g.fillRect(x + 9 + k % 3 * 17, y + 18 + Math.floor(k / 3) * 34, 9, 15); } g.fillStyle = old ? '#16242a' : '#0a1326'; }
    g.lineCap = 'round'; if (old) for (let i = 0; i < 9; i++) (function limb(x, y, a, l, t) { if (t < 1) return; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; g.strokeStyle = '#0c1518'; g.lineWidth = t; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); limb(X, Y, a + .4 + rnd(.2), l * .75, t * .66); limb(X, Y, a - .5 + rnd(.2), l * .72, t * .62); })(i * 70 - 20, h, -PI / 2 + rnd(.4, -.4), 90, 12);
    if (!old) { g.fillStyle = '#fff'; for (let i = 0; i < 240; i++) { g.globalAlpha = rnd(.9, .2); g.beginPath(); g.arc(rnd(w), rnd(h), rnd(3, .7), 0, 7); g.fill(); } g.globalAlpha = 1; }
  })); R.sky = new T.MeshBasicMaterial({ map: night, color: new T.Color(1, 1, 1).multiplyScalar(old ? 1.5 : 1) }); const sky = mesh(new T.PlaneGeometry(3.2, 3.4), R.sky, 0, 1.9, -.9, N); sky.castShadow = false;
  const cloth = (w, h, folds, amp, m, tear = 0) => { const g = new T.PlaneGeometry(w, h, 40, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = .5 - y / h; p.setZ(i, Math.sin(x / w * folds * 2 * PI) * amp * (.6 + k * .5) + Math.sin(x * 23 + y * 3) * .008); if (tear && k > .97) p.setY(i, y + tear * Math.abs(Math.sin(x * 31) * Math.sin(x * 13))); } g.computeVertexNormals(); return new T.Mesh(g, m); };
  for (const s of [-1, 1]) { const c = cloth(.62, 2.5, 5, .045, M.velvet, old ? .5 : 0); c.position.set(s * (WIN.w / 2 + .16), 1.66, .12); if (old && s > 0) { c.rotation.z = .1; c.position.y -= .12; } c.castShadow = c.receiveShadow = true; N.add(c); } { const v = cloth(2.3, .36, 9, .04, M.velvet); v.position.set(0, 2.98, .15); N.add(v); } mesh(cyl(.022, 2.5, 14), M.gold, 0, 3.05, .13, N).rotation.z = PI / 2;
  // la porte du fond, entre l'horloge et le tableau
  const D = group(root, 0, 0, Z1, PI); for (const s of [-1, 1]) { mesh(box(.14, 2.3, .1), M.dark, s * .62, 1.15, .04, D); mesh(box(.54, 2.12, .06), M.wood, s * .275, 1.08, .03, D); for (const [y, hh] of [[.45, .6], [1.45, .95]]) mesh(box(.36, hh, .04), M.dark, s * .275, y, .055, D); mesh(new T.SphereGeometry(.035, 18, 14), M.gold, s * .06, 1.05, .1, D); } mesh(box(1.5, .16, .14), M.dark, 0, 2.32, .05, D); mesh(box(1.6, .05, .18), M.gold, 0, 2.42, .06, D);
  // la cheminée
  const P = group(root, -W, 0, -.3, PI / 2); mesh(box(1.7, 1.12, .34), M.brick, 0, .56, -.02, P); for (const s of [-1, 1]) { mesh(box(.3, 1.12, .44), M.marble, s * .72, .56, .06, P); for (let k = -1; k < 2; k++) mesh(box(.03, .8, .03), M.gold, s * .72 + k * .07, .55, .285, P); } mesh(box(1.74, .24, .46), M.marble, 0, 1.03, .06, P); mesh(box(1.9, .07, .56, .02), M.marble, 0, 1.18, .08, P);
  { const hole = mesh(new T.PlaneGeometry(1.12, .92), new T.MeshBasicMaterial({ color: old ? 0x050505 : 0x140602 }), 0, .46, .155, P); hole.castShadow = false; const soot = tex(canvas(256, 256, g => { const s = g.createRadialGradient(128, 190, 20, 128, 170, 130); s.addColorStop(0, '#000'); s.addColorStop(.6, '#000a'); s.addColorStop(1, '#0000'); g.fillStyle = s; g.fillRect(0, 0, 256, 256); })); if (old) { const o = new T.Mesh(new T.PlaneGeometry(1.9, 1.5), new T.MeshBasicMaterial({ map: soot, transparent: true, depthWrite: false, opacity: .92 })); o.position.set(0, 1, .3); P.add(o); const u = new T.Mesh(new T.PlaneGeometry(2, 2.4), o.material); u.position.set(0, 1.9, .03); P.add(u); } }
  mesh(box(1.5, .04, .5), M.marble, 0, .02, .42, P); for (let k = 0; k < 3; k++) { const l = mesh(cyl(.05, .62, 12), old ? M.ebony : M.brick, (k - 1) * .05, .09 + (k === 1 ? .09 : 0), .2 + k * .04, P); l.rotation.z = PI / 2 + (k - 1) * .15; }
  R.fire = []; if (!old) for (const [a, x, z] of [[0, 0, .26], [.5, -.05, .22], [-.5, .05, .24]]) { const f = new T.Mesh(new T.PlaneGeometry(.95, .78), fire()); f.position.set(x, .47, z); f.rotation.y = a; f.renderOrder = 3; P.add(f); R.fire.push(f); }
  { const rug = mesh(new T.PlaneGeometry(3.6, 2.5), M.rug, 0, .008, .45, root); rug.rotation.x = -PI / 2; if (old) { rug.rotation.z = .07; rug.position.z = .62; } rug.castShadow = false; }

  furnish(R, group);
  // lumières
  const l = R.lights;
  if (!old) {
    l.fire = new T.PointLight(0xff8a44, 7, 6, 1.5); l.fire.position.set(-W + .75, .55, -.3); l.top = new T.PointLight(0xffe4c2, 12, 11, 1.5); l.top.position.set(0, 2.35, .35); l.hemi = new T.HemisphereLight(0xfff0de, 0x6b4a38, .8);
    l.spot = new T.SpotLight(0xffe9cc, 30, 9, 1.35, .7, 1.4); l.spot.position.set(0, 3.1, .35); l.spot.target.position.set(0, 0, .3); root.add(l.fire, l.top, l.hemi, l.spot, l.spot.target);
  } else {
    l.spot = new T.DirectionalLight(0xa9d4f0, 10); l.spot.position.set(9.5, 5.9, -3.2); l.spot.target.position.set(0, .2, .4); Object.assign(l.spot.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 2, far: 18 }); l.hemi = new T.HemisphereLight(0x8fb4cc, 0x3a3a34, 2.1); root.add(l.spot, l.spot.target, l.hemi);
    // le rai de lune, et la poussière qui y danse
    const from = V(W, 1.8, WIN.z), to = V(-1.2, -.1, .9), ray = new T.Mesh(new T.CylinderGeometry(.6, .95, from.distanceTo(to), 32, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: U.t }, vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying vec3 n,v;uniform float t;void main(){float f=(.75+.25*sin(u.x*40.+t*.2)*sin(u.x*17.))*pow(abs(dot(normalize(n),normalize(v))),1.8);gl_FragColor=vec4(vec3(.5,.75,.95)*.09*f*smoothstep(0.,.5,u.y)*smoothstep(1.,3.,length(v)),1.);}' })); ray.position.copy(from).add(to).multiplyScalar(.5); ray.quaternion.setFromUnitVectors(up, from.clone().sub(to).normalize()); ray.renderOrder = 4; root.add(ray); R.ray = ray;
  }
  l.spot.castShadow = true; l.spot.shadow.mapSize.setScalar(touch ? 1024 : 2048); l.spot.shadow.bias = -.0008; l.spot.shadow.normalBias = .02; l.spot.shadow.radius = 3; l.spot.shadow.autoUpdate = false; l.spot.shadow.needsUpdate = true;
  { const count = old ? 700 : 160, g = new T.BufferGeometry(), a = new Float32Array(count * 3); for (let i = 0; i < count; i++) { a[i * 3] = rnd(W, -W); a[i * 3 + 1] = rnd(H); a[i * 3 + 2] = rnd(Z1, Z0 + .1); } g.setAttribute('position', new T.BufferAttribute(a, 3));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: U.t, c: { value: new T.Color(old ? 0x9fc6d8 : 0xffc27a) }, s: { value: innerHeight } }, vertexShader: 'uniform float t,s;varying float k;void main(){vec3 p=position;k=fract(p.x*7.31+p.z*3.7);p+=.18*vec3(sin(t*.21+k*40.),sin(t*.17+k*70.),cos(t*.19+k*50.));vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=(1.+k*1.6)*s/900.*3./max(.6,-v.z);}', fragmentShader: 'uniform vec3 c;varying float k;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,.0,r)*(.25+k*.5),1.);}' }); R.motes = new T.Points(g, m); R.motes.frustumCulled = false; root.add(R.motes); }

  mergeInto(root, [C, ...R.moving]); mergeInto(C); for (const g of R.moving) mergeInto(g, g.keep || []);
  R.step = (d, now) => {
    for (const f of R.flames) flicker(f, 1, now, d); const k = U.dawn.value;
    if (!old) { l.fire.intensity = 7 * (1 + .16 * Math.sin(now * 9) + .1 * Math.sin(now * 17 + 1)); l.top.intensity = 12 * (1 + .02 * Math.sin(now * 13)); l.hemi.intensity = .8 + k * 1.6; }
    else { l.hemi.intensity = 2.1 + k * 2.2; l.hemi.color.setHex(0x7fa3ba).lerp(DAWN, k); l.spot.color.setHex(0xa9d4f0).lerp(DAWN, k); l.spot.intensity = 10 + k * 4; }
    R.sky.color.setRGB(old ? 1.5 : 1, old ? 1.5 : 1, old ? 1.5 : 1).lerp(BRIGHT, k); R.motion?.(d, now);
  };
  return R;
}
const DAWN = new T.Color(0xffd9a0), BRIGHT = new T.Color(3.4, 2.5, 1.7);
