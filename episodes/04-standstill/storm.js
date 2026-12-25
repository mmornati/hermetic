// L'orage, vu à travers le cadran : ciel, foudre, toits, girouettes, pluie, éclats de verre, pigeon. Chaque position ne dépend que de l'instant.
import * as T from 'three';
import { V, PI, rnd, clamp, touch } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { U, FACE, NOISE, SHAPES, HOLE, M, HALF } from './materials.js';
import { BOLTS, BEAT, BREAK } from './rules.js';

const add = o => { scene.add(o); return o; }, up = V(0, 1, 0);
export const VANE_AT = [-5, -1.75, 1.75, 5].map((x, i) => V(x, [3.9, 4.6, 4.2, 4.75][i], -16.5));

// Le ciel : des nuages qui roulent avec le temps, allumés de l'intérieur par la foudre.
const strike = { value: V(0, 0, 0) };
const sky = add(new T.Mesh(new T.PlaneGeometry(90, 50), new T.ShaderMaterial({ depthWrite: false, uniforms: { T: U.T, flash: U.flash, dawn: U.dawn, at: strike }, vertexShader: 'varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xy;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `varying vec2 p;uniform float T,flash,dawn;uniform vec3 at;${NOISE}void main(){vec2 q=p*.075+vec2(T*.011,0.);float a=fbm(q+fbm(q*1.7+T*.008)*1.3),b=fbm(q*2.3+9.);float h=smoothstep(-6.,22.,p.y);vec3 c=mix(vec3(.045,.065,.10),vec3(.012,.018,.035),h)+vec3(.05,.07,.11)*pow(a,2.)*1.5;float d=length((p-at.xy*vec2(1.7,1.7))*vec2(.055,.085));c+=vec3(.42,.52,.95)*flash*(pow(a,1.5)*1.7+.10)*exp(-d*1.5)*(.6+b)*1.6;c+=vec3(.12,.15,.26)*flash*a;c=mix(c,mix(vec3(.95,.55,.34),vec3(.30,.42,.62),smoothstep(-2.,20.,p.y))*(.55+a*.8),dawn);gl_FragColor=vec4(c,1.);}` }))); sky.position.set(0, 9, -34); sky.renderOrder = -2;

// Les toits d'en face, et leurs quatre girouettes
const roof = new T.MeshStandardMaterial({ color: 0x10141c, roughness: .55, metalness: .3 }), vaneM = new T.MeshStandardMaterial({ color: 0x0a0c10, roughness: .5, metalness: .6, side: T.DoubleSide }), lit = new T.MeshBasicMaterial({ color: new T.Color(1.7, 1, .4) });
{
  const spots = []; for (let i = 0; i < 34; i++) { const z = -9 - rnd(22), x = rnd(1, -1) * (7 - z * .42), w = rnd(3.4, 1.8), h = rnd(2.6, .4) - 2 - Math.max(0, z + 16) * .16; if (z > -18 && VANE_AT.some(v => Math.abs(v.x - x) < 2.2)) continue; const b = add(new T.Mesh(new T.BoxGeometry(w, 9, w), roof)); b.position.set(x, h - 4.5, z); const c = add(new T.Mesh(new T.ConeGeometry(w * .78, rnd(1.7, .7), 4), roof)); c.rotation.y = PI / 4; c.position.set(x, h + .4, z); if (i % 2) spots.push([x + rnd(.5, -.5), h - .6, z + w / 2 + .02]); }
  for (const [x, y, z] of spots) { const o = add(new T.Mesh(new T.PlaneGeometry(.22, .34), lit)); o.position.set(x, y, z); }
}
export const vanes = VANE_AT.map((v, i) => {
  const tower = add(new T.Mesh(new T.CylinderGeometry(.75, .85, 9, 6), roof)); tower.position.set(v.x, v.y - 7.6, v.z); const cone = add(new T.Mesh(new T.ConeGeometry(1.05, 2.4, 6), roof)); cone.position.set(v.x, v.y - 1.95, v.z); const pole = add(new T.Mesh(new T.CylinderGeometry(.03, .04, 1.5, 6), vaneM)); pole.position.set(v.x, v.y - .55, v.z); const bar = add(new T.Mesh(new T.BoxGeometry(1.1, .05, .05), vaneM)); bar.position.set(v.x, v.y - .52, v.z);
  const s = new T.Shape(SHAPES[i].map(([a, b]) => new T.Vector2(a * 1.25, b * 1.25))), o = add(new T.Mesh(new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }), vaneM.clone())); o.position.set(v.x, v.y + .28, v.z); o.k = i; return o;
});

// La foudre : un tracé brisé par éclair, du nuage à la girouette. seed fixe la forme, l'instant fixe l'éclat.
const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
export const boltTube = (a, b, seed, wide = .05, fork = true, zig = .2) => {
  const r = seeded(seed), g = new T.Group(), mat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), soft = new T.MeshBasicMaterial({ color: 0x6f8cff, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  const path = (p, q, n, j) => { const l = [p]; for (let i = 1; i < n; i++) { const m = p.clone().lerp(q, i / n), k = Math.sin(i / n * PI) * j + j * .25; m.x += (r() - .5) * k; m.z += (r() - .5) * k * .5; m.y += (r() - .5) * k * .3; l.push(m); } l.push(q); return l; };
  const draw = (l, w) => { for (let i = 1; i < l.length; i++) { const d = l[i].distanceTo(l[i - 1]), k = 1 - i / l.length * .3; for (const [m, f] of [[mat, 1], [soft, 4]]) { const o = new T.Mesh(new T.CylinderGeometry(w * k * f * .9, w * k * f, d * 1.02, 6, 1, true), m); o.position.copy(l[i]).add(l[i - 1]).multiplyScalar(.5); o.quaternion.setFromUnitVectors(up, l[i].clone().sub(l[i - 1]).normalize()); g.add(o); } } };
  const main = path(a, b, 16, a.distanceTo(b) * zig); draw(main, wide); if (fork) for (let k = 0; k < 5; k++) { const p = main[3 + Math.floor(r() * 9)], q = p.clone().add(V((r() - .5) * 7, -1.5 - r() * 3, (r() - .5) * 2)); draw(path(p, q, 7, 1.2), wide * .38); }
  g.glow = k => { g.visible = k > .01; mat.color.setRGB(5 * k, 5.6 * k, 7.5 * k); soft.color.setRGB(.35 * k, .5 * k, 1.25 * k); }; g.glow(0); return add(g);
};
export const bolts = BOLTS.map(([, v], i) => boltTube(V(VANE_AT[v].x * .55 + (i % 3 - 1) * 2, 19, -24), VANE_AT[v].clone().add(V(0, .9, 0)), 77 + i * 31, .055));
export const pulse = (T, at) => { const d = T - at; return d < -.5 ? 0 : d < 0 ? 1 + d * 2 : Math.exp(-d * 1.9); }; // dans les deux sens du temps

// La pluie : suspendue quand le temps s'arrête, en traits quand il file.
const rainM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { T: U.T, run: U.run, flash: U.flash, dawn: U.dawn }, vertexShader: 'attribute vec3 base;attribute float end;uniform float T,run,flash;varying float k;void main(){vec3 p=base;float H=11.;p.y=mod(base.y-T*4.6,H)-3.5;p.x+=(p.y)*.12;float l=.035+min(abs(run)*.09,.75);p+=vec3(.12,1.,0.)*l*end;k=(1.-end*.8)*(.35+flash*1.3)*(1.-smoothstep(9.,22.,-p.z)*.6);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying float k;uniform float dawn;void main(){gl_FragColor=vec4(vec3(.55,.68,.95)*k*.42*(1.-dawn),1.);}' });
{ const n = touch ? 2600 : 6000, b = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const z = -3.7 - Math.pow(rnd(), 1.5) * 14, x = rnd(1, -1) * (3 - z * .55), y = rnd(11); b.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('base', new T.BufferAttribute(b, 3)); g.setAttribute('end', new T.BufferAttribute(e, 1)); const o = add(new T.LineSegments(g, rainM)); o.frustumCulled = false; o.renderOrder = 2; }

// Les gouttes qui entrent par la brèche : de vraies billes d'eau, assez proches pour qu'on en fasse le tour.
const N = touch ? 90 : 190, wet = new T.MeshStandardMaterial({ color: 0xbcd2e8, roughness: .04, metalness: .85, envMapIntensity: 3 }), drops = add(new T.InstancedMesh(new T.SphereGeometry(1, 12, 9), wet, N)), info = Array.from({ length: N }, () => ({ x: HOLE.x + rnd(1, -1) * .85, z: FACE.z + .15 + Math.pow(rnd(), 1.3) * 3.3, y: rnd(4.2), s: rnd(.017, .006), k: rnd(1, .85) })); drops.frustumCulled = false;
// Les éclats de verre : en place avant l'instant BREAK, en vol après.
const S = touch ? 90 : 170, glassM = new T.MeshStandardMaterial({ color: 0xcfe2f4, roughness: .28, metalness: .3, envMapIntensity: 2.6, transparent: true, opacity: .62, side: T.DoubleSide, flatShading: true }), tri = new T.BufferGeometry(); tri.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, -.36, 0, .56, -.22, 0, .02, .62, 0]), 3)); tri.setIndex([0, 1, 2]); tri.computeVertexNormals();
export const shards = add(new T.InstancedMesh(tri, glassM, S)); shards.frustumCulled = false; const bits = Array.from({ length: S }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + .5) / S) * .74; return { p: V(HOLE.x + Math.cos(a) * r, HOLE.y + Math.sin(a) * r * .95, FACE.z), v: V(Math.cos(a) * rnd(1.5, .3), Math.sin(a) * rnd(1.3) + rnd(1.6), rnd(5.6, 1.5)), w: V(rnd(9, -9), rnd(9, -9), rnd(9, -9)), s: rnd(.13, .045), q: rnd(6) }; });
// Le pigeon qui vient de passer au travers
const bird = add(new T.Group()), feather = new T.MeshStandardMaterial({ color: 0x8b93a6, roughness: .7, side: T.DoubleSide }), pale = new T.MeshStandardMaterial({ color: 0xdfe3ea, roughness: .7, side: T.DoubleSide }), wings = [-1, 1].map(s => { const g = new T.Group(), sh = new T.Shape([[0, -.075], [.13, -.085], [.27, -.03], [.37, .06], [.3, .09], [.14, .075], [0, .06]].map(([a, b]) => new T.Vector2(a * s, b))); const m = new T.Mesh(new T.ShapeGeometry(sh), feather); m.rotation.x = -PI / 2; g.add(m); const e = new T.Mesh(new T.ShapeGeometry(new T.Shape([[.1, -.115], [.27, -.07], [.4, .05], [.31, .0], [.13, -.06]].map(([a, b]) => new T.Vector2(a * s, b)))), pale); e.rotation.x = -PI / 2; e.position.y = -.004; g.add(e); g.position.set(s * .035, .03, 0); g.s = s; bird.add(g); m.castShadow = true; return g; });
{ const b = new T.Mesh(new T.SphereGeometry(.075, 20, 14), feather); b.scale.set(.85, .8, 1.75); b.castShadow = true; bird.add(b); const n = new T.Mesh(new T.SphereGeometry(.045, 16, 12), new T.MeshStandardMaterial({ color: 0x4f7a78, roughness: .35, metalness: .5 })); n.position.set(0, .055, .135); bird.add(n); const k = new T.Mesh(new T.ConeGeometry(.011, .04, 6), M.black); k.rotation.x = PI / 2; k.position.set(0, .05, .19); bird.add(k); const q = new T.Mesh(new T.ShapeGeometry(new T.Shape([[-.03, 0], [.03, 0], [.075, -.17], [-.075, -.17]].map(([a, c]) => new T.Vector2(a, c)))), feather); q.position.set(0, .0, -.1); q.rotation.set(PI / 2, 0, 0); bird.add(q); }

