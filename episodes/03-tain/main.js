// Tain, épisode 3 : deux salles, un miroir, et ce qui passe de l'une à l'autre. La même page sert aux deux joueurs.
import * as T from 'three';
import { S, V, PI, damp, later, time } from '../../engine/core.js';
import { scene, cam, environment, grade } from '../../engine/render.js';
import { canvas, tex } from '../../engine/build.js';
import { paper, hot } from '../../engine/props.js';
import { C, aim, setup, leave, focus } from '../../engine/player.js';
import { setupHud, say, hush, read, speak } from '../../engine/hud.js';
import { setupMind } from '../../engine/mind/index.js';
import { sound } from '../../engine/sound.js';
import { launch, act, game, send } from '../../engine/game.js';
import { session } from '../../engine/net/session.js';
import { t } from '../../engine/i18n.js';
import * as rules from './rules.js';
import { minds } from './mind.js';
import { SIZE, AT } from './size.js';
import { U } from './materials.js';
import { makeRoom } from './room.js';
import { candleAt } from './furniture.js';
import { makeFigure, ownLight } from './figure.js';
import { far, glass, glassU, ripple, stepGlass } from './glass.js';

const old = session.role === rules.AFTER, { Z0, Z1 } = SIZE, HOME = V(0, 1.58, .95), HAND = V(0, 1.5, Z0);
grade(old ? { dark: [.86, .98, 1.1], light: [1.04, 1, .95], sat: .98, edge: 1.1, fringe: .006, exposure: 1.12, glow: .4 } : { dark: [1.02, .96, .95], light: [1.06, 1, .9], sat: 1.1, edge: .9, fringe: .005, exposure: 1, glow: .4 });

// Ma salle, et la sienne retournée de l'autre côté du plan du miroir. Chacune a ses lumières et ses reflets.
const WARM = [0x1c120a, [[0xffc27a, 9, 0, 6, 0, 3, .1, 3], [0xff7a30, 7, -7, .5, 0, .1, 2, 3], [0x6a3a1c, 1, 0, -5, 0, 10, .1, 10], [0x1d5a4a, .8, 7, 1, 0, .1, 4, 9], [0xffd9a0, 1.6, 0, 1, 7, 8, 1, .1]], .55], COLD = [0x0c1216, [[0xa8d8f0, 6, 7, 2, -2, .1, 4, 3], [0x36454c, 1, 0, 6, 0, 9, .1, 9], [0x2a2a24, 1, 0, -5, 0, 10, .1, 10]], .8];
const light = o => { environment(...(o ? COLD : WARM)); return [scene.environment, scene.environmentIntensity]; }, theirs = light(!old), mine = light(old); [scene.environment, scene.environmentIntensity] = mine; [far.environment, far.environmentIntensity] = theirs;
export const A = makeRoom(old), B = makeRoom(!old); scene.add(A.root); far.add(B.root); B.root.scale.z = -1; B.root.position.z = 2 * Z0;
const ghost = makeFigure(!old, B.root, B.M), lamp = ownLight(old, scene);

// La fiche de chaque poste, à côté de ce qu'elle explique.
const M = A.M, sheet = (i, st, x, y, z, ry = 0, rx = 0, w = .26, h = .36) => { const p = paper(scene, { title: () => t('room.papers.' + i), seed: i, x, y, z, w, h, board: M.dark, clip: M.gold, st, open: () => read(i), ink: old ? '#4a5a5e' : '#8a1f2a' }); p.rotation.set(rx, ry, 0); return p; };
const papers = [sheet(0, 'candle', 1.5, .68, Z0 + .34, -.25, -.12), sheet(1, 'clock', AT.clock[0] + .75, 1.5, Z1 - .06, PI), sheet(2, 'hide', AT.table[0] - .02, .97, AT.table[1] - .28, .15, -.16), sheet(3, 'date', AT.desk[0] - .3, .93, AT.desk[1] + .8, -PI / 2 - .35, -.1, .22, .3)];

let picked = null;
const pick = i => { if (old || game.state.stage !== 2) return; picked = picked === i ? null : i; sound.click(); A.put(game.state.hidden, false, picked); if (picked !== null) { hush(); speak([t('room.picked.' + i)]); later(.7, () => S.focus === 'hide' && picked !== null && leave()); } };
const place = p => { if (old) { hush(); sound.step(); return speak([t('look.' + p)]); } if (picked === null) { hush(); say('pickFirst'); return focus('hide'); } const i = picked; picked = null; act('hide', [i, p]); };
const touchHand = () => { if (game.state.stage !== 3) return; act('hand'); };

