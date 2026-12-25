// Lumières : torche, océan, alarme, néons, lampes chaudes.
import * as T from 'three';
import { PI, touch } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh, box, halo } from '../../engine/build.js';
import { M, U } from './materials.js';
import { CY } from './room.js';

export const torch = new T.SpotLight(0xe9f6e8, 34, 13, .46, .75, 1.6); torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); torch.shadow.bias = -.0008; torch.shadow.normalBias = .02; torch.shadow.camera.near = .2; scene.add(torch, torch.target);
export const sea = new T.SpotLight(0x35b8c8, 60, 14, .62, .6, 1.3); sea.position.set(.5, 3.1, -6.2); sea.target.position.set(-.15, .5, .6); sea.castShadow = !touch; sea.shadow.mapSize.set(1024, 1024); sea.shadow.bias = -.001; sea.shadow.normalBias = .03; sea.shadow.radius = 5; sea.shadow.camera.near = 1.5; scene.add(sea, sea.target);
export const seaFill = new T.PointLight(0x2a8c98, 3, 7, 1.6); seaFill.position.set(0, 2.2, -3); scene.add(seaFill);
export const W1 = new T.PointLight(0xffa050, 0, 4.5, 1.5), W2 = W1.clone(), W3 = new T.PointLight(0xffb468, 0, 3.2, 1.5); W1.position.set(-1.45, 2.65, -.67); W2.position.set(1.45, 2.65, -.67); W3.position.set(1.72, 1.16, 1.72); scene.add(W1, W2, W3);
export const alarm = new T.SpotLight(0xff2a12, 0, 9, .8, .8, 1.3); alarm.position.set(0, 3.55, 2.7); scene.add(alarm, alarm.target); export const beacon = mesh(new T.SphereGeometry(.1, 24, 16), new T.MeshStandardMaterial({color: 0x501008, emissive: 0xff2a12, emissiveIntensity: 2}), 0, 3.62, 2.7); beacon.castShadow = false;
export const lamps = [-2, .67, 3.3].map(z => { mesh(box(.34, .1, 1), M.dark, 0, 3.78, z); halo(0xbfe8dc, 0, 3.66, z, 1.5); const t = mesh(box(.2, .05, .86, .02), new T.MeshStandardMaterial({color: 0x99aaa6, emissive: 0xd6fff0, emissiveIntensity: 0}), 0, 3.72, z); t.castShadow = false; return t; });
export const L1 = new T.PointLight(0xcdf5e6, 0, 9, 1.4), L2 = L1.clone(); L1.position.set(0, 3.4, -1.7); L2.position.set(0, 3.4, 2); scene.add(L1, L2);
export const pulse = new T.PointLight(0xff2a12, 0, 7, 1.4); pulse.position.set(0, 3.3, .4); scene.add(pulse);
export const beyond = new T.PointLight(0xdffff8, 0, 12, 1.2); beyond.position.set(0, 1.6, 5); scene.add(beyond);
export const outside = mesh(new T.CircleGeometry(1.9, 48), new T.MeshBasicMaterial({color: 0x000000}), 0, CY + .05, 4.6); outside.rotation.y = PI; outside.castShadow = false;
export const shaft = new T.Mesh(new T.CylinderGeometry(1.9, 1.3, 5.6, 48, 1, true), new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: {t: U.t, b: U.bio, k: {value: 1}}, vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'varying vec2 u;varying vec3 n,v;uniform float t,b,k;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),1.6);float s=.55+.45*sin(u.x*44.+t*.5)*sin(u.x*17.-t*.33);gl_FragColor=vec4(vec3(.1,.55,.62)*(.075+b*.06)*k*e*s*pow(max(1.-u.y,0.),1.7),1.);}'})); shaft.rotation.x = PI / 2; shaft.position.set(0, 1.55, -1.2); scene.add(shaft);
