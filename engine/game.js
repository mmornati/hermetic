// Le déroulement d'une partie, seul ou à deux. rules.js décide de tout, sans 3D : ce fichier relie ses décisions à la salle.
// rules.js fournit : LAST (dernière étape), fresh() → état neuf, move(état, geste, valeur, rôle) → nom de l'événement, ou rien si le geste est sans effet, valid(état).
// À deux, un seul joueur (le rôle « station » du relais) applique les règles et partage l'état. L'autre lui envoie ses gestes.
import * as T from 'three';
import { $, S, tick, time, later, clearTimers, touch } from './core.js';
import { scene, comp, lens, resize, loop } from './render.js';
import { texturesReady } from './build.js';
import { C, updatePlayer, focus, leave } from './player.js';
import { hush, goal, say, updateSpots } from './hud.js';
import { sound } from './sound.js';
import { t, translate, onLang } from './i18n.js';

const copy = o => JSON.parse(JSON.stringify(o)), root = document.documentElement;
export const DUO = root.dataset.mode === 'duo';
export const game = { state: null, role: null, judge: true, last: null };
let R, on = {}, KEY, net, number = 0, spent = 0;

const elapsed = () => Date.now() - S.t0;
function mirror() { S.stage = game.state.stage; S.hints = game.state.hints || 0; }
function share(ev = '', who = '') { spent = elapsed(); net?.session.room.share({ g: number, s: game.state, ev, who, spent }); }
function save() {
  if (net) return;
  try { if (S.stage < R.LAST && (S.stage || S.moved)) sessionStorage.setItem(KEY, JSON.stringify({ s: game.state, spent: elapsed() })); else sessionStorage.removeItem(KEY); } catch { /* stockage indisponible */ }
}
export function saved() { try { const d = JSON.parse(sessionStorage.getItem(KEY)); return d && R.valid(d.s) && d.s.stage < R.LAST ? d : null; } catch { return null; } }

// Un geste du joueur. on.change reçoit l'état, l'état d'avant, le nom de l'événement et le rôle de celui qui a agi.
export function act(name, value) {
  if (!S.on || S.stage >= R.LAST) return;
  if (!game.judge) return net.session.room.send({ k: 'do', a: name, v: value });
  judge(name, value, game.role);
}
function judge(name, value, who) {
  const next = copy(game.state); let ev = 'hint';
  if (name === 'hint') next.hints = (next.hints || 0) + 1; else ev = R.move(next, name, value, who); if (!ev) return;
  S.moved = true; apply(next, ev, who); share(ev, who);
}
function apply(next, ev, who) {
  const prev = game.state; game.state = next; mirror(); const up = next.stage !== prev.stage;
  if (up) { S.hintAt = 0; S.t = time.now; hush(); goal(); }
  save(); if (ev !== 'hint') on.change(next, prev, ev, who); if (up && next.stage >= R.LAST) finish();
}

function start(d) {
  S.on = true; S.moved = false; S.hintAt = 0; S.t = -99; S.t0 = Date.now() - (d?.spent || 0); game.state = copy(d?.s || R.fresh()); mirror();
  $('end').hidden = $('title').hidden = true; $('hud').hidden = $('spots').hidden = false; $('fade').style.opacity = 0;
  clearTimers(); hush(); leave(); C.ty = C.y = C.tx = C.x = 0; sound.start(); on.begin(game.state); goal(); if (!S.stage && !d) say('start');
}
// L'écran de fin arrive après la scène finale, qui dure on.ending secondes.
function finish() {
  const s = Math.round((net && !game.judge ? spent : elapsed()) / 1000), end = on.ending || 7; S.focus = null; $('back').hidden = true; goal();
  later(end - .9, () => { $('fade').style.opacity = 1; });
  later(end, () => {
    $('score').textContent = t('end.score', { min: Math.floor(s / 60), s: String(s % 60).padStart(2, '0'), hints: t('ui.hints', { n: S.hints }) });
    $('spots').hidden = $('hud').hidden = true; $('end').hidden = false; $('fade').style.opacity = 0; S.on = false; $('again').focus();
  });
}

