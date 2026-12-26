// Langues : choisit la langue, charge ses textes et les pose dans la page. Aucun texte du jeu n'est écrit dans le code.
import { LANGS, DEFAULT } from './lang/index.js';
import { language } from './measure.js';

const KEY = 'hermetic.lang', root = document.documentElement, listeners = [];
// Textes communs, puis ceux des dossiers indiqués par la page : <html data-lang="lang/ duo/lang/">. Le dernier l'emporte.
const folders = [new URL('lang/', import.meta.url), ...(root.dataset.lang?.split(' ') || []).map(f => new URL(f, document.baseURI))];
let texts = {}, asked = 0, role = null;
const plain = v => v && typeof v === 'object' && !Array.isArray(v), merge = (a, b) => { for (const k in b) a[k] = plain(a[k]) && plain(b[k]) ? merge({ ...a[k] }, b[k]) : b[k]; return a; };
// À deux, chaque rôle a ses propres textes : ceux de la clé qui porte son nom remplacent les autres.
export function scope(r) { role = r; merge(texts, texts[r]); translate(); }
export let lang = DEFAULT;

// t('ui.back'), t('goals.0'), t('ui.hints', {n: 2}). Une entrée {one, other} suit le pluriel de la langue.
export function t(path, vars) {
  let v = path.split('.').reduce((o, k) => o?.[k], texts);
  if (vars && v?.other) v = v[new Intl.PluralRules(lang).select(vars.n)] ?? v.other;
  return vars && typeof v === 'string' ? v.replace(/\{(\w+)\}/g, (_, k) => vars[k]) : v;
}

// data-t remplit le texte de l'élément (ou le contenu d'une balise meta), data-t-label son nom accessible.
export function translate(el = document) {
  for (const e of el.querySelectorAll('[data-t]')) { const s = t(e.dataset.t); if (e.tagName === 'META') e.content = s; else e.textContent = s; }
  for (const e of el.querySelectorAll('[data-t-label]')) e.setAttribute('aria-label', t(e.dataset.tLabel));
  for (const e of el.querySelectorAll('select.lang')) e.value = lang;
}
export const onLang = f => listeners.push(f);

async function load(l) {
  const me = ++asked, parts = await Promise.all(folders.map(async f => { const r = await fetch(new URL(l + '.json', f)); if (!r.ok) throw new Error(`${r.status} ${r.url}`); return r.json(); }));
  if (me !== asked) return; // une autre langue a été demandée entre-temps
  texts = parts.reduce(merge, {}); if (role) merge(texts, texts[role]); lang = root.lang = l; language(l); translate(); listeners.forEach(f => f());
}
const remember = l => { try { localStorage.setItem(KEY, l); } catch { /* stockage indisponible */ } };
export async function setLang(l) {
  await load(l); remember(l);
  const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(null, '', u); }
}

// Dans l'ordre : ?lang= dans l'adresse, dernier choix du joueur, langues du navigateur, anglais.
function first() {
  const known = l => Object.hasOwn(LANGS, l), asked = new URLSearchParams(location.search).get('lang'); if (known(asked)) { remember(asked); return asked; }
  try { const l = localStorage.getItem(KEY); if (known(l)) return l; } catch { /* stockage indisponible */ }
  return navigator.languages.map(l => l.toLowerCase().split('-')[0]).find(known) || DEFAULT;
}

// Tout <select class="lang"> de la page devient un menu de langues.
export function pickers(el = document) {
  for (const s of el.querySelectorAll('select.lang')) {
    s.replaceChildren(...Object.entries(LANGS).map(([l, name]) => { const o = new Option(name, l); o.lang = l; return o; })); s.value = lang;
    s.onchange = () => setLang(s.value).catch(e => { console.error(e); s.value = lang; });
    s.onkeydown = e => e.stopPropagation(); // le clavier choisit une langue, il ne joue pas
  }
}
pickers();
export const ready = load(first());
