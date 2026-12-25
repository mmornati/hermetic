// Les postes : tuyaux, doseur, pupitre d'air, volets. Et le volant qui oriente la serre.
import * as T from 'three';
import { V, PI } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh, box, cyl, label, txt, act as touchable } from '../../engine/build.js';
import { paper, glyph, hot } from '../../engine/props.js';
import { station, look, read, items } from './props.js';
import { act, game } from '../../engine/game.js';
import { thing } from '../../engine/search.js';
import { t, lang } from '../../engine/i18n.js';
import { M } from './materials.js';
import { outline } from './plants.js';
import { AIR, OUTLETS, DRY, GAP, flow } from './rules.js';

export const ST = {
  water: { at: V(-3.5, 1.55, 0), n: V(1, .03, .02), w: 2.0, h: 1.5 }, dose: { at: V(3.5, 1.52, 0), n: V(-1, .03, .02), w: 2.0, h: 1.4 },
  air: { at: V(.42, 1.02, -3.25), n: V(0, .62, 1), w: 1.7, h: .95 }, shut: { at: V(-1.62, 1.45, 3.9), n: V(.42, .02, -1), w: 1.5, h: 1.2, max: 2.3 },
  ...station
};
const caps = k => t(k).toLocaleUpperCase(lang), group = (x, y, z, ry = 0, p = scene) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };

const board = (st, x, ry, w, h) => { const g = group(x, 1.55, 0, ry); touchable(mesh(box(w, h, .1, .04), M.white, 0, 0, 0, g), st); mesh(box(w + .06, h + .06, .05, .04), M.bench, 0, 0, -.045, g); for (const s of [-1, 1]) { mesh(cyl(.03, 1.6), M.brass, s * (w / 2 - .1), -.75, -.09, g); for (const u of [-1, 1]) mesh(cyl(.018, .03, 6), M.brass, s * (w / 2 - .06), u * (h / 2 - .06), .055, g).rotation.x = PI / 2; } return g; };

// 1. les tuyaux de verre
const glass = new T.MeshStandardMaterial({ color: 0xd8f0ea, transparent: true, opacity: .28, roughness: .05, metalness: .1, envMapIntensity: 5, depthWrite: false }), SZ = .3, WB = board('water', -3.62, PI / 2, 1.28, 1.28);
const inlet = mesh(cyl(.034, .16), M.brass, -SZ * 1.5 - .1, SZ + .03, .1, WB); inlet.rotation.z = PI / 2;
{ const l = label(.3, .09, 700, (g, w, h) => { g.fillStyle = '#2f6b8a'; g.fillRect(0, 0, w, h); txt(g, caps('room.tank'), w / 2, h / 2 + 2, 44, '#fff'); }, .05); l.position.set(-.47, .5, .056); WB.add(l); }
export const taps = OUTLETS.map(([i, side], k) => { const c = i % 3, r = Math.floor(i / 3), dx = side === 2 ? 1 : 0, dy = side === 4 ? -1 : 0, x = (c - 1) * SZ + dx * (SZ / 2 + .06), y = (1 - r) * SZ + .03 + dy * (SZ / 2 + .06);
  const p = mesh(cyl(.034, .12), k === DRY ? M.red : M.brass, x, y, .1, WB); if (dx) p.rotation.z = PI / 2; const l = label(.1, .1, 700, (g, w, h) => { g.fillStyle = k === DRY ? '#d8452a' : '#2f6b46'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill(); txt(g, 'ABCD'[k], w / 2, h / 2 + 3, 56, '#fff'); }, .1); l.material.transparent = true; l.position.set(x + dx * .11 + (dy ? .11 : 0), y, .06); WB.add(l); return p; });
