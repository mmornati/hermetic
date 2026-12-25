// Le seul endroit où du texte devient du HTML. Il ne sert qu'aux textes du jeu : jamais à ce qu'écrit un joueur ou une IA.
const trusted = window.trustedTypes?.createPolicy('hermetic', { createHTML: s => s }), html = s => trusted ? trusted.createHTML(s) : s;
export const setHtml = (el, s) => { el.innerHTML = html(s); };
export const addHtml = (el, s) => el.insertAdjacentHTML('beforeend', html(s));
