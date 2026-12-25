// La surface : elle affiche l'état envoyé par la station, et ne lui envoie que des gestes. Elle ne juge aucune énigme.
import * as T from 'three';
import { $, V, PI, clamp, damp, touch, time, tick, later, clearTimers } from '../../../../engine/core.js';
import { scene, cam, lens, comp, environment, resize, loop } from '../../../../engine/render.js';
import { mergeStatic, texturesReady } from '../../../../engine/build.js';
import { C, setup, updatePlayer, focus, leave } from '../../../../engine/player.js';
import { setupHud, updateSpots, say, hush, goal } from '../../../../engine/hud.js';
import { setupMind } from '../../../../engine/mind/index.js';
import { play, session, away } from '../../../../engine/net/session.js';
import { setupRadio, hear } from '../../../../engine/net/radio.js';
import { t, onLang } from '../../../../engine/i18n.js';
import { sound } from '../../../../engine/sound.js';
import { S, duo } from '../../state.js';
import { FEED, SONG, SEEN, WINCH } from '../../rules.js';
import { valid } from '../shared.js';
import { surface } from '../mind.js';
import { M, LX, lamp, bulb, glow, light, cold, deep } from './cabin.js';
import { SU, updateSea } from './sea.js';
import { ST, papers, breaker, plate, pilot, gauges, scope, scopeHalo, drum, latch, targets, unlocked } from './posts.js';

const W = { fed: -99, was: false, spin: 0, angle: 0, bio: 0, hints: 0 }; let frames = 0;
const tell = (k, more) => session.room.send({ k, ...more });
export function close() { if (S.stage || time.now - W.fed < FEED) return; W.fed = time.now; sound.clunk(); sound.zap(); C.shake = .15; tell('feed'); hush(); say('fed'); }
export function listen() { if (S.stage < 2) return say('quiet'); if (S.stage > 2) return; SONG.slice(SEEN).forEach((k, i) => later(i * .85, () => sound.note(k))); }
export function wind() { if (S.stage > 3) return; if (!unlocked()) { sound.low(); C.shake = .2; hush(); return say('locked'); } if (W.spin - W.angle > 2.2 * PI) return; W.spin += 2 * PI; sound.valve(); tell('crank'); }

environment(0x07090c, [[0xffb060, 6, 0, 3, 0, 1.4, .1, 1.4], [0x5f8fb4, 3, 0, 1.6, -6, 7, 2, .1], [0x4a2a14, 1, 0, -4, 0, 10, .1, 10], [0xffc890, 2, 4, 1, 2, .1, 2, 2]], .3);
mergeStatic(M, [lamp, drum, breaker]);
setup({
  home: V(0, 1.6, .75), stations: ST,
  onKey(st, k) { if (st === 'power' && (k === 'l' || k === '1')) close(); else if (st === 'hydro' && k === '1') listen(); else if (st === 'winch' && (k === 'l' || k === '1')) wind(); }
});
setupHud({ papers, plan: () => '', spots: [['power', V(-2.2, 2.12, -.95), .3], ['gauges', V(2.2, 2.0, -.95), .3], ['hydro', V(-.72, 1.38, -2.0), .2], ['winch', V(1.3, 1.62, -2.0), .2]] });
setupMind(surface); setupRadio('station');

const BLUE = new T.Color(0x2a7dff);
function step(d) {
  tick(d); lens.uniforms.t.value = time.now; updatePlayer(d); const st = S.stage, now = time.now, since = now - (S.t ?? -99);
  // le disjoncteur retombe seul
  const fed = now - W.fed < FEED && !st, live = fed || st > 0; if (W.was && !fed && !st) { sound.clunk(); say('fell'); } W.was = fed; breaker.rotation.x = damp(breaker.rotation.x, live ? 0 : 1.15, 14, d); if (plate.on !== live) plate.redraw(plate.on = live); pilot.material.emissive.setHex(live ? 0x38ff90 : 0xff3a1c); pilot.material.emissiveIntensity = live ? 2.5 : 1.4 + Math.sin(now * 4);
  const to = targets(); gauges.forEach((g, i) => { const v = to[i] + (st === 1 ? Math.sin(now * 9 + i) * .03 : 0); if (Math.abs(g.v - v) > .02) { g.v = damp(g.v, v, 5, d); g.redraw(g.v); } });
  if ((frames & 3) === 0) scope.redraw(now); scopeHalo.material.opacity = st ? .16 : 0;
  W.angle = damp(W.angle, W.spin, 3.2, d); drum.rotation.x = -W.angle; latch.material.emissive.setHex(unlocked() ? 0x38ff90 : 0xff3a1c);
  // houle, lampe, lueurs
  const roll = Math.sin(now * .36 + 1), flick = 1 - .06 * Math.max(0, Math.sin(now * 23) + Math.sin(now * 7.3) - 1.2) - (fed ? .35 + .1 * Math.sin(now * 40) : 0); lamp.rotation.z = roll * .13; lamp.rotation.x = Math.sin(now * .47) * .07; light.intensity = 9 * flick; bulb.material.emissiveIntensity = 6 * flick; glow.position.x = LX + Math.sin(lamp.rotation.z) * .33; glow.material.opacity = .4 * flick;
  W.bio = damp(W.bio, st === 3 ? 1 : st === 2 ? .08 : 0, .5, d); const pulse = W.bio * (1 + .2 * Math.sin(now * 1.3)); deep.intensity = pulse * 7; cold.intensity = 14 + SU.flash.value * 60; cold.color.setHex(0x6f9fc4).lerp(BLUE, W.bio * .6);
  updateSea(d, now, pulse, st === 4 ? clamp(since / 6.5, 0, 1) : 0); if (st === 4 && since > .8) { C.ty = Math.round(C.y / (2 * PI)) * 2 * PI - .06; C.tx = .02; }
  updateSpots(); lens.uniforms.hit.value = C.shake; frames++;
}

