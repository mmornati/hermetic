// Les plantes : quatre espèces, chacune avec sa silhouette, et des fleurs qui ne s'ouvrent que la nuit.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, PI, rnd, touch } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh, halo } from '../../engine/build.js';
import { M, U, leafy } from './materials.js';
import { BED_AT, bedAt, around, RD, BY } from './room.js';
import { BEDS, BLOOMS } from './rules.js';

// Contours des feuilles, base en (0,0), pointe vers le haut, longueur 1. Le même dessin sert aux icônes du doseur.
export const outline = [
  c => { c.moveTo(0, 0); for (let i = 0; i < 11; i++) { const y = .08 + i * .082, w = .30 * Math.sin(PI * (.16 + i * .078)); c.lineTo(.012, y); c.quadraticCurveTo(w * .7, y + .03, w, y + .10); c.quadraticCurveTo(w * .5, y + .085, .012, y + .06); } c.lineTo(0, 1); for (let i = 10; i >= 0; i--) { const y = .08 + i * .082, w = -.30 * Math.sin(PI * (.16 + i * .078)); c.lineTo(-.012, y + .06); c.quadraticCurveTo(w * .5, y + .085, w, y + .10); c.quadraticCurveTo(w * .7, y + .03, -.012, y); } },
  c => { c.moveTo(0, .16); c.bezierCurveTo(.12, -.06, .52, .0, .46, .38); c.bezierCurveTo(.42, .66, .12, .8, 0, 1); c.bezierCurveTo(-.12, .8, -.42, .66, -.46, .38); c.bezierCurveTo(-.52, 0, -.12, -.06, 0, .16); },
  c => { c.moveTo(.02, .5); for (let i = 1; i < 40; i++) { const a = -PI / 2 + .1 + i / 40 * (2 * PI - .2); c.lineTo(Math.cos(a) * .5, .5 + Math.sin(a) * .5); } c.lineTo(-.02, .5); },
  c => { c.moveTo(0, .3); for (let i = 0; i < 7; i++) { const a = -PI * .72 + i / 6 * PI * 1.44, l = .7 - Math.abs(i - 3) * .07, u = (q, r) => [Math.sin(q) * r, .3 + Math.cos(q) * r]; c.quadraticCurveTo(...u(a - .16, l * .55), ...u(a, l)); c.quadraticCurveTo(...u(a + .16, l * .55), ...u(a + .2, .09)); } }
];
function leaf(k, curl) {
  const s = new T.Shape(); outline[k](s); const g = new T.ShapeGeometry(s, 5), p = g.attributes.position; g.setAttribute('uv', new T.BufferAttribute(new Float32Array(p.array.filter((_, i) => i % 3 < 2)), 2));
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -curl * y * y + Math.abs(x) * .22); } g.computeVertexNormals(); return g;
}
const LEAF = [leaf(0, .45), leaf(1, .3), leaf(2, .08), leaf(3, .2)], GREEN = [0x4d8f3a, 0x2f7a45, 0x7fae4a, 0x3f8f63].map(c => leafy(c)), put = LEAF.map(() => []), stems = [];
const o3 = new T.Object3D(), add = (k, pos, yaw, tilt, size, roll = 0) => { o3.position.copy(pos); o3.rotation.set(0, 0, 0); o3.rotateY(yaw); o3.rotateX(tilt); o3.rotateZ(roll); o3.scale.setScalar(size); o3.updateMatrix(); put[k].push(o3.matrix.clone()); };
const tube = (a, b, r, bend) => { const m = a.clone().lerp(b, .55); m.y += bend; stems.push(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, m, b), 8, r, 5)); };
const plant = [ // k, pied, taille
  (p, s) => { for (let i = 0; i < 15; i++) add(0, p.clone().add(V(rnd(.04, -.04), 0, rnd(.04, -.04))), i * 2.4 + rnd(.3), .25 + (i / 15) * .85, s * rnd(1, .75)); },
  (p, s) => { for (let i = 0; i < 9; i++) { const a = i * 2.4 + rnd(.4), r = s * (.12 + i * .045), q = p.clone().add(V(Math.sin(a) * r, s * (1.02 - i * .07), Math.cos(a) * r)); tube(p, q, .011, .1); add(1, q, a, 1.35 + rnd(.3), s * rnd(.62, .42)); } },
  (p, s) => { for (let i = 0; i < 15; i++) { const a = i * 2.4 + rnd(.4), r = s * (.1 + Math.sqrt(i) * .12), q = p.clone().add(V(Math.sin(a) * r, s * (.72 - i * .032 + rnd(.05)), Math.cos(a) * r)); tube(p, q, .006, .08); const z = s * rnd(.34, .22); add(2, q.clone().add(V(-Math.sin(a) * z * .5, 0, -Math.cos(a) * z * .5)), a, 1.42 + rnd(.2, -.1), z); } },
  (p, s) => { for (let i = 0; i < 12; i++) { const a = i * 2.4 + rnd(.4), r = s * (.1 + i * .035), q = p.clone().add(V(Math.sin(a) * r, s * (1.1 - i * .07), Math.cos(a) * r)); tube(p, q, .009, .12); add(3, q, a, 1.1 + rnd(.4), s * rnd(.62, .42)); } }
];
const GY = .59, spread = (deg, r) => around(deg, r, GY);
BEDS.forEach((k, i) => { for (const [da, r, s] of [[-18, 3.95, 1.2], [-6, 4.1, 1.5], [7, 4.05, 1.4], [19, 3.95, 1.15], [-11, 3.55, .72], [1, 3.5, .66], [12, 3.52, .74]]) { if (i === 3 && da < -10) continue; plant[k](spread(BED_AT[i] + da + rnd(2, -2), r), s * rnd(1.06, .94)); } });
// lianes : elles suivent les arêtes de la verrière et retombent
const VINE = 30; const vine = leafy(0x5b9a3e, { sway: 2 }), hang = [], tips = [];
for (let i = 0; i < VINE; i++) {
  const az = i / VINE * 360 + rnd(8), e0 = rnd(1.35, .75), pts = [], drop = rnd(1.5, .5); if (az < 24 || az > 336 || Math.abs(az - 180) < 20) continue;
  for (let j = 0; j <= 6; j++) { const e = j / 6 * e0; pts.push(around(az + Math.sin(j * 1.3 + i) * 5, Math.cos(e) * (RD - .16), BY + Math.sin(e) * (RD - .16))); } const end = pts.at(-1).clone(); for (let j = 1; j <= 4; j++) pts.push(end.clone().add(V(Math.sin(j + i) * .05, -drop * j / 4, Math.cos(j * 1.4 + i) * .05)));
  const c = new T.CatmullRomCurve3(pts); stems.push(new T.TubeGeometry(c, 60, .013, 5)); const n = Math.round(c.getLength() * 15); for (let j = 0; j < n; j++) { const p = c.getPoint(j / n); hang.push([p, rnd(6.3), rnd(2.2, .8), rnd(.24, .11), rnd(1, -1)]); if (j % 6 === 3) tips.push(p.clone().add(V(rnd(.06, -.06), -.05, rnd(.06, -.06)))); }
}
const many = (g, m, list) => { const o = new T.InstancedMesh(g, m, list.length); list.forEach((x, i) => o.setMatrixAt(i, x)); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return o; };
export const foliage = LEAF.map((g, k) => many(g, GREEN[k], put[k]));
many(LEAF[1], vine, hang.map(([p, a, x, s, r]) => { o3.position.copy(p); o3.rotation.set(0, 0, 0); o3.rotateY(a); o3.rotateX(x); o3.rotateZ(r); o3.scale.setScalar(s); o3.updateMatrix(); return o3.matrix.clone(); }));
{ const g = mesh(mergeGeometries(stems), M.stem); g.receiveShadow = true; }
// herbe au pied des plantes
{ const s = new T.Shape(); s.moveTo(-.02, 0); s.quadraticCurveTo(-.015, .6, 0, 1); s.quadraticCurveTo(.015, .6, .02, 0); const g = new T.ShapeGeometry(s, 3), p = g.attributes.position; g.setAttribute('uv', new T.BufferAttribute(new Float32Array(p.array.filter((_, i) => i % 3 < 2)), 2)); for (let i = 0; i < p.count; i++) p.setZ(i, -.35 * p.getY(i) ** 2); g.computeVertexNormals();
  const l = []; for (let i = 0; i < (touch ? 900 : 2000); i++) { const b = i % 4; o3.position.copy(around(BED_AT[b] + rnd(23, -23), rnd(4.2, 3.34), GY - .01)); o3.rotation.set(0, rnd(6.3), 0); o3.rotateX(rnd(.5)); o3.scale.set(1.2, rnd(.24, .08), 1); o3.updateMatrix(); l.push(o3.matrix.clone()); } many(g, leafy(0x86a83f, { vein: 0 }), l).castShadow = false; }

