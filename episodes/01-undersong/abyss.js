// Dehors : l'abysse et ce qui y vit.
import * as T from 'three';
import { V, PI, rnd } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { U, NOISE } from './materials.js';
import { COL } from './world.js';

const FOG = 'vec3 fogc(vec3 d){return mix(vec3(.0008,.007,.012),vec3(.005,.055,.078),smoothstep(-.35,.55,d.y));}';
const sm = (o) => new T.ShaderMaterial({uniforms: {t: U.t, ...o.u}, vertexShader: o.v, fragmentShader: FOG + o.f, side: o.s || T.FrontSide, transparent: !!o.a, depthWrite: !o.a});
const back = new T.Mesh(new T.SphereGeometry(150, 32, 24), sm({s: T.BackSide, v: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  f: 'varying vec3 p;uniform float t;void main(){vec3 d=normalize(p);float r=sin(d.x*22.+t*.1)*sin(d.x*37.-t*.13+1.)*.5+.5;gl_FragColor=vec4(fogc(d)+vec3(.01,.07,.08)*r*smoothstep(0.,.7,d.y),1.);}'})); scene.add(back);
{ // fond marin et cheminées
  const g = new T.PlaneGeometry(110, 90, 130, 100), a = g.attributes.position; g.rotateX(-PI / 2);
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); a.setY(i, Math.sin(x * .3) * .5 + Math.sin(z * .4 + x * .17) * .6 + Math.sin(x * 1.3 + z) * .16 + Math.max(0, Math.abs(x) - 9) * .22 + rnd(.12)); } g.computeVertexNormals();
  const rock = sm({v: 'varying vec3 p,n;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
    f: 'varying vec3 p,n;uniform float t;' + NOISE + 'void main(){vec3 d=p-cameraPosition;float l=length(d);vec3 s=vec3(0.,2.5,-5.)-p;float q=length(s);float k=max(dot(normalize(n),s/q),0.)*26./(6.+q*q*.35);vec3 c=vec3(.10,.17,.16)*k*(1.+caus(p.xz*.35,t)*.8);gl_FragColor=vec4(mix(fogc(d/l),c,exp(-l*.042)),1.);}'});
  const f = new T.Mesh(g, rock); f.position.set(0, -3.6, -48); scene.add(f);
  for (const [x, z, h] of [[-6, -15, 4.5], [-7.4, -17, 6.5], [7.5, -20, 7], [5.6, -14, 2.6], [9.5, -24, 10], [-12, -26, 11]]) { const c = new T.CylinderGeometry(.35, 1.2, h, 14, 14), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getY(i) * 3 + x) * .14 + rnd(.22); p.setX(i, p.getX(i) * k + Math.sin(p.getY(i) * .7) * .25); p.setZ(i, p.getZ(i) * k); } c.computeVertexNormals(); const m = new T.Mesh(c, rock); m.position.set(x, -4 + h / 2, z); scene.add(m); }
}
function dust(n, b, sz, op) { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = rnd(b[1], b[0]); p[i * 3 + 1] = rnd(b[3], b[2]); p[i * 3 + 2] = rnd(b[5], b[4]); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
  const m = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {t: U.t, s: {value: sz}, o: {value: op}, h: {value: b[3] - b[2]}, y: {value: b[2]}}, vertexShader: 'uniform float t,s,h,y;varying float a;void main(){vec3 p=position;p.y=y+mod(p.y-y-t*.07*(1.+fract(p.x*9.)),h);p.x+=sin(t*.3+p.z*5.)*.12;vec4 v=modelViewMatrix*vec4(p,1.);a=(.4+.6*fract(p.x*31.))*smoothstep(.2,1.,-v.z)*exp(v.z*.05);gl_PointSize=s*(1.+fract(position.z*17.))/-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform float o;varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.6,.95,.95)*smoothstep(.5,.05,r)*a*o,1.);}'})); m.frustumCulled = false; scene.add(m); }
dust(1400, [-14, 14, -4, 9, -28, -4.6], 34, .5); dust(220, [-2, 2, .4, 3.6, -3.6, 3.6], 9, .22);

