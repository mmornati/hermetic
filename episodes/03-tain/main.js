// Tain, épisode 3 : deux salles, un miroir, et ce qui passe de l'une à l'autre. La même page sert aux deux joueurs.
import * as T from 'three';
import { S, V, PI, damp, later, time } from '../../engine/core.js';
import { scene, cam, environment, grade } from '../../engine/render.js';
import { canvas, tex } from '../../engine/build.js';
import { paper, hot } from '../../engine/props.js';
import { setupSearch, updateSearch, resetSearch, showBag, thing } from '../../engine/search.js';
import { C, aim, setup, leave } from '../../engine/player.js';
import { setupHud, say, hush, shut, read as open } from '../../engine/hud.js';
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
import { items } from './props.js';
import { makeFigure, ownLight } from './figure.js';
import { far, glass, glassU, ripple, stepGlass } from './glass.js';

const role = session.role, old = role === rules.AFTER, me = rules.side(role), { Z0, Z1 } = SIZE, HOME = V(0, 1.58, .95), HAND = V(0, 1.5, Z0);
grade(old ? { dark: [.86, .98, 1.1], light: [1.04, 1, .95], sat: .98, edge: 1.1, fringe: .006, exposure: 1.12, glow: .4 } : { dark: [1.02, .96, .95], light: [1.06, 1, .9], sat: 1.1, edge: .9, fringe: .005, exposure: 1, glow: .4 });

// Ma salle, et la sienne retournée de l'autre côté du plan du miroir. Chacune a ses lumières et ses reflets.
const WARM = [0x1c120a, [[0xffc27a, 9, 0, 6, 0, 3, .1, 3], [0xff7a30, 7, -7, .5, 0, .1, 2, 3], [0x6a3a1c, 1, 0, -5, 0, 10, .1, 10], [0x1d5a4a, .8, 7, 1, 0, .1, 4, 9], [0xffd9a0, 1.6, 0, 1, 7, 8, 1, .1]], .55], COLD = [0x0c1216, [[0xa8d8f0, 6, 7, 2, -2, .1, 4, 3], [0x36454c, 1, 0, 6, 0, 9, .1, 9], [0x2a2a24, 1, 0, -5, 0, 10, .1, 10]], .8];
const light = o => { environment(...(o ? COLD : WARM)); return [scene.environment, scene.environmentIntensity]; }, theirs = light(!old), mine = light(old); [scene.environment, scene.environmentIntensity] = mine; [far.environment, far.environmentIntensity] = theirs;
export const A = makeRoom(old), B = makeRoom(!old); scene.add(A.root); far.add(B.root); B.root.scale.z = -1; B.root.position.z = 2 * Z0;
const ghost = makeFigure(!old, B.root, B.M), lamp = ownLight(old, scene);

const M = A.M, st = () => game.state, taken = i => st().took[me].includes(i), look = k => { hush(); say('look.' + k); }, read = k => { open(k); act('read', k); }, pick = i => taken(i) ? look('empty') : act('take', i);
const sheet = (k, at, x, y, z, rx = 0, ry = 0, w = .22, h = .3) => { const p = paper(scene, { title: () => t('room.papers.' + k), seed: k.length, x, y, z, w, h, board: M.dark, clip: M.gold, st: at, open: () => read(k), ink: old ? '#4a5a5e' : '#8a1f2a' }); p.rotation.set(rx, ry, 0, 'YXZ'); return p; };

// Les cachettes. En 1923 on y glisse un objet, ou on le reprend. En 1983 on y cherche ce qui reste.
const place = p => {
  const name = rules.PLACES[p], s = st(), i = rules.inside(s, p); if (!old) return i >= 0 ? act('back', p) : name === 'frame' && !s.docs[0].includes('note') ? read('note') : look(name);
  if (i < 0) return look(name); if (rules.safe(i, p)) return act('take', rules.ITEMS[i]); hush(); say('lost.' + name);
};
const near = old ? { frame: [1.85, .55, 3.0, 1, 1.2, .3], floor: [AT.floor[0], .06, AT.floor[1], .8, .16, .4] } : { frame: [AT.frame[0], 1.68, 3.3, 1, 1.25, .2], floor: [AT.floor[0], .05, AT.floor[1], .8, .14, .4] };
for (const [k, [x, y, z, w, h, d]] of Object.entries({ chimney: [-3.12, .5, -.3, .3, .95, 1.2], piano: [3.05, 1.18, 1.35, .55, .5, 1.5], ...near })) thing(hot(w, h, d, x, y, z, scene, k), k, k, () => place(rules.PLACES.indexOf(k)));

