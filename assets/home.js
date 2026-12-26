// L'accueil : une carte par jeu de episodes/list.js.
import { translate } from '../engine/i18n.js';
import { EPISODES } from '../episodes/list.js';
import { choice } from '../engine/measure.js';

const el = (tag, o = {}, ...inside) => { const { t, ...rest } = o, e = Object.assign(document.createElement(tag), rest); if (t) e.dataset.t = t; e.append(...inside); return e; };
const PAGES = { solo: ['', 'home.play', 'go'], duo: ['duo.html', 'home.playDuo', 'go two'] };
document.getElementById('games').append(...EPISODES.map(({ id, name, modes, info = 'home.info' }, i) => {
  const at = `episodes/${id}/`, links = modes.map(m => { const [page, t, className] = PAGES[m]; return el('a', { href: at + page, className: modes[0] === m ? 'go' : className, t }); });
  const view = el('a', { href: links[0].href, className: 'view', tabIndex: -1 }, el('img', { src: at + 'card.jpg', width: 1280, height: 720, alt: '', loading: i ? 'lazy' : 'eager' })); view.setAttribute('aria-hidden', 'true');
  return el('section', { className: 'game', id }, view, el('article', {}, el('span', { t: `home.episodes.${id}.number` }), el('h2', { textContent: name }), el('p', { t: `home.episodes.${id}.story` }), el('p', { t: info }), el('div', { className: 'modes' }, ...links)));
}));
translate();
// Un navigateur qui demande à ne pas être suivi a déjà répondu.
const box = document.getElementById('measure'); box.checked = choice.on; box.disabled = choice.blocked; box.onchange = () => choice.set(box.checked);
