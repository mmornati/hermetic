// Le cabinet : murs, fenêtre, lumière du soir, plafond et traces au sol. Les meubles sont dans furniture.js et desk.js.
import * as T from 'three';
import { V, PI, touch, rnd } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh, box, cyl, canvas, tex } from '../../engine/build.js';
import { M, HX, HZ, TOP, WIN, DOOR } from './materials.js';
import { HOME, PIECES, PLACES } from './rules.js';

export const group = (x = 0, y = 0, z = 0, ry = 0, p = scene) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
export const B = (w, h, d, m, x, y, z, p = scene, r = .012) => mesh(box(w, h, d, r), m, x, y, z, p);
const plane = (w, h, m, x, y, z, ry = 0, rx = 0, u = 1, v = 1) => { const g = new T.PlaneGeometry(w, h), a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); const o = mesh(g, m, x, y, z); o.rotation.set(rx, ry, 0); return o; };

plane(2 * HX, 2 * HZ, M.floor, 0, 0, 0, 0, -PI / 2); plane(2 * HX, 2 * HZ, M.ceil, 0, TOP, 0, 0, PI / 2);
plane(2 * HX, TOP, M.wall, 0, TOP / 2, -HZ, 0, 0, 4); plane(2 * HZ, TOP, M.wall, HX, TOP / 2, 0, -PI / 2, 0, 4);
// Deux murs percés : la fenêtre à gauche, la porte derrière
function pierced(half, hole, x, z, ry) {
  const s = new T.Shape([[-half, 0], [half, 0], [half, TOP], [-half, TOP]].map(p => new T.Vector2(...p))); s.holes.push(new T.Path(hole.map(p => new T.Vector2(...p)))); const g = new T.ExtrudeGeometry(s, { depth: .16, bevelEnabled: false }), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) + half) / (2 * half) * 4, u.getY(i) / TOP); const o = mesh(g, M.wall, x, 0, z); o.rotation.y = ry; return o;
}
const rect = (a, b, y0, y1) => [[a, y0], [a, y1], [b, y1], [b, y0]];
pierced(HZ, rect(-WIN.z - WIN.w / 2, -WIN.z + WIN.w / 2, WIN.b, WIN.t), -HX - .16, 0, PI / 2); pierced(HX, rect(-DOOR.x - DOOR.w / 2, -DOOR.x + DOOR.w / 2, .001, DOOR.h), 0, HZ + .16, PI);
for (const [w, x, z, r] of [[2 * HX, 0, -HZ, 0], [2 * HX, 0, HZ, 0], [2 * HZ, HX, 0, 1], [2 * HZ, -HX, 0, 1]]) for (const [h, y, d, m] of [[.16, .08, .05, M.wood], [.09, TOP - .045, .14, M.wood], [.03, TOP - .11, .17, M.brass]]) { if (y < .2 && z === HZ) continue; const o = B(w, h, d, m, x, y, z); if (r) o.rotation.y = PI / 2; }
for (const [a, b] of [[-HX, DOOR.x - DOOR.w / 2 - .06], [DOOR.x + DOOR.w / 2 + .06, HX]]) B(b - a, .16, .05, M.wood, (a + b) / 2, .08, HZ);
for (const x of [-1, 1]) for (const z of [-1, 1]) { mesh(cyl(.05, TOP, 20), M.wood, x * (HX - .02), TOP / 2, z * (HZ - .02)); mesh(cyl(.062, .06, 20), M.brass, x * (HX - .02), .2, z * (HZ - .02)); }
{ // la fenêtre et ce qu'on devine du jardin
  const y = (WIN.t + WIN.b) / 2, H = WIN.t - WIN.b; for (const s of [-1, 1]) B(.2, H + .16, .08, M.wood, -HX - .02, y, WIN.z + s * (WIN.w / 2 + .02)); for (const v of [WIN.b, WIN.t]) B(.22, .08, WIN.w + .2, M.wood, -HX - .02, v, WIN.z); for (const z of [-.25, .25]) B(.04, H, .035, M.wood, -HX - .08, y, WIN.z + z); for (const v of [.33, .67]) B(.04, .035, WIN.w, M.wood, -HX - .08, WIN.b + H * v, WIN.z); B(.3, .04, WIN.w + .3, M.wood, -HX + .1, WIN.b - .05, WIN.z);
}
const garden = canvas(1024, 768, (g, w, h) => {
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#f6c98a'); q.addColorStop(.45, '#ffe6b0'); q.addColorStop(.62, '#e9b86a'); q.addColorStop(1, '#56622e'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.filter = 'blur(7px)';
  for (let i = 0; i < 150; i++) { const x = rnd(w), y = h * (.5 + .42 * Math.random()), r = 24 + rnd(60); g.globalAlpha = .35; g.fillStyle = ['#5d6a2a', '#7d7a34', '#a8903e', '#3d4a24', '#c98a3c'][i % 5]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.globalAlpha = .55; g.fillStyle = '#4a4426'; for (const x of [.14, .34, .71, .9]) { g.beginPath(); g.ellipse(w * x, h * .42, 34, 150, 0, 0, 7); g.fill(); } g.filter = 'none'; g.globalAlpha = 1;
});
export const outside = { window: plane(3.4, 2.6, new T.MeshBasicMaterial({ map: tex(garden), color: new T.Color(1.5, 1.4, 1.25) }), -HX - .9, 1.6, WIN.z, PI / 2), door: plane(2.2, 2.5, new T.MeshBasicMaterial({ map: tex(garden), color: 0x000000 }), DOOR.x, 1.2, HZ + .5, PI) };
for (const o of Object.values(outside)) o.castShadow = o.receiveShadow = false;

// Le soleil bas entre par la fenêtre et traverse toute la pièce
export const sun = new T.SpotLight(0xffc27a, 120, 0, .3, .5, 1.4); sun.position.set(-8.6, 4.7, 1.9); sun.target.position.set(.6, .35, -.35); sun.castShadow = true; sun.shadow.mapSize.setScalar(touch ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 5; sun.shadow.camera.near = 4; sun.shadow.camera.far = 14; scene.add(sun, sun.target); outside.window.layers.set(0);
export const fill = new T.HemisphereLight(0xffe2ba, 0x6a4428, 1.9); scene.add(fill); export const lamp = new T.PointLight(0xffd9a6, 9, 0, 1.5); lamp.position.set(.2, 2.35, .3); scene.add(lamp);
const shaftM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: .1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t,k;void main(){float e=smoothstep(0.,.1,u.y)*smoothstep(1.,.9,u.y);float b=.75+.25*sin(u.y*31.+sin(t*.13)*2.);gl_FragColor=vec4(vec3(1.,.74,.42)*k*e*b*pow(1.-u.x,1.6)*smoothstep(0.,.04,u.x),1.);}' });
{ const dir = sun.target.position.clone().sub(sun.position).normalize(), up = V(0, 1, 0), side = V(0, 0, 0).crossVectors(dir, up).normalize(), n = touch ? 3 : 5; for (let i = 0; i < n; i++) for (const [a, b] of [[-.72, -.27], [-.23, .23], [.27, .72]]) { const z = WIN.z + (a + b) / 2, w = b - a, g = new T.BufferGeometry(), L = 4.6, y = WIN.b + (WIN.t - WIN.b) * (i + .5) / n, p0 = V(-HX, y, z).addScaledVector(side, -w / 2), p1 = V(-HX, y, z).addScaledVector(side, w / 2), p2 = p0.clone().addScaledVector(dir, L), p3 = p1.clone().addScaledVector(dir, L); g.setAttribute('position', new T.Float32BufferAttribute([p0, p1, p2, p3].flatMap(p => p.toArray()), 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 1, 1, 0, 1, 1], 2)); g.setIndex([0, 1, 2, 2, 1, 3]); const o = new T.Mesh(g, shaftM); o.renderOrder = 5; scene.add(o); } }
// La poussière du bois, en suspension
const dust = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: (touch ? 220 : 420) * 3 }, (_, i) => [rnd(2.6, -3.1), rnd(2.5, .1), rnd(1.4, -1.2)][i % 3]), 3)), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: shaftM.uniforms, vertexShader: 'uniform float t;varying float a;void main(){vec3 p=position;float s=fract(sin(dot(p,vec3(12.9,78.2,37.7)))*4375.5);p+=vec3(sin(t*.11+s*30.),sin(t*.07+s*50.)*.6,cos(t*.09+s*40.))*.18;a=.35+.65*s;vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=min(9.,(4.+6.*s)/-v.z);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.8,.5)*a*.32*smoothstep(.5,.05,r),1.);}' })); scene.add(dust);

