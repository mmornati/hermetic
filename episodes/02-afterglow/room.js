// La serre : plancher, bacs, verrière géodésique, sas, volets, bulles d'eau.
import * as T from 'three';
import { V, PI, rnd, touch } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh, box, cyl, decal } from '../../engine/build.js';
import { t } from '../../engine/i18n.js';
import { M, U, NOISE, PLANET, PR } from './materials.js';

export const RD = 5, BY = .95; // rayon et base de la verrière
export const around = (deg, r, y = 0) => V(Math.sin(deg * PI / 180) * r, y, -Math.cos(deg * PI / 180) * r); // 0 devant, 90 à droite
const ringOf = (r0, r1, h, y, m, a = 0, b = 2 * PI) => { const s = new T.Shape(); s.absarc(0, 0, r1, a, b); s.absarc(0, 0, r0, b, a, true); const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2, curveSegments: 72 }); g.rotateX(-PI / 2); return mesh(g, m, 0, y, 0); };
{
  const g = new T.CircleGeometry(4.75, 96), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 2.1, p.getY(i) / 2.1); mesh(g, M.deck).rotation.x = -PI / 2;
  ringOf(2.95, 3.04, .03, 0, M.brass); const A = -PI / 2 + .24, B = 1.5 * PI - .24; /* ouvert devant le sas */ ringOf(4.62, 5.12, BY - .06, 0, M.white, A, B); ringOf(4.5, 5.16, .07, BY - .09, M.bench, A, B); ringOf(4.6, 4.68, .04, .3, M.brass, A, B);
  // verrière : arêtes d'un icosaèdre subdivisé, coupées à la base
  const ico = new T.IcosahedronGeometry(RD, 2).attributes.position, seen = new Set(), nodes = new Map(), v = i => V().fromBufferAttribute(ico, i), key = q => [q.x, q.y, q.z].map(n => Math.round(n * 50)).join(), up = V(0, 1, 0);
  for (let i = 0; i < ico.count; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
    let p1 = v(i + a), p2 = v(i + b); const k = [key(p1), key(p2)].sort().join('|'); if (seen.has(k)) continue; seen.add(k); if (p1.y < 0 && p2.y < 0) continue; if (p1.y < 0) [p1, p2] = [p2, p1]; if (p2.y < 0) p2 = p1.clone().lerp(p2, p1.y / (p1.y - p2.y));
    if (Math.max(p1.y, p2.y) < 1.7 && Math.min(p1.z, p2.z) > 3.6 && Math.abs(p1.x + p2.x) < 1.9) continue; // passage du sas
    const o = mesh(new T.CylinderGeometry(.028, .028, p1.distanceTo(p2), 7), M.rib); o.position.copy(p1).add(p2).multiplyScalar(.5); o.position.y += BY; o.quaternion.setFromUnitVectors(up, p2.clone().sub(p1).normalize()); nodes.set(key(p1), p1); if (p2.y > .01) nodes.set(key(p2), p2);
  }
  for (const q of nodes.values()) mesh(new T.SphereGeometry(.055, 12, 9), M.brass, q.x, q.y + BY, q.z);
  { const g = new T.TorusGeometry(RD, .06, 10, 96, 2 * PI - .48); g.rotateZ(A); g.rotateX(-PI / 2); mesh(g, M.rib, 0, BY, 0); }
  const glass = new T.Mesh(new T.SphereGeometry(RD + .02, 48, 24, 0, 2 * PI, 0, PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending, uniforms: { sun: U.sun, day: U.day, open: U.open }, vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 p;uniform vec3 sun;uniform float day,open;${NOISE}void main(){vec3 d=normalize(p-cameraPosition),n=normalize(p-vec3(0.,${BY},0.));float f=pow(1.-abs(dot(d,n)),3.);float s=max(dot(d,sun),0.);float dirt=fbm(p*3.)*fbm(p*9.+4.);gl_FragColor=vec4((vec3(.10,.14,.16)*f+vec3(1.,.8,.5)*(pow(s,12.)*.35+.03)*dirt*day)*open,1.);}` })); glass.position.y = BY; glass.renderOrder = 4; scene.add(glass);
}
// Bacs de plantation, entre les postes. bedAt : centre de chaque bac.
export const BED_AT = [-46, 46, 134, -134], bedAt = i => around(BED_AT[i], 3.75);
BED_AT.forEach((deg, i) => {
  const a = (90 - deg) * PI / 180, w = .42; ringOf(3.22, 4.3, .5, .02, M.white, a - w, a + w); ringOf(3.18, 4.34, .06, .5, M.bench, a - w - .012, a + w + .012); ringOf(3.3, 4.24, .04, .545, M.soil, a - w + .03, a + w - .03);
  const tag = decal(.42, .3, 420, (g, W, H) => { g.fillStyle = '#2f4a3a'; g.font = `700 ${H * .95}px "Saira Condensed",Arial Narrow,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ABCD'[i], W / 2, H * .55); }, 8); tag.position.copy(around(deg, 3.185, .27)); tag.lookAt(0, .27, 0);
});
// Le sas, derrière
export const door = new T.Group(); {
  const z = 4.35; for (const s of [-1, 1]) mesh(box(.3, 2.55, .7, .05), M.white, s * .85, 1.27, z); mesh(box(2, .34, .7, .05), M.white, 0, 2.62, z); mesh(box(1.4, .05, .5), M.steel, 0, .03, z);
  for (const s of [-1, 1]) mesh(box(1.1, 1.75, .12, .03), M.white, s * 1.5, .87, 4.28).rotation.y = -s * .32;
  door.position.set(0, 1.25, z + .05); scene.add(door); for (const s of [-1, 1]) { const g = new T.Group(); g.position.x = s * .36; door.add(g); g.s = s; mesh(box(.7, 2.4, .12, .03), M.green, 0, 0, 0, g); mesh(box(.5, .5, .04), M.white, 0, .55, -.06, g); mesh(box(.06, .7, .05), M.brass, -s * .22, -.2, -.08, g); for (let k = 0; k < 4; k++) mesh(cyl(.02, .03, 8), M.brass, s * .28, -1 + k * .66, -.07, g).rotation.x = PI / 2; }
  const sg = decal(1.3, .24, 420, (g, W, H) => { g.fillStyle = '#2f4a3a'; g.font = `700 ${H * .86}px "Saira Condensed",Arial Narrow,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t('room.hatch'), W / 2, H * .55, W * .95); }, 120); sg.position.set(0, 2.62, 3.985); sg.rotation.y = PI;
}
export const beyond = mesh(new T.PlaneGeometry(1.5, 2.5), new T.MeshBasicMaterial({ color: 0x000000 }), 0, 1.25, 4.72); beyond.rotation.y = PI; beyond.castShadow = false;

// Les volets : neuf secteurs de verrière qui descendent en éventail. fold : 0 ouvert, 1 fermé.
export const shutters = Array.from({ length: 9 }, (_, i) => {
  const row = Math.floor(i / 3), col = i % 3, top = [[0, .19], [.19, .345], [.345, .5]][row], a0 = (col - 1) * 2 * PI / 3 - PI / 3, g = new T.PlaneGeometry(1, 1, 30, 14), n = 14 + 1, m = new T.MeshStandardMaterial({ color: 0xb9b6a8, roughness: .5, metalness: .55, side: T.DoubleSide });
  const o = new T.Mesh(g, m); o.position.y = BY; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); o.fold = -1; o.want = 0;
  o.set = k => { if (Math.abs(k - o.fold) < .001) return; o.fold = k; o.visible = k > .015; const p = g.attributes.position; for (let y = 0; y < n; y++) for (let x = 0; x <= 30; x++) { const th = PI * (top[0] + (top[1] - top[0]) * (y / 14) * k), az = a0 + x / 30 * 2 * PI / 3, r = RD - .09 - (y % 2) * .05; p.setXYZ(y * 31 + x, Math.sin(th) * Math.sin(az) * r, Math.cos(th) * r, -Math.sin(th) * Math.cos(az) * r); } p.needsUpdate = true; g.computeVertexNormals(); };
  o.set(0); return o;
});

// Bulles d'eau en suspension : elles réfractent le ciel et la salle.
export const blobs = Array.from({ length: touch ? 7 : 12 }, (_, i) => {
  const r = [.17, .11, .07, .13, .05, .09, .06, .2, .045, .1, .06, .08][i], o = new T.Mesh(new T.SphereGeometry(r, 40, 28), new T.ShaderMaterial({ uniforms: { t: U.t, sun: U.sun, day: U.day, open: U.open, glow: U.glow, k: { value: i * 1.7 }, c: { value: PLANET }, R: { value: PR } },
    vertexShader: `uniform float t,k;varying vec3 p,n;void main(){vec3 q=position,d=normalize(position);float w=.07*sin(d.x*3.+t*1.7+k)+.05*sin(d.y*4.-t*2.1+k*2.)+.04*sin(d.z*5.+t*2.6);q*=1.+w;vec4 o=modelMatrix*vec4(q,1.);p=o.xyz;n=normalize(mat3(modelMatrix)*(d-w*.9*vec3(cos(d.x*3.+t*1.7+k),cos(d.y*4.-t*2.1),cos(d.z*5.+t*2.6))));gl_Position=projectionMatrix*viewMatrix*o;}`,
    fragmentShader: `varying vec3 p,n;uniform vec3 sun,c;uniform float day,open,glow,R;
    vec3 room(vec3 d){float b=dot(d,normalize(c)),lit=.35+.65*day;vec3 o=mix(vec3(.02,.03,.05),vec3(.95,.62,.40)*lit*.7,smoothstep(.86,.9,b)*open);o=mix(vec3(.17,.20,.08)*(.12+day*open*.9),o,smoothstep(-.12,.22,d.y));o=mix(o,vec3(.25,.15,.08)*(.1+day*open),smoothstep(-.3,-.8,d.y));float s=max(dot(d,sun),0.);return o+vec3(1.,.82,.55)*(pow(s,400.)*14.+pow(s,24.)*.8)*day*open+vec3(.05,.42,.48)*glow*(.08+.3*max(-d.y,0.));}
    void main(){vec3 v=normalize(p-cameraPosition),N=normalize(n);float f=.03+.97*pow(1.-max(dot(-v,N),0.),4.);vec3 o=mix(room(normalize(refract(v,N,.75)+N*-.5)),room(reflect(v,N)),f);gl_FragColor=vec4(o,1.);}` }));
  const a = rnd(2 * PI), q = 1.5 + rnd(1.7); o.home = V(Math.sin(a) * q, 1.9 + rnd(1.6), -Math.abs(Math.cos(a) * q) - .4 + (i % 4 === 3 ? 3 : 0)); if (Math.abs(o.home.x) < .5) o.home.x += .8; o.k = rnd(9); scene.add(o); return o;
});
export function updateBlobs(now, wet) { blobs.forEach((o, i) => { o.scale.setScalar(Math.max(.001, i < 4 ? 1 : wet)); o.position.set(o.home.x + Math.sin(now * .13 + o.k) * .3, o.home.y + Math.sin(now * .21 + o.k * 2) * .2, o.home.z + Math.cos(now * .11 + o.k) * .3); }); }
