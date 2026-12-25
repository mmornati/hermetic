// État propre à l'épisode : S est sauvegardable, W décrit le monde animé.
import { S } from '../../engine/core.js';
import { DUO, FUSES_START, VALVES_START } from './rules.js';

Object.assign(S, { fuses: [...FUSES_START], sel: -1, valves: [...VALVES_START], played: [], typed: '', lied: false });
export { S };
// À deux seulement : ce que fait la surface (fed : heure du dernier contact), et changed() pour lui envoyer l'état. Voir duo/station.js.
export const duo = DUO ? { fed: -99, open: false, turns: 0, changed() {} } : null;
export const W = { level: .2, reach: 4, tease: -99, eye: 0, power: 0, song: 0, idle: 99, mirror: true };
export const COL = [0xff5a3c, 0xd9f24a, 0x35e0e8, 0xb06bff];
