// La tour : murs, poutres, cadran, cloche, balancier, rouages et le Jacquemart. Tout tourne d'après U.T.
import * as T from 'three';
import { V, PI, rnd } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh, box, cyl, tex, canvas } from '../../engine/build.js';
import { M, U, FACE, HALF, TOP, HOLE, NOISE } from './materials.js';
import { MIDNIGHT, BREAK } from './rules.js';

export const group = (x = 0, y = 0, z = 0, ry = 0, p = scene) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
const lathe = (pts, n = 40) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), n);
// Une roue dentée : couronne, rayons, moyeu.
export function gear(r, teeth, thick = .06, spokes = 5, m = M.brass) {
  const s = new T.Shape(), h = Math.min(.075, r * .13), n = teeth * 4; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, k = i % 4 < 2 ? r : r - h; s.lineTo(Math.sin(a) * k, Math.cos(a) * k); }
  const inner = r - h * 2.3, hub = r * .22; for (let i = 0; i < spokes; i++) { const p = new T.Path(), g = .1 + .05 / r, a = i / spokes * 2 * PI + g, b = (i + 1) / spokes * 2 * PI - g, g2 = g * 1.6; for (let k = 0; k <= 8; k++) { const q = a + (b - a) * k / 8; p.lineTo(Math.sin(q) * inner, Math.cos(q) * inner); } for (let k = 8; k >= 0; k--) { const q = a + g2 + (b - a - 2 * g2) * k / 8; p.lineTo(Math.sin(q) * hub, Math.cos(q) * hub); } s.holes.push(p); }
  const geo = new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 1, curveSegments: 4 }); geo.translate(0, 0, -thick / 2); const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 1.3, u.getY(i) * 1.3);
  const g = new T.Group(); mesh(geo, m, 0, 0, 0, g); mesh(cyl(r * .1, thick * 2.1, 20), M.iron, 0, 0, 0, g).rotation.x = PI / 2; return g;
}
export const wheels = []; // [groupe, battements par tour, phase]
const spin = (g, turn, phase = 0) => { wheels.push([g, turn, phase]); return g; };