// Fleurs de nuit. Chacune porte sa forme fermée et sa forme ouverte, et bloom passe de l'une à l'autre.
const HUE = [0x46e0ff, 0xff5fc4, 0xffb23e, 0x9d7bff];
const petal = (open, n, tilt) => { const all = []; for (let i = 0; i < n; i++) { const g = new T.SphereGeometry(1, 10, 8); g.scale(open ? .30 : .2, .56, .06); g.translate(0, .5, 0); g.rotateX(open ? tilt : .1); g.translate(0, 0, .05); g.rotateY(i / n * 2 * PI); all.push(g); } return mergeGeometries(all); };
const flower = () => { const g = mergeGeometries([petal(true, 6, 1.12), petal(true, 6, .62)]), c = mergeGeometries([petal(false, 6, 0), petal(false, 6, 0)]); g.setAttribute('shutP', c.attributes.position); g.setAttribute('shutN', c.attributes.normal); return g; };
export const beds = BEDS.map((k, i) => {
  const color = new T.Color(HUE[i]), bloom = { value: 0 }, m = new T.MeshStandardMaterial({ color: 0x9cb07c, roughness: .5, emissive: color, emissiveIntensity: 1 });
  m.onBeforeCompile = s => { s.uniforms.bloom = bloom; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float bloom;attribute vec3 shutP,shutN;varying float vB;void main() {').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mix(shutN,normal,bloom));').replace('#include <begin_vertex>', 'vec3 transformed=mix(shutP,position,bloom);vB=bloom*(.35+.65*smoothstep(.75,.0,length(transformed)));'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vB;void main() {').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=vB*vB*3.2;'); };
  const spots = [[-15, 3.42, .72], [15, 3.46, .8], [0, 3.36, .62], [-6, 3.85, 1.32], [8, 3.85, 1.28]].slice(0, BLOOMS[k]), group = spots.map(([da, r, h]) => { const foot = around(BED_AT[i] + da, r + .1, GY), top = around(BED_AT[i] + da, r, GY + h); const s = mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(foot, foot.clone().lerp(top, .6).add(V(0, .12, 0)), top), 14, .012, 6), M.stem); s.castShadow = false; const f = mesh(flower(), m, top.x, top.y, top.z); f.scale.setScalar(.21); f.lookAt(0, 2.6, .4); f.rotateX(PI / 2 - .35); return { f, h: halo(HUE[i], top.x, top.y, top.z, .95) }; });
  const light = new T.PointLight(HUE[i], 0, 4.2, 1.5); light.position.copy(around(BED_AT[i], 3.0, 1.75)); scene.add(light); return { k, bloom, m, group, light, at: bedAt(i) };
});
// lueurs sur les lianes et dans la terre
{ const n = tips.length + 320, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) (i < tips.length ? tips[i] : around(BED_AT[i % 4] + rnd(23, -23), rnd(4.2, 3.3), GY + rnd(.1))).toArray(a, i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3));
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: U.t, glow: U.glow }, vertexShader: 'uniform float t,glow;varying vec3 c;void main(){float k=fract(sin(dot(position,vec3(12.9,78.2,31.)))*4375.5);vec4 v=modelViewMatrix*vec4(position,1.);c=mix(vec3(.1,.9,.75),vec3(.35,.55,1.),k)*glow*(.55+.45*sin(t*(.6+k)+k*40.));gl_PointSize=(20.+30.*k)/-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec3 c;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(c*(smoothstep(.5,.0,r)*.35+smoothstep(.14,.05,r)*1.4),1.);}' })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m); }