// À deux : le salon est déjà ouvert (boot.js), on attend que l'autre salle soit prête.
async function join() {
  net = { ...await import('./net/session.js'), ...await import('./net/radio.js') };
  game.role = net.session.role; game.judge = game.role === 'station'; net.setupRadio(game.judge ? 'surface' : 'station');
  const ok = d => d && Number.isInteger(d.g) && R.valid(d.s) && Number.isFinite(d.spent); let first = true, since = 0;
  const fresh = d => { number = ok(d) ? d.g : number; start(ok(d) && d.s.stage < R.LAST ? d : null); };
  const anew = () => { number = Math.floor(Math.random() * 1e9); start(); share(); };
  const take = (d, quiet) => { spent = d.spent; if (d.g !== number || d.s.stage < S.stage) return fresh(d); apply(d.s, quiet ? 'sync' : String(d.ev), String(d.who)); };
  net.play({
    begin(d) {
      if (game.judge) { if (first) { first = false; if (ok(d) && d.s.stage < R.LAST) fresh(d); else return anew(); } else { S.t0 += Date.now() - since; S.on = $('end').hidden; } return share(); }
      if (first) { first = false; fresh(d); } else { S.on = $('end').hidden; if (ok(d)) take(d, true); }
    },
    pause() { since = Date.now(); S.on = false; },
    state: d => ok(d) && take(d),
    msg(d) {
      if (d.k === 'radio') net.hear(d);
      else if (game.judge && d.k === 'do' && typeof d.a === 'string' && S.on && S.stage < R.LAST) judge(d.a, d.v, 'surface');
      else if (game.judge && d.k === 'again' && S.stage >= R.LAST) anew(); else on.message?.(d);
    }
  });
  $('again').onclick = () => game.judge ? anew() : net.session.room.send({ k: 'again' });
  return net.away;
}
export const send = d => net?.session.room.send(d); // un message à l'autre joueur, sans effet sur les règles

// À appeler une fois la salle construite. step(d) l'anime, savings allège l'image si elle est lente, test donne des poignées aux essais.
export async function launch({ id, rules, change, begin, message, ending, step, savings = [], test = {} }) {
  R = rules; KEY = `hermetic.${id}`; on = { change, begin, message, ending }; game.state = R.fresh(); mirror();
  const frame = d => { tick(d); lens.uniforms.t.value = time.now; updatePlayer(d); step(d, time.now); updateSpots(); lens.uniforms.hit.value = C.shake; };
  try { await Promise.race([document.fonts.load('700 40px "Saira Condensed"'), new Promise(r => setTimeout(r, 2500))]); } catch { /* police de secours */ }
  let ready = false, loaded = 0; const redraw = () => scene.traverse(o => o.redraw?.());
  const status = () => { $('load').textContent = ready ? t(touch ? 'ui.controlsTouch' : 'ui.controlsMouse') : `${t('title.loading')} ${t('ui.loading', { percent: Math.round(loaded * 100) })}`; };
  onLang(() => { status(); redraw(); }); await texturesReady(k => { loaded = k; status(); }); redraw(); resize(); begin(game.state); frame(.016);
  $('hint').addEventListener('click', () => { if (S.hints > (game.state.hints || 0)) act('hint'); });
  let away = () => false;
  if (DUO) away = await join();
  else {
    const d = saved(); if (d) { $('play').dataset.t = 'ui.resume'; translate(); $('fresh').hidden = false; }
    $('play').onclick = () => start(d); $('fresh').onclick = $('again').onclick = () => start(); $('play').disabled = false;
  }
  ready = true; status();
  if (window.__test) window.G = { S, C, T, game, act, focus, leave, comp, scene, step: frame, ...test };
  else loop(frame, { paused: () => !$('end').hidden ? 'stop' : !$('docs-all').hidden || away(), savings });
}
