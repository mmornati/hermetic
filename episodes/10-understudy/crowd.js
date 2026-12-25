// Le public du dernier soir : des silhouettes de lumière dans tous les fauteuils, et des roses.
import * as T from 'three';
import { PI, time, rnd, clamp } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh } from '../../engine/build.js';
import { slope, ROWZ } from './materials.js';

const seats = []; for (let r = 0; r < 8; r++) { const n = r < 5 ? 8 : 10; for (let c = 0; c < n; c++) seats.push([(c - (n - 1) / 2) * .56, slope(ROWZ(r)), ROWZ(r), rnd(9)]); }
const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying float f;varying float h;varying float i;void main(){vec4 q=instanceMatrix*vec4(position,1.);i=fract(instanceMatrix[3].x*3.7+instanceMatrix[3].z*1.3);h=position.y;vec4 p=modelViewMatrix*q;f=1.-abs(dot(normalize(normalMatrix*mat3(instanceMatrix)*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float f;varying float h;varying float i;uniform float a,t;void main(){vec3 c=mix(vec3(1.,.62,.22),vec3(1.,.82,.6),i);float k=(pow(f,2.)*.85+.05)*(h<1.25&&h>.4?.7:1.);gl_FragColor=vec4(c*.95,min(1.,k*1.25)*smoothstep(.5,.95,h+step(h,.4))*smoothstep(i*.6,i*.6+.4,a)*(.9+.1*sin(t*3.+i*30.)));}' });
const head = new T.SphereGeometry(.115, 18, 14).scale(.88, 1.12, .95).translate(0, 1.32, 0), body = new T.LatheGeometry([[.01, .5], [.2, .52], [.21, .8], [.23, 1.0], [.17, 1.12], [.06, 1.17], [.055, 1.22]].map(p => new T.Vector2(...p)), 18).scale(1, 1, .62), hands = new T.SphereGeometry(.034, 10, 8);
const mk = g => { const o = new T.InstancedMesh(g, mat, seats.length); o.frustumCulled = false; o.visible = false; scene.add(o); return o; }, A = mk(head), B = mk(body), L = mk(hands), Rr = mk(hands), m = new T.Matrix4();
const petal = new T.MeshStandardMaterial({ color: 0xd01028, emissive: 0xa00818, emissiveIntensity: .8, roughness: .7 }), stem = new T.MeshStandardMaterial({ color: 0x2f7a3a, emissive: 0x123a18, roughness: .8 }), roses = []; for (let i = 0; i < 26; i++) { const g = new T.Group(); mesh(new T.SphereGeometry(.06, 12, 8), petal, 0, 0, 0, g); mesh(new T.CylinderGeometry(.009, .009, .34, 6), stem, 0, -.16, 0, g); g.visible = false; scene.add(g); roses.push({ g, x: rnd(3, -3), z: rnd(-3, -.5), at: rnd(5), h: rnd(2.6, 1.6), s: seats[Math.floor(rnd(40))], r: rnd(6) }); }
export const flowers = roses.map(r => r.g);
// k : de 0 à 1, l'arrivée du public. since : le temps écoulé depuis la première rose.
export function stepCrowd(k, since) {
  const v = k > 0; for (const o of [A, B, L, Rr]) o.visible = v; for (const r of roses) { const u = clamp((since - r.at) / 1.5, 0, 1); r.g.visible = since > r.at; if (!r.g.visible) continue; r.g.position.set(T.MathUtils.lerp(r.s[0], r.x, u), T.MathUtils.lerp(r.s[1] + 1.1, .06, u) + Math.sin(u * PI) * r.h, T.MathUtils.lerp(r.s[2], r.z, u)); r.g.rotation.set(u < 1 ? r.r + since * 5 : PI / 2, 0, r.r); }
  if (!v) return; mat.uniforms.a.value = k * 1.3; mat.uniforms.t.value = time.now; seats.forEach(([x, y, z, q], i) => { const up = .03 * Math.sin(time.now * 2 + q), clap = .03 + .09 * Math.abs(Math.sin(time.now * 9 + q * 3)); m.makeTranslation(x, y + up, z); A.setMatrixAt(i, m); B.setMatrixAt(i, m); m.makeTranslation(x - clap, y + 1.02 + up, z - .25); L.setMatrixAt(i, m); m.makeTranslation(x + clap, y + 1.02 + up, z - .25); Rr.setMatrixAt(i, m); }); for (const o of [A, B, L, Rr]) o.instanceMatrix.needsUpdate = true;
}
