// La station à deux : elle décide de tout, et envoie l'état de la partie à la surface.
import { $, time } from '../../../engine/core.js';
import { play as join, session, away } from '../../../engine/net/session.js';
import { setupRadio, hear } from '../../../engine/net/radio.js';
import { S, duo } from '../state.js';
import { crank } from '../puzzles.js';
import { valid } from './shared.js';

let since = Date.now(), quiet = false, first = true;
const share = () => { if (!quiet) session.room.share({ stage: S.stage, valves: [...S.valves], hints: S.hints, lied: S.lied, open: duo.open, turns: duo.turns, spent: Date.now() - S.t0 }); };

export function play(start) {
  setupRadio('surface'); duo.changed = share;
  const begin = d => { // d : l'état gardé par le relais, si la page a été rechargée
    const ok = valid(d) && d.stage > 0 && d.stage < 4; quiet = true; duo.open = ok && d.open; duo.turns = ok ? d.turns : 0; duo.fed = -99;
    start(ok ? { stage: d.stage, valves: d.valves, hints: d.hints, lied: d.lied, t0: Date.now() - d.spent } : {}); quiet = false; share();
  };
  join({
    begin(d) { if (first) { first = false; return begin(d); } S.t0 += Date.now() - since; S.on = $('end').hidden; share(); },
    pause() { since = Date.now(); S.on = false; },
    msg(d) {
      if (d.k === 'radio') hear(d); else if (d.k === 'feed') duo.fed = time.now; else if (d.k === 'crank') crank();
      else if (d.k === 'hint') { S.hints++; share(); } else if (d.k === 'again' && S.stage === 4) begin();
    }
  });
  $('again').onclick = () => begin(); return away;
}