for (let i = 0; i < rules.CANDLES; i++) { const c = candleAt(i); hot(.5, .5, .3, c.x, c.y + .14, c.z + .05, scene, 'candle', () => st().clear ? look('candles') : act('flame', i)); }
thing(hot(.62, .62, .2, AT.clock[0], 1.86, Z1 - .42, scene), 'clock', 'clock', () => st().struck ? look('ticking') : (old ? st().needled : st().wound) ? act('wind') : look('clock')); hot(.26, .8, .3, AT.clock[0] - .385, 1.34, Z1 - .4, scene, 'clock', () => st().struck ? look('ticking') : act('strike')); hot(.6, 1.4, .3, AT.clock[0], .8, Z1 - .3, scene, 'clock', () => look('case'));
A.wheels.map((w, i) => { const mine = old ? i >= rules.PAST_WHEELS : i < rules.PAST_WHEELS; thing(hot(.1, .34, i === 2 ? .33 : .15, AT.desk[0] - .14, .99, AT.desk[1] + w.position.x, scene), 'date', 'date', () => !mine ? look('wheelOther') : old && !st().rolled ? look('jammed') : act('wheel', i)); });
hot(3.8, 2.2, .04, 0, 1.75, Z0 + .02, scene, 'decor', () => { const s = st(); if (!s.clear) look('veil'); else if (!rules.dated(s)) look('cold'); else act('hand'); });
thing(hot(.3, .24, .36, AT.desk[0] - .32, .6, AT.desk[1] + .54, scene), 'desk', 'desk', () => old ? st().drawer ? pick('roller') : look('drawer') : st().desk ? read('table') : act('flip', 'desk'));
let papers;
if (!old) {
  hot(.36, .62, .36, -3.12, 1.5, .35, scene, 'vase', () => st().vase ? look('vase') : act('flip', 'vase')); papers = { keyZone: hot(.22, .14, .22, -3.0, 1.27, .02, scene, 'vase', () => pick('key')) };
  hot(.34, .5, .34, -3.2, 1.28, 2.15, scene, 'shelf', () => read('card')); hot(.2, 2, 1.5, -3.3, 1.2, 1.95, scene, 'shelf', () => look('shelf'));
  hot(.66, 1.3, .7, -2.88, .75, 3, scene, 'gramo', () => pick('crank'));
  A.trays.forEach((o, i) => hot(.19, .16, .24, AT.table[0] + o.position.x, .83, AT.table[1] + o.position.z, scene, 'table', () => st().struck ? pick(rules.ITEMS[i]) : look('table'))); papers.list = sheet('list', 'table', AT.table[0] + .02, .95, AT.table[1] - .24, -.3, .15); hot(.86, .1, .86, AT.table[0], .7, AT.table[1], scene, 'table', () => look('table'));
  hot(1.3, 2.3, .1, 0, 1.15, Z1 - .08, scene, 'decor', () => look('door')); hot(.2, 2.2, 1.6, 3.42, 1.8, -1.15, scene, 'decor', () => look('window')); hot(.8, 1, .8, -2.05, .5, .95, scene, 'decor', () => look('chair'));
} else {
  hot(.3, .24, .3, 3.12, 1.4, .8, scene, 'piano', () => pick('needle')); papers = { note: sheet('note', 'shelf', -2.72, .07, 1.95, -PI / 2, PI / 2 - .25), card: sheet('card', 'chair', 2.66, .56, 2.64, -PI / 2, PI + .7), house: sheet('house', 'door', .3, 1.5, Z1 - .1, 0, PI) };
  hot(1, 1.1, 1, 2.72, .55, 2.7, scene, 'chair', () => st().sheet ? read('card') : act('flip', 'sheet')); hot(1.3, 2.3, .1, 0, 1.15, Z1 - .02, scene, 'door', () => look('door')); hot(.3, 2, 1.6, -3.3, 1.3, 1.95, scene, 'shelf', () => look('shelf')); hot(.86, .3, .86, AT.table[0], .75, AT.table[1], scene, 'decor', () => look('table')); hot(.2, 2.2, 1.6, 3.42, 1.8, -1.15, scene, 'decor', () => look('window')); hot(.9, 1, .9, -2.05, .5, .95, scene, 'decor', () => look('chair'));
}
const on = (o, k) => o.layers[k ? 'enableAll' : 'disableAll']();

