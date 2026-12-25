// Seul : les textes, puis la base. À deux, le salon d'abord : la même page sert à celui du dedans et à celui du dehors.
import { ready, scope } from '../../engine/i18n.js';

await ready;
if (document.documentElement.dataset.mode === 'duo') scope(await (await import('../../engine/net/lobby.js')).lobby({ episode: '09-whiteout', roles: ['station', 'surface'] }));
await import('./main.js');
document.getElementById('title').classList.add('live');
