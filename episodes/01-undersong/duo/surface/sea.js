// Dehors : tempête de nuit, pluie, pont avant, projecteur, câble, et ce qui brille sous la coque.
import * as T from 'three';
import { V, PI, rnd, calm } from '../../../../engine/core.js';
import { scene } from '../../../../engine/render.js';
import { mesh, box, cyl, halo } from '../../../../engine/build.js';
import { M, FZ, HX, SILL, HEAD } from './cabin.js';

export const SU = { t: { value: 0 }, bio: { value: 0 }, flash: { value: 0 }, spot: { value: new T.Vector2(3, -26) }, wet: { value: 1 } };
export const world = new T.Group(); world.position.y = -3.4; scene.add(world); // penche avec la houle
// Quatre houles et deux clapots. Même formule ici et dans le shader : la nacelle flotte sur la vraie surface.
const W = [[.21, .98, .1, .95, .95], [-.45, .89, .17, 1.25, .55], [.75, .66, .3, 1.7, .26], [.95, -.3, .5, 2.1, .12], [-.8, .6, .8, 2.9, .05], [.35, .94, 1.4, 3.8, .025]];
export const height = (x, z, t) => W.reduce((h, [a, b, k, w, A]) => h + A * (2 * Math.pow(.5 + .5 * Math.sin((x * a + z * b) * k + t * w), 1.6) - 1) * 1.25, 0);
const HGT = `uniform float t;float wave(vec2 p){float h=0.;${W.map(([a, b, k, w, A]) => `h+=${(A * 1.25).toFixed(4)}*(2.*pow(.5+.5*sin(dot(p,vec2(${a.toFixed(2)},${b.toFixed(2)}))*${k.toFixed(3)}+t*${w.toFixed(2)}),1.6)-1.);`).join('')}return h;}`;
const SKY = `uniform float flash;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 sky(vec3 d,float time){vec2 p=d.xz/(max(d.y,0.)+.22);float c=fbm(p*1.3+vec2(time*.03,time*.012)),e=fbm(p*3.1-time*.02);vec3 b=mix(vec3(.012,.022,.034),vec3(.05,.085,.11),smoothstep(.3,.85,c)*(.55+.6*e));b+=vec3(.05,.09,.11)*exp(-abs(d.y)*9.)*.8;
float moon=exp(-length(d-normalize(vec3(-.42,.34,-.84)))*6.);b+=vec3(.20,.27,.30)*moon*(1.1-c);b+=vec3(.5,.62,.8)*flash*(.25+c*c)*smoothstep(-.1,.3,d.y);return b;}`;
const sh = o => new T.ShaderMaterial({ ...o, uniforms: { ...SU, ...o.uniforms } });
{ const s = new T.Mesh(new T.SphereGeometry(180, 32, 20), sh({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform float t;${SKY}void main(){gl_FragColor=vec4(sky(normalize(p),t),1.);}` })); s.renderOrder = -1; world.add(s); }
{ // la mer : maillage serré près du navire
  const g = new T.PlaneGeometry(1, 1, 220, 200), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i), v = a.getY(i) + .5; a.setXYZ(i, u * (16 + v * v * 300), 0, -1.2 - v * 8 - v * v * v * 160); } g.computeBoundingSphere();
  const m = new T.Mesh(g, sh({
    side: T.DoubleSide, vertexShader: `${HGT}varying vec3 p;varying float h;void main(){vec3 q=position;h=wave(q.xz)*smoothstep(160.,60.,-q.z);q.y+=h;vec4 w=modelMatrix*vec4(q,1.);p=q;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `${HGT}${SKY}varying vec3 p;varying float h;uniform float bio;uniform vec2 spot;
    void main(){vec2 e=vec2(.06+length(p.xz)*.004,0.);float a=wave(p.xz);vec2 rip=vec2(ns(p.xz*3.2+t*1.3),ns(p.xz*3.2+9.-t*1.1))-.5;vec3 n=normalize(vec3(-(wave(p.xz+e.xy)-a)/e.x-rip.x*.42,1.,-(wave(p.xz+e.yx)-a)/e.x-rip.y*.42));
    vec3 d=normalize(p-vec3(0.,5.,0.));float l=length(p.xz),f=.03+.97*pow(1.-max(dot(n,-d),0.),4.);vec3 r=reflect(d,n);r.y=abs(r.y);
    vec3 c=mix(vec3(.004,.020,.026)+vec3(.0,.05,.05)*smoothstep(.2,2.,h),sky(r,t)*.85,clamp(f,0.,1.));
    float fo=smoothstep(.95,1.7,h+fbm(p.xz*1.7+vec2(0.,t*.5))*.8)*smoothstep(.35,.8,fbm(p.xz*4.+t*.3)),st=smoothstep(.63,.8,fbm(vec2(p.x*.5+p.z*.12,p.z*1.7)+t*.12))*.16;fo=clamp(fo+st,0.,1.);
    float s=exp(-pow(length((p.xz-spot)*vec2(1.,.62))/5.5,2.));vec3 li=vec3(.055,.08,.09)+vec3(1.,.95,.8)*s*1.1+vec3(.6,.7,.9)*flash*.5;c+=fo*li*.8;c+=vec3(1.,.95,.8)*s*(.045+.5*pow(max(n.x*.3+n.z*.55+.25,0.),4.));
    float q=length((p.xz-vec2(-6.+sin(t*.17)*9.,-44.))*vec2(.2,.11));c+=vec3(.04,.42,1.)*bio*(exp(-q*.16)*.8+exp(-q*q*.03)*1.3)*(.65+.5*fbm(p.xz*.9+t*.4));
    c=mix(c,sky(vec3(d.x,.02,d.z),t),smoothstep(60.,165.,l)*.92);gl_FragColor=vec4(c,1.);}`
  })); m.frustumCulled = false; world.add(m);
}
{ // pluie : des traits, étirés par le vent
  const n = 1500, p = new Float32Array(n * 6), k = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = rnd(16, -16), y = rnd(14), z = rnd(-3, -26); p.set([x, y, z, x, y, z], i * 6); k[i * 2 + 1] = 1; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('k', new T.BufferAttribute(k, 1));
  const m = new T.LineSegments(g, sh({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute float k;uniform float t;varying float a;void main(){vec3 p=position;float v=15.+fract(p.x*7.3)*7.;p.y=mod(p.y-t*v,14.);p.x+=(14.-p.y)*.22;p.y+=k*.55;p.x-=k*.12;a=(1.-k)*exp(position.z*.05);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float flash;varying float a;void main(){gl_FragColor=vec4(vec3(.35,.45,.5)*a*(.32+flash),1.);}' })); m.frustumCulled = false; world.add(m);
}
{ // gouttes sur les vitres
  const m = new T.Mesh(new T.PlaneGeometry(HX * 2, HEAD - SILL), sh({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv*vec2(4.6,.98);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float t;${SKY}
    vec2 drops(vec2 p,float s,float v){p*=s;float col=floor(p.x);p.y+=t*v*(.4+hs(vec2(col,3.))*1.2)+hs(vec2(col,1.))*9.;vec2 i=floor(p*vec2(1.,.45)),f=fract(p*vec2(1.,.45))-.5;f.y/=.45;float r=hs(i);vec2 c=(vec2(hs(i+4.),hs(i+8.))-.5)*vec2(.5,.7);float d=length((f-c)*vec2(1.25,.75)),z=.05+.09*r;float m=smoothstep(z,z*.55,d)*step(.45,r);float tr=smoothstep(.05,0.,abs(f.x-c.x))*smoothstep(0.,.9,f.y-c.y)*step(.72,r)*.35;return vec2(m*(.35+.65*smoothstep(.0,z,f.y-c.y+z*.3))+tr,m);}
    void main(){vec2 a=drops(u,9.,.28),b=drops(u+3.7,21.,.1);float k=a.x*.45+b.x*.5;gl_FragColor=vec4(vec3(.42,.5,.52)*k*(.5+flash)+vec3(.5,.28,.1)*k*.35,clamp(k*.42+.03,0.,.6));}` })); m.position.set(0, (SILL + HEAD) / 2, FZ - .03); m.renderOrder = 3; scene.add(m);
}
// pont avant, bastingage et portique
export const rig = new T.Group(); scene.add(rig);
mesh(box(5.4, .1, 6.2), M.hull, 0, -.55, FZ - 3.4, rig);
for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) mesh(cyl(.025, .8, 10), M.white, s * 2.6, -.1, FZ - .8 - i * 1.35, rig); for (const y of [.02, .3]) mesh(cyl(.022, 5.6, 10), M.white, s * 2.6, y, FZ - 3.5, rig).rotation.x = PI / 2; }
const beam = (a, b, r, m) => { const d = b.clone().sub(a), o = mesh(cyl(r, d.length(), 14), m, 0, 0, 0, rig); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
const TOP = V(1.1, 2.75, FZ - 6.9); for (const s of [-.95, .95]) beam(V(1.1 + s, -.5, FZ - 5.4), TOP.clone().add(V(s * .55, 0, 0)), .075, M.red); beam(TOP.clone().add(V(-.7, 0, 0)), TOP.clone().add(V(.7, 0, 0)), .07, M.red); mesh(new T.TorusGeometry(.17, .045, 12, 32), M.dark, TOP.x, TOP.y - .12, TOP.z, rig).rotation.y = PI / 2;
beam(V(1.1, .1, FZ - 1.4), TOP.clone().add(V(0, .05, 0)), .012, M.rubber); mesh(cyl(.26, 1, 28), M.pipe, 1.1, .02, FZ - 1.5, rig).rotation.z = PI / 2; for (const s of [-.52, .52]) mesh(cyl(.38, .05, 32), M.red, 1.1 + s, .02, FZ - 1.5, rig).rotation.z = PI / 2;
const mastLamp = mesh(new T.SphereGeometry(.05, 16, 12), new T.MeshBasicMaterial({ color: new T.Color(3, .5, .3) }), TOP.x, TOP.y + .14, TOP.z, rig); mastLamp.castShadow = false; const mastHalo = halo(0xff3a1c, TOP.x, TOP.y + .14, TOP.z, .9); rig.add(mastHalo);
const deck = new T.SpotLight(0xfff0d0, 60, 14, .7, .7, 1.3); deck.position.set(-1.6, 2.7, FZ - .4); deck.target.position.set(1, -.4, FZ - 5.6); rig.add(deck, deck.target);
// la nacelle, au bout du câble
export const pod = new T.Group(); scene.add(pod); mesh(new T.SphereGeometry(.62, 40, 28), M.cloth, 0, 0, 0, pod); mesh(new T.TorusGeometry(.63, .05, 12, 48), M.dark, 0, 0, 0, pod).rotation.x = PI / 2; mesh(cyl(.16, .2, 24, .24), M.brass, 0, .66, 0, pod);
{ const w = mesh(new T.CircleGeometry(.26, 32), new T.MeshBasicMaterial({ color: new T.Color(3.2, 2.2, 1.1) }), 0, .04, .61, pod); w.castShadow = false; mesh(new T.TorusGeometry(.28, .045, 12, 40), M.brass, 0, .04, .6, pod); const h = halo(0xffb060, 0, .04, .8, 2.4); h.material.opacity = .55; pod.add(h); }
export const cable = mesh(cyl(.014, 1, 8), M.rubber, TOP.x, 0, TOP.z); cable.castShadow = false;

let next = 9, flash = 0;
// out : 0, la nacelle est au fond ; 1, elle pend sous le portique.
export function updateSea(d, now, bio, out) {
  SU.t.value = now; SU.bio.value = bio; const k = calm ? .25 : 1;
  world.rotation.set(Math.sin(now * .47) * .028 * k, 0, Math.sin(now * .36 + 1) * .035 * k); world.position.y = -3.4 + Math.sin(now * .52) * .28 * k;
  SU.spot.value.set(5 + Math.sin(now * .21) * 7, -34 + Math.sin(now * .13) * 7);
  // un éclair lent et lointain, jamais en rafale, et aucun si le joueur demande moins d'animation
  if (!calm && now > next) { flash = 1; next = now + rnd(26, 13); } flash = Math.max(0, flash - d * 1.1); SU.flash.value = flash * flash * .7;
  mastHalo.material.opacity = .25 + .25 * Math.sin(now * 2.2); const y0 = world.position.y + height(TOP.x, TOP.z, now), e = out * out * (3 - 2 * out);
  pod.visible = out > 0; pod.position.set(TOP.x + Math.sin(now * .9) * .1 * e, y0 - 1.4 + (TOP.y - 1.05 - y0 + 1.4) * e, TOP.z); pod.rotation.y = Math.sin(now * .4) * .4; const low = out > 0 ? pod.position.y + .7 : y0 - .4; cable.scale.y = TOP.y - low; cable.position.y = (TOP.y + low) / 2;
}