const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), pos = V(0, 0, 0), one = V(1, 1, 1);
export function updateStorm(t) {
  let f = 0; for (const o of vanes) o.k2 = 0; BOLTS.forEach(([at, v], i) => { const k = pulse(t, at); bolts[i].glow(Math.abs(t - at) < .62 ? Math.min(1, k * 1.2) : 0); if (k > f) { f = k; strike.value.copy(VANE_AT[v]).add(V(0, 6, 0)); } vanes[v].k2 = Math.max(vanes[v].k2, k); });
  U.flash.value = f; vanes.forEach((o, i) => { o.material.emissive.setRGB(.55, .7, 1.2); o.material.emissiveIntensity = BOLTS.some(([at, v]) => v === i && Math.abs(t - at) < 1.2) ? (o.k2 || 0) * 3.2 : 0; });
  info.forEach((d, i) => { const fall = ((d.y - t * BEAT * 5.2 * d.k) % 4.2 + 4.2) % 4.2, st = Math.min(Math.abs(U.run.value) * .5, 9); m.compose(pos.set(d.x + d.z * .06, fall - .3, d.z), q.identity(), one.set(d.s, d.s * (1.15 + st), d.s)); drops.setMatrixAt(i, m); }); drops.instanceMatrix.needsUpdate = true;
  const dt = Math.max(0, t - BREAK) * BEAT; bits.forEach((b, i) => { pos.copy(b.p).addScaledVector(b.v, dt); pos.y -= 4.9 * dt * dt; const floor = .02 + i % 5 * .004, down = pos.y < floor; if (down) { const d = (b.v.y + Math.sqrt(b.v.y ** 2 + 19.6 * (b.p.y - floor))) / 9.8; pos.copy(b.p).addScaledVector(b.v, d); pos.y = floor; e.set(PI / 2, 0, b.q); } else e.set(b.w.x * dt, b.w.y * dt, b.q + b.w.z * dt); pos.z = Math.min(pos.z, HALF - .15); m.compose(pos, q.setFromEuler(e), one.setScalar(dt ? b.s : 0)); shards.setMatrixAt(i, m); }); shards.instanceMatrix.needsUpdate = true;
  // du ciel vers la brèche, puis en tournant sous la cloche
  const u = (t - BREAK) * BEAT; bird.visible = t > 14; if (u < 0) { pos.set(HOLE.x - u * 1.1, HOLE.y - u * .5, FACE.z + u * 4.6); bird.position.copy(pos); bird.rotation.set(.1, -.23, 0); } else { const a = u * 1.15; bird.position.set(HOLE.x + .25 + Math.sin(a) * 1.5 * (1 - u * .08), HOLE.y + .1 + u * .62, FACE.z + 1.75 - Math.cos(a) * 1.75); bird.rotation.set(-.12, PI / 2 - a - PI / 2, -.3 * clamp(u * 2, 0, 1)); bird.rotation.y = Math.atan2(Math.cos(a) * 1.5, Math.sin(a) * 1.75); }
  const flap = Math.sin(t * 5.6 + .9); wings.forEach(w => { w.rotation.z = w.s * (.18 + flap * .85); w.rotation.y = w.s * -flap * .15; });
}
