// La cabine du navire : bois, acier peint, une lampe qui balance, et de grandes vitres sur la nuit.
import * as T from 'three';
import { PI, rnd } from '../../../../engine/core.js';
import { scene } from '../../../../engine/render.js';
import { mesh, box, cyl, halo, decal, pbr, tex, canvas } from '../../../../engine/build.js';
import { t } from '../../../../engine/i18n.js';

const std = o => new T.MeshStandardMaterial({ metalness: .1, roughness: .8, ...o });
const wood = canvas(512, 512, (g, w, h) => {
  g.fillStyle = '#6b3f22'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { const y = rnd(h), l = rnd(.13, .02); g.strokeStyle = Math.random() < .6 ? `rgba(38,18,8,${l * 2.6})` : `rgba(214,150,92,${l})`; g.lineWidth = rnd(2.6, .5); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rnd(9, -9), w * .7, y + rnd(9, -9), w, y); g.stroke(); }
  for (let i = 0; i < 4; i++) { g.fillStyle = '#1b0c05'; g.fillRect(0, i * h / 4, w, 3); g.fillStyle = 'rgba(255,205,150,.12)'; g.fillRect(0, i * h / 4 + 3, w, 2); }
});
const planks = (x, y) => tex(wood, x, y);
export const M = {
  wall: std({ map: planks(2, 1.6), roughness: .55 }), floor: std({ map: planks(3, 3), color: 0x8a7a6c, roughness: .5 }), table: std({ map: planks(1, .5), color: 0xffe3c8, roughness: .4 }),
  steel: std({ ...pbr('paint', 1.2), color: 0x8fa39b }), dark: std({ ...pbr('paint', 1), color: 0x26383b }), pipe: std({ ...pbr('steel', 1, 3), color: 0xb9c4c0 }), brass: std({ ...pbr('steel'), color: 0xe0a04a, envMapIntensity: 1.8 }),
  red: std({ ...pbr('paint'), color: 0xd23318 }), white: std({ ...pbr('paint', .6), color: 0xdfe3d4 }), rubber: std({ color: 0x0c1112, roughness: .7 }), cloth: std({ color: 0xc9682a, roughness: 1 }), hull: std({ ...pbr('hull', 1.5, 1), color: 0x9fb0a8 })
};
// ce qui bouge quand on fouille : la bouée, les cirés, la carte, le registre
export const ring = new T.Group(), coats = [new T.Group(), new T.Group()], chart = new T.Group(), book = new T.Group();
export const HX = 2.3, FZ = -2.35, BZ = 2.4, H = 2.45, SILL = 1.22, HEAD = 2.2;
{
  const D = BZ - FZ, mz = (BZ + FZ) / 2;
  mesh(new T.PlaneGeometry(HX * 2, D), M.floor, 0, 0, mz).rotation.x = -PI / 2; mesh(new T.PlaneGeometry(HX * 2, D), M.white, 0, H, mz).rotation.x = PI / 2;
  for (const s of [-1, 1]) {
    mesh(box(.1, H, D), M.wall, s * (HX + .05), H / 2, mz); mesh(box(.06, .09, D), M.brass, s * (HX - .02), .98, mz); mesh(box(.05, .16, D), M.dark, s * (HX - .02), .08, mz);
    for (let i = 0; i < 3; i++) mesh(box(.12, H, .1), M.dark, s * (HX - .05), H / 2, FZ + .1 + i * (D - .2) / 2);
  }
  // façade : appui, linteau, montants
  mesh(box(HX * 2, SILL, .1), M.wall, 0, SILL / 2, FZ - .05); mesh(box(HX * 2, H - HEAD, .14), M.steel, 0, (H + HEAD) / 2, FZ - .05); mesh(box(HX * 2, .07, .2), M.brass, 0, SILL, FZ + .02);
  for (const x of [-HX + .05, -.78, .78, HX - .05]) mesh(box(.11, HEAD - SILL + .1, .13), M.steel, x, (HEAD + SILL) / 2, FZ);
  for (const x of [-1.5, 0, 1.5]) mesh(box(1.4, .03, .05), M.rubber, x, SILL + .05, FZ + .02);
  // fond : porte, hublot, casiers, couchette
  mesh(box(HX * 2, H, .1), M.wall, 0, H / 2, BZ + .05); mesh(box(.86, 2, .08, .06), M.steel, -.9, 1.02, BZ - .02); mesh(new T.TorusGeometry(.19, .035, 14, 40), M.brass, -.9, 1.5, BZ - .07); mesh(new T.CircleGeometry(.18, 32), std({ color: 0x04090d, roughness: .08, envMapIntensity: 3 }), -.9, 1.5, BZ - .068).rotation.y = PI; mesh(cyl(.02, .24, 12), M.brass, -.58, 1, BZ - .1).rotation.z = PI / 2;
  for (let i = 0; i < 3; i++) { mesh(box(.42, 1.9, .4, .02), M.steel, .45 + i * .46, .95, BZ - .22); if (i < 2) continue; mesh(box(.03, .16, .03), M.brass, .3 + i * .46, 1, BZ - .43); for (let k = 0; k < 4; k++) mesh(box(.24, .012, .02), M.dark, .45 + i * .46, 1.6 + k * .05, BZ - .42); }
  // bouée, ciré, gilets
  ring.position.set(HX - .1, 1.72, 1.35); ring.rotation.y = -PI / 2; scene.add(ring); mesh(new T.TorusGeometry(.26, .075, 18, 48), M.cloth, 0, 0, 0, ring); for (let i = 0; i < 4; i++) { const s = mesh(new T.TorusGeometry(.26, .08, 18, 12, .4), M.white, 0, 0, 0, ring); s.rotation.z = i * PI / 2 + .6; }
  const patch = decal(.42, .42, 700, (g, w, h) => { g.fillStyle = '#d9d3b8'; g.beginPath(); g.arc(w / 2, h / 2, w * .49, 0, 7); g.fill(); g.fillStyle = '#a8361c'; g.font = '700 46px "Saira Condensed",Arial Narrow,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t('cabin.ship'), w / 2, h / 2, w * .8); g.fillRect(w * .2, h * .64, w * .6, 4); g.fillRect(w * .2, h * .35, w * .6, 4); }, 1); patch.position.z = .075; ring.add(patch);
  coats.forEach((c, i) => { c.position.set(-HX + .13, 1.9, 1.15 + i * .4); scene.add(c); mesh(box(.12, .95, .32, .055), M.cloth, 0, -.6, 0, c); mesh(box(.14, .1, .2, .045), M.cloth, 0, -.08, 0, c); mesh(box(.02, .16, .2, .008), M.cloth, .065, -.78, 0, c); mesh(box(.025, .03, .2, .006), M.dark, .068, -.7, 0, c); mesh(cyl(.012, .12, 8), M.brass, -HX + .08, 1.95, 1.15 + i * .4).rotation.z = PI / 2; });
  // table à cartes, derrière à gauche
  mesh(box(.8, .06, 1), M.table, -1.75, .8, .55); for (const x of [-2.05, -1.45]) for (const z of [.12, .98]) mesh(box(.05, .78, .05), M.dark, x, .39, z);
  chart.position.set(-1.75, .835, .55); chart.rotation.y = .12; scene.add(chart); mesh(new T.PlaneGeometry(.66, .84), std({ map: tex(canvas(512, 640, (g, w, h) => { g.fillStyle = '#e6dfc4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4e8a94'; for (let k = 0; k < 13; k++) { g.lineWidth = k % 4 ? 1.5 : 3; g.globalAlpha = .75; g.beginPath(); for (let a = 0; a <= 6.3; a += .1) { const r = 22 + k * 24; g.lineTo(w * .55 + Math.cos(a) * r * (1 + .2 * Math.sin(a * 3 + k * .2)), h * .52 + Math.sin(a) * r * (1.05 + .12 * Math.cos(a * 2))); } g.stroke(); } g.globalAlpha = 1; g.strokeStyle = '#c03a1c'; g.lineWidth = 5; g.beginPath(); g.moveTo(w * .51, h * .49); g.lineTo(w * .59, h * .55); g.moveTo(w * .59, h * .49); g.lineTo(w * .51, h * .55); g.stroke(); })), roughness: .9 }), 0, 0, 0, chart).rotation.x = -PI / 2;
  mesh(cyl(.045, .1), M.white, -1.98, .88, .22); mesh(new T.TorusGeometry(.03, .008, 8, 20), M.white, -1.93, .89, .22); book.position.set(-1.5, .85, .85); book.rotation.y = 1.2; scene.add(book); mesh(box(.2, .04, .28, .008), M.red, 0, 0, 0, book); mesh(box(.185, .03, .285, .004), M.white, .004, 0, 0, book); mesh(box(.1, .003, .06), M.brass, 0, .021, -.05, book);
  // plafond : barrots, tuyaux
  for (let i = 0; i < 4; i++) mesh(box(HX * 2, .13, .1), M.steel, 0, H - .06, FZ + .6 + i * 1.15); for (const [x, r, m] of [[-1.7, .04, M.pipe], [-1.58, .025, M.brass], [1.75, .05, M.pipe]]) mesh(cyl(r, D, 14), m, x, H - .19, mz).rotation.x = PI / 2;
  mesh(cyl(.1, .42), M.red, HX - .16, .42, 1.95); mesh(cyl(.03, .1), M.dark, HX - .16, .68, 1.95);
  const name = decal(1.3, .24, 340, (g, w, h) => { g.fillStyle = '#e8c98c'; g.font = `700 ${h * .85}px "Saira Condensed",Arial Narrow,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t('cabin.ship'), w / 2, h * .55, w * .96); }, 12); name.position.set(.1, 2.31, FZ + .03);
}
// la lampe du plafond, seule lumière chaude : elle balance avec la houle
export const LX = -1.12;
export const lamp = new T.Group(); lamp.position.set(LX, H - .1, -.75); scene.add(lamp);
mesh(cyl(.008, .2, 8), M.rubber, 0, -.1, 0, lamp); { const shade = mesh(new T.CylinderGeometry(.05, .19, .15, 40, 1, true), M.brass.clone(), 0, -.26, 0, lamp); shade.material.side = T.DoubleSide; shade.castShadow = false; }
export const bulb = mesh(new T.SphereGeometry(.05, 24, 16), std({ color: 0xffe0b0, emissive: 0xffa040, emissiveIntensity: 6 }), 0, -.31, 0, lamp); bulb.castShadow = false;
export const glow = halo(0xff9a3c, LX, H - .42, -.75, 1); glow.material.opacity = .4;
export const light = new T.PointLight(0xffb468, 9, 8, 1.5); light.position.set(0, -.42, 0); light.castShadow = true; light.shadow.mapSize.set(512, 512); light.shadow.bias = -.002; light.shadow.normalBias = .03; light.shadow.camera.near = .15; lamp.add(light);
export const cold = new T.SpotLight(0x6f9fc4, 14, 9, 1, .8, 1.2); cold.position.set(0, 2.6, -4.4); cold.target.position.set(0, .4, .5); scene.add(cold, cold.target);
export const deep = new T.PointLight(0x2a7dff, 0, 9, 1.2); deep.position.set(0, 1.25, FZ - .5); scene.add(deep);
