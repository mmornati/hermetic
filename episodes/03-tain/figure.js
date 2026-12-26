// L'autre joueur, vu dans le miroir : une silhouette et sa lumière. Une bougie en 1923, une lampe de poche en 1983.
import * as T from 'three';
import { V, damp, PI, rnd } from '../../engine/core.js';
import { mesh, cyl } from '../../engine/build.js';
import { flameTo, flicker } from './room.js';

export function makeFigure(old, parent, M) {
  const g = new T.Group(), body = new T.Group(), F = { g, x: 0, z: .9, y: 0, tilt: 0, want: { x: 0, z: .9, y: 0, tilt: 0 } }; parent.add(g); g.add(body);
  const cloth = new T.MeshStandardMaterial({ color: old ? 0x2c3a44 : 0x7a2a44, roughness: .9 }), skin = new T.MeshStandardMaterial({ color: 0xc99a7c, roughness: .7 }), hair = new T.MeshStandardMaterial({ color: old ? 0x1b1714 : 0x120c0a, roughness: .6 });
  const pts = (old ? [[.2, .02], [.21, .4], [.2, .8], [.23, 1.1], [.24, 1.3], [.17, 1.42], [.07, 1.47]] : [[.23, .16], [.21, .4], [.16, .8], [.17, 1], [.2, 1.25], [.16, 1.39], [.06, 1.46]]).map(([a, b]) => new T.Vector2(a, b));
  const coat = mesh(new T.LatheGeometry(new T.SplineCurve(pts).getPoints(24), 36), cloth, 0, 0, 0, body); coat.scale.z = .68; for (const s of [-1, 1]) mesh(cyl(.05, .2, 12), hair, s * .09, .08, 0, body);
  mesh(cyl(.05, .1, 16), skin, 0, 1.48, 0, body); const head = mesh(new T.SphereGeometry(.105, 28, 22), skin, 0, 1.6, -.01, body); head.scale.set(.88, 1.12, .95);
  const hat = mesh(new T.SphereGeometry(.128, 28, 18, 0, 2 * PI, 0, PI * (old ? .62 : .56)), old ? cloth : M.velvet, 0, 1.615, .012, body); hat.scale.set(.95, 1.1, 1.05); if (!old) mesh(new T.TorusGeometry(.122, .012, 8, 36), M.gold, 0, 1.6, .012, body).rotation.x = PI / 2 - .1;
  // le bras tendu porte la lumière
  const arm = new T.Group(); arm.position.set(.2, 1.3, 0); body.add(arm); const up = mesh(cyl(.045, .46, 14), cloth, .02, -.13, -.18, arm); up.rotation.x = PI / 2 + .45; mesh(new T.SphereGeometry(.045, 16, 12), skin, .02, -.05, -.42, arm); const side = mesh(cyl(.045, .56, 14), cloth, -.41, -.27, 0, body); side.position.y = 1.03; side.position.x = -.23; side.rotation.z = -.1;
  if (old) {
    const torch = mesh(cyl(.026, .17, 18), M.iron, .02, -.05, -.48, arm); torch.rotation.x = PI / 2; const glow = mesh(new T.CircleGeometry(.032, 24), new T.MeshBasicMaterial({ color: new T.Color(6, 5.4, 4.2), side: T.DoubleSide }), .02, -.05, -.57, arm); glow.castShadow = false;
    F.light = new T.SpotLight(0xfff0d0, 34, 11, .42, .55, 1.4); F.light.position.set(.02, -.05, -.6); F.light.target.position.set(0, -.3, -4); const cone = new T.Mesh(new T.ConeGeometry(.95, 3.2, 36, 1, true).translate(0, -1.6, 0).rotateX(PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec3 q,n,v;void main(){q=position;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 q,n,v;void main(){float z=-q.z/3.2;float f=pow(abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(vec3(1.,.9,.7)*.16*f*pow(1.-z,1.6),1.);}' })); cone.position.copy(F.light.position); cone.renderOrder = 4; F.beam = new T.Group(); F.beam.position.copy(arm.position); body.add(F.beam); F.beam.add(F.light, F.light.target, cone);
  } else { const c = new T.Group(); c.position.set(.02, .0, -.43); arm.add(c); mesh(cyl(.06, .012, 24), M.gold, 0, 0, 0, c); mesh(cyl(.015, .13, 14), M.wax, 0, .07, 0, c); F.flame = flameTo(c, 0, .14, 0, .05); F.light = new T.PointLight(0xffa850, 2.6, 5, 1.5); F.light.position.set(0, .22, -.05); c.add(F.light); }
  F.arm = arm; F.k = rnd(9);
  F.step = (d, now) => { const w = F.want; F.x = damp(F.x, w.x, 5, d); F.z = damp(F.z, w.z, 5, d); let y = w.y; while (y - F.y > PI) y -= 2 * PI; while (y - F.y < -PI) y += 2 * PI; F.y = damp(F.y, y, 6, d); F.tilt = damp(F.tilt, w.tilt, 6, d); g.position.set(F.x, 0, F.z); g.rotation.y = F.y; body.position.y = Math.sin(now * 1.3 + F.k) * .006; arm.rotation.x = F.tilt * .5; if (F.beam) F.beam.rotation.x = F.tilt; if (F.flame) { flicker(F.flame, 1, now, d); F.light.intensity = 2.6 * (1 + .1 * Math.sin(now * 13)); } };
  return F;
}
// La lumière que ce joueur tient lui-même. Ses ombres suivent son regard.
export function ownLight(old, scene) {
  const l = old ? new T.SpotLight(0xffeed2, 30, 13, .5, .6, 1.35) : new T.PointLight(0xffb060, 1.1, 4.5, 1.6); scene.add(l); if (old) { scene.add(l.target); l.castShadow = true; l.shadow.mapSize.setScalar(1024); l.shadow.bias = -.001; l.shadow.normalBias = .02; l.shadow.radius = 3; l.shadow.camera.near = .25; }
  const side = V(0, 0, 0); l.follow = (cam, aim, far) => { side.set(.2, -.22, -.1).applyQuaternion(cam.quaternion); l.position.copy(cam.position).add(side); if (old) l.target.position.copy(cam.position).addScaledVector(aim, far).addScaledVector(side.set(0, 1, 0).applyQuaternion(cam.quaternion), far < 3 ? .28 : 0); }; return l;
}