setup({
  home: HOME, stations: {
    candle: { at: V(0, .7, Z0 + .16), n: V(0, .32, 1), w: 3.45, h: 1.1, max: 3.8 }, clock: { at: V(AT.clock[0] + .1, 1.56, Z1 - .3), n: V(.06, 0, -1), w: 1.2, h: 1.3, max: 2.4 }, date: { at: V(AT.desk[0] - .02, .9, AT.desk[1] + .04), n: V(-1, .42, 0), w: 1.98, h: .7, max: 3 },
    desk: { at: V(AT.desk[0] - .4, .48, AT.desk[1] + .5), n: V(-1, 1.05, 0), w: 1, h: 1.05, max: 2 }, chimney: { at: V(-3, .86, -.1), n: V(1, .16, .05), w: 1.65, h: 1.6, max: 2.7 }, piano: { at: V(3, old ? 1.12 : 1.02, 1.2), n: V(-1, .62, 0), w: 1.5, h: old ? 1.25 : 1.1, max: 2.3 },
    frame: old ? { at: V(1.75, .26, 2.95), n: V(-.5, .42, -1), w: 1.3, h: 1.4, max: 2.5 } : { at: V(1.95, 1.5, 3.3), n: V(0, .03, -1), w: 1.3, h: 1.4, max: 2.5 }, floor: { at: V(AT.floor[0], -.08, AT.floor[1]), n: V(0, 1, .62), w: 1.05, h: .9, max: 1.9 },
    shelf: old ? { at: V(-2.9, .1, 1.95), n: V(1, .9, 0), w: 1.4, h: 1.4, max: 2.3 } : { at: V(-3.2, 1.12, 1.95), n: V(1, .08, 0), w: 1.5, h: 1.5, max: 2.4 }, ...old ? { chair: { at: V(2.67, .32, 2.65), n: V(-.75, .75, -1), w: 1.2, h: 1.3, max: 2.3 }, door: { at: V(.25, 1.42, Z1), n: V(-.05, 0, -1), w: 1.3, h: 1.2, max: 2.4 } }
      : { gramo: { at: V(-2.83, .8, 3), n: V(1, .35, -.85), w: 1.1, h: 1.4, max: 2.2 }, vase: { at: V(-3.08, 1.42, .2), n: V(1, .42, 0), w: .95, h: 1.05, max: 1.8 }, table: { at: V(AT.table[0], .76, AT.table[1]), n: V(.42, .75, 1), w: .95, h: .9, max: 1.7 } }
  },
  onKey(at, k) { const i = k - 1; if (at === 'candle' && /^[1-5]$/.test(k)) act('flame', i); else if (at === 'clock') { if (k === '1') act('wind'); else if (k === 'l') act('strike'); } else if (at === 'date' && /^[1-5]$/.test(k)) act('wheel', i); }
});
setupHud({ quest: { hint: () => rules.lead(st(), role), docs: () => st().docs[me] } }); setupSearch({ items, once: true, bag: () => st()?.bags[me] || [] });
setupMind(minds[role]);

// Les mains posées sur le verre : la mienne à droite, l'autre en face.
const print = tex(canvas(256, 320, g => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(124, 214, 58, 64, 0, 0, 7); g.fill(); g.lineCap = 'round'; g.strokeStyle = '#fff'; for (const [x, y, X, Y, w] of [[84, 170, 62, 84, 27], [110, 158, 103, 44, 28], [138, 158, 146, 48, 28], [164, 172, 188, 90, 25], [80, 232, 26, 176, 29]]) { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); } }));
const hands = [.22, -.22].map(x => { const o = new T.Mesh(new T.PlaneGeometry(.3, .375), new T.MeshBasicMaterial({ map: print, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, color: new T.Color(...(x > 0 ? [1.6, 1.1, .6] : [.7, 1.2, 1.6])) })); o.position.set(x, HAND.y - .08, Z0 + .012); scene.add(o); o.want = 0; return o; });

