// Les traductions sont-elles complètes, et les pages en accord avec elles ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { LANGS, DEFAULT } from '../engine/lang/index.js';

const at = p => new URL('../' + p, import.meta.url), read = p => readFileSync(at(p), 'utf8');
const folders = ['engine/lang/', ...readdirSync(at('episodes/')).map(e => `episodes/${e}/lang/`)], langs = Object.keys(LANGS);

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
for (const [page, own] of [['index.html', null], ...folders.slice(1).map(f => [f.replace('lang/', 'index.html'), f])]) test(`${page} : le texte affiché avant le chargement est celui de ${DEFAULT}.json`, () => {
  const all = Object.assign({}, ...['engine/lang/', own].filter(Boolean).map(f => JSON.parse(read(f + DEFAULT + '.json')))), html = read(page);
  for (const [, key, text] of html.matchAll(/data-t="([^"]+)"[^>]*>([^<]*)</g)) if (text.trim()) assert.equal(text, get(all, key), key);
  for (const [, key, text] of html.matchAll(/data-t="([^"]+)" content="([^"]*)"/g)) assert.equal(text, get(all, key), key);
  for (const [, key, text] of html.matchAll(/data-t-label="([^"]+)" aria-label="([^"]*)"/g)) assert.equal(text, get(all, key), key);
});
