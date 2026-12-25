// Règles et solutions de Vacancy, sans 3D : seul ce fichier décide. Attention, solutions en clair ci-dessous.
// Ici, pas d'étapes : tout est ouvert dès le début, et l'état retient ce qui a été trouvé. L'étape 1 est la sortie.
export const LAST = 1;

// La valise : l'âge des trois enfants cette année, dans l'ordre de l'étiquette. La photo et le journal donnent les deux années.
export const PHOTO = { year: 1984, ages: { june: 2, milo: 5, walt: 1 } }, PAPER = 1988, ORDER = ['june', 'walt', 'milo'];
export const CASE = ORDER.map(k => PHOTO.ages[k] + PAPER - PHOTO.year);

// Le coffre : quatre chiffres sur le dessus des pales, à partir de la rouge, dans le sens où elles tournent. Seule la caméra du plafond les voit, sur le canal que le carton oublie.
export const SAFE = [4, 1, 7, 3], CHANNELS = [2, 13], EYE = 11;

// Le départ, au téléphone : 7, le numéro de la chambre, puis le nombre de nuits, celle-ci comprise. Un trait par matin déjà passé.
export const OUT = 7, ROOM = 6, MARKS = 13, NIGHTS = MARKS + 1, LEAVE = [OUT, ROOM, ...String(NIGHTS)].map(Number);

export const ITEMS = ['coin', 'photo', 'handle', 'fob', 'key', 'cord'];
export const DOCS = ['tag', 'paper', 'notebook', 'channels', 'plan', 'folder'];
const TAKE = { coat: ['coin', 'photo'], bin: ['handle'], hook: ['fob'], frame: ['key'], vault: ['cord'] }; // cachette → objets
const SWITCH = ['lamp', 'fan', 'curtain', 'tv', 'closet'];

export const fresh = () => ({ stage: 0, lamp: 1, fan: 1, curtain: 0, tv: 0, closet: 0, ch: 5, water: 0, bag: [], took: [], docs: [], wheels: [0, 0, 0], caseOpen: 0, safe: [], safeOpen: 0, shook: 0, handle: 0, drawer: 0, cord: 0, dial: [], seen: 0, out: 0, hints: 0 });
const bit = v => v === 0 || v === 1, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, some = (l, from) => Array.isArray(l) && l.length <= from.length && new Set(l).size === l.length && l.every(v => from.includes(v)), digits = (l, n) => Array.isArray(l) && l.length <= n && l.every(v => int(v, 0, 9));
export const valid = s => !!s && int(s.stage, 0, LAST) && ['lamp', 'fan', 'curtain', 'tv', 'closet', 'water', 'caseOpen', 'safeOpen', 'shook', 'handle', 'drawer', 'cord', 'seen', 'out'].every(k => bit(s[k])) && int(s.ch, ...CHANNELS) && some(s.bag, ITEMS) && some(s.took, Object.keys(TAKE)) && some(s.docs, DOCS) && digits(s.wheels, 3) && s.wheels.length === 3 && digits(s.safe, 3) && digits(s.dial, 3) && int(s.hints, 0, 999);

// La lumière bleue de l'enseigne ne montre l'encre rouge que si rien d'autre n'éclaire le mur.
export const dark = s => !s.lamp && !!s.curtain, readable = s => dark(s) && !!s.shook;
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const reach = { coat: s => s.closet, bin: () => true, hook: () => true, frame: s => s.shook, vault: s => s.safeOpen }; // ce qui doit être ouvert avant

export function move(s, name, v) {
  if (name === 'flip' && SWITCH.includes(v)) { s[v] = +!s[v]; return `${v}.${s[v]}`; }
  if (name === 'read' && DOCS.includes(v)) { if (v === 'notebook' && !s.caseOpen || v === 'folder' && !s.drawer) return; if (s.docs.includes(v)) return 'reread'; s.docs.push(v); return 'read'; }
  if (name === 'take' && Object.hasOwn(TAKE, v) && reach[v](s)) { if (s.took.includes(v)) return `empty.${v}`; s.took.push(v); s.bag.push(...TAKE[v]); return `take.${v}`; }
  if (name === 'channel' && s.tv && (v === 1 || v === -1)) { const [a, b] = CHANNELS; s.ch = (s.ch - a + v + b - a + 1) % (b - a + 1) + a; return s.ch === EYE ? 'eye' : 'channel'; }
  if (name === 'wheel' && !s.caseOpen && int(v, 0, 2)) { s.wheels[v] = (s.wheels[v] + 1) % 10; if (!same(s.wheels, CASE)) return 'wheel'; s.caseOpen = 1; return 'caseOpen'; }
  if (name === 'safe' && !s.safeOpen && int(v, 0, 9)) { s.safe.push(v); if (s.safe.length < 4) return 'press'; const ok = same(s.safe, SAFE); s.safe = []; if (!ok) return 'safeNo'; s.safeOpen = 1; return 'safeOpen'; }
  if (name === 'water') { if (!s.handle) return 'noHandle'; s.water = +!s.water; return `water.${s.water}`; }
  if (name === 'dial' && int(v, 0, 9)) { if (!s.cord) return 'dead'; if (s.out) return 'goodbye'; if (!s.dial.length && !v) return 'reception'; s.dial.push(v); if (s.dial.length < 4) return 'press'; const ok = same(s.dial, LEAVE); s.dial = []; if (!ok) return 'dialNo'; s.out = 1; return 'out'; }
  if (name === 'hang' && s.cord) { s.dial = []; return 'hang'; }
  if (name === 'see' && !s.seen && readable(s)) { s.seen = 1; return 'seen'; }
  if (name === 'use' && Array.isArray(v) && s.bag.includes(v[0])) {
    const [item, on] = v, gone = () => { s.bag = s.bag.filter(i => i !== item); };
    if (item === 'coin' && on === 'box') { if (s.shook) return 'shakeAgain'; s.shook = 1; return 'shake'; } // la pièce ressort toujours
    if (item === 'handle' && on === 'tap') { gone(); s.handle = s.water = 1; return 'water.1'; }
    if (item === 'key' && on === 'drawer') { gone(); s.drawer = 1; return 'drawer'; }
    if (item === 'cord' && on === 'phone') { gone(); s.cord = 1; return 'cord'; }
    if (item === 'fob' && on === 'slot') { if (!s.out) return 'slotShut'; gone(); s.stage = LAST; return 'leave'; }
    return 'nope';
  }
}

// La piste que suit le bouton Indice : la première qui reste ouverte, dans l'ordre où elles se débloquent.
export function lead(s) {
  if (!s.took.includes('coat')) return 'search';
  if (!s.caseOpen) return 'case'; if (!s.safeOpen) return 'safe'; if (!s.cord) return 'phone';
  if (!s.shook) return 'bed'; if (!s.drawer) return 'drawer'; if (!s.seen) return 'wall'; if (!s.out) return 'dial'; return 'door';
}
