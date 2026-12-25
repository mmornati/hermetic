// Objets partagés par les épisodes : fiche, cadran, vanne, signes, zone sensible. Chacun reçoit ses matières et son dessin.
import * as T from 'three';
import { PI } from './core.js';
import { mesh, box, cyl, label, txt, act } from './build.js';

const clear = new T.MeshBasicMaterial({ visible: false });
// Une zone invisible, plus grande que l'objet, pour le toucher sans viser juste.
export const hot = (w, h, d, x, y, z, parent, st, f) => act(mesh(new T.BoxGeometry(w, h, d), clear, x, y, z, parent), st, f);

// Un document sur sa planchette. draw(dessin, largeur, hauteur) remplace les lignes grises.
export function paper(parent, { title, seed = 0, x = 0, y = 0, z = 0, w = .32, h = .44, board, clip, st, open, top = 62, size = 46, ink = '#a62b12', draw }) {
  const g = new T.Group(); g.position.set(x, y, z); parent.add(g); mesh(box(w + .04, h + .04, .025), board, 0, 0, 0, g); mesh(box(.12, .05, .04), clip, 0, h / 2, .02, g);
  const l = label(w, h, 900, (c, W, H) => {
    c.fillStyle = '#efecd9'; c.fillRect(0, 0, W, H); txt(c, title(), W / 2, top, size, ink); c.fillStyle = '#29464a99';
    if (draw) draw(c, W, H); else for (let k = 0; k < 9; k++) c.fillRect(30, top + 50 + k * 30, (W - 60) * (.6 + .4 * Math.abs(Math.sin(k * 7 + seed))), 7);
  }, .04); l.material.color.setHex(0xb8b8b0); l.position.z = .016; g.add(l); act(g, st, open); return g;
}

// Le dessin d'un cadran gradué de 0 à 10. tick : début et fin des graduations, nums : rayon des chiffres, hand : longueur de l'aiguille.
export function dial(c, w, h, { v = 0, name = '', face = '#eef3ea', ink = '#132b2e', tick = [.43, .37], nums = .29, size = 30, hand = .35, at = .635 }) {
  const u = a => [Math.cos(a), Math.sin(a)], X = w / 2, Y = h / 2; c.fillStyle = face; c.beginPath(); c.arc(X, Y, X, 0, 7); c.fill();
  for (let k = 0; k <= 10; k++) { const [p, q] = u((.75 + k * .15) * PI); c.strokeStyle = ink; c.lineWidth = 5; c.beginPath(); c.moveTo(X + p * w * tick[0], Y + q * w * tick[0]); c.lineTo(X + p * w * tick[1], Y + q * w * tick[1]); c.stroke(); txt(c, k, X + p * w * nums, Y + q * w * nums, size, ink); }
  txt(c, name, X, h * at, 30, ink); const [p, q] = u((.75 + v * .15) * PI); c.strokeStyle = '#d23a1a'; c.lineWidth = 8; c.beginPath(); c.moveTo(X - p * 18, Y - q * 18); c.lineTo(X + p * w * hand, Y + q * w * hand); c.stroke(); c.fillStyle = ink; c.beginPath(); c.arc(X, Y, 12, 0, 7); c.fill();
}

// Un volant à trois branches, avec un repère clair pour lire sa position.
export function wheel(parent, rim, hub, mark, x, y, z) {
  const w = new T.Group(); w.position.set(x, y, z); parent.add(w); mesh(new T.TorusGeometry(.125, .02, 14, 48), rim, 0, 0, 0, w);
  for (let k = 0; k < 3; k++) mesh(cyl(.013, .24, 12), rim, 0, 0, 0, w).rotation.z = k * PI / 3;
  mesh(cyl(.035, .07), hub, 0, 0, 0, w).rotation.x = PI / 2; mesh(box(.03, .05, .03), mark, 0, .125, .012, w); return w;
}

// Quatre signes simples : 0 triangle, 1 rond, 2 carré, 3 losange.
export function glyph(g, k, x, y, r, col, w = 6) {
  g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath();
  if (k === 1) g.arc(x, y, r, 0, 7); else { const n = [3, 0, 4, 4][k], o = [-PI / 2, 0, PI / 4, 0][k]; for (let i = 0; i < n; i++) g.lineTo(x + Math.cos(o + i * 2 * PI / n) * r * 1.15, y + Math.sin(o + i * 2 * PI / n) * r * 1.15); g.closePath(); }
  g.stroke();
}
