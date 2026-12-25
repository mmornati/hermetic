// Règles et solutions de Curio, sans 3D : seul ce fichier décide. Attention, solutions en clair ci-dessous.
// Tout est ouvert dès le début, et l'état retient ce qui a été trouvé. L'étape 1 est la sortie.
export const LAST = 1;

// Le semainier : les tiroirs à laisser sortis, du haut vers le bas. La troisième silhouette, derrière le paravent, le montre de profil.
export const PROFILE = [0, 1, 0, 0, 1, 1, 0], MAGNET = 3, TOY = 6; // tiroirs qui contiennent l'aimant et la petite chaise

// La table à jeux : la case dont le fil du bois est tourné. Les claires ont le fil en long, les sombres en travers.
export const SIDE = 6, ODD = 15;

// L'oiseau regarde un tube à chaque note. Tubes et lames ne sont pas rangés : seule la longueur compte. 0 : le plus court, le plus aigu.
export const TUBES = [3, 0, 5, 2, 4, 1], BLADES = [2, 5, 0, 3, 1, 4], SONG = [3, 5, 1, 4, 0];

// Le bureau reçoit chaque médaillon dans le creux dont le dessin lui répond.
export const MEDALS = ['sun', 'moon', 'star'], SLOTS = ['flower', 'owl', 'ship'], FITS = { sun: 'flower', moon: 'owl', star: 'ship' };

// Le cabinet en miniature : quatre meubles, trois places chacun [x, z, orientation]. Le parquet a gardé la trace claire de la bonne place.
export const PIECES = ['screen', 'table', 'stand', 'chair'], PLACES = {
  screen: [[1.36, 2.46, Math.PI], [2.35, 1.95, -2.6], [2.78, 1.25, -Math.PI / 2]],
  table: [[-2.4, .62, 0], [-2.4, -.4, 0], [-1.7, 1.15, 0]],
  stand: [[2.4, .3, -Math.PI / 2], [1.62, -2.25, 0], [2.0, .95, -2]],
  chair: [[-1.35, 2.2, 2.7], [-2.05, 2.35, Math.PI], [-2.75, 2.1, 2.2]]
}, HOME = [2, 1, 1, 2];

export const ITEMS = ['magnet', 'toy', 'crank', 'sun', 'moon', 'star'];
export const DOCS = ['ledger', 'under', 'frames', 'letter'];
const TAKE = { magnet: ['magnet'], toy: ['toy'], crank: ['crank'], sun: ['sun'], moon: ['moon'], star: ['star'] };
const BITS = ['screen', 'chair', 'chest', 'table', 'crank', 'blades', 'sun', 'moon', 'star', 'toy'];

export const fresh = () => ({ stage: 0, bag: [], took: [], docs: [], drawers: [0, 0, 0, 0, 0, 0, 0], notes: [], places: [0, 0, 0, 0], ...Object.fromEntries(BITS.map(k => [k, 0])), hints: 0 });
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, some = (l, from) => Array.isArray(l) && new Set(l).size === l.length && l.every(v => from.includes(v)), row = (l, n, max) => Array.isArray(l) && l.length === n && l.every(v => int(v, 0, max)), same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
export const valid = s => !!s && int(s.stage, 0, LAST) && BITS.every(k => int(s[k], 0, 1)) && some(s.bag, ITEMS) && some(s.took, Object.keys(TAKE)) && some(s.docs, DOCS) && row(s.drawers, 7, 1) && Array.isArray(s.notes) && s.notes.length < SONG.length && s.notes.every(v => int(v, 0, 5)) && row(s.places, 4, 2) && int(s.hints, 0, 999);

export const placed = s => MEDALS.filter(m => s[m]).length, open = s => placed(s) === 3;
const reach = { magnet: s => s.drawers[MAGNET], toy: s => s.drawers[TOY], crank: s => s.chair, sun: s => s.chest, moon: s => s.table, star: s => s.blades };

export function move(s, name, v) {
  if (name === 'flip' && (v === 'screen' || v === 'chair')) { s[v] = +!s[v]; return `${v}.${s[v]}`; }
  if (name === 'read' && DOCS.includes(v)) { if (v === 'under' && !s.chair || v === 'frames' && !s.screen || v === 'letter' && !placed(s)) return; if (s.docs.includes(v)) return 'reread'; s.docs.push(v); return 'read'; }
  if (name === 'take' && Object.hasOwn(TAKE, v) && reach[v](s) && !s.took.includes(v)) { s.took.push(v); s.bag.push(...TAKE[v]); return `take.${v}`; }
  if (name === 'drawer' && int(v, 0, 6)) { s.drawers[v] = +!s.drawers[v]; if (!s.chest && same(s.drawers, PROFILE)) { s.chest = 1; return 'chest'; } return s.drawers[v] ? 'pull' : 'push'; }
  if (name === 'wind') return s.crank ? 'sing' : 'mute';
  if (name === 'strike' && int(v, 0, 5)) { if (s.blades) return 'strike'; s.notes.push(v); if (s.notes.length < SONG.length) return 'strike'; const ok = same(s.notes, SONG); s.notes = ok ? [] : s.notes.slice(1); if (!ok) return 'strike'; s.blades = 1; return 'blades'; }
  if (name === 'mini' && open(s) && int(v, 0, 3)) { if (PIECES[v] === 'chair' && !s.toy) return 'missing'; s.places[v] = (s.places[v] + 1) % 3; if (!s.toy || !same(s.places, HOME)) return 'slide'; s.stage = LAST; return 'leave'; }
  if (name === 'use' && Array.isArray(v) && s.bag.includes(v[0])) {
    const [item, on] = v, gone = () => { s.bag = s.bag.filter(i => i !== item); };
    if (item === 'magnet' && /^sq\d+$/.test(on)) { if (on !== 'sq' + ODD) return 'magnetNo'; gone(); s.table = 1; return 'table'; }
    if (item === 'crank' && on === 'bird') { gone(); s.crank = 1; return 'crank'; }
    if (item === 'toy' && on === 'mini' && open(s)) { gone(); s.toy = 1; if (!same(s.places, HOME)) return 'toy'; s.stage = LAST; return 'leave'; }
    if (MEDALS.includes(item) && SLOTS.includes(on)) { if (FITS[item] !== on) return 'slotNo'; gone(); s[item] = 1; return `desk.${placed(s)}`; }
    return 'nope';
  }
}

// La piste que suit le bouton Indice : un médaillon à poser d'abord, puis la première piste qui reste ouverte.
export function lead(s) {
  if (MEDALS.some(m => s.bag.includes(m))) return 'slots';
  if (!s.chest) return s.screen ? 'chest' : 'screen'; if (!s.took.includes('sun')) return 'sun';
  if (!s.table) return s.took.includes('magnet') ? 'table' : 'magnet'; if (!s.took.includes('moon')) return 'moon';
  if (!s.crank) return s.took.includes('crank') ? 'bird' : 'chair'; if (!s.blades) return 'song'; if (!s.took.includes('star')) return 'star';
  if (!s.toy) return 'toy'; return 'home';
}