for (let i = 0; i < rules.CANDLES; i++) { const c = candleAt(i); hot(.5, .62, .3, c.x, c.y + .2, c.z + .05, scene, 'candle', () => act('flame', i)); }
hot(.62, .62, .2, AT.clock[0], 1.86, Z1 - .42, scene, 'clock', () => act('wind')); hot(.26, .8, .3, AT.clock[0] - .385, 1.34, Z1 - .4, scene, 'clock', () => act('strike')); hot(.6, 1.4, .4, AT.clock[0], .8, Z1 - .3, scene, 'clock');
A.trays.forEach((o, i) => hot(.19, .2, .24, AT.table[0] + o.position.x, .85, AT.table[1] + o.position.z, scene, 'hide', () => pick(i))); hot(.86, .1, .86, AT.table[0], .7, AT.table[1], scene, 'hide');
A.wheels.forEach((w, i) => { const x = w.position.x, half = i === 2 ? .165 : .075; hot(.3, .34, half * 2, AT.desk[0] - .1, .99, AT.desk[1] + x, scene, 'date', () => act('wheel', i)); }); hot(.7, .5, 1.5, AT.desk[0] + .05, .5, AT.desk[1], scene, 'date');

const CARD = [V(-3.05, .75, -.3), V(2.95, 1.35, 1.35), V(1.95, old ? .9 : 1.75, 3.2), V(AT.floor[0], .15, AT.floor[1])], hiding = () => game.state.stage === 2;
setup({
  home: HOME, stations: {
    candle: { at: V(0, .78, Z0 + .16), n: V(0, .32, 1), w: 3.45, h: 1.1, max: 3.8 }, clock: { at: V(AT.clock[0] + .16, 1.62, Z1 - .3), n: V(.06, 0, -1), w: 1.2, h: 1.3, max: 2.4 },
    hide: { at: V(AT.table[0], .86, AT.table[1]), n: V(.42, .75, 1), w: .95, h: .75, max: 1.6 }, date: { at: V(AT.desk[0] - .02, .98, AT.desk[1] + .04), n: V(-1, .42, 0), w: 1.98, h: .7, max: 3 }
  },
  onKey(st, k) { const i = k - 1; if (st === 'candle' && /^[1-5]$/.test(k)) act('flame', i); else if (st === 'clock') { if (k === '1') act('wind'); else if (k === 'l') act('strike'); } else if (st === 'hide' && /^[1-3]$/.test(k)) pick(i); else if (st === 'date' && /^[1-5]$/.test(k)) act('wheel', i); }
});
setupHud({ papers, spots: [['candle', V(0, 1.14, Z0 + .2)], ['clock', V(AT.clock[0], 2.42, Z1 - .2)], ['hide', V(AT.table[0], 1.14, AT.table[1])], ['date', V(AT.desk[0] - .1, 1.36, AT.desk[1])]], tools: [...rules.PLACES.map((p, i) => [p, CARD[i], () => place(i), hiding]), ['hand', V(0, 1.75, Z0), touchHand, () => game.state.stage === 3]] });
setupMind(minds[session.role]);

// Les mains posées sur le verre : la mienne à droite, l'autre en face.
const print = tex(canvas(256, 320, g => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(124, 214, 58, 64, 0, 0, 7); g.fill(); g.lineCap = 'round'; g.strokeStyle = '#fff'; for (const [x, y, X, Y, w] of [[84, 170, 62, 84, 27], [110, 158, 103, 44, 28], [138, 158, 146, 48, 28], [164, 172, 188, 90, 25], [80, 232, 26, 176, 29]]) { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); } }));
const hands = [.22, -.22].map(x => { const o = new T.Mesh(new T.PlaneGeometry(.3, .375), new T.MeshBasicMaterial({ map: print, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, color: new T.Color(...(x > 0 ? [1.6, 1.1, .6] : [.7, 1.2, 1.6])) })); o.position.set(x, HAND.y - .08, Z0 + .012); scene.add(o); o.want = 0; return o; });

