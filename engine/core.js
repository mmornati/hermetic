// Outils partagés, état commun et horloge du jeu.
import * as T from 'three';

export const $ = id => document.getElementById(id);
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const PI = Math.PI;
export const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
export const { clamp, damp } = T.MathUtils;
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const touch = matchMedia('(pointer:coarse)').matches;

// État commun à tous les épisodes. Chaque épisode y ajoute le sien (voir son state.js).
export const S = { on: false, stage: 0, focus: null, hints: 0, hintAt: 0, t0: 0 };

// Horloge du jeu : avance avec la boucle, donc s'arrête avec elle (et se pilote depuis les tests).
export const time = { now: 0 };
const timers = [];
export const later = (s, f) => timers.push({ at: time.now + s, f });
export const clearTimers = () => { timers.length = 0; };
export function tick(d) {
  time.now += d;
  for (let i = timers.length - 1; i >= 0; i--) if (timers[i] && time.now >= timers[i].at) timers.splice(i, 1)[0].f();
}