{ // murs de pierre, plancher, poutres
  const pan = (w, h, m, x, y, z, ry = 0, rx = 0, k = 1) => { const g = new T.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w * k + x, u.getY(i) * h * k); const o = mesh(g, m, x, y, z); o.rotation.set(rx, ry, 0); return o; };
  pan(7, TOP + .6, M.stone, -HALF, TOP / 2, 0, PI / 2); pan(7, TOP + .6, M.stone, HALF, TOP / 2, 0, -PI / 2); pan(7, TOP + .6, M.stone, 0, TOP / 2, HALF, PI); pan(7, 7, M.floor, 0, 0, 0, 0, -PI / 2, .55);
  const s = new T.Shape(); s.moveTo(-HALF, -.3); s.lineTo(HALF, -.3); s.lineTo(HALF, TOP + .3); s.lineTo(-HALF, TOP + .3); const h = new T.Path(); h.absarc(0, FACE.y, FACE.r + .06, 0, 2 * PI, true); s.holes.push(h); const g = new T.ExtrudeGeometry(s, { depth: .45, bevelEnabled: false, curveSegments: 60 }); g.translate(0, 0, -.45); mesh(g, M.stone, 0, 0, FACE.z);
  for (const x of [-HALF + .14, HALF - .14]) for (const z of [-HALF + .28, HALF - .14]) mesh(box(.28, TOP, .28), M.beam, x, TOP / 2, z); for (const z of [-1.7, .3, 2.3]) mesh(box(7, .26, .24), M.beam, 0, TOP - 1.05, z); for (const x of [-1.35, 1.35]) mesh(box(.22, .22, 7), M.beam, x, TOP - 1.3, 0); for (const s of [-1, 1]) for (const z of [-1.7, 2.3]) { const o = mesh(box(.17, 1.5, .17), M.beam, s * 2.85, TOP - 1.65, z); o.rotation.z = s * .72; }
  for (let i = 0; i < 16; i++) mesh(box(.44, .06, 7), M.wood, -3.3 + i * .44, TOP + .02, 0);
}
{ // le cadran, vu de l'intérieur : tout y est à l'envers
  const F = group(0, FACE.y, FACE.z); mesh(new T.TorusGeometry(FACE.r + .03, .1, 14, 90), M.iron, 0, 0, .03, F); for (const [r, w] of [[1.95, .022], [1.4, .022], [.42, .03]]) mesh(new T.TorusGeometry(r, w, 8, 72), M.iron, 0, 0, 0, F); for (let i = 0; i < 12; i++) { const a = i * PI / 6 + PI / 12, o = mesh(box(.035, 1.62, .03, .008), M.iron, Math.sin(a) * 1.23, Math.cos(a) * 1.23, 0, F); o.rotation.z = -a; }
  for (let i = 0; i < 60; i++) { const a = i * PI / 30, o = mesh(box(i % 5 ? .022 : .05, .1, .025, .005), M.iron, Math.sin(a) * 2.03, Math.cos(a) * 2.03, 0, F); o.rotation.z = -a; }
  ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = -i * PI / 6, m = new T.MeshStandardMaterial({ color: 0x0a0b0e, roughness: .6, side: T.DoubleSide, transparent: true, alphaTest: .4, alphaMap: tex(canvas(200, 160, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 200, 160); g.fillStyle = '#fff'; g.font = `700 ${n.length > 3 ? 100 : 128}px "Saira Condensed",serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 100, 88); }), 1, 1, false) }), o = mesh(new T.PlaneGeometry(.56, .45), m, Math.sin(a) * 1.67, Math.cos(a) * 1.67, .005, F); o.rotation.set(0, PI, a); });
  const glass = new T.Mesh(new T.CircleGeometry(FACE.r, 80), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { T: U.T, flash: U.flash, dawn: U.dawn, hole: { value: HOLE.clone().sub(V(0, FACE.y, 0)) } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform float T,flash,dawn;uniform vec3 hole;${NOISE}void main(){vec2 d=p-hole.xy;float a=atan(d.y,d.x),r=length(d),edge=.62+.17*n2(vec2(a*3.,2.))+.10*abs(fract(a*2.6)-.5);if(r<edge&&T>${BREAK.toFixed(1)})discard;float frost=fbm(p*2.6)*.5+fbm(p*9.)*.3,rim=smoothstep(1.2,2.15,length(p));float cr=(T>${BREAK.toFixed(1)})?smoothstep(.02,.0,abs(fract(a*2.6+n2(vec2(r*4.,a))*.25)-.5)*r*.32)*smoothstep(1.35,.7,r)*step(edge,r)+smoothstep(.03,.0,r-edge):0.;vec3 c=mix(vec3(.10,.13,.18),vec3(.55,.66,.95),flash*.22);c=mix(c,vec3(1.,.72,.45),dawn*.7);gl_FragColor=vec4(c*(.4+frost*.8)+vec3(.6,.75,1.)*cr*(.25+flash),.05+frost*.11+rim*.26+cr*.5);}` })); glass.renderOrder = 3; F.add(glass);
}
// Les aiguilles, dehors : une demi-minute avant minuit, à l'envers elles aussi
export const hands = [[1.0, .1, .5], [1.6, .07, .8], [1.85, .02, 1]].map(([l, w], i) => { const g = group(0, FACE.y, FACE.z - .09 - i * .02); mesh(box(w, l, .03, .01), M.black, 0, l / 2 - .15, 0, g).castShadow = false; if (i < 2) { const o = mesh(new T.CircleGeometry(w * 1.7, 4), M.black, 0, l * .7, .02, g); o.scale.y = 1.8; } return g; }); mesh(cyl(.1, .12, 24), M.iron, 0, FACE.y, FACE.z).rotation.x = PI / 2;

// La cloche, son marteau, et le grand balancier
export const bell = group(0, 5.0, .3); mesh(lathe([[.78, 0], [.8, .05], [.7, .14], [.58, .36], [.5, .62], [.42, .8], [.22, .92], [0, .94], [0, .88], [.2, .86], [.38, .76], [.46, .6], [.54, .34], [.66, .12], [.72, 0], [.78, 0]], 64), M.bronze, 0, -.55, 0, bell); for (const y of [-.36, .06, .13]) mesh(new T.TorusGeometry(y < 0 ? .665 : .515 - (y - .06) * .5, .013, 8, 60), M.bronze, 0, y, 0, bell).rotation.x = PI / 2; mesh(box(.3, .32, .16), M.iron, 0, .5, 0, bell); export const clapper = group(0, .2, 0, 0, bell); mesh(cyl(.018, .7), M.iron, 0, -.35, 0, clapper); mesh(new T.SphereGeometry(.085, 20, 16), M.iron, 0, -.72, 0, clapper);
export const pendulum = group(1.55, 5.15, -2.35); mesh(cyl(.022, 4), M.brass, 0, -2, 0, pendulum); { const b = mesh(lathe([[0, -.07], [.2, -.055], [.3, -.015], [.31, 0], [.3, .015], [.2, .055], [0, .07]], 56), M.brass, 0, -3.95, 0, pendulum); b.rotation.x = PI / 2; mesh(new T.TorusGeometry(.2, .012, 8, 48), M.copper, 0, -3.95, .06, pendulum); mesh(box(.09, .16, .05), M.iron, 0, -3.55, 0, pendulum); } mesh(box(.5, .24, .3), M.iron, 1.55, 5.2, -2.35);

