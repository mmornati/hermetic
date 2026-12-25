// Dehors : les étoiles, le soleil, la géante et ses anneaux.
import * as T from 'three';
import { V, rnd } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { halo } from '../../engine/build.js';
import { U, NOISE, PLANET, PR } from './materials.js';

const world = 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const far = (g, uniforms, vertexShader, fragmentShader, o = {}) => { const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { t: U.t, sun: U.sun, day: U.day, ...uniforms }, vertexShader, fragmentShader, ...o })); m.frustumCulled = false; scene.add(m); return m; };

export const back = far(new T.SphereGeometry(205, 48, 32), {}, world, `varying vec3 p;uniform vec3 sun;uniform float day;${NOISE}
  void main(){vec3 d=normalize(p);float band=exp(-pow(dot(d,normalize(vec3(.35,.8,.5)))*3.2,2.));float dust=fbm(d*5.+3.),c2=fbm(d*11.);
  vec3 c=vec3(.004,.006,.014)+band*(vec3(.10,.075,.12)*pow(dust,1.6)+vec3(.16,.10,.07)*pow(c2*dust,2.)*2.)*(1.-.6*day);c-=band*vec3(.03,.025,.03)*smoothstep(.45,.7,c2);
  float s=max(dot(d,sun),0.);c+=vec3(1.,.74,.44)*(pow(s,900.)*9.+pow(s,60.)*.22+pow(s,8.)*.05);gl_FragColor=vec4(max(c,0.),1.);}`, { side: T.BackSide, depthWrite: false }); back.renderOrder = -5;
{ // étoiles : quelques-unes grandes, beaucoup de petites
  const n = 2600, a = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { const v = V(rnd(1, -1), rnd(1, -1), rnd(1, -1)); if (v.length() > 1) { i--; continue; } v.setLength(198).toArray(a, i * 3); s[i] = Math.pow(Math.random(), 9) * 3.6 + .9; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('s', new T.BufferAttribute(s, 1));
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: U.t, day: U.day }, vertexShader: 'attribute float s;uniform float t,day;varying vec3 c;void main(){float k=fract(s*91.7+position.x);c=mix(vec3(.7,.82,1.),vec3(1.,.86,.7),k)*(.35+s*.4)*(.85+.15*sin(t*2.+k*40.))*(1.-.55*day);gl_PointSize=s*1.7;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 c;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,.05,r),1.);}' })); m.frustumCulled = false; m.renderOrder = -4; scene.add(m);
}
// Les anneaux : même densité pour leur dessin et pour l'ombre qu'ils portent sur la planète.
const RN = V(-.42, .82, .38).normalize(), RINGS = `float ring(float r){if(r<1.28||r>2.35)return 0.;float a=.55+.45*sin(r*61.)*sin(r*23.+1.);a*=.65+.35*sin(r*190.);a*=smoothstep(1.28,1.42,r)*smoothstep(2.35,2.25,r);a*=1.-.93*smoothstep(.022,.012,abs(r-1.93));a*=1.-.6*smoothstep(.03,.0,abs(r-1.58));return clamp(a,0.,1.);}`;
const UP = { c: { value: PLANET }, R: { value: PR }, rn: { value: RN } };
export const planet = far(new T.SphereGeometry(PR, 96, 64), UP, world, `varying vec3 p;uniform vec3 c,sun,rn;uniform float R,t;${NOISE}${RINGS}
  void main(){vec3 n=normalize(p-c),v=normalize(cameraPosition-p);float l=dot(n,rn);vec3 e=normalize(cross(rn,vec3(0.,0.,1.))),f=cross(rn,e);float lon=atan(dot(n,f),dot(n,e))+t*.004;
  vec3 q=vec3(cos(lon)*sqrt(1.-l*l),l,sin(lon)*sqrt(1.-l*l));float w=fbm(q*vec3(3.,9.,3.)+vec3(t*.006,0.,0.));float w2=fbm(q*vec3(7.,26.,7.)+w*2.6);float b=l*7.5+(w-.5)*1.25+(w2-.5)*.42;
  float s1=.5+.5*sin(b*2.4),s2=.5+.5*sin(b*5.7+1.);vec3 col=mix(vec3(.80,.46,.28),vec3(.98,.86,.68),s1);col=mix(col,vec3(.62,.30,.24),s2*s2*.55);col=mix(col,vec3(.36,.58,.60),smoothstep(.55,.95,abs(l))*.85);col*=.75+.5*w2;
  vec3 st=vec3(cos(2.2),0.,sin(2.2));float sp=length((q-normalize(vec3(-.25,-.34,.9)))*vec3(1.,2.1,1.));col=mix(col,vec3(.90,.36,.22)*(.7+.6*fbm(q*14.+w*4.)),smoothstep(.24,.15,sp));
  float d=dot(n,sun),lit=smoothstep(-.12,.35,d);float k=dot(n,sun);vec3 P=n;float tt=-dot(P,rn)/dot(sun,rn);if(tt>0.)lit*=1.-.8*ring(length(P+sun*tt));
  float rim=pow(1.-max(dot(n,v),0.),3.);vec3 o=col*col*lit*.92+vec3(1.,.62,.34)*rim*smoothstep(-.45,.3,d)*.9+vec3(.25,.45,.6)*pow(rim,2.)*.12;o+=vec3(1.,.7,.45)*pow(max(dot(-v,sun),0.),10.)*rim*1.6;gl_FragColor=vec4(o+col*.012,1.);}`); planet.position.copy(PLANET); planet.renderOrder = -3;
