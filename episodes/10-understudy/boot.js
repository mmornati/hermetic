// Seul : les textes, puis le théâtre. À deux, le salon d'abord : la même page sert à celui du plateau et à celui de la salle.
import { ready, scope } from '../../engine/i18n.js';

await ready;
if (document.documentElement.dataset.mode === 'duo') scope(await (await import('../../engine/net/lobby.js')).lobby({ episode: '10-understudy', roles: ['station', 'surface'] }));
await import('./main.js');
document.getElementById('title').classList.add('live');