export const pipes = Array.from({ length: 9 }, (_, i) => {
  const g = group((i % 3 - 1) * SZ, (1 - Math.floor(i / 3)) * SZ + .03, .1, 0, WB), water = new T.MeshStandardMaterial({ color: 0x1a5a78, roughness: .15, emissive: 0x2ec4ff, emissiveIntensity: 0, transparent: true, opacity: 0 }); mesh(box(SZ - .02, SZ - .02, .02, .02), M.dark, 0, 0, -.045, g).receiveShadow = true;
  const turn = new T.Group(); g.add(turn); g.turn = turn; g.water = water; g.wet = 0; g.k = 0; g.arms = [0, 1, 2, 3].map(k => { const a = new T.Group(); a.rotation.z = -k * PI / 2; turn.add(a); const o = mesh(cyl(.043, SZ / 2, 20), glass, 0, SZ / 4, 0, a), q = mesh(cyl(.03, SZ / 2, 14), water, 0, SZ / 4, 0, a), c = mesh(cyl(.05, .03, 20), M.brass, 0, SZ / 2 - .025, 0, a); o.castShadow = q.castShadow = false; c.castShadow = true; o.renderOrder = 1; return a; });
  mesh(new T.SphereGeometry(.052, 20, 14), glass, 0, 0, 0, turn).castShadow = false; mesh(new T.SphereGeometry(.034, 16, 12), water, 0, 0, 0, turn).castShadow = false; thing(hot(SZ, SZ, .16, 0, 0, .03, g), 'water', i === GAP ? 'gap' : 'pipes', () => i === GAP && !game.state.fitted ? look('gap')() : act('pipe', i)); return g;
});
// base : le tuyau tel que dessiné, tourné ensuite d'autant de quarts de tour que nécessaire
export function setPipes(p, now, fitted) { const { wet } = flow(fitted ? p : p.map((m, i) => i === GAP ? 0 : m)); pipes[GAP].turn.visible = !!fitted; pipes.forEach((g, i) => { if (g.mask !== p[i]) { let q = 0, m = g.mask; while (m !== undefined && m !== p[i] && q < 4) { m = (m << 1 | m >> 3) & 15; q++; } if (now || g.mask === undefined || q > 3) { g.k = 0; g.turn.rotation.z = 0; g.base = p[i]; g.arms.forEach((a, k) => { a.visible = !!(p[i] >> k & 1); }); } else g.k -= q; g.mask = p[i]; } g.wet = wet.has(i) ? 1 : 0; }); }
paper(WB, { title: () => caps('room.watering'), x: -.92, y: .02, z: .02, board: M.bench, clip: M.brass, st: 'water', open: read('sheet'), ink: '#2f6b46' }); mesh(box(.3, .05, .03), M.bench, -.72, .02, 0, WB);

// 2. le doseur : une colonne par silhouette de feuille
const DB = board('dose', 3.62, -PI / 2, 1.36, 1.2); export const knobs = [];
for (let i = 0; i < 4; i++) {
  const x = -.48 + i * .32; const ic = label(.25, .3, 700, (g, w, h) => { g.fillStyle = '#e4ecd6'; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h * .9); g.scale(h * .78, -h * .78); g.beginPath(); outline[i](g); g.closePath(); g.fillStyle = '#2f6b46'; g.fill(); g.restore(); }, .06); ic.position.set(x, .38, .056); DB.add(ic);
  const lamps = label(.25, .06, 700, (g, w, h) => { const d = game.state?.doses[i] || 0; g.fillStyle = '#16201a'; g.fillRect(0, 0, w, h); for (let k = 0; k < 6; k++) { g.fillStyle = k < d ? '#ffd27a' : '#3a463c'; g.beginPath(); g.arc(w * (k + .7) / 6.4, h / 2, h * .3, 0, 7); g.fill(); } }, 1); lamps.position.set(x, .17, .056); DB.add(lamps);
  const k = group(x, -.02, .07, 0, DB); mesh(cyl(.085, .07, 32), M.dark, 0, 0, 0, k).rotation.x = PI / 2; mesh(cyl(.07, .1, 10), M.brass, 0, 0, .02, k).rotation.x = PI / 2; mesh(box(.014, .06, .02, .004), M.red, 0, .035, .07, k); hot(.3, .3, .14, x, -.02, .1, DB, 'dose', () => act('dose', i));
  const num = label(.12, .1, 700, (g, w, h) => { g.fillStyle = '#16201a'; g.fillRect(0, 0, w, h); txt(g, game.state?.doses[i] ?? 0, w / 2, h / 2 + 3, 60, '#ffe6b0'); }, .7); num.position.set(x, -.19, .056); DB.add(num); k.show = () => { lamps.redraw(); num.redraw(); }; knobs.push(k);
}
export const feeder = group(0, -.42, .08, 0, DB); mesh(box(.62, .14, .06, .03), M.dark, 0, 0, -.02, feeder); const fb = mesh(box(.52, .1, .07, .03), M.red, 0, 0, .03, feeder); feeder.b = fb; { const l = label(.44, .07, 800, (g, w, h) => { txt(g, caps('room.feed'), w / 2, h / 2 + 3, 50, '#fff'); }, .4); l.material.transparent = true; l.position.set(0, 0, .037); fb.add(l); } hot(.62, .16, .16, 0, 0, .04, feeder, 'dose', () => act('feed'));

