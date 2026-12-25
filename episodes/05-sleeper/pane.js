// Les vitres. Dehors, elles laissent voir la neige. Dans le tunnel, elles deviennent des miroirs, et le reflet n'est pas fidèle.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI, touch } from '../../engine/core.js';
import { R as gl, scene } from '../../engine/render.js';
import { GX, WIN } from './materials.js';
import { U } from './world.js';

export const far = new T.Scene();
const image = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: touch ? 0 : 2 }), size = new T.Vector2();
export const paneU = { map: { value: image.texture }, res: { value: new T.Vector2(1, 1) }, t: U.t, dawn: U.dawn, k: { value: 0 }, light: { value: 1 } };
const h = WIN.t - WIN.b;
export const pane = new T.Mesh(mergeGeometries(WIN.z.map(z => new T.PlaneGeometry(WIN.w, h).rotateY(-PI / 2).translate(GX, (WIN.t + WIN.b) / 2, z))), new T.ShaderMaterial({
  transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.NormalBlending, uniforms: paneU, vertexShader: 'varying vec2 u;varying vec3 p;void main(){u=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 u;varying vec3 p;uniform sampler2D map;uniform vec2 res;uniform float t,k,light,dawn;
  float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 q){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(q);q=q*2.2+3.7;a*=.5;}return s;}
  void main(){vec2 q=p.zy,e=min(u,1.-u)*vec2(${WIN.w.toFixed(2)},${h.toFixed(2)});float c=length(max(vec2(.34)-e,0.)),low=smoothstep(.20,.0,u.y);
  float fern=abs(n(q*vec2(9.,22.)+n(q*7.)*3.)-.5)*2.;float ice=smoothstep(.12,.46,c+(fbm(q*7.)-.5)*.35+low*.16);ice*=.45+.55*pow(1.-fern,2.);ice=clamp(ice,0.,1.);
  vec2 s=gl_FragCoord.xy/res+(vec2(n(q*3.+t*.15),n(q.yx*3.+9.))-.5)*.004;vec3 r=texture2D(map,s).rgb*.9+texture2D(map,s+vec2(.003,.0015)).rgb*.1;
  vec3 frost=mix(vec3(.16,.23,.32),vec3(.95,.66,.5),dawn)*light*ice*.62;float a=max(ice*.55,k*.86);gl_FragColor=vec4(r*k*(1.-ice*.5)*vec3(.86,.95,1.05)+frost*(1.-k*.7),a);}`
})); pane.renderOrder = 6; pane.scaleOf = touch ? .7 : .85; scene.add(pane);

// L'autre voiture n'est dessinée que dans le tunnel, et si une vitre est à l'écran.
pane.onBeforeRender = (_r, _s, camera) => {
  if (paneU.k.value < .01) return; const was = gl.getRenderTarget(), w = was?.width || size.x, v = was?.height || size.y, q = pane.scaleOf; if (image.width !== Math.round(w * q) || image.height !== Math.round(v * q)) image.setSize(Math.round(w * q), Math.round(v * q)); paneU.res.value.set(w, v);
  gl.setRenderTarget(image); gl.clear(); gl.render(far, camera); gl.setRenderTarget(was);
};
