// L'accueil montre-t-il tous les jeux, et chaque jeu a-t-il les pages annoncées ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { EPISODES } from '../episodes/list.js';
import { LANGS } from '../engine/lang/index.js';

const at = p => new URL('../' + p, import.meta.url), PAGES = { solo: 'index.html', duo: 'duo.html' };
test('chaque épisode du dépôt est sur l\'accueil', () => assert.deepEqual(EPISODES.map(e => e.id), readdirSync(at('episodes/'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort()));
for (const { id, name, modes } of EPISODES) {
  test(`${name} : une image, et une page par mode annoncé`, () => {
    assert.ok(existsSync(at(`episodes/${id}/card.jpg`)), 'card.jpg'); assert.ok(modes.length);
    for (const m of modes) assert.ok(existsSync(at(`episodes/${id}/${PAGES[m]}`)), PAGES[m]);
  });
  for (const l of Object.keys(LANGS)) test(`${name} : textes de l'accueil [${l}]`, () => { const t = JSON.parse(readFileSync(at(`engine/lang/${l}.json`), 'utf8')).home.episodes[id]; assert.ok(t?.number && t.story); });
}
