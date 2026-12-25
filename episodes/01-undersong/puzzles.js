// Ce qui se passe quand on manipule : relie les règles, la salle et les répliques.
import { $, PI, time, later, clearTimers } from '../../engine/core.js';
import { say, hush, goal } from '../../engine/hud.js';
import { C, leave } from '../../engine/player.js';
import { sound } from '../../engine/sound.js';
import { t } from '../../engine/i18n.js';
import { S, W, duo } from './state.js';
import { FEED, FUSES, FUSES_START, VALVES, VALVES_START, VALVE_STEPS, CODE, WINCH, fusesOk, valvesOk, songAnswer, codeAnswer } from './rules.js';
import { fuseObj, lever, spark, wheels, keys, disp } from './stations.js';

export function tapFuse(i) { if (S.stage) return; if (S.sel < 0) { S.sel = i; sound.click(); } else { const a = S.sel; S.sel = -1; if (a !== i) { [S.fuses[a], S.fuses[i]] = [S.fuses[i], S.fuses[a]]; fuseObj[a].tag.redraw(); fuseObj[i].tag.redraw(); } sound.clunk(); } }
export function pull() { if (S.stage) return; S.sel = -1; lever.down = 1; sound.clunk(); later(.35, () => { if (fusesOk(S.fuses)) { if (!duo || time.now - duo.fed < FEED) advance(1); else { sound.low(); say('noFeed'); later(.5, () => lever.down = 0); } } else { spark.intensity = 60; C.shake = .5; sound.zap(); say('fuseBad'); later(.5, () => lever.down = 0); } }); }
export function turn(i) { if (S.stage !== 1) { if (!S.stage) say('noPower'); return; } S.valves[i] = (S.valves[i] + 1) % VALVE_STEPS; wheels[i].cnt.redraw(); sound.valve(); duo?.changed(); if (valvesOk(S.valves)) later(1.1, () => S.stage === 1 && advance(2)); }
export function sing(i) { keys[i].lit = 1; sound.note(i); if (S.stage !== 2) { if (S.stage < 2) say('noSonar'); return; } W.idle = 0; S.played.push(i); if (S.played.length < 5) return;
  const r = songAnswer(S.played); later(.7, () => { S.played = []; if (r === 'ok') advance(3); else { hush(); say(r === 'echo' ? 'songRaw' : 'songBad'); sound.low(); W.song = -1.5; } }); }
export function press(s, g) { if (S.stage < 1) return say('noPower'); if (S.stage > 3 || duo?.open) return; if (g) { g.position.z = .045; later(.12, () => g.position.z = .06); } sound.click(); if (s === 'C') S.typed = ''; else if (s === 'OK') { if (S.typed.length === 4) test(); return; } else if (S.typed.length < 4) S.typed += s; disp.redraw(); if (S.typed.length === 4) later(.35, () => S.typed.length === 4 && test()); }
function test() { const r = codeAnswer(S.typed); S.typed = ''; if (r === 'ok' && S.stage === 3) return duo ? unlock() : advance(4); disp.redraw(true); sound.zap(); C.shake = .4; later(.9, () => disp.redraw()); hush(); if (r === 'lie') { S.lied = true; S.hintAt = Math.max(S.hintAt, 1); say('lie'); } else say('codeBad'); }
// À deux, le bon code ne suffit pas : la surface doit encore remonter la nacelle.
function unlock() { duo.open = true; S.aside = 'opened'; S.typed = CODE; disp.redraw(); sound.power(); hush(); goal(); say('unlocked'); duo.changed(); }
export function crank() { if (S.stage !== 3 || !duo.open) return; duo.turns++; sound.valve(); C.shake = .15; if (duo.turns >= WINCH) advance(4); else duo.changed(); }
function advance(n) { S.stage = n; S.aside = ''; S.hintAt = 0; hush(); goal(); S.t = time.now; save(); disp.redraw();
  if (n === 1) { sound.power(); C.shake = .3; later(1.4, leave); say('power'); W.tease = time.now + 3; }
  if (n === 2) { sound.pump(); say('dry'); later(1.6, () => { leave(); C.ty = Math.round(C.ty / (2 * PI)) * 2 * PI; C.tx = .05; }); }
  if (n === 3) { sound.whale(); say('eye'); }
  if (n === 4) { disp.redraw(); sound.pump(); sound.power(); C.tp.set(0, 1.5, 1.4); C.ty = Math.round((C.ty - PI) / (2 * PI)) * 2 * PI + PI; C.tx = 0; $('back').hidden = true; S.focus = null; say('out'); const s = Math.round((Date.now() - S.t0) / 1000);
    $('score').textContent = t(S.lied ? 'end.scoreLied' : 'end.score', { min: Math.floor(s / 60), s: String(s % 60).padStart(2, '0'), hints: t('ui.hints', { n: S.hints }) }); later(6.5, () => { $('fade').style.opacity = 1; }); later(7.4, () => { $('spots').hidden = true; $('end').hidden = false; $('fade').style.opacity = 0; $('hud').hidden = true; S.on = false; $('again').focus(); }); } }
export function reset(d = {}) { Object.assign(S, {stage: 0, fuses: [...FUSES_START], valves: [...VALVES_START], sel: -1, played: [], typed: '', hints: 0, hintAt: 0, lied: false, t0: Date.now()}, d); S.aside = duo?.open ? 'opened' : ''; if (S.stage > 0) S.fuses = [...FUSES]; if (S.stage > 1) S.valves = [...VALVES]; lever.down = S.stage > 0 ? 1 : 0; fuseObj.forEach(f => f.tag.redraw()); wheels.forEach(w => w.cnt.redraw()); disp.redraw(); W.level = S.stage < 2 ? .2 : -.1; clearTimers(); hush(); leave(); C.ty = C.y = 0; C.tx = C.x = 0; goal(); }

// Point de reprise, dans cet onglet seulement : un rechargement ne fait pas perdre la partie.
const KEY = 'hermetic.undersong';
export function save() { if (duo) return duo.changed(); try { if (S.stage > 0 && S.stage < 4) sessionStorage.setItem(KEY, JSON.stringify({ stage: S.stage, hints: S.hints, lied: S.lied, t0: S.t0 })); else sessionStorage.removeItem(KEY); } catch { /* stockage indisponible */ } }
export function saved() { try { const d = JSON.parse(sessionStorage.getItem(KEY)); return d?.stage > 0 && d.stage < 4 ? d : null; } catch { return null; } }
