// L'eau dans la salle : miroir réel, écume, ondes et jets des conduites percées.
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { V, PI, touch } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { W } from './state.js';
import { U } from './materials.js';
import { L } from './room.js';

const DROPS = [new T.Vector3(1.0, -2.05, 0), new T.Vector3(-.95, 1.0, 0)];
export const WU = {tDiffuse: {value: null}, textureMatrix: {value: null}, color: {value: null}, t: U.t, tp: {value: V(0, 0, 0)}, td: {value: V(0, 0, 0)}, lamp: {value: 0}, bio: U.bio, mir: {value: 1}, leak: {value: 1}, dr: {value: DROPS}};
export const water = new Reflector(new T.PlaneGeometry(5.1, L), {textureWidth: touch ? 384 : 900, textureHeight: touch ? 384 : 700, clipBias: .003, multisample: 0, shader: {name: 'eau', uniforms: WU,
  vertexShader: 'uniform mat4 textureMatrix;varying vec4 s;varying vec3 p;void main(){s=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform sampler2D tDiffuse;varying vec4 s;varying vec3 p;uniform float t,lamp,bio,mir,leak;uniform vec3 tp,td,dr[2];
  float w(vec2 q){float h=sin(q.x*3.1+t*1.1)*.5+sin(q.y*4.3-t*1.3+q.x)*.4+sin(q.x*9.-q.y*7.+t*2.1)*.15+sin(q.y*15.+q.x*11.-t*2.7)*.07;
    for(int i=0;i<2;i++){float d=length(q-dr[i].xy);h+=leak*sin(d*26.-t*11.)*exp(-d*1.9)*.8;}return h;}
  void main(){vec2 q=p.xz;float e=.015;float h=w(q);vec3 n=normalize(vec3(-(w(q+vec2(e,0.))-h)/e*.022,1.,-(w(q+vec2(0.,e))-h)/e*.022));
  vec3 V=normalize(cameraPosition-p);float f=.06+.94*pow(clamp(1.-dot(n,V),0.,1.),3.2);
  vec2 uv=s.xy/s.w+n.xz*vec2(.55,.8)*.32;vec3 r=mix(vec3(.01,.05,.055)*(1.+lamp),texture2D(tDiffuse,clamp(uv,.002,.998)).rgb,mir);r=min(r,vec3(6.));
  vec3 c=mix(vec3(.003,.022,.024)+vec3(.008,.045,.045)*lamp+vec3(0.,.03,.08)*bio,r,f);
  vec3 l=tp-p;float d=length(l);l/=d;float cone=smoothstep(.86,.95,dot(-l,td));c+=cone*(pow(max(dot(reflect(-V,n),l),0.),120.)*4.+vec3(.02,.07,.06))/(1.+d*.4);
  float ed=sqrt(max(0.,6.76-(p.y-1.3)*(p.y-1.3)))-abs(p.x);float foam=smoothstep(.11,.0,ed+.03*sin(q.y*9.+t)+.02*sin(q.y*23.-t*1.6));
  for(int i=0;i<2;i++){float k=length(q-dr[i].xy);foam+=leak*smoothstep(.34,.02,k+.05*sin(atan(q.y-dr[i].y,q.x-dr[i].x)*7.+t*9.))*(.55+.45*sin(k*50.-t*20.));}
  c+=vec3(.30,.42,.40)*clamp(foam,0.,1.)*(.10+lamp*.22+cone*.6);gl_FragColor=vec4(c,clamp(.5+f*.6+foam*.4,0.,1.));}`}});
water.material.transparent = true; water.material.depthWrite = false; Object.assign(WU, water.material.uniforms); // Reflector clone les uniforms
for (const [k, o] of [['t', U.t], ['bio', U.bio]]) water.material.uniforms[k] = o;
water.rotation.x = -PI / 2; water.renderOrder = 2; scene.add(water); { const f = water.onBeforeRender; water.onBeforeRender = (...a) => { if (W.mirror) f.apply(water, a); }; }
// jets d'eau : deux conduites percées
export const jets = [[V(1.93, 2.72, -2.2), V(-1.35, .5, .2)], [V(-1.62, 3.18, 1.05), V(.85, .2, -.05)]].map(([o, v], j) => {
  const n = 1100, a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = Math.random(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3));
  const m = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {t: U.t, o: {value: o}, v: {value: v}, w: U.water, k: {value: 1}, l: WU.lamp}, vertexShader: `uniform float t,w,k;uniform vec3 o,v;varying float a;void main(){float T=(-v.y-sqrt(v.y*v.y+19.6*max(o.y-w,.01)))/-9.8;float f=fract(position.x+t*1.15/T*.8);float s=step(.72,position.y);float q=f*T;
    vec3 j=(position-.5)*vec3(.22,.34,.22)*(.15+f);vec3 p=o+(v+j)*q+vec3(0.,-4.9*q*q,0.);vec3 land=o+v*T;land.y=w;float g=f*.42;float an=position.z*6.28;vec3 sp=land+vec3(cos(an)*g*(.5+position.x),1.7*g-6.*g*g,sin(an)*g*(.5+position.x));p=mix(p,sp,s);a=mix(.55,.8*(1.-f),s)*k;
    vec4 e=viewMatrix*vec4(p,1.);gl_PointSize=mix(8.,6.,s)*(.6+position.z*.8)/-e.z*(1.+f*.6);gl_Position=projectionMatrix*e;}`, fragmentShader: 'varying float a;uniform float l;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.34,.55,.55)*(.25+l*.5)*smoothstep(.5,.0,r)*a,1.);}'})); m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
  const T0 = (v.y + Math.sqrt(v.y * v.y + 19.6 * (o.y - .3))) / 9.8; DROPS[j].set(o.x + v.x * T0, o.z + v.z * T0, 0); return m; });
water.material.uniforms.dr.value = DROPS;
