// Rendu : scène, caméra, post-traitement et qualité adaptative.
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { $, touch } from './core.js';
import { track } from './measure.js';

export const R = new T.WebGLRenderer({canvas: $('c'), antialias: false, powerPreference: 'high-performance'});
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
export const scene = new T.Scene(), cam = new T.PerspectiveCamera(65, 1, .05, 220); cam.rotation.order = 'YXZ'; scene.add(cam);
export const comp = new EffectComposer(R, new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, samples: touch ? 2 : 4}));
const bloom = new UnrealBloomPass(new T.Vector2(4, 4), .5, .6, 1);
export const lens = new ShaderPass({uniforms: {tDiffuse: {value: null}, t: {value: 0}, hit: {value: 0}, dark: {value: new T.Color(.86, 1, 1.06)}, light: {value: new T.Color(1.05, 1, .95)}, sat: {value: 1.08}, edge: {value: 1.05}, fringe: {value: .012}, grain: {value: .018}},
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float t,hit,sat,edge,fringe,grain;uniform vec3 dark,light;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
  void main(){vec2 d=u-.5;float r=dot(d,d);vec2 o=d*r*(fringe+hit*.05);
  vec3 c=vec3(texture2D(tDiffuse,u+o).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-o).b);
  if(!(c.r>=0.&&c.r<1e4))c.r=0.;if(!(c.g>=0.&&c.g<1e4))c.g=0.;if(!(c.b>=0.&&c.b<1e4))c.b=0.;c=min(c,vec3(12.));
  c*=1.-r*edge;float g=dot(c,vec3(.3,.6,.1));c=mix(vec3(g),c,sat);c*=mix(dark,light,smoothstep(0.,.5,g));c+=(h(u*900.+fract(t))-.5)*grain;gl_FragColor=vec4(max(c,0.),1.);}`});
[new RenderPass(scene, cam), lens, bloom, new OutputPass()].forEach(p => comp.addPass(p));

// L'étalonnage de l'épisode : teinte des ombres et des lumières, saturation, vignettage, irisation, grain, exposition et éclat.
export function grade({ dark, light, sat, edge, fringe, grain, exposure, glow, threshold }) {
  const u = lens.uniforms; if (dark) u.dark.value.setRGB(...dark); if (light) u.light.value.setRGB(...light); if (sat) u.sat.value = sat; if (edge) u.edge.value = edge; if (fringe) u.fringe.value = fringe; if (grain) u.grain.value = grain;
  if (exposure) R.toneMappingExposure = exposure; if (glow) bloom.strength = glow; if (threshold) bloom.threshold = threshold;
}

let ratio = Math.min(devicePixelRatio || 1, touch ? 1.5 : 2), side = false;
const listeners = [];
export const onResize = f => listeners.push(f);
export function resize() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return;
  R.setPixelRatio(ratio); R.setSize(w, h, false); comp.setPixelRatio(ratio); comp.setSize(w, h);
  cam.aspect = w / h; cam.fov = w < h ? 80 : 62; frame(side); listeners.forEach(f => f());
}
addEventListener('resize', resize);

// Décale l'image quand un document est ouvert, pour garder le poste visible à côté.
export function frame(open) {
  side = open; const w = innerWidth, h = innerHeight;
  if (!open) cam.clearViewOffset(); else if (w > h) cam.setViewOffset(w, h, w * .17, 0, w, h); else cam.setViewOffset(w, h, 0, h * .17, w, h);
  cam.updateProjectionMatrix();
}

// Reflets : une petite scène de panneaux lumineux [couleur, intensité, x, y, z, largeur, hauteur, profondeur].
export function environment(background, panels, intensity = .16) {
  const e = new T.Scene(), g = new T.BoxGeometry(1, 1, 1); e.background = new T.Color(background);
  for (const [c, i, x, y, z, a, b, d] of panels) { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); m.scale.set(a, b, d); e.add(m); }
  scene.environment = new T.PMREMGenerator(R).fromScene(e, .03).texture; scene.environmentIntensity = intensity;
}

// Boucle principale. Si l'image tombe sous ~38 i/s : résolution d'abord, puis les économies fournies par l'épisode.
export function loop(step, { paused = () => false, savings = [] } = {}) {
  let last = 0, acc = 0, n = 0, drops = 0;
  requestAnimationFrame(function next(now) {
    requestAnimationFrame(next); const raw = now - last, dt = Math.min(.05, raw / 1000 || .016); last = now;
    const p = paused(); if (p === 'stop') return; step(dt); if (p) return; comp.render();
    if (raw > 400 || document.visibilityState !== 'visible') return; acc += raw; if (++n < 50) return;
    const slow = acc / n > 26; acc = n = 0; if (!slow) return;
    const saving = ratio > .7 ? null : savings.shift(); if (ratio <= .7 && !saving) return;
    if (saving) saving(); else { ratio = Math.max(.7, ratio * .82); resize(); }
    track('quality_drop', { level: ++drops });
  });
}
