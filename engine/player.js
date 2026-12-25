// Le joueur : caméra, postes, souris, doigt et clavier.
import * as T from 'three';
import { $, V, PI, S, clamp, damp, calm, touch, time } from './core.js';
import { cam, onResize } from './render.js';
import { hits } from './build.js';
import { goal, shut, hush, allDocs } from './hud.js';
import { sound } from './sound.js';

// grab : reçoit les gestes à la place de la caméra, quand un objet est en main.
// p/tp : position et cible, y/ty : lacet, x/tx : tangage.
export const C = { p: V(0, 1.55, 0), tp: V(0, 1.55, 0), y: 0, ty: 0, x: 0, tx: 0, shake: 0, grab: null };
export const ptr = new T.Vector2(), aim = V(0, 0, -1);
const ray = new T.Raycaster(), dir = V(0, 0, 0); let home = V(0, 1.55, 0), stations = {}, order = [], onKey = () => {}, way = [];
export const touched = V(0, 0, 0); // le point de la pièce que le doigt vient de toucher

// stations = {nom: {at, n, w, h, max?, min?, home?}} : point visé, normale, taille à cadrer, recul maximal et minimal, et où l'on revient en reculant.
export function setup(o) { home = o.home; stations = o.stations; order = Object.keys(stations); onKey = o.onKey; C.p.copy(home); C.tp.copy(home); }

// Dans un lieu à plusieurs salles : marcher d'un point à l'autre. Le dernier devient l'endroit où l'on revient en reculant.
export function walk(points) { home = points.at(-1).clone(); if (S.focus) leave(); way = points.slice(1); C.tp.copy(points[0]); sound.step(); }

export function focus(k, again) {
  const s = stations[k], f = cam.fov * PI / 360, n = s.n.clone().normalize(), d = clamp(Math.max(s.h / 2 / Math.tan(f), s.w / 2 / (Math.tan(f) * cam.aspect)) * 1.08, s.min || .8, s.max || 3.9);
  if (s.home) home = s.home; way = []; C.tp.copy(s.at).addScaledVector(n, d); const v = s.at.clone().sub(C.tp); let y = Math.atan2(-v.x, -v.z); while (y - C.y > PI) y -= 2 * PI; while (y - C.y < -PI) y += 2 * PI; C.ty = y; C.tx = Math.atan2(v.y, Math.hypot(v.x, v.z));
  if (!again && S.focus !== k) shut(); S.focus = k; $('back').hidden = false; goal(); if (!again) sound.step();
}
export function leave() { S.focus = null; way = []; shut(); goal(); C.tp.copy(home); C.tx *= .3; $('back').hidden = true; }
let dr = null; const cv = $('c'); const setPtr = e => ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
cv.addEventListener('pointerdown', e => { setPtr(e); dr = {x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now()}; cv.setPointerCapture?.(e.pointerId); });
cv.addEventListener('pointermove', e => { setPtr(e); if (dr && S.on) { if (C.grab) { C.grab(e.clientX - dr.x, e.clientY - dr.y); dr.x = e.clientX; dr.y = e.clientY; return; } const k = (S.focus ? .0022 : .0045); C.ty += (e.clientX - dr.x) * k; C.tx = clamp(C.tx + (e.clientY - dr.y) * k, -1.2, 1.35); dr.x = e.clientX; dr.y = e.clientY; } else if (S.on) cv.style.cursor = pick() ? 'pointer' : 'grab'; });
cv.addEventListener('pointerup', e => { if (dr && S.on && Math.hypot(e.clientX - dr.sx, e.clientY - dr.sy) < 10 && performance.now() - dr.t < 500) { setPtr(e); tap(); } dr = null; }); cv.addEventListener('pointercancel', () => dr = null);
export function pick() { ray.setFromCamera(ptr, cam); const h = ray.intersectObjects(hits, true)[0]; if (!h) return; let o = h.object; while (o && !o.userData.st) o = o.parent; if (o?.userData.st === 'solid') return; touched.copy(h.point); return o?.userData; } // 'solid' : un mur, qui cache ce qu'il y a derrière sans répondre
export function tap() { if (C.grab) return; const u = pick(); if (!u) return; if (u.st === 'decor') { hush(); sound.step(); return u.f(); } if (S.focus !== u.st) focus(u.st); else u.f?.(); }
addEventListener('keydown', e => { if (!S.on || e.metaKey || e.ctrlKey) return; const k = e.key;
  if (!$('docs-all').hidden) { if (k === 'Escape' || k === 's') allDocs(false); return; }
  if (k === 'Escape') $('read').hidden ? leave() : shut(); else if (k === 's') allDocs(true); else if (k === 'ArrowLeft') C.ty += .3; else if (k === 'ArrowRight') C.ty -= .3; else if (k === 'ArrowUp') C.tx = clamp(C.tx + .2, -1.2, 1.35); else if (k === 'ArrowDown') C.tx = clamp(C.tx - .2, -1.2, 1.35);
  else if (S.focus) onKey(S.focus, k); else if (order[k - 1]) focus(order[k - 1]); });
onResize(() => { if (S.focus) focus(S.focus, true); });

// Caméra amortie. Tant que la partie n'a pas commencé, elle dérive doucement derrière le titre.
export function updatePlayer(d) {
  const t = time.now;
  if (!S.on && !S.stage) { C.p.set(home.x + Math.sin(t * .12) * .35, home.y + .05, home.z + .6); C.y = Math.sin(t * .1) * .12; C.x = .02; C.tp.copy(home); }
  else { for (const k of ['x', 'y', 'z']) C.p[k] = damp(C.p[k], C.tp[k], 4, d); C.y = damp(C.y, C.ty, 7, d); C.x = damp(C.x, C.tx, 7, d); }
  if (way.length && C.p.distanceTo(C.tp) < 1) C.tp.copy(way.shift());
  C.shake = damp(C.shake, 0, 3, d); const j = calm ? 0 : C.shake * .05, br = calm ? 0 : 1;
  cam.position.copy(C.p); cam.position.y += Math.sin(t * 1.1) * .008 * br; cam.position.x += Math.sin(t * 53) * j;
  cam.rotation.set(C.x + Math.sin(t * 47) * j * .5, C.y, Math.sin(t * .5) * .004 * br); cam.updateMatrixWorld();
  if (touch || !S.on) cam.getWorldDirection(dir); else { ray.setFromCamera(ptr, cam); dir.copy(ray.ray.direction); }
  aim.lerp(dir, 1 - Math.exp(-9 * d)).normalize();
}
