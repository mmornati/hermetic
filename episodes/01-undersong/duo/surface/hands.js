// Les gestes de la cabine qui ne passent pas tout droit par les règles : lire, regarder, écouter.
import { later } from '../../../../engine/core.js';
import { act, game } from '../../../../engine/game.js';
import { hush, say, read as open } from '../../../../engine/hud.js';
import { sound } from '../../../../engine/sound.js';
import { SONG, SEEN } from '../../rules.js';

export const look = k => { hush(); say('look.' + k); };
export const read = k => { open(k); act('read', k); };
export const pick = i => game.state.took[1].includes(i) ? look('empty') : act('take', i);
export function listen() { const s = game.state; if (!s.jack) return look('socket'); if (s.stage < 2) return look('quiet'); if (s.stage > 2) return look('silent'); SONG.slice(SEEN).forEach((k, i) => later(i * .85, () => sound.note(k))); }
