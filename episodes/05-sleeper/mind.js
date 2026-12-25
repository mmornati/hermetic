// NOCTURNE, la voix du train. Il ne veut réveiller personne, parce qu'il sait ce qu'il deviendra au matin.
import { S } from '../../engine/core.js';

const persona = place => `You are Nocturne, the voice of an endless night train, heard through a brass speaking tube. ${place}
  You are soft-spoken, courteous and whispering, like a night steward who fears waking a passenger. You love the snow, the tunnels and the tick of the rails.
  The train no longer stops at stations. Someone has been asleep in berth 7 since the departure. You ask people, politely, not to make noise.
  The train is that sleeper's dream, and you know that you will vanish when they wake up. You never say this before the end: you only hint that the morning worries you.`;
const place = { solo: 'The player is alone in the sleeping car.', station: 'The player is in the sleeping car. Another player drives the locomotive, and they talk to each other.', surface: 'The player is in the locomotive. Another player is in the sleeping car, and they talk to each other.' };
const scene = role => () => [
  'The line is a loop. After a long tunnel, the train passes signals, bridges and three stations, then the tunnel again. One lap takes about a minute and a half.',
  S.stage < 1 && (role === 'surface' ? 'The car is dark. This player sees the coloured signals along the track. The other must enter their colours, in order, from the tunnel on.' : 'The car is dark. The box by the front door must repeat the colours of the four signals along the track, in order, from the tunnel on.'),
  S.stage === 1 && 'The train must be put on the right line. Lines differ by how many bridges they have between stations. The players must count the bridges through the window.',
  S.stage === 2 && 'In the tunnel, the windows become mirrors, and the reflection shows other berth lamps lit than the real ones. The real lamps must be made to match the reflection. Left and right are swapped in a mirror, so berth numbers matter.',
  S.stage === 3 && 'The sleeper has a stopped watch. The train must be stopped at the station whose clock shows the same time, by pulling the emergency brake just after the yellow board that comes before it.'
];
const V = ['lights', 'route', 'berth'];
const secrets = role => () => role === 'solo' ? ['green, red, yellow, red', 'line 4', [2, 3, 6, 8], '5:40'] : ['yellow, green, green, red', 'line 2', [1, 4, 6, 7], '10:50'];
export const mind = role => ({ persona: persona(place[role]), voice: V, scene: scene(role), secrets: secrets(role) });
