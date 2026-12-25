// Dehors : l'enseigne au néon, la pluie et le parking mouillé. L'enseigne alterne le rose et le bleu, et c'est elle qui éclaire la chambre.
import * as T from 'three';
import { PI, rnd, damp, touch } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { box, cyl, canvas, tex } from '../../engine/build.js';
import { HX, WIN } from './materials.js';

export const NEON = { blue: 0, pink: 1, open: 0, vacant: 0 }, PERIOD = 4; // secondes par couleur
const PINK = new T.Color(1, .16, .3), BLUE = new T.Color(.06, .5, 1), mix = new T.Color();
const add = o => { scene.add(o); return o; }, X = -8.4;

add(new T.Mesh(new T.PlaneGeometry(70, 30), new T.ShaderMaterial({ depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){vec3 c=mix(vec3(.030,.022,.045),vec3(.004,.006,.016),smoothstep(.3,.8,u.y));gl_FragColor=vec4(c,1.);}' }))).position.set(-32, 6, 0); scene.children.at(-1).rotation.y = PI / 2;
// Le sol mouillé reçoit une copie retournée et floue de l'enseigne
const ground = add(new T.Mesh(new T.PlaneGeometry(40, 60), new T.MeshBasicMaterial({ color: 0x030408 }))); ground.rotation.x = -PI / 2; ground.position.set(-23, -.12, 0);
const tube = (words, size, blur) => canvas(1024, 512, (g, w, h) => {
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `700 ${size}px "Saira Condensed","Arial Narrow",sans-serif`; if (blur) g.filter = `blur(${blur}px)`;
  words.forEach((s, i) => { const y = h * (i + .5) / words.length; g.shadowColor = '#fff'; g.shadowBlur = 46; g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeText(s, w / 2, y, w * .94); g.shadowBlur = 14; g.strokeText(s, w / 2, y, w * .94); });
});
const parts = [];
function sign(words, size, w, h, y, z, k) { for (const flip of [0, 1]) { const m = new T.MeshBasicMaterial({ map: tex(tube(words, size, flip ? 7 : 0)), transparent: true, depthWrite: false, blending: T.AdditiveBlending }), o = add(new T.Mesh(new T.PlaneGeometry(w, h * (flip ? 1.5 : 1)), m)); o.position.set(X, flip ? -y * 1.05 : y, z); o.rotation.y = PI / 2; if (flip) { o.scale.y = -1; o.renderOrder = 1; ground.renderOrder = -1; ground.material.depthWrite = false; } o.k = k; o.flip = flip; parts.push(o); } }
sign(['MOTEL'], 330, 3.9, 1.95, 3.0, -.1, 'pink'); sign(['VACANCY'], 250, 3.3, 1.65, 1.72, -.45, 'blue'); sign(['NO'], 250, 3.3, 1.65, 1.72, 1.32, 'no');
{ const dark = new T.MeshBasicMaterial({ color: 0x07070c }); for (const z of [-1.9, 1.75]) add(new T.Mesh(cyl(.07, 4.2, 10), dark)).position.set(X - .2, 1.9, z); add(new T.Mesh(box(.12, 1.5, 4.3), dark)).position.set(X - .16, 3, -.05); add(new T.Mesh(box(.12, .72, 4.3), dark)).position.set(X - .16, 1.72, -.05);
  const car = new T.MeshStandardMaterial({ color: 0x39404c, roughness: .22, metalness: .7 }); add(new T.Mesh(box(1.7, .55, 3.9, .16), car)).position.set(-5.7, .42, 1.7); add(new T.Mesh(box(1.45, .5, 1.9, .2), car)).position.set(-5.7, .86, 1.8); for (const z of [.55, 2.95]) { const o = add(new T.Mesh(cyl(.32, .2, 24), dark)); o.rotation.z = PI / 2; o.position.set(-4.92, .2, z); } }

// La pluie, et les gouttes qui glissent sur la vitre
const rain = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new T.Color() } }, vertexShader: 'attribute float e;uniform float t;varying float k;void main(){vec3 p=position;p.y=mod(p.y-t*7.,6.)-.1+e*.16;p.z+=e*.015;k=1.-e*.7;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying float k;uniform vec3 c;void main(){gl_FragColor=vec4((c*.5+.05)*k*.55,1.);}' });
{ const n = touch ? 700 : 1500, p = [], e = []; for (let i = 0; i < n; i++) { const x = -3.2 - rnd(7), y = rnd(6), z = WIN.z + rnd(1, -1) * (1.5 - x * .5); p.push(x, y, z, x, y, z); e.push(0, 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('e', new T.Float32BufferAttribute(e, 1)); add(new T.LineSegments(g, rain)).frustumCulled = false; }
const pane = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: rain.uniforms, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float t;uniform vec3 c;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
  float drop(vec2 p,float s,float v){p*=s;float col=floor(p.x);p.y+=t*v*(.3+h(vec2(col,3.)))*step(.72,h(vec2(col,9.)));vec2 i=floor(p),f=fract(p)-.5;float r=h(i+col);vec2 o=(vec2(h(i),h(i+7.))-.5)*.6;float d=length((f-o)*vec2(1.,.75));return smoothstep(.17*r+.03,.0,d)*step(.35,r);}
  void main(){float d=drop(u,16.,1.6)+drop(u+3.,29.,.6)*.7;gl_FragColor=vec4((c*.8+.03)*d*.75+c*.012,1.);}` });
{ const o = add(new T.Mesh(new T.PlaneGeometry(WIN.w, WIN.t - WIN.b), pane)); o.position.set(-HX - .06, (WIN.t + WIN.b) / 2, WIN.z); o.rotation.y = PI / 2; o.renderOrder = 3; }

// La lumière qui entre : un faisceau avec ses ombres, et un peu de rebond
export const beam = new T.SpotLight(0xffffff, 0, 16, .62, .5, 1.1); beam.position.set(-6.6, 2.9, 1.15); beam.target.position.set(.2, .95, -.75); beam.castShadow = true; beam.shadow.mapSize.setScalar(touch ? 1024 : 2048); beam.shadow.bias = -.0006; beam.shadow.normalBias = .02; beam.shadow.radius = 3; beam.shadow.camera.near = 2; scene.add(beam, beam.target);
const bounce = new T.PointLight(0xffffff, 0, 6, 1.3); bounce.position.set(-1.9, 1.7, .5); scene.add(bounce);
export function updateNeon(now, d, s) {
  const p = now % (2 * PERIOD), blue = p >= PERIOD, start = p % PERIOD, k = start < .5 ? +(Math.sin(start * 90) > 0) * .8 + .2 : 1; // elle grésille en changeant de couleur
  NEON.blue = damp(NEON.blue, blue ? k : 0, 14, d); NEON.pink = damp(NEON.pink, blue ? 0 : k, 14, d); NEON.open = damp(NEON.open, s.curtain, 2.6, d); const v = NEON.vacant;
  for (const o of parts) { const q = o.k === 'pink' ? .25 + NEON.pink : o.k === 'no' ? (.16 + NEON.blue) * (1 - v) : .16 + Math.max(NEON.blue, v); o.material.color.copy(o.k === 'pink' ? PINK : BLUE).multiplyScalar(q * (o.flip ? .5 : 3.4)); }
  mix.copy(PINK).multiplyScalar(NEON.pink * 1.1); mix.r += BLUE.r * NEON.blue; mix.g += BLUE.g * NEON.blue; mix.b += BLUE.b * NEON.blue; rain.uniforms.t.value = now; rain.uniforms.c.value.copy(mix);
  beam.color.copy(mix); beam.intensity = 190 * (.02 + NEON.open); bounce.color.copy(mix); bounce.intensity = .35 + 3.2 * NEON.open;
}