// Le plafond à caissons
for (let i = 1; i < 6; i++) B(.12, .1, 2 * HZ, M.wood, -HX + i * 2 * HX / 6, TOP - .04, 0); for (let i = 1; i < 5; i++) B(2 * HX, .08, .12, M.wood, 0, TOP - .03, -HZ + i * 2 * HZ / 5);
// Le lustre
{ const y = 2.42, g = group(0, y, .1); mesh(cyl(.014, TOP - y, 10), M.brass, 0, (TOP - y) / 2, 0, g); mesh(new T.SphereGeometry(.08, 28, 20), M.brass, 0, 0, 0, g); mesh(cyl(.09, .04, 28), M.brass, 0, TOP - y - .02, 0, g); for (let i = 0; i < 6; i++) { const a = i * PI / 3, c = new T.CatmullRomCurve3([V(0, 0, 0), V(Math.cos(a) * .18, -.1, Math.sin(a) * .18), V(Math.cos(a) * .36, -.05, Math.sin(a) * .36), V(Math.cos(a) * .38, .06, Math.sin(a) * .38)]); mesh(new T.TubeGeometry(c, 20, .01, 8), M.brass, 0, 0, 0, g); mesh(cyl(.035, .012, 20), M.brass, Math.cos(a) * .38, .065, Math.sin(a) * .38, g); mesh(cyl(.013, .11, 12), M.wax, Math.cos(a) * .38, .125, Math.sin(a) * .38, g); } }

