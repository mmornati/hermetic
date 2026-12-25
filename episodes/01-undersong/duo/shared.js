// L'état que la station envoie, vérifié avant usage : il arrive par le réseau.
const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
export const valid = d => !!d && int(d.stage, 4) && Array.isArray(d.valves) && d.valves.length === 3 && d.valves.every(v => int(v, 5))
  && int(d.hints, 999) && int(d.turns, 99) && int(d.spent, 1e9) && typeof d.lied === 'boolean' && typeof d.open === 'boolean';
