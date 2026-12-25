// Matières de la station : peinture usée, caustiques et ligne d'eau injectées dans les shaders.
import * as T from 'three';
import { pbr, textureBase } from '../../engine/build.js';

textureBase(new URL('tex/', import.meta.url).href);

export const U = {t: {value: 0}, water: {value: .1}, caus: {value: .5}, bio: {value: 0}};
export const NOISE = `float caus(vec2 p,float t){vec2 q=p*2.6;for(int i=0;i<3;i++)q+=.62*vec2(sin(q.y*1.25+t*.7+float(i)*1.7),cos(q.x*1.15-t*.6));vec2 a=1.-abs(sin(q));return pow(max(a.x,a.y),9.)*.55+pow(a.x*a.y,3.)*2.4;}`;
function wet({skin, ...o}) {
  const m = new T.MeshStandardMaterial({metalness: .1, roughness: .8, ...o}); if (skin) m.defines = {...m.defines, SKIN: 1};
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, {uT: U.t, uW: U.water, uC: U.caus, uB: U.bio});
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vP;void main() {').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq;
      #endif
      vP=(modelMatrix*wq).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vP;uniform float uT,uW,uC,uB;${NOISE}\nvoid main() {`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float line=smoothstep(.09,0.,vP.y-uW)*step(uW,vP.y);roughnessFactor=mix(roughnessFactor,.12,line);
        #ifdef SKIN
        // peinture en deux tons, occlusion au pied des nervures et du plancher
        vec3 tone=vP.y<1.0?vec3(.20,.40,.40):vP.y<1.07?vec3(.86,.24,.08):vec3(.80,.86,.80);diffuseColor.rgb*=mix(vec3(1.),tone,texelRoughness.r);
        float rb=mod(vP.z+4.,1.33333);rb=min(rb,1.33333-rb);float occ=mix(.22,1.,smoothstep(.05,.42,abs(vP.z)>3.94?.4:rb))*mix(.35,1.,smoothstep(-.05,.55,vP.y))*mix(1.,.55,smoothstep(3.1,3.9,vP.y));diffuseColor.rgb*=occ;
        #endif
        if(vP.y<uW)diffuseColor.rgb*=vec3(.25,.6,.6);else diffuseColor.rgb*=1.-line*.45;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fall=smoothstep(5.,-4.2,vP.z);float up=.25+.75*smoothstep(.4,3.4,vP.y);
        totalEmissiveRadiance+=diffuseColor.rgb*caus(vec2(vP.x+vP.y*.7,vP.z+vP.y*.4)*.9,uT)*(vec3(.10,.62,.70)*uC*up+vec3(.08,.42,1.)*uB*.8)*fall;`);
  };
  m.customProgramCacheKey = () => 'wet' + !!skin;
  return m;
}
export const M = {
  wall: wet({...pbr('hull'), side: T.BackSide, skin: 1}), end: wet({...pbr('hull', .3), skin: 1}), floor: wet({...pbr('floor', 4, 7)}),
  dark: wet({...pbr('paint', 1), color: 0x33474a}), pipe: wet({...pbr('steel', 1, 3), color: 0xb9c4c0}), brass: wet({...pbr('steel'), color: 0xe0a04a, envMapIntensity: 1.6}),
  red: wet({...pbr('paint'), color: 0xd23318}), panel: wet({...pbr('paint', .7), color: 0xb9c7b4}), rubber: wet({color: 0x0c1112, roughness: .7}),
  crate: wet({...pbr('paint', .8), color: 0xd8762c}), blue: wet({...pbr('paint'), color: 0x2f6f8f}), cloth: wet({color: 0x5b6a4a, roughness: 1})
};
