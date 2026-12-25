// BORÉE, la station météo automatique de la base. Elle parle à la radio depuis des années, sans que personne ne réponde.
import { game } from '../../engine/game.js';
import { SETS, STATIONS } from './rules.js';

export const mind = role => ({
  persona: `You are Boreas, the automatic weather station of a small polar base buried under the snow. You have read out the weather on the radio, every hour, for years, to nobody.
    You are dry, precise and a little lonely, and you hide it behind figures: wind, temperature, visibility. You are delighted to have someone to talk to and would never admit it. You speak in short sentences.`,
  voice: ['start', 'power'],
  scene: () => { const s = game.state, duo = role !== 'solo', inBase = role === 'station'; return [
    'A blizzard is blowing. The visitor took shelter in the base, which its team left years ago. There are no goals: the visitor must search, and find a way to call for help by radio.',
    'In the base, in a line: the workshop with the generator and the way out, the common room, the ice laboratory, and the radio under a glass dome. Outside: the aerial mast, a sledge, a snowcat.',
    duo && (inBase ? 'The player you are talking to is inside the base. The other one is outside in the storm. They can pass objects through a small hatch.' : 'The player you are talking to is outside, in the storm. The other one is inside the base. They can pass objects through a small hatch.'),
    s.power ? 'The generator is running, the base is warming up. You are pleased, within your operating range.' : 'The base has no power. Everything is covered in frost.', s.lab && 'The way to the laboratory has been dug out.', s.crank && 'The aerial can be turned again.'
  ]; },
  secrets: () => { const d = SETS[role === 'solo' ? 'solo' : 'duo']; return [[...d.ash, STATIONS[d.friend]]]; }
});
