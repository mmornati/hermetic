// Les gestes de la station qui ne passent pas tout droit par les règles : lire, regarder, taper un code.
import { later } from '../../engine/core.js';
import { act, game } from '../../engine/game.js';
import { hush, say, read as open } from '../../engine/hud.js';
import { sound } from '../../engine/sound.js';
import { t } from '../../engine/i18n.js';
import { W } from './world.js';

export const look = k => { hush(); say('look.' + k); };
export const read = k => { open(k); act('read', k); };
export const pick = (i, me = 0) => game.state.took[me].includes(i) ? look('empty') : act('take', i);
// Une touche du pupitre. last : la dernière jouée, pour l'éclairer.
export const song = { last: 0 }, sing = i => { song.last = i; act('sing', i); };
// Dit la réplique d'un événement, si elle existe.
export const tell = k => { if (Array.isArray(t('lines.' + k))) { hush(); say(k); } };

let screen = () => {}; export const onType = f => { screen = f; };
export function press(k, g) {
  const s = game.state; if (!s.stage) return look('noPower'); if (s.open || s.stage > 3) return; if (g) { g.position.z = .045; later(.12, () => g.position.z = .06); } sound.click();
  if (k === 'C') W.typed = ''; else if (k !== 'OK' && W.typed.length < 4) W.typed += k; screen(); if (W.typed.length === 4) later(.35, () => { if (W.typed.length < 4) return; const code = W.typed; W.typed = ''; act('code', code); });
}
