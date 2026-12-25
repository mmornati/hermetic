// Matières de la serre, et ce que partagent les shaders : l'heure, le soleil, la planète.
import * as T from 'three';
import { V, PI } from '../../engine/core.js';
import { pbr } from '../../engine/build.js';

export const U = { t: { value: 0 }, sun: { value: V(0, 1, 0) }, day: { value: 1 }, open: { value: 1 }, glow: { value: 0 } };
// p : l'heure de la serre, de 0 (aube) à 1. Le soleil passe devant de gauche à droite, puis derrière et sous le plancher.
export const sunAt = (p, out = V(0, 0, 0)) => { const a = p * 2 * PI; return out.set(-Math.cos(a), Math.sin(a) * .72, -Math.sin(a) * .69).normalize(); };
export const STOPS = [.075, .145, .215, .285, .355, .425, .74]; // six heures de jour, une de nuit

export const PLANET = V(16, -2, -150), PR = 58; // la géante, vue de la serre
export const NOISE = `float h1(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}`;

const std = o => new T.MeshStandardMaterial({ metalness: .1, roughness: .8, ...o });
export const M = {
  white: std({ ...pbr('paint', .8), color: 0xf1efe6 }), rib: std({ color: 0xe9e6da, roughness: .42, metalness: .15 }), dark: std({ ...pbr('paint'), color: 0x5a675e }), steel: std({ ...pbr('steel', 1, 2), color: 0xc9cdc6 }),
  brass: std({ ...pbr('steel'), color: 0xe6ad55, envMapIntensity: 1.6 }), deck: std({ ...pbr('oak', 2.6), color: 0xffe9cf }), bench: std({ ...pbr('oak', .9), color: 0xf3cfa2 }), soil: std({ ...pbr('soil', 1.6) }), terra: std({ ...pbr('paint', .7), color: 0xc8643c }),
  red: std({ ...pbr('paint'), color: 0xd8452a }), green: std({ ...pbr('paint'), color: 0x3f7a5a }), rubber: std({ color: 0x1c211d, roughness: .75 }), stem: std({ color: 0x4f7a34, roughness: .7 }), bark: std({ color: 0x6d5a3c, roughness: .95 })
};
// Une feuille laisse passer le soleil : elle s'éclaire en jaune-vert à contre-jour. Le vent la fait bouger.
export function leafy(color, { sway = 1, vein = 1 } = {}) {
  const m = std({ color, roughness: .55, metalness: 0, side: T.DoubleSide, envMapIntensity: .8 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: U.t, uSun: U.sun, uDay: U.day });
    s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float uT;varying vec2 vL;varying float vK;void main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
      vL=uv;vK=0.;
      #ifdef USE_INSTANCING
      vec3 ip=instanceMatrix[3].xyz;vK=fract(sin(dot(ip,vec3(12.9,78.2,37.7)))*4375.5);float wd=${sway.toFixed(2)}*.05*uv.y*uv.y;transformed.z+=wd*sin(uT*1.1+vK*6.28+ip.x*2.);transformed.x+=wd*.7*sin(uT*.83+vK*9.);
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uSun;uniform float uDay;varying vec2 vL;varying float vK;void main() {')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float mid=smoothstep(.035,.0,abs(vL.x))*${vein.toFixed(1)},side=smoothstep(.86,1.,sin((vL.y*1.1-abs(vL.x)*.9)*46.))*${vein.toFixed(1)};diffuseColor.rgb*=(.72+.5*vK)*mix(vec3(1.),vec3(1.12,1.,.8),vK);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.7+.03,clamp(mid*.7+side*.28,0.,1.));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 sv=normalize((viewMatrix*vec4(uSun,0.)).xyz);float through=pow(clamp(dot(-normalize(vViewPosition),sv),0.,1.),3.)*.75+.12;totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.5,1.35,.35)*through*uDay*(1.-.45*(mid+side*.6));`);
  };
  m.customProgramCacheKey = () => `leaf${sway}${vein}`; return m;
}