// Les rouages du décor
const place = (r, n, th, sp, m, x, y, z, turn, ry = 0, phase = 0) => { const a = group(x, y, z, ry), g = gear(r, n, th, sp, m); a.add(g); spin(g, turn, phase); return a; };
place(1.25, 56, .1, 6, M.iron, -HALF + .55, 4.1, -1.3, 60, PI / 2); place(.5, 22, .1, 5, M.brass, -HALF + .55, 4.05, .5, -23.6, PI / 2, .3); place(.82, 36, .08, 6, M.copper, -HALF + .4, 4.35, 1.75, 38.6, PI / 2, .1); place(.95, 42, .09, 6, M.brass, HALF - .5, 4.35, -1.1, -40, PI / 2); place(.45, 20, .08, 5, M.iron, HALF - .5, 4.2, .28, 19, PI / 2, .2); place(1.5, 66, .1, 7, M.brass, 1.7, TOP - .42, -1.9, 48, 0); place(.7, 30, .08, 5, M.copper, -.45, TOP - .75, -2.35, -21.8, 0, .4); mesh(cyl(.05, 6.8), M.iron, 0, 4.1, -1.3).rotation.z = PI / 2; mesh(cyl(.04, 6.8), M.iron, 0, 4.36, 1.75).rotation.z = PI / 2;
// contrepoids et chaînes
export const weights = [[2.15, 3.05, 2, .03], [2.5, 3.1, 2.5, -.025], [2.85, 3.05, 2.2, .028]].map(([x, z, y, v]) => { const g = group(x, y, z); mesh(cyl(.13, .5, 28), M.iron, 0, -.25, 0, g); mesh(cyl(.135, .05, 28), M.brass, 0, -.02, 0, g); mesh(cyl(.135, .05, 28), M.brass, 0, -.46, 0, g); mesh(cyl(.009, 5, 6), M.iron, 0, 2.5, 0, g); g.y0 = y; g.v = v; return g; });

