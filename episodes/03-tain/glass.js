// Le miroir. Derrière le verre, pas de reflet : la salle de l'autre joueur, dessinée avec la même caméra dans une image à part.
import * as T from 'three';
import { damp, touch } from '../../engine/core.js';
import { R as gl, scene } from '../../engine/render.js';
import { SIZE } from './size.js';
import { U } from './materials.js';

const { Z0, MW, MB, MT } = SIZE;
export const far = new T.Scene();
const image = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: touch ? 0 : 2 }), size = new T.Vector2();
export const glassU = { map: { value: image.texture }, res: { value: new T.Vector2(1, 1) }, t: U.t, veil: { value: 1 }, wave: { value: 0 }, at: { value: new T.Vector2(0, 1.5) }, melt: { value: 0 } };
export const glass = new T.Mesh(new T.PlaneGeometry(2 * MW, MT - MB), new T.ShaderMaterial({
  uniforms: glassU, vertexShader: 'varying vec3 p;varying vec2 u;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `varying vec3 p;varying vec2 u;uniform sampler2D map;uniform vec2 res,at;uniform float t,veil,wave,melt;
  float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 q){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(q);q=q*2.1+3.7;a*=.5;}return s;}
  void main(){
    vec2 s=gl_FragCoord.xy/res,d=p.xy-at;float r=length(d),ring=sin(r*16.-t*7.)*exp(-r*1.1)*wave;
    vec2 off=normalize(d+1e-4)*ring*.012+(vec2(n(p.xy*1.4+t*.05),n(p.yx*1.4+9.))-.5)*.0025+melt*.05*(vec2(fbm(p.xy*2.+t*.5),fbm(p.yx*2.-t*.4))-.5);
    float e=min(min(u.x,1.-u.x)*${(2 * MW).toFixed(2)},min(u.y,1.-u.y)*${(MT - MB).toFixed(2)}),spots=fbm(p.xy*2.6+4.),tarn=smoothstep(.34,.0,e+(spots-.5)*.42);
    float edge=fbm(p.xy*1.7+11.)+.35*(1.-r*.34),gone=smoothstep(veil*1.5-.16,veil*1.5,edge+.02),burn=(1.-abs(gone*2.-1.))*step(.001,veil)*step(veil,.999);
    vec2 blur=vec2(.006,.009)*(1.-gone);vec3 c=texture2D(map,s+off).rgb;if(gone<.99)c=mix((texture2D(map,s+off+blur).rgb+texture2D(map,s+off-blur).rgb+texture2D(map,s+off+blur*vec2(1.,-1.)).rgb+c)*.25,c,gone);
    vec3 black=vec3(.020,.022,.026)+vec3(.05,.045,.04)*pow(fbm(p.xy*5.),2.);
    vec3 o=mix(black+c*.03+max(c-1.2,0.)*.25,c*vec3(.93,.97,.96),gone);o=mix(o,black*1.6+c*.12,tarn*.93);o+=vec3(2.6,1.5,.6)*burn*.55;
    o+=vec3(.5,.62,.7)*abs(ring)*.10*wave;o=mix(o,vec3(3.2,2.7,2.),melt*melt*smoothstep(1.4,.2,r)*.8);gl_FragColor=vec4(o,1.);}`
}));
glass.position.set(0, (MT + MB) / 2, Z0 + .004); scene.add(glass);

// L'autre salle n'est dessinée que si le verre est à l'écran.
glass.onBeforeRender = (_r, _s, camera) => {
  const was = gl.getRenderTarget(), w = was?.width || size.x, h = was?.height || size.y, k = glass.scaleOf; if (image.width !== Math.round(w * k) || image.height !== Math.round(h * k)) image.setSize(Math.round(w * k), Math.round(h * k)); glassU.res.value.set(w, h);
  gl.setRenderTarget(image); gl.clear(); gl.render(far, camera); gl.setRenderTarget(was);
};
glass.scaleOf = touch ? .7 : .85;

// Une onde part d'un point du verre.
export function ripple(x = 0, y = 1.5, k = 1) { glassU.at.value.set(x, y); glassU.wave.value = k; }
export function stepGlass(d, clear, melt) { const g = glassU; g.veil.value = clear ? Math.max(0, g.veil.value - d / 3.4) : 1; g.wave.value = damp(g.wave.value, 0, .9, d); g.melt.value = damp(g.melt.value, melt, .8, d); }
