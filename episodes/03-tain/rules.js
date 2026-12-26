// Règles et solutions de Tain, sans 3D : seul ce fichier décide. Attention, solutions en clair ci-dessous.
// Deux rôles, ceux du relais : « station » joue en 1923, « surface » joue en 1983, de l'autre côté du même miroir.
// Un jeu à fouiller : chacun a son sac et ses documents, plusieurs pistes sont ouvertes à la fois, et ce que 1923 cache, 1983 le trouve.
export const LAST = 1, PAST = 'station', AFTER = 'surface', side = role => +(role === AFTER);

// 1. Les flammes. Un bit par bougie, de gauche à droite : 1 si elle brûle en 1923, 0 si elle brûle en 1983.
export const FLAMES = 0b01101, FLAMES_START = 0b11111, CANDLES = 5;
export const lit = (f, i) => !!(f >> (CANDLES - 1 - i) & 1);

// 2. L'horloge, sans chiffres. Chaque main a douze positions. 1923 remonte la petite aiguille, 1983 la grande.
export const CLOCK = [9, 8], CLOCK_START = [0, 0];
export const seen = p => (12 - p) % 12; // la même position, vue dans un miroir

// 3. Les cachettes. Ce que soixante ans font à chacune, et ce que chaque objet ne supporte pas.
export const PLACES = ['chimney', 'piano', 'frame', 'floor'], HARM = ['fire', 'mice', 'light', 'water'], ITEMS = ['letter', 'plate', 'seal', 'key'];
export const FEARS = [['mice', 'water', 'fire'], ['light', 'water', 'fire'], ['light', 'mice', 'fire'], ['water', 'fire']];
// La clé est la clé du bureau : elle n'ouvre rien en 1923, où le tiroir n'est pas fermé.
export const safe = (item, place) => place !== null && !FEARS[item].includes(HARM[place]);

// 4. La date : dizaine et unité du jour, mois (0 pour janvier), dizaine et unité de l'année. 1923 règle les trois premiers.
export const DATE = [2, 9, 1, 4, 8], DATE_START = [3, 1, 11, 2, 3], WHEELS = [4, 10, 12, 10, 10], PAST_WHEELS = 3;
export const LEAPS = Array.from({ length: 15 }, (_, i) => 1924 + i * 4), weekday = y => new Date(Date.UTC(y, 1, 29)).getUTCDay(), CLOSED = 1960;

export const DOCS = [['card', 'note', 'list', 'table'], ['card', 'note', 'house']];
const FLIPS = [['vase', 'desk'], ['sheet']], BITS = ['clear', 'wound', 'needled', 'struck', 'vase', 'desk', 'sheet', 'drawer', 'rolled'], OWN = ['crank', 'needle', 'roller'];
// ce que chacun peut prendre, et quand
const TAKE = [{ crank: () => 1, key: s => s.vase, letter: s => s.struck, plate: s => s.struck, seal: s => s.struck }, { needle: () => 1, roller: s => s.drawer, ...Object.fromEntries(ITEMS.map((k, i) => [k, s => safe(i, s.hidden[i])])) }];
const SHOWN = [{ list: s => s.struck, table: s => s.desk }, { card: s => s.sheet }], USES = [{ crank: ['clock', 'wound'] }, { needle: ['clock', 'needled'], key: ['desk', 'drawer'], roller: ['date', 'rolled'] }];

const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max, same = (a, b) => a.every((v, i) => v === b[i]), some = (l, from) => Array.isArray(l) && new Set(l).size === l.length && l.every(v => from.includes(v)), pair = (l, f) => Array.isArray(l) && l.length === 2 && l.every(f), all = [...ITEMS, ...OWN];
export const fresh = () => ({ stage: 0, flames: FLAMES_START, clock: [...CLOCK_START], hidden: [null, null, null, null], date: [...DATE_START], hands: 0, bags: [[], []], took: [[], []], docs: [[], []], ...Object.fromEntries(BITS.map(k => [k, 0])), hints: 0 });
export const valid = s => !!s && int(s.stage, LAST) && int(s.flames, 31) && Array.isArray(s.clock) && s.clock.length === 2 && s.clock.every(v => int(v, 11))
  && Array.isArray(s.hidden) && s.hidden.length === ITEMS.length && s.hidden.every(v => v === null || int(v, 3)) && Array.isArray(s.date) && s.date.length === 5 && s.date.every((v, i) => int(v, WHEELS[i] - 1)) && int(s.hands, 3)
  && pair(s.bags, l => some(l, all)) && pair(s.took, l => some(l, all)) && pair(s.docs, l => some(l, DOCS.flat())) && BITS.every(k => int(s[k], 1)) && int(s.hints, 999);