// Le Jacquemart : l'automate qui frappe les heures. C'est lui qui parle, et lui seul bouge hors du temps.
export const jack = group(-2.6, 0, 2.7, PI * .72); {
  const g = jack; mesh(cyl(.42, .22, 8), M.stone, 0, .11, 0, g); mesh(lathe([[.24, .22], [.3, .3], [.2, .75], [.17, 1.0], [.24, 1.28], [.23, 1.42], [.1, 1.5], [0, 1.5]], 40), M.bronze, 0, 0, 0, g); for (let i = 0; i < 5; i++) mesh(new T.SphereGeometry(.02, 12, 10), M.brass, 0, .95 + i * .095, .185 + i * .012, g); mesh(new T.TorusGeometry(.18, .024, 8, 36), M.copper, 0, 1, 0, g).rotation.x = PI / 2;
  const h = jack.head = group(0, 1.62, 0, 0, g); mesh(new T.SphereGeometry(.13, 32, 24), M.bronze, 0, 0, 0, h).scale.set(.9, 1.12, .95); mesh(lathe([[.26, -.01], [.25, .015], [.13, .04], [.12, .17], [.09, .2], [0, .2]], 40), M.iron, 0, .09, 0, h); mesh(new T.ConeGeometry(.022, .06, 10), M.bronze, 0, -.01, .135, h).rotation.x = PI / 2; mesh(box(.17, .035, .03, .01), M.copper, 0, -.062, .115, h); mesh(box(.11, .012, .02, .003), M.black, 0, -.09, .112, h);
  jack.eyes = new T.MeshBasicMaterial({ color: 0x000000 }); for (const s of [-1, 1]) { mesh(new T.SphereGeometry(.026, 16, 12), M.black, s * .046, .02, .106, h); mesh(new T.SphereGeometry(.0175, 14, 10), jack.eyes, s * .046, .02, .121, h); }
  jack.arm = group(-.24, 1.36, 0, 0, g); mesh(new T.SphereGeometry(.075, 20, 14), M.copper, 0, 0, 0, jack.arm); mesh(cyl(.045, .4, 16), M.bronze, 0, -.2, 0, jack.arm); const f = group(0, -.4, 0, 0, jack.arm); f.rotation.x = -1.25; mesh(new T.SphereGeometry(.052, 16, 12), M.copper, 0, 0, 0, f); mesh(cyl(.038, .36, 16), M.bronze, 0, -.18, 0, f); mesh(cyl(.02, .95, 12), M.beam, 0, -.37, .18, f).rotation.x = PI / 2; mesh(cyl(.085, .26, 20), M.iron, 0, -.37, .62, f); const l = group(.24, 1.36, 0, 0, g); mesh(new T.SphereGeometry(.075, 20, 14), M.copper, 0, 0, 0, l); mesh(cyl(.045, .66, 16), M.bronze, 0, -.33, 0, l); l.rotation.z = .12;
}
// La lanterne, figée en plein balancement
export const lantern = group(-.35, TOP - 1.2, 1.55); mesh(cyl(.008, 1.5, 6), M.iron, 0, -.75, 0, lantern); { const g = group(0, -1.68, 0, 0, lantern); mesh(cyl(.13, .03, 8), M.iron, 0, -.17, 0, g); mesh(new T.ConeGeometry(.17, .13, 8), M.iron, 0, .2, 0, g); for (let i = 0; i < 4; i++) mesh(cyl(.008, .32, 6), M.iron, Math.cos(i * PI / 2) * .1, 0, Math.sin(i * PI / 2) * .1, g); const f = mesh(new T.SphereGeometry(.04, 14, 12), new T.MeshBasicMaterial({ color: new T.Color(5, 2.8, 1) }), 0, -.05, 0, g); f.scale.y = 1.7; f.castShadow = false; lantern.lamp = new T.PointLight(0xffa552, 15, 9, 1.55); lantern.lamp.position.y = -.05; g.add(lantern.lamp); }
// La porte, au fond
export const door = group(.55, 0, HALF - .06, PI); { for (const s of [-1, 1]) mesh(box(.18, 2.3, .22), M.stone, s * .68, 1.15, .02, door); mesh(box(1.54, .24, .24), M.stone, 0, 2.36, .02, door); const l = door.leaf = group(-.57, 0, .04, 0, door); for (let i = 0; i < 5; i++) mesh(box(.215, 2.2, .07, .012), M.beam, .125 + i * .222, 1.1, 0, l); for (const y of [.4, 1.8]) mesh(box(1.05, .1, .03), M.iron, .56, y, .045, l); mesh(new T.TorusGeometry(.07, .013, 8, 28), M.brass, 1, 1.05, .08, l); const out = door.out = new T.Mesh(new T.PlaneGeometry(1.18, 2.24), new T.MeshBasicMaterial({ color: 0x000000 })); out.position.set(0, 1.12, -.02); door.add(out); }
// Papiers de l'établi, soufflés et arrêtés en l'air
const sheets = Array.from({ length: 13 }, (_, i) => { const o = mesh(new T.PlaneGeometry(.17, .24, 4, 6), M.paper); const p = o.geometry.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getY(k) * 14 + i) * .018); o.geometry.computeVertexNormals(); o.k = [rnd(6), rnd(1.4, .6), rnd(1, -1), rnd(6)]; return o; });

export function updateTower(t, now, talk) {
  for (const [g, turn, ph] of wheels) g.rotation.z = -(t / turn + ph) * 2 * PI;
  const s = (t - MIDNIGHT) / 2, [hour, minute, second] = hands; second.rotation.z = s / 60 * 2 * PI; minute.rotation.z = s / 3600 * 2 * PI; hour.rotation.z = s / 43200 * 2 * PI;
  pendulum.rotation.z = Math.cos(t * PI) * .2; lantern.rotation.z = Math.sin(t * .62 + .4) * .12; lantern.rotation.x = Math.cos(t * .5) * .07; for (const w of weights) w.position.y = w.y0 - t * w.v;
  sheets.forEach((o, i) => { const [a, b, c, e] = o.k, u = Math.max(0, t - 23.2) * .5, w = Math.min(1, u * 1.6), h = .82 + w * (1.1 * b + Math.sin(u * 2 + a) * .35), th = a + u * 1.9 * b, r = .25 + w * (.7 + .5 * Math.abs(c)); o.position.set(1.95 + Math.cos(th) * r * w + (i % 4) * .05 * (1 - w), w ? h : .815 + i * .003, 2.1 + Math.sin(th) * r * w); o.rotation.set(-PI / 2 + w * Math.sin(u * 3 + e) * 1.2, w * u * c * 2, e * (.2 + w)); });
  jack.eyes.color.setRGB(2.4 * talk, 1.3 * talk, .45 * talk); jack.head.rotation.z = Math.sin(now * .9) * .03;
}
