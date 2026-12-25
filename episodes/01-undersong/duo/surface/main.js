// La surface : le navire, au bout du câble. Elle applique les mêmes règles que la station, qui décide de tout.
import * as T from 'three';
import { $, V, PI, S, clamp, damp, time, later } from '../../../../engine/core.js';
import { environment } from '../../../../engine/render.js';
import { mergeStatic } from '../../../../engine/build.js';
import { C, setup, leave } from '../../../../engine/player.js';
import { setupHud, hush, say } from '../../../../engine/hud.js';
import { setupSearch, showBag, resetSearch, updateSearch } from '../../../../engine/search.js';
import { setupMind } from '../../../../engine/mind/index.js';
import { act, game, launch } from '../../../../engine/game.js';
import { t } from '../../../../engine/i18n.js';
import { sound } from '../../../../engine/sound.js';
import { game as rules } from '../../rules.js';
import { mind } from '../../mind.js';
import { items } from '../../bag.js';
import { M, LX, lamp, bulb, glow, light, cold, deep } from './cabin.js';
import { SU, updateSea } from './sea.js';
import { ST, breaker, guard, plate, pilot, gauges, scope, scopeHalo, drum, arm, cord, latch, targets, unlocked } from './posts.js';
import * as finds from './finds.js';
import { listen } from './hands.js';

const W = { spin: 0, angle: 0, bio: 0, guard: 0 }; let frames = 0;
environment(0x07090c, [[0xffb060, 6, 0, 3, 0, 1.4, .1, 1.4], [0x5f8fb4, 3, 0, 1.6, -6, 7, 2, .1], [0x4a2a14, 1, 0, -4, 0, 10, .1, 10], [0xffc890, 2, 4, 1, 2, .1, 2, 2]], .3);
mergeStatic(M, [lamp, drum, breaker, ...finds.moving]);
setup({
  home: V(0, 1.6, .75), stations: ST,
  onKey(st, k) { if (st === 'power' && (k === 'l' || k === '1')) act('feed'); else if (st === 'hydro' && k === '1') listen(); else if (st === 'winch' && (k === 'l' || k === '1')) act('winch'); else if (st === 'safe' && /^[1-3]$/.test(k)) act('dial', k - 1); }
});
setupHud({ quest: { hint: () => rules.lead(game.state, 'surface'), docs: () => game.state.docs[1] } }); setupSearch({ items, once: true, bag: () => game.state?.bags[1] || [] }); setupMind(mind('surface'));

const BLUE = new T.Color(0x2a7dff);
function step(d) {
  const s = game.state, st = s.stage, now = time.now, since = now - (S.t ?? -99);
  updateSearch(d); const fed = !!s.fed && !st, live = fed || st > 0; breaker.rotation.x = damp(breaker.rotation.x, live ? 0 : 1.15, 14, d); if (plate.on !== live) plate.redraw(plate.on = live); pilot.material.emissive.setHex(live ? 0x38ff90 : 0xff3a1c); pilot.material.emissiveIntensity = live ? 2.5 : 1.4 + Math.sin(now * 4);
  const to = targets(); gauges.forEach((g, i) => { const v = to[i] + (st === 1 ? Math.sin(now * 9 + i) * .03 : 0); if (Math.abs(g.v - v) > .02) { g.v = damp(g.v, v, 5, d); g.redraw(g.v); } });
  if ((frames & 3) === 0) scope.redraw(now); scopeHalo.material.opacity = st && s.jack ? .16 : 0;
  guard.rotation.y = W.guard = damp(W.guard, s.breaker ? 1.9 : 0, 4, d); W.angle = damp(W.angle, W.spin, 3.2, d); drum.rotation.x = -W.angle; latch.material.emissive.setHex(unlocked() ? 0x38ff90 : 0xff3a1c);
  // houle, lampe, lueurs
  const roll = Math.sin(now * .36 + 1); finds.step(d, s, roll); const flick = 1 - .06 * Math.max(0, Math.sin(now * 23) + Math.sin(now * 7.3) - 1.2) - (fed ? .35 + .1 * Math.sin(now * 40) : 0); lamp.rotation.z = roll * .13; lamp.rotation.x = Math.sin(now * .47) * .07; light.intensity = 9 * flick; bulb.material.emissiveIntensity = 6 * flick; glow.position.x = LX + Math.sin(lamp.rotation.z) * .33; glow.material.opacity = .4 * flick;
  W.bio = damp(W.bio, st === 3 ? 1 : st === 2 ? .08 : 0, .5, d); const pulse = W.bio * (1 + .2 * Math.sin(now * 1.3)); deep.intensity = pulse * 7; cold.intensity = 14 + SU.flash.value * 60; cold.color.setHex(0x6f9fc4).lerp(BLUE, W.bio * .6);
  updateSea(d, now, pulse, st === 4 ? clamp(since / 6.5, 0, 1) : 0); if (st === 4 && since > .8) { C.ty = Math.round(C.y / (2 * PI)) * 2 * PI - .06; C.tx = .02; }
  frames++;
}

const tell = k => { if (Array.isArray(t('lines.' + k))) { hush(); say(k); } };
const DO = {
  nope: () => sound.click(), sealed: () => sound.click(), fed() { sound.clunk(); sound.zap(); C.shake = .15; }, dial: () => sound.click(), safe() { sound.clunk(); later(.2, () => sound.chime(1)); }, 'fit.breaker': () => sound.clunk(), 'fit.jack'() { sound.click(); later(.3, () => sound.chime(0)); }, 'fit.crank': () => sound.clunk(),
  noCrank: () => sound.click(), locked() { sound.low(); C.shake = .2; }, winch() { W.spin += 2 * PI; sound.valve(); }, fuseBad() { sound.clunk(); sound.low(); }, power() { sound.power(); C.shake = .25; later(1.4, () => { if (S.focus === 'power') leave(); }); },
  dry: () => sound.pump(), eye: () => sound.whale(), unlocked() { sound.pump(); C.shake = .4; }, out() { W.spin += 2 * PI; sound.pump(); later(2, () => sound.whale()); C.tp.set(.35, 1.62, -.75); }
}, NEWS = ['fuseBad', 'power', 'dry', 'eye', 'unlocked', 'out']; // ce qui se passe en bas et se sent en haut
function show(s, now) { finds.show(s, now); cord.visible = !!s.jack; arm.visible = !!s.crank; if (now) { W.spin = W.angle = s.turns * 2 * PI; W.guard = s.breaker ? 1.9 : 0; } }
function change(s, prev, ev, who) {
  show(s); if (JSON.stringify(s.bags[1]) !== JSON.stringify(prev.bags[1])) showBag(); const mine = who === 'surface', [k, v] = ev.split('.'); if (['read', 'reread', 'sync'].includes(ev) || !mine && !NEWS.includes(ev)) return;
  if (ev === 'fuseBad' && !prev.fed) return; if (k === 'flip') { if (v === 'locker') sound.clunk(); else sound.step(); } if (k === 'take') sound.chime(2); DO[ev]?.(); tell(ev);
}
function begin(s) { W.bio = 0; show(s, true); resetSearch(); $('fade').style.opacity = 0; plate.redraw(plate.on); }

await launch({ id: 'undersong', rules, change, begin, ending: 9.4, step, test: { W, toFind: finds.toFind }, savings: [() => { light.castShadow = false; }] });
