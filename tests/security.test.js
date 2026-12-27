// Les pages ne chargent rien d'ailleurs, et leur politique de sécurité correspond à leur contenu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { needed, FROM, TO, SDK } from '../tools/vendor.js';
import { connect } from '../tools/site.js';

const ROOT = new URL('..', import.meta.url).pathname, read = p => readFileSync(join(ROOT, p), 'utf8');
const list = (d, ext) => readdirSync(join(ROOT, d), { recursive: true }).filter(f => f.endsWith(ext)).map(f => join(d, f));
// Dans le dépôt, une page ne joint que son site. Le déploiement ajoute la mesure des visites et, pour une page à deux, le relais. Rien d'autre.
const pages = ['index.html', ...list('episodes', '.html')], own = [...list('engine', '.js'), ...list('episodes', '.js')].filter(f => !f.includes('vendor'));

for (const page of pages) test(`${page} : politique de sécurité`, () => {
  const html = read(page), csp = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)?.[1]; assert.ok(csp, 'CSP absente');
  assert.ok(html.indexOf('Content-Security-Policy') < html.search(/<(link|script|style)/), 'la CSP doit précéder tout chargement');
  const rules = Object.fromEntries(csp.split(';').map(r => { const [k, ...v] = r.trim().split(' '); return [k, v]; }));
  assert.deepEqual(rules['default-src'], ["'none'"]); assert.deepEqual(rules['connect-src'], ["'self'"]); assert.deepEqual(rules['require-trusted-types-for'], ["'script'"]);
  assert.doesNotMatch(csp, /unsafe|https?:|\*/);
  const inline = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  assert.deepEqual(rules['script-src'], ["'self'", ...inline], 'mettre à jour l\'empreinte de l\'import map');
  assert.doesNotMatch(html, /<style|\sstyle=|\son\w+=/, 'pas de style ni de gestionnaire dans la page');
  for (const [, url] of html.matchAll(/<(?:link|script|img)[^>]*(?:href|src)="([^"]+)"/g)) assert.doesNotMatch(url, /^(https?:)?\/\//, url);
});
test('aucun style en ligne dans les textes', () => { for (const f of list('episodes', '.json')) assert.doesNotMatch(read(f), /style=/, f); });
test('le HTML passe toujours par engine/html.js', () => { for (const f of own) if (!f.endsWith('engine/html.js')) assert.doesNotMatch(read(f), /innerHTML|outerHTML|insertAdjacentHTML|document\.write/, f); });
test('three.js est la copie exacte du paquet npm', () => {
  assert.deepEqual(readdirSync(TO, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).length, needed().length, 'lancer npm run vendor');
  for (const f of needed()) assert.ok(readFileSync(join(TO, f)).equals(readFileSync(join(FROM, f))), `${f} : lancer npm run vendor`);
});
test('le SDK de mesure est la copie exacte du paquet npm', () => { for (const [from, to] of SDK) assert.ok(readFileSync(to).equals(readFileSync(from)), `${to} : lancer npm run vendor`); });
test('le dépôt ne contient aucune adresse : elles sont données au déploiement', () => assert.match(read('engine/site.config.js'), /RELAY = '', TOKEN = '', SITE = '', VERSION = ''/));
test('le déploiement donne le relais aux pages à deux, et la mesure à toutes si elle est réglée', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'hermetic-')), page = p => readFileSync(join(dir, p), 'utf8'), relay = 'r.example', host = 'm.example', token = 't';
  const reset = () => { for (const p of [...pages, 'engine/site.config.js']) cpSync(join(ROOT, p), join(dir, p)); }, sources = p => page(p).match(/connect-src ([^;]+);/)[1], duo = p => read(p).includes('data-mode="duo"');
  try {
    reset(); assert.ok(pages.some(duo)); assert.throws(() => connect(dir, { host, token }), /RELAY_HOST/);
    for (const bad of ['https://m.example', 'm.example/x', 'm.example; script-src *', "m.example'"]) { assert.throws(() => connect(dir, { relay, host: bad, token })); assert.throws(() => connect(dir, { relay: bad })); } assert.throws(() => connect(dir, { relay, host, token: "t'" }));
    for (const p of pages) assert.equal(page(p), read(p));
    for (const o of [{}, { host }, { token }]) { reset(); assert.equal(connect(dir, { relay, ...o }), false); for (const p of pages) assert.equal(sources(p), duo(p) ? "'self' wss://r.example" : "'self'"); }
    reset(); assert.equal(connect(dir, { relay, host, token, version: 'abc' }), true);
    for (const p of pages) { assert.equal(sources(p), "'self' https://m.example" + (duo(p) ? ' wss://r.example' : '')); assert.equal(page(p).replace(/(connect-src 'self')[^;]*/, '$1'), read(p)); }
    const { RELAY, TOKEN, SITE, VERSION } = await import(join(dir, 'engine/site.config.js')); assert.deepEqual([RELAY, TOKEN, SITE, VERSION], [relay, token, host, 'abc']);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
