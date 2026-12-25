// Règles et solutions de Tain, sans 3D : seul ce fichier décide. Attention, solutions en clair ci-dessous.
// Deux rôles, ceux du relais : « station » joue en 1923, « surface » joue en 1983, de l'autre côté du même miroir.
export const LAST = 4, PAST = 'station', AFTER = 'surface';

// 1. Les flammes. Un bit par bougie, de gauche à droite : 1 si elle brûle en 1923, 0 si elle brûle en 1983.
export const FLAMES = 0b01101, FLAMES_START = 0b11111, CANDLES = 5;
export const lit = (f, i) => !!(f >> (CANDLES - 1 - i) & 1);

// 2. L'horloge, sans chiffres. Chaque main a douze positions. 1923 remonte la petite aiguille, 1983 la grande.
export const CLOCK = [9, 8], CLOCK_START = [0, 0];
export const seen = p => (12 - p) % 12; // la même position, vue dans un miroir

// 3. Les cachettes. Ce que soixante ans font à chacune, et ce que chaque objet ne supporte pas.
export const PLACES = ['chimney', 'piano', 'frame', 'floor'], HARM = ['fire', 'mice', 'light', 'water'], ITEMS = ['letter', 'plate', 'seal'];
export const FEARS = [['mice', 'water', 'fire'], ['light', 'water', 'fire'], ['light', 'mice', 'fire']];
export const safe = (item, place) => place !== null && !FEARS[item].includes(HARM[place]);

// 4. La date : dizaine et unité du jour, mois (0 pour janvier), dizaine et unité de l'année. 1923 règle les trois premiers.
export const DATE = [2, 9, 1, 4, 8], DATE_START = [3, 1, 11, 2, 3], WHEELS = [4, 10, 12, 10, 10], PAST_WHEELS = 3;
export const LEAPS = Array.from({ length: 15 }, (_, i) => 1924 + i * 4), weekday = y => new Date(Date.UTC(y, 1, 29)).getUTCDay(), CLOSED = 1960;

const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max, same = (a, b) => a.every((v, i) => v === b[i]);
export const fresh = () => ({ stage: 0, flames: FLAMES_START, clock: [...CLOCK_START], hidden: [null, null, null], date: [...DATE_START], hands: 0, hints: 0 });
export const valid = s => !!s && int(s.stage, LAST) && int(s.flames, 31) && Array.isArray(s.clock) && s.clock.length === 2 && s.clock.every(v => int(v, 11))
  && Array.isArray(s.hidden) && s.hidden.length === 3 && s.hidden.every(v => v === null || int(v, 3)) && Array.isArray(s.date) && s.date.length === 5 && s.date.every((v, i) => int(v, WHEELS[i] - 1)) && int(s.hands, 3) && int(s.hints, 999);

export function move(s, name, v, role) {
  const past = role === PAST;
  if (name === 'flame' && s.stage === 0 && int(v, CANDLES - 1)) { s.flames ^= 1 << (CANDLES - 1 - v); if (s.flames === FLAMES) { s.stage = 1; return 'clear'; } return 'flame'; }
  if (name === 'wind' && s.stage === 1) { const i = past ? 0 : 1; s.clock[i] = (s.clock[i] + 1) % 12; return 'wind'; }
  if (name === 'strike' && s.stage === 1) { if (same(CLOCK, s.clock)) { s.stage = 2; return 'struck'; } return same(CLOCK.map(seen), [(s.clock[0] + 1) % 12, s.clock[1]]) ? 'strikeMirror' : 'strikeBad'; }
  if (name === 'hide' && s.stage === 2 && past && Array.isArray(v) && int(v[0], 2) && int(v[1], 3)) {
    const [item, place] = v; if (s.hidden.some((p, i) => p === place && i !== item)) return 'hideFull'; if (s.hidden[item] === place) return;
    s.hidden[item] = place; if (s.hidden.every((p, i) => safe(i, p))) { s.stage = 3; return 'kept'; } return safe(item, place) ? 'hideGood' : 'hideBad';
  }
  if (name === 'wheel' && s.stage === 3 && int(v, 4) && past === v < PAST_WHEELS) { s.date[v] = (s.date[v] + 1) % WHEELS[v]; s.hands = 0; return 'wheel'; }
  if (name === 'hand' && s.stage === 3) { if (!same(DATE, s.date)) return 'cold'; s.hands |= past ? 1 : 2; if (s.hands === 3) { s.stage = 4; return 'through'; } return 'hand'; }
  if (name === 'off' && s.stage === 3) { const k = past ? 1 : 2; if (!(s.hands & k)) return; s.hands &= ~k; return 'off'; }
}
