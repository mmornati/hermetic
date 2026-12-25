// Les traductions sont-elles complètes, et les pages en accord avec elles ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { LANGS, DEFAULT } from '../engine/lang/index.js';

const at = p => new URL('../' + p, import.meta.url), read = p => readFileSync(at(p), 'utf8');
const folders = ['engine/lang/', ...readdirSync(at('episodes/')).flatMap(e => [`episodes/${e}/lang/`, `episodes/${e}/duo/lang/`]).filter(f => existsSync(at(f)))], langs = Object.keys(LANGS);

// Chaque texte, avec ce qu'une traduction doit garder : variables, balises et * de narration.
const plural = v => v && typeof v === 'object' && 'other' in v;
function flat(v, path = '', out = {}) {
  if (typeof v === 'string' || plural(v)) { const s = plural(v) ? v.other : v; out[path] = [(s.match(/\{\w+\}/g) || []).sort().join(), (s.match(/<[^>]+>/g) || []).join(''), s.startsWith('*'), !s.trim()].join('|'); }
  else for (const k in v) flat(v[k], path ? `${path}.${k}` : k, out);
  return out;
}
for (const f of folders) {
  test(`${f} : un fichier par langue`, () => assert.deepEqual(readdirSync(at(f)).filter(n => n.endsWith('.json')).sort(), langs.map(l => l + '.json').sort()));
  const base = flat(JSON.parse(read(f + DEFAULT + '.json')));
  for (const l of langs) test(`${f}${l}.json : mêmes textes, variables et balises que ${DEFAULT}.json`, () => assert.deepEqual(flat(JSON.parse(read(`${f}${l}.json`))), base));
  for (const l of langs) test(`${f}${l}.json : toutes les formes de pluriel`, () => {
    (function walk(v) { if (plural(v)) for (const c of new Intl.PluralRules(l).resolvedOptions().pluralCategories) assert.ok(v[c] || c === 'many', c); else if (v && typeof v === 'object') Object.values(v).forEach(walk); })(JSON.parse(read(`${f}${l}.json`)));
  });
}
const get = (o, p) => p.split('.').reduce((v, k) => v?.[k], o);
// Même fusion que engine/i18n.js : le dernier dossier l'emporte, clé par clé.
const plain = v => v && typeof v === 'object' && !Array.isArray(v), merge = (a, b) => { for (const k in b) a[k] = plain(a[k]) && plain(b[k]) ? merge(a[k], b[k]) : b[k]; return a; };
const pages = ['index.html', ...folders.slice(1).map(f => f.endsWith('duo/lang/') ? f.replace('duo/lang/', 'duo.html') : f.replace('lang/', existsSync(at(f.replace('lang/', 'index.html'))) ? 'index.html' : 'duo.html'))];
for (const page of pages) test(`${page} : le texte affiché avant le chargement est celui de ${DEFAULT}.json`, () => {
  const html = read(page), own = (html.match(/data-lang="([^"]+)"/)?.[1].split(' ') || []).map(f => page.replace(/[^/]+$/, f)), all = ['engine/lang/', ...own].map(f => JSON.parse(read(f + DEFAULT + '.json'))).reduce(merge, {});
  for (const [, key, text] of html.matchAll(/data-t="([^"]+)"[^>]*>([^<]*)</g)) if (text.trim()) assert.equal(text, get(all, key), key);
  for (const [, key, text] of html.matchAll(/data-t="([^"]+)" content="([^"]*)"/g)) assert.equal(text, get(all, key), key);
  for (const [, key, text] of html.matchAll(/data-t-label="([^"]+)" aria-label="([^"]*)"/g)) assert.equal(text, get(all, key), key);
});
