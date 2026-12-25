// Le seul endroit où du texte devient du HTML, ou une adresse un programme. Il ne sert qu'aux textes du jeu : jamais à ce qu'écrit un joueur ou une IA.
const trusted = window.trustedTypes?.createPolicy('hermetic', { createHTML: s => s, createScriptURL: s => s }), html = s => trusted ? trusted.createHTML(s) : s;
export const setHtml = (el, s) => { el.innerHTML = html(s); };
export const addHtml = (el, s) => el.insertAdjacentHTML('beforeend', html(s));
export const vaultWorker = () => { const u = new URL('mind/vault.worker.js', import.meta.url).href; return new Worker(trusted ? trusted.createScriptURL(u) : u, { type: 'module' }); };
