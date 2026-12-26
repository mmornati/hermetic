// Ce qu'on fouille sur le navire : les cirés, la bouée, les casiers, la table à cartes.
import * as T from 'three';
import { V, PI, damp } from '../../../../engine/core.js';
import { scene } from '../../../../engine/render.js';
import { mesh, box, cyl, label, txt, act as touch } from '../../../../engine/build.js';
import { hot, paper as sheet, glyph } from '../../../../engine/props.js';
import { t } from '../../../../engine/i18n.js';
import { act, game } from '../../../../engine/game.js';
import { KEYPAD } from '../../rules.js';
import { M as shared } from '../../bag.js';
import { M, HX, BZ, ring, coats, chart, book } from './cabin.js';
import { ST } from './posts.js';
import { look, read, pick } from './hands.js';

const st = () => game.state, group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; }, on = (o, k) => o.layers[k ? 'enableAll' : 'disableAll']();
const prop = (o, p, s, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = group(p, x, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(s); g.add(o); return g; }, v = { coat: 0, ring: 0, locker: 0, safe: 0, chart: 0 };
Object.assign(ST, {
  coat: { at: V(-HX + .15, 1.25, 1.35), n: V(1, .1, -.1), w: 1.15, h: 1.25, max: 2.3 }, ring: { at: V(HX - .1, 1.6, 1.35), n: V(-1, 0, -.05), w: 1, h: 1.1, max: 2 },
  locker: { at: V(.45, 1.3, BZ - .42), n: V(.1, .02, -1), w: .8, h: 1.1, max: 2 }, safe: { at: V(.91, 1.28, BZ - .42), n: V(0, .02, -1), w: .8, h: 1.1, max: 2 }, chart: { at: V(-1.72, .84, .6), n: V(.85, 1.15, 0), w: 1.15, h: .95, max: 1.9 }
});
export const papers = {}; // une feuille cachée ne doit pas se toucher à travers ce qui la couvre
const reveal = (o, k) => { o.visible = !!k; o.traverse(m => on(m, k)); };
const paper = (k, at, p, x, y, z, w, h, draw) => papers[k] = sheet(p, { title: () => t('cabin.papers.' + k), seed: k.length, x, y, z, w, h, board: M.dark, clip: M.brass, st: at, open: () => read(k), top: 52, size: 44, draw });

// 1. les cirés : la clé de la grille est dans une poche
const pass = prop(shared.pass(), coats[0], .085, .1, -.66, 0, 0, PI / 2, .1); hot(.17, 1.05, .35, 0, -.55, 0, coats[0], 'coat', () => st().coat ? pick('pass') : act('flip', 'coat')); hot(.17, 1.05, .35, 0, -.55, 0, coats[1], 'coat', () => look('coat'));
// 2. la bouée : la manivelle du treuil est accrochée derrière
const crank = prop(shared.crank(), scene, .15, HX - .06, 1.72, 1.35, 0, -PI / 2, .5); mesh(cyl(.012, .1, 8), M.brass, HX - .05, 1.88, 1.35).rotation.z = PI / 2; const hung = hot(.1, .45, .4, HX - .1, 1.72, 1.35, scene, 'ring', () => pick('crank')); touch(ring, 'ring', () => st().ring ? look('ring') : act('flip', 'ring'));
// 3 et 4. deux casiers : l'un s'ouvre, l'autre a un cadenas à trois chiffres
const door = (x, name) => { mesh(box(.38, 1.8, .006), M.rubber, x, .96, BZ - .424); const g = group(scene, x + .205, .95, BZ - .44); mesh(box(.41, 1.86, .022, .006), M.steel, -.205, 0, 0, g); mesh(box(.03, .16, .03), M.brass, -.36, .05, -.02, g); for (let k = 0; k < 4; k++) mesh(box(.24, .012, .02), M.dark, -.205, .7 + k * .05, -.006, g); const l = label(.24, .07, 800, (c, w, h) => { c.fillStyle = '#e6dfc4'; c.fillRect(0, 0, w, h); txt(c, name(), w / 2, h / 2 + 3, 36, '#17353a'); }, .1); l.position.set(-.205, .56, -.013); l.rotation.y = PI; g.add(l); return g; };
const door1 = door(.45, () => t('cabin.locker')), door2 = door(.91, () => 'SALOMÉ'); touch(door1, 'locker', () => st().locker ? look('locker') : act('flip', 'locker')); touch(door2, 'safe', () => look(st().safe ? 'safeOpen' : 'safe'));
paper('targets', 'locker', scene, .45, 1.36, BZ - .445, .26, .34).rotation.y = PI; paper('page', 'safe', scene, .91, 1.42, BZ - .445, .24, .32).rotation.y = PI; mesh(cyl(.012, .1, 8), M.brass, .91, 1.16, BZ - .46).rotation.x = PI / 2; const jack = prop(shared.jack(), scene, .13, .91, 1.05, BZ - .5, 0, PI, 0); const zoneJ = hot(.34, .4, .12, .91, 1.06, BZ - .5, scene, 'safe', () => pick('jack'));
for (const i of [2]) { hot(.42, 1.9, .06, .45 + i * .46, .95, BZ - .42, scene, 'locker', () => look('locker3')); }
export const dials = [0, 1, 2].map(i => {
  const g = group(door2, -.105 - i * .1, .3, -.03); mesh(cyl(.044, .06, 28), M.brass, 0, 0, 0, g).rotation.z = PI / 2; const l = label(.056, .066, 1100, (c, w, h) => { c.fillStyle = '#f1ead0'; c.fillRect(0, 0, w, h); txt(c, st()?.dials[i] || 0, w / 2, h / 2 + 3, 58, '#1d1815'); }, .2); l.rotation.y = PI; l.position.z = -.046; g.add(l); g.label = l; hot(.098, .2, .1, 0, 0, -.02, g, 'safe', () => st().safe ? look('safeOpen') : act('dial', i)); return g;
}); mesh(box(.33, .13, .03, .01), M.dark, -.205, .3, -.018, door2);
// 5. la table : le registre du bord, et le plan du sas sous la carte
touch(chart, 'chart', () => st().chart ? look('chart') : act('flip', 'chart')); touch(book, 'chart', () => read('circuits')); hot(.3, .14, .32, -1.5, .87, .85, scene, 'chart', () => read('circuits'));
const plan = paper('plan', 'chart', scene, -1.78, .832, .42, .26, .36, (c, W, H) => KEYPAD.forEach((k, j) => glyph(c, k, W / 2, 128 + j * (H - 150) / 4, 26, '#17353a'))); plan.rotation.set(-PI / 2, PI / 2 - .1, 0, 'YXZ'); hot(.8, .1, 1, -1.75, .78, .55, scene, 'chart', () => look('table'));

export const toFind = { pass, crank, jack, book, ...papers }, moving = [ring, chart, book, door1, door2, ...coats, pass, crank, jack];
export function show(s, now) {
  const took = s.took[1]; pass.visible = !!s.coat && !took.includes('pass'); crank.visible = !took.includes('crank'); on(hung, s.ring && crank.visible); jack.visible = !!s.safe && !took.includes('jack'); on(zoneJ, jack.visible); reveal(papers.targets, s.locker); reveal(papers.page, s.safe); reveal(plan, s.chart); dials.forEach(d => d.label.redraw()); if (now) for (const k in v) v[k] = s[k];
}
export function step(d, s, roll) {
  for (const k in v) v[k] = damp(v[k], s[k], 4, d);
  coats[0].rotation.x = roll * .03; coats[1].rotation.x = roll * .03 + v.coat * .22; ring.position.y = 1.72 - v.ring * .52; ring.rotation.x = roll * .05 + v.ring * .7; door1.rotation.y = v.locker * 1.9; door2.rotation.y = v.safe * 1.9; chart.position.x = -1.75 + v.chart * .4; chart.position.z = .55 + v.chart * .2; chart.rotation.y = .12 - v.chart * .5; chart.position.y = .835 + v.chart * .03;
}