// 3. le pupitre d'air, sous la planète
const AB = group(.42, .86, -3.42); mesh(box(1.5, .8, .4, .04), M.white, 0, -.44, -.05, AB); const top = new T.Group(); top.rotation.x = .5; AB.add(top); touchable(mesh(box(1.62, .08, .62, .03), M.bench, 0, 0, 0, top), 'air');
export const airKeys = [0, 1, 2, 3].map(i => { const x = -.62 + i * .21, m = new T.MeshStandardMaterial({ color: 0xf3ecd8, roughness: .35, emissive: 0xffb85a, emissiveIntensity: 0 }); mesh(cyl(.092, .04, 36), M.brass, x, .05, .08, top); const k = mesh(cyl(.078, .06, 36), m, x, .075, .08, top); k.lit = 0; const l = label(.1, .1, 900, (g, w, h) => glyph(g, i, w / 2, h / 2, 26, '#24382c', 9), 0); l.material.transparent = true; l.rotation.x = -PI / 2; l.position.y = .0305; k.add(l); touchable(k, 'air', () => act('air', i)); return k; });
export const airShow = label(.76, .15, 700, (g, w, h) => { g.fillStyle = '#16201a'; g.fillRect(0, 0, w, h); const on = !game.state?.air, k = game.state?.keys || []; for (let i = 0; i < AIR.length; i++) { const x = w * (i + .5) / AIR.length; if (on && k[i] !== undefined) glyph(g, k[i], x, h / 2, 24, '#ffd27a', 7); else { g.fillStyle = on ? '#8a7a50' : '#36403a'; g.fillRect(x - 16, h / 2 + 22, 32, 5); } } }, 1); airShow.rotation.x = -PI / 2; airShow.position.set(-.31, .043, -.15); top.add(airShow);

// le volant qui oriente la serre
export const helm = group(-.98, 1.12, -3.15, .3); mesh(cyl(.045, 1.05), M.brass, -.98, .55, -3.22); mesh(cyl(.17, .05, 32), M.white, -.98, .04, -3.22); export const rim = new T.Group(); helm.add(rim);
mesh(new T.TorusGeometry(.24, .022, 14, 56), M.bench, 0, 0, 0, rim); for (let k = 0; k < 8; k++) { const a = k * PI / 4, s = mesh(cyl(.011, .34, 10), M.brass, Math.sin(a) * .17, Math.cos(a) * .17, 0, rim); s.rotation.z = -a; mesh(new T.SphereGeometry(.022, 14, 10), M.bench, Math.sin(a) * .34, Math.cos(a) * .34, 0, rim); } mesh(cyl(.05, .09, 24), M.brass, 0, 0, 0, rim).rotation.x = PI / 2;

// 4. les volets
const SB = group(-1.55, 1.45, 3.95, PI - .4), panel = () => look(game.state.handle ? 'panel' : 'socket')(); thing(mesh(box(.86, .96, .1, .04), M.white, 0, 0, 0, SB), 'shut', 'panel', panel); const socket = group(.36, -.62, .02, 0, SB); mesh(box(.22, .2, .1, .03), M.bench, 0, 0, 0, socket); mesh(box(.07, .07, .02, .004), M.rubber, 0, 0, .055, socket); thing(hot(.3, .28, .2, 0, 0, .04, socket), 'shut', 'panel', panel); export const fitted = group(0, 0, .16, 0, socket); { const c = items.crank(); c.rotation.x = PI / 2; c.position.set(.09, 0, 0); c.scale.setScalar(.18); fitted.add(c); } mesh(box(.92, 1.02, .05, .04), M.bench, 0, 0, -.045, SB);
{ const l = label(.7, .1, 700, (g, w, h) => { g.fillStyle = '#2f6b46'; g.fillRect(0, 0, w, h); txt(g, caps('room.shutters'), w / 2, h / 2 + 3, 54, '#fff'); }, .06); l.position.set(0, .39, .056); SB.add(l); }
export const slats = Array.from({ length: 9 }, (_, i) => { const g = group((i % 3 - 1) * .24, .17 - Math.floor(i / 3) * .24, .06, 0, SB); mesh(box(.22, .22, .04, .02), M.dark, 0, 0, 0, g);
  const l = label(.18, .18, 600, (c, w, h) => { const st = game.state, on = !!st?.handle, shut = on && st.shut >> i & 1; c.fillStyle = shut ? '#0d130f' : on ? '#ffd98a' : '#8b8f84'; c.fillRect(0, 0, w, h); c.fillStyle = shut ? '#3c4a40' : '#00000022'; for (let k = 0; k < 5; k++) c.fillRect(8, 10 + k * (h - 14) / 5, w - 16, shut ? 14 : 4); }, .9); l.position.z = .024; g.add(l); g.l = l; g.z = .06; thing(g, 'shut', 'panel', () => game.state.handle ? act('shutter', i) : panel()); return g; });
