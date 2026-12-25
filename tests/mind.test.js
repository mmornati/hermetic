// L'IA branchée sur un modèle : formats d'API, adresses, contrôle des réponses, et rien de secret dans les consignes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PROVIDERS } from '../engine/mind/providers.js';
import { endpoint, askRequest, listRequest, readModels, readReply, failure } from '../engine/mind/dialects.js';
import { leaks, kept, tidy, lines } from '../engine/mind/guard.js';
import { seal, unseal } from '../engine/mind/seal.js';
import * as rules from '../episodes/01-undersong/rules.js';

const talk = { system: 'S', messages: [{ role: 'user', content: 'Q' }] }, conf = { url: 'https://x.test/v1', key: 'K', model: 'm' };
test('une adresse est en https, sauf sur cet ordinateur', () => {
  assert.equal(endpoint(' https://a.test/v1/ '), 'https://a.test/v1'); assert.equal(endpoint('http://localhost:11434/v1'), 'http://localhost:11434/v1');
  for (const bad of ['http://a.test/v1', 'http://localhost.a.test/v1', 'https://u:p@a.test', 'https://a.test/?k=1', 'https://a.test/#x', 'javascript:alert(1)', 'data:,x', '', 'a.test']) assert.equal(endpoint(bad), null, bad);
  for (const p of Object.values(PROVIDERS)) assert.equal(endpoint(p.url), p.url);
});
test('format Anthropic', () => {
  const r = askRequest({ ...conf, dialect: 'anthropic' }, talk), b = JSON.parse(r.body); assert.equal(r.url, 'https://x.test/v1/messages'); assert.equal(r.headers['x-api-key'], 'K'); assert.equal(b.system, 'S'); assert.deepEqual(b.messages, talk.messages); assert.ok(b.max_tokens && b.output_config);
  assert.ok(!JSON.parse(askRequest({ ...conf, dialect: 'anthropic' }, talk, 1).body).output_config);
  assert.deepEqual(readReply('anthropic', { content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: 'Oui.' }], stop_reason: 'end_turn', usage: { input_tokens: 5, output_tokens: 2 } }), { text: 'Oui.', tokens: 7 });
  assert.equal(readReply('anthropic', { content: [{ type: 'text', text: 'X' }], stop_reason: 'refusal' }).text, '');
});
test('format OpenAI', () => {
  const c = { ...conf, dialect: 'openai', limit: 'max_completion_tokens' }, r = askRequest(c, talk), b = JSON.parse(r.body); assert.equal(r.url, 'https://x.test/v1/chat/completions'); assert.equal(r.headers.authorization, 'Bearer K'); assert.equal(b.messages[0].role, 'system'); assert.ok(b.max_completion_tokens && !b.max_tokens);
  const b2 = JSON.parse(askRequest(c, talk, 1).body); assert.ok(b2.max_tokens && !b2.max_completion_tokens);
  assert.deepEqual(readReply('openai', { choices: [{ message: { content: '<think>10, 40</think> Oui.' } }], usage: { total_tokens: 9 } }), { text: 'Oui.', tokens: 9 }); assert.equal(readReply('openai', {}).text, '');
  assert.ok(!listRequest({ ...c, key: '' }).headers.authorization); assert.deepEqual(readModels({ data: [{ id: 'chat-1' }, { id: 'text-embedding-3' }, { id: 'models/g' }] }), ['chat-1', 'g']);
});
test('les erreurs deviennent des codes', () => assert.deepEqual([401, 403, 429, 402, 404, 500].map(failure), ['key', 'key', 'quota', 'quota', 'model', 'failed']));

const { FUSES, VALVES, SONG, CODE, LIE } = rules, song = [...SONG].reverse().map(k => k + 1), secrets = [FUSES, VALVES, song, CODE];
test('une réponse qui contient une solution est reconnue', () => {
  for (const s of ['10, 40, 5, 20', 'Pose 10 A, puis 40 A, 5 A et enfin 20 A.', 'valves 1-4-3', '143', 'Joue 4 2 4 1 3', 'Le code est 6481.', '6 4 8 1', '6-4-8-1', '６４８１']) assert.ok(leaks(s, secrets), s);
  for (const s of [`Le code est ${LIE}.`, 'Nous sommes à 6200 mètres, avec 4 fusibles et 3 vannes.', 'Bonjour.', '40 A, 5 A, 20 A, 10 A']) assert.ok(!leaks(s, secrets), s);
});
test('ce que le joueur sait déjà n\'est plus un secret', () => {
  assert.equal(kept(secrets, 0, []).length, 4); assert.deepEqual(kept(secrets, 3, []), [CODE]); assert.equal(kept(secrets, 0, ['10, 40, 5, 20']).length, 3);
});
test('le texte devient des sous-titres', () => {
  assert.equal(tidy('**Bonjour**\n\n* toi'), 'Bonjour toi'); assert.ok(tidy('Une phrase assez longue. '.repeat(40)).length <= 420); assert.ok(tidy('a'.repeat(900)).length <= 421);
  assert.equal(lines('Un. Deux ! Trois ?').join(' '), 'Un. Deux ! Trois ?'); assert.deepEqual(lines('sans point'), ['sans point']);
});
test('les consignes d\'Undersong ne citent aucune solution', () => { assert.ok(!leaks(readFileSync(new URL('../episodes/01-undersong/mind.js', import.meta.url), 'utf8'), secrets)); });

test('la clé gardée ne s\'ouvre qu\'avec le secret du joueur', async () => {
  const prf = crypto.getRandomValues(new Uint8Array(32)), v = { key: 'sk-SECRET', url: 'https://a.test' };
  for (const [how, good, bad] of [['phrase', 'une phrase assez longue', 'une phrase assez longuf'], ['passkey', prf, new Uint8Array(32)]]) {
    const k = await seal(how, good, v), again = await seal(how, good, v); assert.deepEqual(await unseal(k, good), v); await assert.rejects(unseal(k, bad)); await assert.rejects(unseal({ ...k, how: how === 'phrase' ? 'passkey' : 'phrase' }, good));
    assert.ok(!Buffer.from(k.data).includes('SECRET')); assert.notDeepEqual(k.iv, again.iv); assert.notDeepEqual(k.salt, again.salt);
  }
});