function change(s, prev, ev, who) {
  const me = who === session.role; if (s.stage !== 2) picked = null; A.show(s, false, picked); B.show(s); papers.forEach((p, i) => { p.visible = i <= s.stage; }); const bit = old ? 2 : 1; hands[0].want = s.hands & bit ? 1 : 0; hands[1].want = s.hands & (3 - bit) ? 1 : 0;
  if (ev === 'flame') { const i = [0, 1, 2, 3, 4].find(i => rules.lit(s.flames, i) !== rules.lit(prev.flames, i)); sound.puff(); ripple(candleAt(i).x, .85, .35); }
  if (ev === 'clear') { sound.puff(); sound.shine(); ripple(0, 1.2, 1); if (S.focus === 'candle') later(.8, leave); later(1, () => { if (S.focus) return; C.ty = Math.round(C.ty / (2 * PI)) * 2 * PI; C.tx = 0; }); say('clear'); }
  if (ev === 'wind') sound.ratchet(); if (ev === 'strikeBad' || ev === 'strikeMirror') { A.clock.pull = B.clock.pull = 1; sound.clunk(); hush(); say(ev); }
  if (ev === 'struck') { A.clock.pull = B.clock.pull = 1; sound.bell(3); ripple(0, 1.5, .8); later(2, () => S.focus === 'clock' && leave()); say('struck'); }
  if (ev === 'hideGood') { sound.step(); later(.5, () => ripple(0, 1.4, .5)); hush(); say('hideGood'); }
  if (ev === 'hideBad') { const i = s.hidden.findIndex((p, i) => p !== prev.hidden[i]); sound.step(); later(.5, () => { sound.low(); ripple(0, 1.4, .7); }); hush(); if (old) speak([t(`lost.${s.hidden[i]}`)]); else say('hideBad'); }
  if (ev === 'hideFull' && me) { hush(); say('hideFull'); } if (ev === 'kept') { sound.shine(); ripple(0, 1.5, 1); say('kept'); if (old) later(1.6, () => S.stage === 3 && !S.focus && focus('date')); }
  if (ev === 'wheel') sound.click(); if (ev === 'cold') { sound.low(); hush(); say(me ? 'cold' : 'coldOther'); }
  if (ev === 'hand') { sound.drop(); ripple(me ? .22 : -.22, 1.45, .6); if (me) { leave(); C.ty = Math.round(C.ty / (2 * PI)) * 2 * PI; C.tx = 0; } hush(); say(me ? 'handMine' : 'handTheirs'); clearTimeout(change.off); if (me) change.off = setTimeout(() => S.stage === 3 && act('off'), 9000); }
  if (ev === 'through') { sound.shine(); sound.bell(1); ripple(0, 1.45, 1.4); leave(); C.ty = Math.round(C.ty / (2 * PI)) * 2 * PI; C.tx = 0; C.tp.set(0, 1.55, -.6); hush(); say('through'); later(6.5, () => { C.tp.set(0, 1.5, Z0 + .35); sound.shine(); }); end = time.now; }
}
let end = 0;
function begin(s) { picked = null; U.dawn.value = s.stage === rules.LAST ? 1 : 0; A.show(s, true); B.show(s, true); papers.forEach((p, i) => { p.visible = i <= s.stage; }); glassU.veil.value = s.stage ? 0 : 1; glassU.melt.value = 0; hands.forEach(h => { h.want = 0; }); }

// La position de l'autre joueur arrive par le relais, quelques fois par seconde. Rien d'autre que quatre nombres.
const fine = (v, m) => typeof v === 'number' && Math.abs(v) <= m; let told = 0, before = '';
const message = d => { if (d.k !== 'lamp' || !Array.isArray(d.p) || d.p.length !== 4 || !d.p.every((v, i) => fine(v, [3.4, 3.4, 99, 1.6][i]))) return; Object.assign(ghost.want, { x: d.p[0], z: Math.max(Z0 + .55, d.p[1]), y: d.p[2], tilt: d.p[3] }); };
const pose = V(0, 0, 0);
function step(d, now) {
  U.t.value = now; const st = game.state.stage; A.step(d, now); B.step(d, now); ghost.step(d, now); lamp.follow(cam, aim); lamp.intensity = damp(lamp.intensity, (old ? 30 : 1.1) * (S.focus ? .3 : 1), 4, d); U.dawn.value = damp(U.dawn.value, st === 4 ? 1 : 0, .7, d);
  stepGlass(d, st > 0, st === 4 && now - end > 5.5 ? 1 : 0); hands.forEach(h => { h.material.opacity = damp(h.material.opacity, h.want, 4, d) * (1 - glassU.melt.value * .5); });
  if (S.on && now - told > .16) { told = now; cam.getWorldDirection(pose); const p = [C.p.x, Math.max(Z0 + .55, C.p.z), Math.atan2(-aim.x, -aim.z), Math.asin(Math.max(-1, Math.min(1, aim.y)))].map(v => Math.round(v * 100) / 100), s = p.join(); if (s !== before) { before = s; send({ k: 'lamp', p }); } }
}
await launch({ id: 'tain', rules, change, begin, message, ending: 11.5, step, test: { A, B, ghost, glassU, place }, savings: [() => { glass.scaleOf = .55; }, () => { lamp.castShadow = false; }] });