// La cire a foncé le parquet partout, sauf sous les meubles : une trace claire par meuble, à sa bonne place
const marks = { table: g => { g.fillRect(-.42, -.42, .84, .84); }, stand: g => { g.beginPath(); g.arc(0, 0, .25, 0, 7); g.fill(); }, chair: g => { for (const x of [-.2, .2]) for (const z of [-.2, .19]) { g.beginPath(); g.arc(x, z, .05, 0, 7); g.fill(); } g.globalAlpha = .45; g.fillRect(-.23, -.22, .46, .44); }, screen: g => { g.beginPath(); for (let i = 0; i < 4; i++) g.lineTo(-.57 + i * .38, i % 2 ? .1 : -.1); g.lineWidth = .075; g.stroke(); } };
PIECES.forEach((k, i) => { const n = 512, S = 1.4, c = canvas(n, n, g => { g.scale(n / S, n / S); g.translate(S / 2, S / 2); g.fillStyle = g.strokeStyle = '#ffe0ae'; g.filter = 'blur(3px)'; marks[k](g); }), [x, z, r] = PLACES[k][HOME[i]], o = new T.Mesh(new T.PlaneGeometry(S, S), new T.MeshStandardMaterial({ map: tex(c), transparent: true, opacity: .3, roughness: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); o.rotation.set(-PI / 2, 0, r); o.position.set(x, .003, z); o.receiveShadow = true; scene.add(o); });

export function updateRoom(now) { shaftM.uniforms.t.value = now; }