// la créature
export const CU = {lit: {value: new T.Vector4()}, glow: {value: 1}, c0: {value: COL.map(c => new T.Color(c))}};
export const beast = new T.Group(); scene.add(beast);
{
  const swim = 'uniform float t;vec3 bend(vec3 p){float k=.25+.75*smoothstep(3.,-10.,p.x);p.y+=sin(p.x*.42+t*.9)*.75*k;p.z+=cos(p.x*.3+t*.6)*.5*k;return p;}';
  const skin = sm({u: CU, s: T.DoubleSide, v: 'varying vec3 p,n,o;' + swim + 'void main(){o=position;vec4 w=modelMatrix*vec4(bend(position),1.);p=w.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
    f: `varying vec3 p,n,o;uniform vec4 lit;uniform float glow,t;uniform vec3 c0[4];
    float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}
    void main(){vec3 d=p-cameraPosition;float l=length(d);d/=l;vec3 N=normalize(n);if(dot(N,d)>0.)N=-N;
    float rim=pow(clamp(1.-dot(N,-d),0.,1.),2.6);vec3 s=normalize(vec3(0.,3.,-5.)-p);float mot=.6+.4*sin(o.x*2.3+sin(o.y*4.)*1.5)*sin(o.y*5.+o.x);
    vec3 c=vec3(.012,.034,.042)*mot*(.2+max(dot(N,s),0.)*2.4)+vec3(.02,.24,.30)*rim*rim*.9;
    vec2 g=vec2(o.x*2.6,o.y*3.4),i=floor(g),f=fract(g)-.5;float dot1=smoothstep(.17,.04,length(f+(vec2(h(i),h(i+7.))-.5)*.5))*step(.66,h(i+3.));c+=vec3(.08,.75,.85)*dot1*(.5+.5*sin(t*1.4+o.x*.8))*glow;
    float L[4];L[0]=lit.x;L[1]=lit.y;L[2]=lit.z;L[3]=lit.w;for(int k=0;k<4;k++){float x=-4.05+float(k)*2.7;float q=length(vec2((o.x-x)*.95,o.y-.15));float ring=smoothstep(.62,.5,q);c=mix(c,c0[k]*(.16+L[k]*3.),ring);c+=c0[k]*L[k]*exp(-q*1.5)*1.5;}
    gl_FragColor=vec4(mix(fogc(d),c,exp(-l*.016)),1.);}`});
  const pr = []; for (let i = 0; i <= 90; i++) { const u = i / 90; pr.push(new T.Vector2(Math.max(.02, 1.75 * Math.pow(Math.sin(PI * Math.pow(u, .62)), .8) * (.35 + .65 * u) + .06), -12 + u * 21)); }
  const b = new T.LatheGeometry(pr, 48); b.rotateZ(-PI / 2); b.scale(1, 1.05, .8); beast.add(new T.Mesh(b, skin));
  const fin = (x, y, w, h, z, sw) => { const g = new T.PlaneGeometry(w, h, 40, 8), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) / w + .5, v = a.getY(i) / h + .5; a.setXYZ(i, x + (u - .5) * w - v * sw, y + v * h * Math.pow(Math.sin(PI * u), .6), z * (1 + v * 1.2) + Math.sin(u * 22) * .08 * v); } g.computeVertexNormals(); beast.add(new T.Mesh(g, skin)); };
  fin(-1, 1.1, 11, 1.7, .1, 2); fin(3.5, -.9, 4, -2.4, 1.1, 2.2); fin(3.5, -.9, 4, -2.2, -1.1, 2.2); fin(-5, -.8, 5, -1.1, .1, 1.5);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI, c = new T.CatmullRomCurve3([0, 1, 2, 3, 4].map(k => V(-11 - k * 2.2, Math.sin(a) * (.15 + k * .42) + Math.sin(k + i) * .3, Math.cos(a) * (.15 + k * .4)))), g = new T.TubeGeometry(c, 40, .09, 7); beast.add(new T.Mesh(g, skin)); }
  beast.traverse(o => o.frustumCulled = false);
}
export const eyeU = {open: {value: 0}, look: {value: new T.Vector2()}}, eye = new T.Mesh(new T.SphereGeometry(3.4, 96, 72), sm({u: eyeU, v: 'varying vec3 o,n,p;void main(){o=normalize(position);vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
  f: `varying vec3 o,n,p;uniform float t,open;uniform vec2 look;float h(float x){return fract(sin(x*91.7)*4375.5);}float ns(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
  void main(){vec3 d=normalize(p-cameraPosition),N=normalize(n);vec2 q=o.xy/max(o.z,.2);float fr=pow(clamp(1.-dot(N,-d),0.,1.),2.);
  float fold=sin((abs(q.y)*1.2+q.x*q.x*.5)*34.+sin(q.x*7.))*.5+.5;vec3 c=vec3(.018,.05,.058)*(.5+fold*.9)+vec3(.02,.25,.3)*fr;
  vec2 g=q*9.,i=floor(g),f=fract(g)-.5;c+=vec3(.08,.7,.9)*smoothstep(.16,.03,length(f))*step(.72,fract(sin(dot(i,vec2(12.9,78.2)))*43758.))*(.6+.4*sin(t*2.+i.x));
  float lid=.36*open*(1.-pow(abs(q.x)/.62,2.));float inside=smoothstep(-.012,.012,lid-abs(q.y));
  vec2 e=q-look;float r=length(e),a=atan(e.y,e.x);float fib=ns(a*16.+20.)*.6+ns(a*43.+90.)*.4;
  vec3 ir=mix(vec3(.02,.55,.62),vec3(1.1,.62,.12),smoothstep(.30,.13,r+fib*.05))*(.35+fib*1.1);ir*=smoothstep(.345,.30,r);ir+=vec3(.006,.03,.035)*step(.33,r);
  float pup=length(e*vec2(2.1,.72));ir*=smoothstep(.10,.125,pup);ir+=vec3(.9,1.,1.)*smoothstep(.05,.02,length(q-vec2(-.12,.14)))*1.6;ir*=.35+.65*smoothstep(0.,.13,lid-abs(q.y));
  c=mix(c,ir*1.05,inside);c+=vec3(.05,.5,.55)*smoothstep(.05,0.,abs(lid-abs(q.y)))*open*.5*step(abs(q.x),.62);
  gl_FragColor=vec4(c,1.);}`})); eye.position.set(0, -9, -8.6); scene.add(eye);
