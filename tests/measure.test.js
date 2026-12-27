// La mesure des visites : quand elle démarre, et ce qu'elle laisse partir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { measure, forbidden, scrub, config, MAX } from '../engine/measure.js';

const human = { userAgent: 'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0', webdriver: false, doNotTrack: null };
function fake() { const calls = [], api = Object.fromEntries(['init', 'addAction', 'setGlobalContext', 'setTrackingConsent'].map(k => [k, (...a) => calls.push([k, ...a])])); return { calls, load: async () => api, of: k => calls.filter(c => c[0] === k).map(c => c.slice(1)) }; }
const never = () => assert.fail('le SDK ne doit pas être chargé');

test('rien sans adresse', () => measure({ token: 'x', signals: human, load: never }).set(true));
test('rien sans jeton', () => { const m = measure({ token: '', site: 'm.example', signals: human, load: never }); m.track('step'); m.set(true); });
for (const [name, s] of Object.entries({ robot: { userAgent: 'Googlebot/2.1' }, automate: { ...human, webdriver: true }, 'Do Not Track': { ...human, doNotTrack: '1' }, 'Global Privacy Control': { ...human, globalPrivacyControl: true } }))
  test(`rien pour : ${name}`, () => { assert.ok(forbidden(s)); measure({ token: 'x', site: 'm.example', signals: s, load: never }).set(true); });
test('un navigateur ordinaire est mesuré', () => assert.equal(forbidden(human), false));
test('les actions attendent le SDK, dans l\'ordre et sans déborder', async () => {
  const f = fake(), m = measure({ token: 'x', site: 'm.example', version: 'v', signals: human, load: f.load }); m.about({ episode: 'e' }); for (let i = 0; i < MAX + 5; i++) m.track('step', { i }); await m.started;
  assert.deepEqual(f.calls.slice(0, 2).map(c => c[0]), ['init', 'setGlobalContext']); assert.deepEqual(f.of('setGlobalContext'), [[{ episode: 'e' }]]);
  assert.equal(f.of('addAction').length, MAX); assert.deepEqual(f.of('addAction')[0], ['step', { i: 0 }]); m.about({ role: 'r' }); assert.deepEqual(f.of('setGlobalContext')[1], [{ episode: 'e', role: 'r' }]);
});
test('le joueur la coupe, puis la remet', async () => {
  const f = fake(), m = measure({ token: 'x', site: 'm.example', signals: human, load: f.load }); await m.started; m.set(false); m.track('step'); assert.deepEqual(f.of('addAction'), []); m.set(true); m.track('hint'); assert.equal(f.of('addAction').length, 1); assert.deepEqual(f.of('setTrackingConsent'), [['not-granted'], ['granted']]); assert.equal(f.of('init').length, 1);
});
test('coupée pendant le chargement du SDK : le consentement est refusé dès le départ', async () => { const f = fake(), m = measure({ token: 'x', site: 'm.example', signals: human, load: f.load }); m.track('step'); m.set(false); await m.started; assert.equal(f.of('init')[0][0].trackingConsent, 'not-granted'); assert.deepEqual(f.of('addAction'), []); });
test('coupée sur l\'accueil : le SDK n\'est pas chargé', () => measure({ token: 'x', site: 'm.example', signals: human, off: true, load: never }));
test('une panne du SDK ne gêne pas la partie', async () => { const m = measure({ token: 'x', site: 'm.example', signals: human, load: async () => { throw new Error('hors ligne'); } }); await m.started; m.track('step'); m.about({ a: 1 }); });

test('ni code de salon, ni message d\'erreur, ni clic', () => {
  const view = { type: 'view', view: { url: 'https://h.example/episodes/03-tain/duo.html#ABCD2345', referrer: 'https://s.example/?q=secret' } }; assert.ok(scrub(view)); assert.deepEqual(view.view, { url: 'https://h.example/episodes/03-tain/duo.html', referrer: 'https://s.example/' });
  const error = { type: 'error', view: { url: 'https://h.example/' }, error: { type: 'TypeError', message: 'sk-secret', stack: 'TypeError: sk-secret\n    at run (https://h.example/a.js?k=secret:1:2)' } }; assert.ok(scrub(error)); assert.doesNotMatch(JSON.stringify(error), /secret/); assert.match(error.error.stack, /at run \(https:\/\/h\.example\/a\.js:1:2\)/);
  assert.equal(scrub({ type: 'error', error: { message: 'x', causes: [{ message: 'secret' }] } }), false); assert.equal(scrub({ type: 'action', action: { type: 'click' } }), false); assert.equal(scrub({ type: 'action', action: { type: 'custom' } }), true);
});
test('la configuration n\'enregistre ni écran, ni clic, ni cookie', () => { const c = config('x', 'm.example'); assert.equal(c.sessionReplaySampleRate, 0); for (const k of ['trackUserInteractions', 'trackResources', 'trackLongTasks', 'trackAnonymousUser', 'compressIntakeRequests']) assert.equal(c[k], false, k); assert.equal(c.sessionPersistence, 'local-storage'); });
