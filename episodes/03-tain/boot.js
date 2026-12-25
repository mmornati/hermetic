// Le salon d'abord, puis la salle : la même page sert aux deux rôles.
import { ready, scope } from '../../engine/i18n.js';
import { lobby } from '../../engine/net/lobby.js';

await ready;
scope(await lobby({ episode: '03-tain', roles: ['station', 'surface'] }));
await import('./main.js');
document.getElementById('title').classList.add('live');
