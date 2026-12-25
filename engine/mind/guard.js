// Dernier contrôle avant l'affichage : une réponse qui contient une solution n'est jamais montrée.
// Un secret est un code ('6481') ou une suite de nombres ([10, 40, 5, 20]).
const numbers = s => (String(s).normalize('NFKC').match(/\d+/g) || []);
export function leaks(text, secrets) {
  const n = numbers(text), all = n.join('');
  return secrets.some(s => typeof s === 'string' ? all.includes(s) : n.some((_, i) => s.every((v, j) => +n[i + j] === v)) || (s.every(v => v < 10) && n.some(k => k === s.join(''))));
}
// Ce que le joueur sait déjà n'est plus un secret : les étapes passées, et les solutions données par un indice.
export const kept = (secrets, stage, hints) => secrets.filter((s, i) => i >= stage && !hints.some(h => leaks(h, [s])));

// Du texte simple, court, sans mise en forme : prêt pour les sous-titres.
export function tidy(text, max = 420) {
  let s = text.replace(/[*_`#>]+/g, '').replace(/\s+/g, ' ').trim();
  if (s.length > max) { s = s.slice(0, max); s = s.slice(0, Math.max(s.search(/[^.!?…]*$/), 0)).trim() || s.trim() + '…'; }
  return s;
}
export const lines = s => (s.match(/[^.!?…]+(?:[.!?…]+["»”)]*|$)\s*/g) || [s]).reduce((o, p) => { if (o.length && (o.at(-1) + p).length < 130) o[o.length - 1] += p; else o.push(p); return o; }, []).map(l => l.trim()).filter(Boolean);
