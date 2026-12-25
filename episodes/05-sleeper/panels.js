// Les postes : ce que l'on touche dans la voiture, et dans la locomotive. Chaque poste a sa fiche.
import * as T from 'three';
import { V, PI, damp } from '../../engine/core.js';
import { scene } from '../../engine/render.js';
import { mesh, box, cyl, label, txt } from '../../engine/build.js';
import { paper, hot } from '../../engine/props.js';
import { read } from '../../engine/hud.js';
import { act, game } from '../../engine/game.js';
import { t, lang } from '../../engine/i18n.js';
import { HX, HZ } from './materials.js';
import { group, glow } from './carriage.js';
import { HUES } from './world.js';
import { SIGNALS, BERTHS, lamp } from './rules.js';

const order = ['signals', 'line', 'lamps', 'brake'], caps = k => t(k).toLocaleUpperCase(lang), DULL = [0x5a1712, 0x0f4a2a, 0x5a4610];
export const plate = (p, w, h, px, text, x, y, z, col = '#f0dfb4') => { const l = label(w, h, 700, (g, W, H) => txt(g, text(), W / 2, H / 2 + 2, px, col), .5); l.material.transparent = true; l.position.set(x, y, z); p.add(l); return l; };
export function makePanels(M) {
  const P = { papers: [], parts: [], steps: [], shows: [] }, B = (w, h, d, m, x, y, z, p, r = .008) => mesh(box(w, h, d, r), m, x, y, z, p);
  P.sheet = (i, p, x, y, z, ry = 0, rx = 0, w = .24, h = .33) => { const o = P.papers[i] = paper(p, { title: () => t('room.papers.' + i), seed: i, x, y, z, w, h, board: M.dark, clip: M.brass, st: order[i], open: () => read(i), ink: '#7a2432' }); o.rotation.set(rx, ry, 0); return o; };
  // le répétiteur : quatre lentilles, une par signal
  P.repeater = (p, touchable = true) => {
    B(.9, .34, .06, M.dark, 0, 0, 0, p); for (const y of [-.17, .17]) B(.92, .02, .08, M.brass, 0, y, 0, p); for (const x of [-.45, .45]) B(.02, .36, .08, M.brass, x, 0, 0, p);
    const lens = SIGNALS.map((_, i) => { const x = -.315 + i * .21, g = group(p, x, .02, .035), m = new T.MeshStandardMaterial({ color: 0x20262e, roughness: .15, metalness: .2, emissive: 0, emissiveIntensity: 0 }); mesh(new T.TorusGeometry(.076, .014, 12, 36), M.brass, 0, 0, .008, g); const s = mesh(new T.SphereGeometry(.07, 28, 14, 0, 2 * PI, 0, PI / 2), m, 0, 0, 0, g); s.rotation.x = PI / 2; s.scale.y = .5; const o = { m, halo: glow(p, 0xffffff, .34, x, .02, .1), v: 0 }; const n = plate(p, .08, .05, 28, () => i + 1, x, -.115, .034); n.castShadow = false; if (touchable) hot(.2, .32, .12, x, 0, .06, p, 'signals', () => act('signal', i)); return o; });
    P.shows.push(s => lens.forEach((o, i) => { const c = s.signals[i]; o.on = c >= 0; o.m.color.setHex(c < 0 ? 0x20262e : DULL[c]); o.m.emissive.setHex(c < 0 ? 0 : HUES[c]); o.halo.material.color.setHex(c < 0 ? 0 : HUES[c]); })); P.steps.push(d => lens.forEach(o => { o.v = damp(o.v, o.on ? 1 : 0, 12, d); o.m.emissiveIntensity = o.v * 1.8; o.halo.material.opacity = o.v * .55; }));
  };
  // le frein d'urgence : une poignée rouge sous son arc
  P.brake = (p, s = 1) => {
    const g = group(p); g.scale.setScalar(s); B(.2, .34, .05, M.iron, 0, 0, 0, g); B(.22, .02, .07, M.brass, 0, .17, 0, g); B(.22, .02, .07, M.brass, 0, -.17, 0, g); const h = P.handle = group(g, 0, .1, .03); mesh(cyl(.014, .1, 12), M.iron, 0, 0, .03, h).rotation.x = PI / 2; B(.022, .16, .022, M.red, 0, -.08, .07, h, .008); const bar = mesh(cyl(.015, .13, 18), M.red, 0, -.165, .07, h); bar.rotation.z = PI / 2; plate(g, .19, .034, 15, () => caps('room.brake'), 0, .145, .028, '#ffd9c8'); hot(.34, .5, .2, 0, 0, .08, g, 'brake', () => P.pull()); P.steps.push(d => { h.rotation.x = damp(h.rotation.x, P.down ? .75 : 0, 9, d); });
  };
  // huit interrupteurs, un par couchette
  P.switches = (p, wide) => {
    const n = wide ? BERTHS : 4, rows = BERTHS / n; B(n * .15 + .08, rows * .19 + .07, .05, M.dark, 0, 0, 0, p); for (const s of [-1, 1]) B(n * .15 + .1, .014, .06, M.brass, 0, s * (rows * .095 + .035), 0, p);
    const keys = Array.from({ length: BERTHS }, (_, i) => { const x = (i % n - (n - 1) / 2) * .15, y = ((rows - 1) / 2 - Math.floor(i / n)) * .19, g = group(p, x, y, .03); B(.075, .105, .02, M.iron, 0, -.015, 0, g); const k = group(g, 0, -.015, .012); B(.026, .06, .04, M.ivory, 0, .012, .015, k); const m = new T.MeshStandardMaterial({ color: 0x3a2a18, emissive: 0xffa040, emissiveIntensity: 0 }); mesh(new T.SphereGeometry(.009, 10, 8), m, .052, .05, 0, g); plate(g, .07, .045, 28, () => i + 1, 0, .062, .006); hot(.14, .18, .1, 0, 0, .04, g, 'lamps', () => act('lamp', i)); return { k, m }; });
    P.shows.push(s => keys.forEach((o, i) => { o.on = lamp(s.lamps, i); })); P.steps.push(d => keys.forEach(o => { o.k.rotation.x = damp(o.k.rotation.x, o.on ? -.4 : .4, 14, d); o.m.emissiveIntensity = o.on ? 2.4 : 0; }));
  };
  // le plan de la ligne : la boucle, les gares, le tunnel
  P.map = (p, w, h) => {
    B(w + .08, h + .08, .04, M.dark, 0, 0, 0, p); for (const s of [-1, 1]) { B(w + .1, .016, .05, M.brass, 0, s * (h / 2 + .035), .004, p); B(.016, h + .1, .05, M.brass, s * (w / 2 + .035), 0, .004, p); }
    const l = label(w, h, 700, (g, W, H) => { g.fillStyle = '#efe5c9'; g.fillRect(0, 0, W, H); g.strokeStyle = '#17324a'; g.lineWidth = 9; g.beginPath(); g.ellipse(W / 2, H * .52, W * .35, H * .27, 0, 0, 7); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#c79a4a'; g.beginPath(); g.ellipse(W / 2, H * .52, W * .35 - 11, H * .27 - 11, 0, 0, 7); g.stroke();
      const at = a => [W / 2 + Math.cos(a) * W * .35, H * .52 + Math.sin(a) * H * .27]; g.strokeStyle = '#3a4048'; g.lineWidth = 26; g.beginPath(); g.ellipse(W / 2, H * .52, W * .35, H * .27, 0, PI * .86, PI * 1.14); g.stroke(); txt(g, t('room.tunnel'), W / 2 - W * .19, H * .53, 32, '#3a4048', 600);
      [-PI * .72, -PI * .08, PI * .56].forEach((a, i) => { const [x, y] = at(a); g.fillStyle = '#efe5c9'; g.strokeStyle = '#8c1f2c'; g.lineWidth = 8; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.stroke(); txt(g, t('room.stops.' + i), [x, x - W * .11, x][i], [y - 44, y, y + 46][i], 44, '#17324a'); }); [-PI * .4, PI * .24, PI * .78].forEach(a => { const [x, y] = at(a); g.save(); g.translate(x, y); g.rotate(a + PI / 2); g.fillStyle = '#c79a4a'; g.beginPath(); g.moveTo(16, 0); g.lineTo(-10, -13); g.lineTo(-10, 13); g.fill(); g.restore(); }); }, .2); l.material.color.setHex(0xc4bfb2); l.position.z = .024; p.add(l);
  };
  // le sélecteur de ligne, en solo
  P.selector = p => {
    B(.62, .3, .05, M.dark, 0, 0, 0, p); for (const s of [-1, 1]) B(.64, .014, .06, M.brass, 0, s * .15, 0, p); const l = label(.2, .2, 800, (g, w, h) => { g.fillStyle = '#efe5c9'; g.fillRect(0, 0, w, h); txt(g, (game.state?.line ?? 0) + 1, w / 2, h / 2 + 8, 130, '#17324a'); }, .35); l.position.set(-.13, 0, .03); p.add(l); plate(p, .1, .04, 26, () => caps('room.line'), -.02, .125, .028).visible = false; hot(.32, .32, .12, -.14, 0, .05, p, 'line', () => act('line')); P.shows.push(() => l.redraw());
    const k = group(p, .17, 0, .03); mesh(cyl(.055, .03, 24), M.brass, 0, 0, 0, k).rotation.x = PI / 2; P.go = group(k, 0, 0, .02); B(.022, .14, .02, M.iron, 0, .05, .01, P.go); mesh(new T.SphereGeometry(.024, 16, 12), M.red, 0, .125, .012, P.go); hot(.26, .32, .14, 0, .02, .04, k, 'line', () => act('route')); P.parts.push(P.go); P.steps.push((d, s) => { P.kick = damp(P.kick || 0, 0, 5, d); P.go.rotation.z = damp(P.go.rotation.z, s.stage > 1 ? -1 : .55 - P.kick * 1.2, 8, d); });
  };
  // trois leviers à trois crans, dans la locomotive
  P.levers = p => {
    B(.66, .34, .06, M.iron, 0, 0, 0, p); const L = [0, 1, 2].map(i => { const x = (i - 1) * .17, g = group(p, x, -.02, .03); B(.03, .24, .012, M.black, 0, 0, 0, g); for (let k = 0; k < 3; k++) { const c = plate(g, .04, .045, 28, () => 'ABC'[k], -.066, -.09 + k * .09, .004); c.castShadow = false; } plate(g, .06, .045, 28, () => i + 1, 0, .152, .004, '#ffc868'); const h = group(g, 0, -.09, .01); mesh(cyl(.011, .1, 12), M.iron, 0, 0, .04, h).rotation.x = PI / 2; mesh(new T.SphereGeometry(.024, 20, 14), M.red, 0, 0, .09, h); hot(.16, .36, .16, 0, .02, .07, g, 'line', () => act('lever', i)); return h; });
    P.shows.push(s => L.forEach((h, i) => { h.to = s.levers[i]; })); P.steps.push(d => L.forEach(h => { h.position.y = damp(h.position.y, -.09 + h.to * .09, 12, d); }));
    const k = group(p, .46, 0, .02); B(.18, .34, .05, M.dark, 0, 0, -.02, k); const b = mesh(cyl(.055, .04, 28), M.red, 0, .03, .02, k); b.rotation.x = PI / 2; mesh(new T.TorusGeometry(.062, .01, 10, 30), M.brass, 0, .03, .005, k); plate(k, .16, .036, 20, () => caps('room.route'), 0, -.09, .008, '#ffd9c8'); hot(.2, .36, .14, 0, 0, .05, k, 'line', () => act('route')); P.steps.push(d => { P.kick = damp(P.kick || 0, 0, 7, d); b.position.z = .02 - P.kick * .015; });
  };
  P.show = s => { P.papers.forEach((o, i) => { o.visible = i <= s.stage; }); P.shows.forEach(f => f(s)); }; P.step = (d, s) => P.steps.forEach(f => f(d, s)); return P;
}