function show(s, now) {
  A.show(s, now); B.show(s, now); const bit = 1 << me; hands[0].want = s.hands & bit ? 1 : 0; hands[1].want = s.hands & (3 - bit) ? 1 : 0;
  if (old) { papers.card.visible = !!s.sheet; } else { papers.list.visible = !!s.struck; on(papers.keyZone, s.vase && !s.took[0].includes('key') && s.hidden[3] === null); }
}
const front = () => { C.ty = Math.round(C.ty / (2 * PI)) * 2 * PI; C.tx = 0; };
// Ce qui ne s'entend que dans la salle où cela se passe
const LOCAL = ['nope', 'take', 'back', 'flip', 'wound', 'needled', 'drawer', 'rolled', 'hideFull', 'mute'];
const SOUND = { nope: () => sound.click(), take: () => sound.chime(2), back: () => sound.step(), hideFull: () => sound.step(), mute: () => sound.clunk(), wound: () => sound.ratchet(), needled: () => { sound.click(); later(.3, () => sound.chime(1)); }, drawer: () => { sound.click(); later(.3, () => sound.wood(0)); }, rolled: () => { sound.clunk(); later(.3, () => sound.chime(1)); }, wheel: () => sound.click(), wind: () => sound.ratchet() };
function change(s, prev, ev, who) {
  const mine = who === role, [k, v] = ev.split('.'); show(s); if (JSON.stringify(s.bags[me]) !== JSON.stringify(prev.bags[me])) showBag(); if (k === 'read' || k === 'reread' || !mine && LOCAL.includes(k)) return; SOUND[k]?.();
  const tell = key => { if (Array.isArray(t('lines.' + key))) { hush(); say(key); } };
  if (k === 'flip') { if (v === 'sheet') sound.puff(); else if (v === 'vase') { sound.step(); later(.4, () => sound.chime(1)); } else sound.wood(0); tell(ev); }
  if (['take', 'nope', 'back', 'wound', 'needled', 'drawer', 'rolled', 'hideFull', 'mute'].includes(k)) tell(ev);
  if (k === 'take' && old && rules.ITEMS.slice(0, 3).every(i => s.took[1].includes(i))) say('kept');
  if (ev === 'flame') { const i = [0, 1, 2, 3, 4].find(i => rules.lit(s.flames, i) !== rules.lit(prev.flames, i)); sound.puff(); ripple(candleAt(i).x, .85, .35); }
  if (ev === 'clear') { sound.puff(); sound.shine(); ripple(0, 1.2, 1); if (S.focus === 'candle') later(.8, leave); later(1, () => { if (!S.focus) front(); }); tell('clear'); }
  if (ev === 'strikeBad' || ev === 'strikeMirror') { A.clock.pull = B.clock.pull = 1; sound.clunk(); tell(ev); }
  if (ev === 'struck') { A.clock.pull = B.clock.pull = 1; sound.bell(3); ripple(0, 1.5, .8); tell('struck'); }
  if (ev === 'hide') { sound.step(); later(.5, () => { sound.low(); ripple(0, 1.4, .7); }); tell('hide'); }
  if (ev === 'hand') { sound.drop(); ripple(mine ? .22 : -.22, 1.45, .6); if (mine) { leave(); front(); } tell(mine ? 'handMine' : 'handTheirs'); clearTimeout(change.off); if (mine) change.off = setTimeout(() => S.stage < rules.LAST && act('off'), 9000); }
  if (ev === 'through') { shut(); resetSearch(); sound.shine(); sound.bell(1); ripple(0, 1.45, 1.4); leave(); front(); C.tp.set(0, 1.55, -.6); tell('through'); later(6.5, () => { C.tp.set(0, 1.5, Z0 + .35); sound.shine(); }); end = time.now; }
}
let end = 0;
function begin(s) { U.dawn.value = s.stage === rules.LAST ? 1 : 0; show(s, true); glassU.veil.value = s.clear ? 0 : 1; glassU.melt.value = 0; hands.forEach(h => { h.want = 0; }); resetSearch(); }

// La position de l'autre joueur arrive par le relais, quelques fois par seconde. Rien d'autre que quatre nombres.
const fine = (v, m) => typeof v === 'number' && Math.abs(v) <= m; let told = 0, before = '';
const message = d => { if (d.k !== 'lamp' || !Array.isArray(d.p) || d.p.length !== 4 || !d.p.every((v, i) => fine(v, [3.4, 3.4, 99, 1.6][i]))) return; Object.assign(ghost.want, { x: d.p[0], z: Math.max(Z0 + .55, d.p[1]), y: d.p[2], tilt: d.p[3] }); };
const pose = V(0, 0, 0);
function step(d, now) {
  U.t.value = now; const done = game.state.stage === rules.LAST; updateSearch(d); A.step(d, now); B.step(d, now); ghost.step(d, now); lamp.follow(cam, aim, S.focus ? 1.9 : 4); lamp.intensity = damp(lamp.intensity, (old ? 30 : 1.1) * (S.focus ? .3 : 1), 4, d); U.dawn.value = damp(U.dawn.value, done ? 1 : 0, .7, d);
  stepGlass(d, !!game.state.clear, done && now - end > 5.5 ? 1 : 0); hands.forEach(h => { h.material.opacity = damp(h.material.opacity, h.want, 4, d) * (1 - glassU.melt.value * .5); });
  if (S.on && now - told > .16) { told = now; cam.getWorldDirection(pose); const p = [C.p.x, Math.max(Z0 + .55, C.p.z), Math.atan2(-aim.x, -aim.z), Math.asin(Math.max(-1, Math.min(1, aim.y)))].map(v => Math.round(v * 100) / 100), s = p.join(); if (s !== before) { before = s; send({ k: 'lamp', p }); } }
}
await launch({ id: 'tain', rules, change, begin, message, ending: 11.5, step, test: { A, B, ghost, glassU, act, toFind: { ...A.find, ...papers } }, savings: [() => { glass.scaleOf = .55; }, () => { lamp.castShadow = false; }] });