// L'objet qui occupe une cachette en 1923 : 1983 ne l'a pas encore trouvé.
export const inside = (s, place) => s.hidden.findIndex((p, i) => p === place && !s.took[1].includes(ITEMS[i]));
export const dated = s => same(DATE, s.date);

// La piste que suit le bouton Indice de chacun : la première qu'il puisse suivre maintenant.
export function lead(s, role) {
  const me = side(role), has = i => s.bags[me].includes(i), took = i => s.took[me].includes(i), read = d => s.docs[me].includes(d), found = s.took[1], three = ITEMS.slice(0, 3), good = i => found.includes(ITEMS[i]) || safe(i, s.hidden[i]);
  return (me === 0 ? [
    ['card', read('card') || s.clear, 1], ['veil', s.clear, 1], ['crank', took('crank'), 1], ['wind', s.wound, has('crank')], ['note', read('note') || s.struck, 1], ['clock', s.struck, s.wound && s.needled], ['key', took('key'), 1], ['send', good(3), took('key')], ['table', read('table'), 1],
    ['list', read('list'), s.struck], ['hide', [0, 1, 2].every(good), s.struck], ['date', same(DATE.slice(0, PAST_WHEELS), s.date), three.every(i => found.includes(i))], ['hand', 0, dated(s)]
  ] : [
    ['card', read('card') || s.clear, 1], ['veil', s.clear, 1], ['needle', took('needle'), 1], ['fit', s.needled, has('needle')], ['note', read('note') || s.struck, 1], ['clock', s.struck, s.wound && s.needled], ['key', took('key'), safe(3, s.hidden[3])], ['drawer', s.drawer, has('key')], ['roller', took('roller'), s.drawer], ['calendar', s.rolled, has('roller')],
    ['objects', three.every(took), [0, 1, 2].some(i => safe(i, s.hidden[i]) && !took(ITEMS[i]))], ['places', three.every(took), s.struck || s.took[0].includes('key') && !took('key')], ['date', s.date[3] === DATE[3] && s.date[4] === DATE[4], s.rolled && three.every(took)], ['hand', 0, dated(s)]
  ]).find(([, done, ready]) => !done && ready)?.[0] || 'wait';
}

export function move(s, name, v, role) {
  const me = side(role), past = me === 0, bag = s.bags[me]; if (s.stage) return;
  if (name === 'read' && DOCS[me].includes(v) && (!SHOWN[me][v] || SHOWN[me][v](s))) { if (s.docs[me].includes(v)) return 'reread'; s.docs[me].push(v); return 'read'; }
  if (name === 'flip' && FLIPS[me].includes(v) && !s[v]) { s[v] = 1; return `flip.${v}`; }
  if (name === 'take' && Object.hasOwn(TAKE[me], v) && TAKE[me][v](s) && !s.took[me].includes(v)) { s.took[me].push(v); bag.push(v); return `take.${v}`; }
  if (name === 'back' && past && int(v, 3)) { const i = inside(s, v); if (i < 0) return; s.hidden[i] = null; bag.push(ITEMS[i]); return 'back'; }
  if (name === 'use' && Array.isArray(v) && bag.includes(v[0])) {
    const [item, on] = v, place = PLACES.indexOf(on), i = ITEMS.indexOf(item), out = () => { s.bags[me] = bag.filter(k => k !== item); };
    if (past && i >= 0 && place >= 0) { if (inside(s, place) >= 0) return 'hideFull'; out(); s.hidden[i] = place; return 'hide'; }
    const [where, bit] = USES[me][item] || []; if (!bit || where !== on) return 'nope'; out(); s[bit] = 1; return bit;
  }
  if (name === 'flame' && !s.clear && int(v, CANDLES - 1)) { s.flames ^= 1 << (CANDLES - 1 - v); if (s.flames === FLAMES) { s.clear = 1; return 'clear'; } return 'flame'; }
  if (name === 'wind' && !s.struck) { if (!(past ? s.wound : s.needled)) return; s.clock[me] = (s.clock[me] + 1) % 12; return 'wind'; }
  if (name === 'strike' && !s.struck) { if (!s.wound || !s.needled) return 'mute'; if (same(CLOCK, s.clock)) { s.struck = 1; return 'struck'; } return same(CLOCK.map(seen), [(s.clock[0] + 1) % 12, s.clock[1]]) ? 'strikeMirror' : 'strikeBad'; }
  if (name === 'wheel' && int(v, 4) && past === v < PAST_WHEELS && (past || s.rolled)) { s.date[v] = (s.date[v] + 1) % WHEELS[v]; s.hands = 0; return 'wheel'; }
  if (name === 'hand') { if (!s.clear || !dated(s)) return 'cold'; s.hands |= 1 << me; if (s.hands === 3) { s.stage = LAST; return 'through'; } return 'hand'; }
  if (name === 'off') { if (!(s.hands >> me & 1)) return; s.hands &= ~(1 << me); return 'off'; }
}
