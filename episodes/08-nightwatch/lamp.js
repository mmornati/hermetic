// La lampe du gardien, seule vraie lumière du musée : en main, éteinte, ou posée sur un support. À deux, il y en a deux.
import * as T from 'three';
import { S, V, PI, damp, clamp, touch } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh, cyl } from '../../engine/build.js';
import { C, aim } from '../../engine/player.js';
import { M, ROOMS, roomAt } from './materials.js';
import { LAMP } from './rules.js';

// Où se pose la lampe, et ce qu'elle regarde
export const SPOTS = { 1: [V(...LAMP), V(-4.6, 1.9, -.1), 56], 2: [V(1.35, 1.72, -5.72), V(-4.4, 1.5, -5.93), 26], 3: [V(-4.2, 1.5, .55), V(4.6, 2.3, -1.2), 50], 4: [V(-9.86, 1.62, -.62), V(-7.2, .9, -3.6), 26], 5: [V(8.45, 1.5, -1.12), V(6.2, .7, -3.2), 20] };
const beamM = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying float h;varying vec3 n,v;void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float k;varying float h;varying vec3 n,v;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),2.4);gl_FragColor=vec4(vec3(1.,.78,.5)*k*e*pow(h,3.2),1.);}' });

export function makeLamp(shadows) {
  const light = new T.SpotLight(0xffd9a4, 0, 0, .62, .6, 1.25), near = new T.PointLight(0xffcf98, 0, 5.5, 1.4), g = new T.Group(), target = V(0, 1, -1), at = V(0, 0, 0), dir = V(0, 0, -1), side = V(0, 0, 0);
  light.castShadow = shadows; light.shadow.mapSize.setScalar(touch ? 1024 : 2048); light.shadow.bias = -.0008; light.shadow.normalBias = .025; light.shadow.radius = 4; light.shadow.camera.near = .12; light.shadow.camera.far = 16; scene.add(light, light.target, near, g);
  // la lanterne qu'on voit posée : une boîte de laiton, une anse, un œil
  mesh(cyl(.075, .15, 24, .085), M.brass, 0, 0, 0, g); mesh(cyl(.03, .06, 20, .07), M.brass, 0, .1, 0, g); mesh(cyl(.09, .02, 24), M.black, 0, -.085, 0, g); const loop = mesh(new T.TorusGeometry(.07, .006, 8, 28), M.black, 0, .17, 0, g), eye = mesh(new T.SphereGeometry(.052, 24, 16), new T.MeshBasicMaterial({ color: 0xffe9c4 }), 0, 0, .07, g); eye.scale.z = .5; loop.castShadow = eye.castShadow = false; g.traverse(o => { o.castShadow = false; });
  const beam = new T.Mesh(new T.CylinderGeometry(.05, 1.75, 3.6, 40, 1, true).translate(0, -1.8, 0).rotateX(-PI / 2), beamM()); beam.position.z = .09; beam.frustumCulled = false; g.add(beam); beam.renderOrder = 6;
  const far = V(0, 0, 0), L = { light, near, g, at, dir, on: 0, remote: null };
  // mode : -1 éteinte, 0 en main, sinon le numéro du support
  L.step = (d, mode, held, flicker = 1) => {
    const spot = SPOTS[mode]; let power = 0, angle = .62; g.visible = !!spot || !held && mode === 0 && !!L.remote;
    if (spot) { at.copy(spot[0]); target.copy(spot[1]); dir.copy(target).sub(at).normalize(); power = spot[2]; angle = .8; }
    else if (held) { side.set(Math.cos(C.y), 0, -Math.sin(C.y)); at.copy(C.p).addScaledVector(side, .34); at.y -= .2; dir.lerp(aim, 1 - Math.exp(-12 * d)).normalize(); target.copy(C.p).addScaledVector(dir, 4); dir.copy(target).sub(at).normalize(); const [x0, x1, z0, z1] = ROOMS[roomAt(at.x)], wall = Math.min((dir.x > 0 ? x1 - at.x : at.x - x0) / Math.abs(dir.x), (dir.z > 0 ? z1 - at.z : at.z - z0) / Math.abs(dir.z), dir.y < 0 ? at.y / -dir.y : 9), near = clamp((S.focus && L.point ? Math.min(wall, C.p.distanceTo(L.point)) : wall) / 4.2, .2, 1); power = mode < 0 ? 0 : 30 * near; }
    else if (L.remote) { at.lerp(far.fromArray(L.remote.p), 1 - Math.exp(-7 * d)); dir.lerp(far.fromArray(L.remote.d), 1 - Math.exp(-7 * d)).normalize(); target.copy(at).addScaledVector(dir, 4); power = mode < 0 ? 0 : 24; }
    L.on = damp(L.on, power ? 1 : 0, power ? 16 : 22, d); light.intensity = damp(light.intensity, power * flicker, 14, d); light.angle = damp(light.angle, angle, 10, d); light.position.copy(at); light.target.position.copy(at).addScaledVector(dir, 4); near.position.copy(at).addScaledVector(dir, held && !spot ? .25 : .5); near.intensity = light.intensity * .034;
    eye.visible = power > 0; if (g.visible) { g.position.copy(at); g.lookAt(target); } beam.visible = g.visible; beam.material.uniforms.k.value = light.intensity / 50 * .09;
  };
  // à quel point ce point est dans le faisceau, de 0 à 1
  const v = V(0, 0, 0); L.sees = p => { v.copy(p).sub(at); const l = v.length(); return L.on * T.MathUtils.smoothstep(v.dot(dir) / l, Math.cos(light.angle), Math.cos(light.angle * .55)) * (l < 9 ? 1 : 0); };
  return L;
}
