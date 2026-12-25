// À deux : le salon d'abord, puis la salle du rôle obtenu.
import { ready, scope } from '../../../engine/i18n.js';
import { lobby } from '../../../engine/net/lobby.js';

await ready;
const role = await lobby({ episode: '01-undersong', roles: ['station', 'surface'] }); scope(role);
await import(role === 'station' ? '../main.js' : './surface/main.js');
document.getElementById('title').classList.add('live');