const rg = new T.RingGeometry(PR * 1.27, PR * 2.36, 160, 1); export const rings = far(rg, UP, world, `varying vec3 p;uniform vec3 c,sun,rn;uniform float R;${RINGS}
  void main(){vec3 q=(p-c)/R;float r=length(q),a=ring(r);float b=dot(q,sun);float sh=b<0.?smoothstep(.96,1.03,length(q-sun*b)):1.;vec3 v=normalize(cameraPosition-p);float back=pow(max(dot(-v,sun),0.),6.);
  vec3 col=mix(vec3(.72,.60,.48),vec3(.98,.90,.78),.5+.5*sin(r*37.));gl_FragColor=vec4(col*(.10+sh*(.62+back*1.5)),a*.92);}`, { transparent: true, side: T.DoubleSide, depthWrite: false }); rings.position.copy(PLANET); rings.quaternion.setFromUnitVectors(V(0, 0, 1), RN); rings.renderOrder = -2;
export const disc = halo(0xffe2b0, 0, 0, 0, 16), flare = halo(0xffb870, 0, 0, 0, 74); for (const o of [disc, flare]) { o.renderOrder = -1; o.frustumCulled = false; }

// Une lune passe, pour l'échelle.
export const moon = far(new T.SphereGeometry(3.4, 40, 28), {}, world.replace('varying vec3 p;', 'varying vec3 p;varying vec3 n;').replace('p=w.xyz;', 'p=w.xyz;n=mat3(modelMatrix)*normal;'), `varying vec3 p,n;uniform vec3 sun;${NOISE}void main(){vec3 N=normalize(n);float f=fbm(N*4.)*.6+fbm(N*13.)*.4;gl_FragColor=vec4(vec3(.62,.60,.58)*(.45+f*.9)*(smoothstep(-.05,.5,dot(N,sun)+(f-.5)*.25)+.012),1.);}`);
export function updateSky(now) {
  for (const o of [disc, flare]) o.position.copy(U.sun.value).multiplyScalar(190); const up = T.MathUtils.smoothstep(U.sun.value.y, -.12, .1); disc.material.opacity = up; flare.material.opacity = up * .5;
  const a = now * .006 + 2.2; moon.position.set(Math.cos(a) * 95, 46 + Math.sin(a) * 6, -118); moon.rotation.y = now * .01;
}
