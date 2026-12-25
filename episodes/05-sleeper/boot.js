// Seul : les textes, puis le train. À deux, le salon d'abord : la même page sert aux deux rôles.
import { ready, scope } from '../../engine/i18n.js';

await ready;
if (document.documentElement.dataset.mode === 'duo') scope(await (await import('../../engine/net/lobby.js')).lobby({ episode: '05-sleeper', roles: ['station', 'surface'] }));
await import('./main.js');
document.getElementById('title').classList.add('live');
