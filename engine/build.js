// Briques de construction : textures, maillages, étiquettes, décalcomanies, fusion du décor.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rnd } from './core.js';
import { scene } from './render.js';

export function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
export function tex(c, rx = 1, ry = 1, srgb = true) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; }
const loader = new T.TextureLoader(), wait = [], shared = {}, base = new URL('tex/', import.meta.url).href;
export function pbr(name, rx = 1, ry = rx) { // matières de engine/tex/ : couleur, normales, et un paquet peinture / rugosité / métal
  const f = k => { const t = new T.Texture(); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (k === 'c') t.colorSpace = T.SRGBColorSpace; const src = shared[name + k] ||= loader.loadAsync(`${base}${name}_${k}.webp`); wait.push(src.then(o => { t.source = o.source; t.needsUpdate = true; })); return t; };
  const m = f('m'); return {map: f('c'), normalMap: f('n'), roughnessMap: m, metalnessMap: m, metalness: 1, roughness: 1};
}
export async function texturesReady(progress) { let n = 0; wait.forEach(p => p.then(() => progress(++n / wait.length))); await Promise.allSettled(wait); }

export function mesh(g, m, x = 0, y = 0, z = 0, p = scene) { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }
export const cyl = (r, h, n = 28, r2 = r) => new T.CylinderGeometry(r, r2, h, n), box = (x, y, z, r = .015) => new RoundedBoxGeometry(x, y, z, 3, r);
export function label(w, h, px, draw, glow = 0) {
  const c = canvas(Math.round(w * px), Math.round(h * px), () => {}), g = c.getContext('2d'), t = tex(c);
  const m = new T.MeshStandardMaterial({map: t, roughness: .55, metalness: .1, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow});
  const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.redraw = (...a) => { g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height, ...a); t.needsUpdate = true; }; o.redraw(); return o;
}
export const txt = (g, s, x, y, px, col, w = 700) => { g.fillStyle = col; g.font = `${w} ${px}px "Saira Condensed",Arial Narrow,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, g.canvas.width * .94); };

export const halos = [];
const glowT = tex(canvas(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.25, '#ffffff66'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
export function halo(c, x, y, z, s) { const o = new T.Sprite(new T.SpriteMaterial({map: glowT, color: c, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending})); o.position.set(x, y, z); o.scale.setScalar(s); scene.add(o); halos.push(o); return o; }
export function decal(w, h, px, draw, wear = 260) {
  const c = canvas(w * px, h * px, () => {}), g = c.getContext('2d'), map = tex(c);
  const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({map, transparent: true, roughness: .7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}));
  o.redraw = () => { g.save(); g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < wear; i++) { g.globalAlpha = rnd(1, .3); g.beginPath(); g.arc(rnd(c.width), rnd(c.height), Math.pow(Math.random(), 5) * 13 + .7, 0, 7); g.fill(); } g.restore(); map.needsUpdate = true; };
  o.redraw(); o.receiveShadow = true; scene.add(o); return o;
}

// Objets sur lesquels on peut agir : userData = {st: poste, f: action}.
export const hits = [];
export const act = (o, st, f) => { o.userData = { st, f }; if (!hits.includes(o)) hits.push(o); return o; };

// Fusionne le décor fixe par matière : beaucoup moins d'appels de rendu.
export function mergeStatic(materials, moving) {
  const by = new Map(), mats = new Set(Object.values(materials)), still = new Set(), skip = new Set(hits); scene.updateMatrixWorld(true);
  for (const o of [...scene.children]) { if (o.isMesh && !o.isInstancedMesh && mats.has(o.material) && !skip.has(o)) still.add(o); else if (o.isGroup && !moving.includes(o)) { let free = true; o.traverse(c => { if (skip.has(c) || (c.isMesh && !mats.has(c.material) && !c.redraw)) free = false; }); if (free) o.traverse(c => c.isMesh && mats.has(c.material) && still.add(c)); } }
  for (const o of still) { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.clearGroups(); const k = o.material.uuid + o.castShadow; if (!by.has(k)) by.set(k, [o, []]); by.get(k)[1].push(g); o.removeFromParent(); }
  for (const [o, l] of by.values()) { const m = new T.Mesh(mergeGeometries(l), o.material); m.castShadow = o.castShadow; m.receiveShadow = true; scene.add(m); }
}

// Même chose à l'intérieur d'un seul groupe, sans toucher à ce qui bouge. Le groupe peut ensuite être déplacé, ou retourné comme dans un miroir.
export function mergeInto(group, moving = []) {
  group.updateWorldMatrix(true, true); const inv = group.matrixWorld.clone().invert(), by = new Map(), still = [];
  (function walk(o) { if (moving.includes(o) || o.redraw || hits.includes(o)) return; if (o.isMesh && !o.isInstancedMesh && o.material.isMeshStandardMaterial && !o.material.transparent) still.push(o); [...o.children].forEach(walk); })(group);
  for (const o of still) { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld).applyMatrix4(inv); for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.clearGroups(); const k = o.material.uuid + o.castShadow; if (!by.has(k)) by.set(k, [o, []]); by.get(k)[1].push(g); if (o.children.length) o.geometry = new T.BufferGeometry(); else o.removeFromParent(); }
  for (const [o, l] of by.values()) { const m = new T.Mesh(mergeGeometries(l), o.material); m.castShadow = o.castShadow; m.receiveShadow = true; group.add(m); }
}