// Les postes de la voiture. À deux, le voyageur n'a ni sélecteur ni interrupteurs : ils sont dans la locomotive.
export function carriagePanels(M, duo) {
  const P = makePanels(M), a = group(scene, .83, 1.52, -HZ + .05), c = group(scene, .1, 1.52, HZ - .05, PI), e = group(scene, HX - .06, 1.5, -1.02, -PI / 2);
  P.repeater(a); mesh(cyl(.05, .3, 20), M.brass, 0, .3, .1, a).rotation.z = PI / 2; mesh(cyl(.008, .14, 8), M.brass, 0, .29, .05, a).rotation.x = PI / 2; const pilot = new T.PointLight(0xffc078, .5, 1.7, 1.3); pilot.position.set(0, .2, .22); a.add(pilot); P.sheet(0, a, 0, -.44, .01, 0, 0, .27, .34); P.map(c, 1.15, .78); if (!duo) { const s = group(c, -.22, -.62, .02); P.selector(s); P.sheet(1, c, .34, -.66, .03, -.05, 0, .28, .38); } else P.sheet(1, c, 0, -.68, .03, 0, 0, .32, .42);
  if (!duo) { const w = group(scene, HX - .1, .84, 0, -PI / 2); w.rotation.order = 'YXZ'; w.rotation.x = -.55; P.switches(w, true); } P.sheet(2, scene, HX - .1, duo ? .74 : .59, .12, -PI / 2, -.18, .24, .3); P.brake(e); P.sheet(3, scene, HX - .1, .74, -1.02, -PI / 2, -.2, .3, .38);
  P.stations = { signals: { at: V(.8, 1.28, -HZ + .1), n: V(-.12, .06, 1), w: 1.1, h: 1.3, max: 2.4 }, line: { at: V(.05, 1.3, HZ - .1), n: V(0, .06, -1), w: 1.3, h: 1.4, max: 2.9 }, lamps: { at: V(HX - .06, 1.27, .1), n: V(-1, .05, 0), w: 2, h: 1.8, max: 2.1 }, brake: { at: V(HX - .1, 1.3, -1.02), n: V(-1, .08, .1), w: 1.5, h: 1.65, max: 1.95 } };
  P.spots = [['signals', V(.83, 1.82, -HZ + .1), .2], ['line', V(.1, 2.1, HZ - .1), .1], ['lamps', V(HX - .1, 1.4, .1), .1], ['brake', V(HX - .1, 1.85, -1.02), .1]]; return P;
}