// Ce que la station vient de changer.
function apply(d, quiet) {
  if (!valid(d)) return; const from = S.stage, was = duo.open; S.valves = d.valves; S.lied = d.lied; duo.open = d.open; duo.turns = d.turns;
  if (d.stage !== from) { S.stage = d.stage; S.hintAt = 0; S.t = time.now; hush(); if (!quiet) change(d, from); goal(); }
  else if (d.open && !was && !quiet) { hush(); sound.pump(); C.shake = .4; say('unlocked'); }
}
function change(d, from) {
  const n = d.stage; if (n < from) return begin(d);
  if (n === 1) { sound.power(); C.shake = .25; later(1.4, leave); say('power'); } if (n === 2) { sound.pump(); later(1.6, leave); say('dry'); } if (n === 3) { sound.whale(); later(1.6, leave); say('eye'); }
  if (n === 4) {
    sound.pump(); later(2, () => sound.whale()); S.focus = null; $('back').hidden = true; C.tp.set(.35, 1.62, -.75); say('out'); const s = Math.round(d.spent / 1000);
    $('score').textContent = t(d.lied ? 'end.scoreLied' : 'end.score', { min: Math.floor(s / 60), s: String(s % 60).padStart(2, '0'), hints: t('ui.hints', { n: d.hints }) });
    later(8.5, () => { $('fade').style.opacity = 1; }); later(9.4, () => { $('spots').hidden = true; $('end').hidden = false; $('fade').style.opacity = 0; $('hud').hidden = true; S.on = false; $('again').focus(); });
  }
}
function begin(d) {
  clearTimers(); hush(); S.on = true; S.stage = 0; S.hintAt = 0; S.t = -99; S.valves = [0, 0, 0]; Object.assign(duo, { open: false, turns: 0 }); Object.assign(W, { fed: -99, was: false, spin: 0, angle: 0 });
  $('end').hidden = $('title').hidden = true; $('hud').hidden = $('spots').hidden = false; leave(); C.ty = C.y = 0; C.tx = C.x = 0; sound.start(); apply(d, true); goal(); if (!S.stage) say('start');
}

try { await Promise.race([document.fonts.load('700 40px "Saira Condensed"'), new Promise(r => setTimeout(r, 2500))]); } catch { /* police de secours */ }
let ready = false, loaded = 0; const status = () => { $('load').textContent = ready ? t(touch ? 'ui.controlsTouch' : 'ui.controlsMouse') : `${t('title.loading')} ${t('ui.loading', { percent: Math.round(loaded * 100) })}`; };
onLang(() => { status(); scene.traverse(o => o.redraw?.()); plate.redraw(plate.on); }); await texturesReady(k => { loaded = k; status(); }); scene.traverse(o => o.redraw?.()); resize(); step(.016); ready = true; status();

let first = true;
play({
  begin(d) { if (first) { first = false; return begin(d); } S.on = $('end').hidden; if (d) apply(d); },
  pause() { S.on = false; }, state: d => apply(d), msg(d) { if (d.k === 'radio') hear(d); }
});
$('hint').addEventListener('click', () => { if (S.hints > W.hints) { W.hints = S.hints; tell('hint'); } }); // la station tient le compte des deux
$('again').onclick = () => tell('again');

if (window.__test) window.G = { S, C, W, duo, step, focus, leave, close, listen, wind, comp, cam, WINCH };
else loop(step, { paused: () => !$('end').hidden ? 'stop' : !$('docs-all').hidden || away(), savings: [() => { light.castShadow = false; }] });
