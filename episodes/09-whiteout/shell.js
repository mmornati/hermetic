// La base vue de l'intérieur : trois huttes de tôle, les couloirs creusés dans la neige, le dôme de la radio.
import * as T from 'three';
import { V, PI, touch, damp, rnd } from '../../engine/core.js';
import { scene, cam } from '../../engine/render.js';
import { mesh, box, cyl, act as touchable, halo } from '../../engine/build.js';
import { M, HUTS, DOME, DOORW, DOORH, EXITX, clear, COLD } from './materials.js';

export const inside = new T.Group(), dome = new T.Group(); scene.add(inside, dome);
export const group = (x = 0, y = 0, z = 0, ry = 0, p = inside) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
export const B = (w, h, d, m, x, y, z, p = inside, r = .012) => mesh(box(w, h, d, r), m, x, y, z, p);
const block = o => touchable(o, 'solid'), Y0 = .12;

// Une hutte : un demi-cylindre, deux murs de bout, ses nervures
for (const [k, [a, b, r]] of Object.entries(HUTS)) {
  const L = b - a, x = (a + b) / 2, g = new T.CylinderGeometry(r, r, L, 48, 1, true, 0, PI), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * L / 3, u.getX(i) * 2); const o = mesh(g, M['hut' + k], x, Y0, 0, inside); o.rotation.set(0, 0, PI / 2); o.castShadow = false; block(o);
  for (let i = 0; i <= Math.round(L / 1.25); i++) { const n = mesh(new T.TorusGeometry(r - .02, .035, 8, 48, PI), M.iron, a + .02 + i * (L - .04) / Math.round(L / 1.25), Y0, 0, inside); n.rotation.y = PI / 2; }
  const f = mesh(new T.PlaneGeometry(L, 2 * r), M.lino, x, 0, 0, inside); f.rotation.x = -PI / 2; f.castShadow = false; for (const s of [-1, 1]) B(L, .2, .06, M.iron, x, .1, s * (r - .02));
  for (const [q, open] of [[a, 1], [b, 1]]) { const s = new T.Shape(); s.moveTo(-r, 0); s.lineTo(-r, Y0); s.absarc(0, Y0, r, PI, 0, true); s.lineTo(r, 0); s.lineTo(-r, 0); if (open) { const h = new T.Path([[-DOORW / 2, .001], [-DOORW / 2, DOORH], [DOORW / 2, DOORH], [DOORW / 2, .001]].map(p => new T.Vector2(...p))); s.holes.push(h); } const e = mesh(new T.ExtrudeGeometry(s, { depth: .08, bevelEnabled: false, curveSegments: 40 }), M['end' + k], q, 0, 0, inside); e.rotation.y = PI / 2; e.position.x = q - (q === a ? 0 : .08); const uv = e.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .7, uv.getY(i) * .7); block(e);
    for (const z of [-1, 1]) B(.14, DOORH + .06, .07, M.iron, q, DOORH / 2, z * (DOORW / 2 + .03)); B(.14, .07, DOORW + .12, M.iron, q, DOORH + .03, 0); }
}
// Un couloir creusé dans la neige, de a à b, qui monte de y0 à y1
function tunnel(a, b, y0, y1) {
  const n = 14, m = 18, pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m, t = v * PI, x = a + u * (b - a), y = y0 + u * (y1 - y0), q = .72 + (i % n ? .05 * Math.sin(i * 2.1 + j * .8) * Math.sin(j * 1.3 + i) : 0), s = Math.sin(t), c = Math.cos(t); pos.push(x, y + (v < .5 ? Math.min(1, v * 4) : Math.min(1, (1 - v) * 4)) * 1.35 * (s > .7 ? 1 : 1) + s * .72 * (s > .3 ? 1 : s / .3) - (j % m ? 0 : .02), c * q * (s < .5 ? 1.02 : 1)); uv.push(u * (b - a) / 2, v * 2); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = i * (m + 1) + j, k = p + m + 1; idx.push(p, k, p + 1, k, k + 1, p + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const w = M.wall; const o = mesh(g, w, 0, 0, 0, inside); o.castShadow = false; block(o);
  const L = Math.hypot(b - a, y1 - y0), f = mesh(new T.PlaneGeometry(L, 1.5), M.drift, (a + b) / 2, (y0 + y1) / 2, 0, inside); f.rotation.set(-PI / 2, Math.atan2(y0 - y1, b - a), 0); f.castShadow = false;
}
M.wall.side = T.DoubleSide; tunnel(HUTS.G[1] - .04, HUTS.C[0] + .04, 0, 0); tunnel(HUTS.C[1] - .04, HUTS.L[0] + .04, 0, 0); tunnel(HUTS.L[1] - .04, DOME.x - DOME.r + .1, 0, DOME.y); tunnel(EXITX - 1.9, EXITX - .1, 1.1, 0);
{ const o = mesh(new T.CircleGeometry(1.4, 24), M.wall, EXITX - 1.85, 2, 0, inside); o.rotation.y = PI / 2; block(o); } // au bout, la trappe vers la surface
for (let i = 0; i < 6; i++) B(.05, .04, .5, M.iron, EXITX - 1.7, 1.1 + i * .3, 0); for (const z of [-.25, .25]) B(.05, 2, .04, M.iron, EXITX - 1.7, 2, z);

// Le dôme : un plancher de bois, un mur rond, et du verre au-dessus de la neige
const at = group(DOME.x, DOME.y, 0, 0, dome), R = DOME.r; { const f = mesh(new T.CircleGeometry(R, 56), M.wood, 0, 0, 0, at); f.rotation.x = -PI / 2; const w = mesh(new T.CylinderGeometry(R, R, 1.95, 56, 1, true, -PI / 2 + .32, 2 * PI - .64), new T.MeshStandardMaterial({ map: M.endL.map, color: 0xb0987a, roughness: .7, side: T.BackSide }), 0, .975, 0, at); w.castShadow = false; block(w); for (const y of [.06, 1.93]) { const o = mesh(new T.TorusGeometry(R - .01, .05, 10, 72), M.dark, 0, y, 0, at); o.rotation.x = PI / 2; } B(.12, .06, 1.2, M.dark, -R + .06, 1.93, 0, at); }
for (let i = 0; i < 8; i++) { const c = new T.CatmullRomCurve3(Array.from({ length: 9 }, (_, k) => { const a = k / 8 * PI / 2; return V(Math.cos(a) * R, Math.sin(a) * R * .8, 0); })), o = mesh(new T.TubeGeometry(c, 24, .022, 8), M.iron, 0, 1.95, 0, at); o.rotation.y = i * PI / 4; } mesh(cyl(.12, .05, 24), M.iron, 0, 1.95 + R * .8, 0, at);
{ const g = mesh(new T.SphereGeometry(R, 40, 20, 0, 2 * PI, 0, PI / 2), clear, 0, 1.95, 0, at); g.scale.y = .8; g.castShadow = false; g.renderOrder = 4; }
// la neige qui recouvre le verre, et qui glisse à la fin
export const cap = new T.Mesh(new T.SphereGeometry(R + .03, 48, 24, 0, 2 * PI, 0, PI / 2), new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, uniforms: { k: { value: 0 }, lit: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform float k,lit;float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float a=atan(p.z,p.x),e=p.y/1.83;float q=n(vec2(a*2.5,e*4.))*.55+n(vec2(a*9.,e*13.))*.3+n(p.xz*18.)*.15;float edge=mix(-.35,1.6,k)+(q-.5)*.5;float m=smoothstep(edge-.05,edge+.05,1.-e+.12);if(m<.02)discard;vec3 c=gl_FrontFacing?vec3(.62,.75,.9)*(.35+.4*q):vec3(.018,.04,.085)*(.5+1.1*q)+vec3(.5,.3,.14)*lit*.07*(.4+q);gl_FragColor=vec4(c,m*.97);}' })); cap.position.set(DOME.x, DOME.y + 1.95, 0); cap.scale.y = .8; cap.renderOrder = 5; scene.add(cap);

// Les lampes de la base, qui reviennent une par une
const bulb = new T.SphereGeometry(.075, 20, 14); export const lamps = [['G', -6.9, 1.95, 0xffd09a, 10], ['C', 0, 2.3, 0xffd3a4, 12], ['L', 8.75, 1.95, 0xffe6c4, 9], ['R', DOME.x + .2, DOME.y + 1.75, 0xffb070, 5]].map(([k, x, y, c, p], i) => {
  const l = new T.PointLight(c, 0, 9, 1.35), m = new T.MeshStandardMaterial({ color: 0xfff0d8, emissive: c, emissiveIntensity: 0 }), z = k === 'R' ? -1.35 : 0; l.position.set(x, y - .12, z); scene.add(l); if (k === 'C' && !touch) { l.castShadow = true; l.shadow.mapSize.setScalar(1024); l.shadow.bias = -.002; l.shadow.normalBias = .03; l.shadow.radius = 4; } const p2 = k === 'R' ? dome : inside; const b = mesh(bulb, m, x, y, z, p2); b.castShadow = false; const s = mesh(cyl(.05, .1, 24, .17), M.green, x, y + .1, z, p2); s.castShadow = false; if (k !== 'R') B(.012, .35, .012, M.black, x, y + .32, z); const h = halo(c, x, y, z, .7); return { k, l, m, p, h, on: 0, at: i };
});
// le blocage de l'éboulis : la neige qui bouche la porte du labo
export const drift = group(HUTS.C[1] - .1, 0, 0); { const o = mesh(new T.SphereGeometry(1, 40, 28, 0, 2 * PI, 0, PI / 2), M.drift, .15, -.02, 0, drift), a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const k = 1 + .13 * Math.sin(a.getX(i) * 7 + a.getZ(i) * 5) + .07 * Math.sin(a.getY(i) * 13 + a.getX(i) * 9); a.setXYZ(i, a.getX(i) * k * .95, a.getY(i) * k * 2.0, a.getZ(i) * k * .86); } o.geometry.computeVertexNormals(); for (let i = 0; i < 14; i++) { const q = mesh(new T.IcosahedronGeometry(.05 + rnd(.13), 1), M.drift, -.55 - rnd(.6), .04, rnd(.9, -.9), drift); q.rotation.set(rnd(3), rnd(3), 0); } }
export function stepShell(d, s, since) { for (const o of lamps) { const want = s.power && since > .3 + [.2, 1.1, 2.1, 3][['G', 'C', 'L', 'R'].indexOf(o.k)] ? 1 : 0, fl = want && o.on < .9 ? (Math.sin(since * 47) > -.2 ? 1 : .15) : 1; o.on = damp(o.on, want, 5, d); o.l.intensity = o.p * o.on * fl; o.m.emissiveIntensity = o.on * fl * 3.2; o.h.material.opacity = o.on * fl * .3 * T.MathUtils.smoothstep(cam.position.distanceTo(o.h.position), 1.2, 3.2); } COLD.frost.value = damp(COLD.frost.value, s.power ? .12 : 1, .55, d); cap.material.uniforms.lit.value = lamps[3].on; }
