// Le code d'un salon, partagé par le jeu et par le relais. Sans 0, O, 1, I ni L, qui se confondent à l'oral.
export const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', LENGTH = 8;
export const isCode = c => typeof c === 'string' && c.length === LENGTH && [...c].every(x => ALPHABET.includes(x));
// Tirage sans biais : un octet trop grand est ignoré.
export function newCode(random = n => crypto.getRandomValues(new Uint8Array(n))) {
  const max = 256 - 256 % ALPHABET.length; let c = '';
  while (c.length < LENGTH) for (const b of random(16)) if (b < max && c.length < LENGTH) c += ALPHABET[b % ALPHABET.length];
  return c;
}
// Ce qu'un joueur a tapé ou collé : un code, avec ou sans tiret, ou tout le lien.
export const readCode = s => { const c = String(s).split('#').at(-1).toUpperCase().replace(/[\s-]/g, ''); return isCode(c) ? c : null; };
