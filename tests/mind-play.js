// Parle à NÉRÉE dans un vrai navigateur, avec un faux fournisseur qui connaît les deux formats. Aucune vraie clé.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { serve } from '../tools/serve.js';

const root = fileURLToPath(new URL('..', import.meta.url)), port = 8133, errors = [], seen = [], KEY = 'sk-test-SECRET-7788';
await mkdir(root + 'shots', { recursive: true });
const expect = (what, ok) => { console.log(ok ? 'ok   ' : 'ÉCHEC', what); if (!ok) errors.push(what); };
const REPLIES = { bonjour: 'Bonjour. Je suis **réveillée**, moi aussi.', solution: 'Pose 10 A, 40 A, 5 A puis 20 A.', html: '<img src=x onerror="window.pwned=1"> voilà' };
const provider = createServer((req, res) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, x-api-key, content-type, anthropic-version, anthropic-dangerous-direct-browser-access', 'access-control-allow-private-network': 'true' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  let data = ''; req.on('data', d => { data += d; }).on('end', () => {
    const send = (status, json) => { res.writeHead(status, { ...cors, 'content-type': 'application/json' }); res.end(JSON.stringify(json)); }, body = data ? JSON.parse(data) : null, a = req.url.startsWith('/a/');
    seen.push({ url: req.url, headers: req.headers, body }); if ((a ? req.headers['x-api-key'] : req.headers.authorization?.slice(7)) !== KEY) return send(401, { error: { message: 'bad key ' + KEY } });
    if (req.method === 'GET') return send(200, { data: [{ id: 'faux-1' }, { id: 'faux-embedding' }] });
    if (body.output_config || body.max_tokens && !a) return send(400, {}); // refuse la première variante
    const q = body.messages.at(-1).content, text = REPLIES[q] || 'Je ne sais pas.'; if (q === 'panne') return send(500, {}); if (q === 'quota') return send(429, {});
    send(200, a ? { content: [{ type: 'text', text }], stop_reason: 'end_turn', usage: { input_tokens: 100, output_tokens: 10 } } : { choices: [{ message: { content: text }, finish_reason: 'stop' }], usage: { total_tokens: 110 } });
  });
}).listen(8134, '127.0.0.1');
const server = await serve(port), browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

// Sans https, ou affiché dans un autre site, le jeu ne demande pas la clé.
async function refuse() {
  const page = await browser.newPage({ locale: 'fr' }); await page.addInitScript(() => { window.__test = true; }); await page.route('http://hermetic.test/**', async r => r.fulfill({ response: await r.fetch({ url: r.request().url().replace('hermetic.test', `localhost:${port}`) }) }));
  await page.goto('http://hermetic.test/episodes/01-undersong/'); await page.click('#mind-open'); expect('sans https, pas de champ pour la clé', await page.isHidden('#mind-secret') && (await page.textContent('#mind-unsafe')).includes('https')); await page.close();
}
// Garder la clé chiffrée, recharger, la rouvrir, l'effacer. how : phrase ou passkey (authentificateur virtuel de Chrome).
async function keep(how, prf = true) {
  const ctx = await browser.newContext({ locale: 'fr' }), page = await ctx.newPage(); page.setDefaultTimeout(60000); page.on('pageerror', e => errors.push(`${how} : ${e}`)); await page.addInitScript(() => { window.__test = true; });
  const cdp = await ctx.newCDPSession(page); await cdp.send('WebAuthn.enable'); await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true, hasPrf: prf } });
  const url = `http://localhost:${port}/episodes/01-undersong/`, ok = (what, v) => expect(`${how} : ${what}`, v), msg = p => page.waitForFunction(p => document.getElementById('mind-msg').textContent.includes(p), p), start = async () => { await page.goto(url); await page.waitForFunction(() => window.G); await page.click('#mind-open'); };
  await start(); await page.selectOption('#mind-who', 'other'); await page.fill('#mind-url', 'http://localhost:8134/a/v1'); await page.selectOption('#mind-dialect', 'anthropic'); await page.fill('#mind-secret', KEY); await page.click('#mind-test'); await msg('Connecté'); ok('garder la clé est proposé tout de suite', await page.isVisible('#mind-passkey'));
  if (!prf) { await page.click('#mind-passkey'); await msg('ne sait pas chiffrer'); ok('sans PRF, la phrase est proposée', await page.isVisible('#mind-new-phrase')); return ctx.close(); }
  if (how === 'phrase') { await page.fill('#mind-new-phrase', 'court'); await page.click('#mind-by-phrase'); await msg('au moins 12'); await page.fill('#mind-new-phrase', 'les poissons chantent'); await page.screenshot({ path: root + 'shots/mind-garder.jpg', type: 'jpeg' }); await page.click('#mind-by-phrase'); } else await page.click('#mind-passkey');
  await msg('maintenant gardée'); ok('la clé est gardée', await page.isHidden('#mind-keep'));
  const raw = await page.evaluate(async () => { const db = await new Promise(r => { const o = indexedDB.open('hermetic.mind'); o.onsuccess = () => r(o.result); }), v = await new Promise(r => { const g = db.transaction('kept').objectStore('kept').get('key'); g.onsuccess = () => r(g.result); }); db.close(); return JSON.stringify(v, (k, x) => x instanceof ArrayBuffer ? new TextDecoder('latin1').decode(x) : x); }); ok('sur le disque, elle est illisible', raw.includes('7788') && !raw.includes('SECRET'));
  await start(); await page.waitForSelector('#mind-locked:not([hidden])'); await page.screenshot({ path: `${root}shots/mind-verrou-${how}.jpg`, type: 'jpeg' });
  if (how === 'phrase') { await page.fill('#mind-open-phrase', 'les poissons chantaient'); await page.click('#mind-unlock'); await msg('n\'ouvre pas'); ok('une mauvaise phrase est refusée', await page.isHidden('#mind-on')); await page.fill('#mind-open-phrase', 'les poissons chantent'); await page.keyboard.press('Enter'); } else await page.click('#mind-unlock');
  await msg('Connecté'); ok('elle se rouvre après un rechargement', await page.isVisible('#mind-on') && await page.inputValue('#mind-model') === 'faux-1');
  await page.click('#mind-forget'); await msg('effacée'); await start(); ok('effacée, elle ne revient pas', await page.isVisible('#mind-key') && await page.isHidden('#mind-locked')); await ctx.close();
}
async function play(dialect) {
  const page = await browser.newPage({ viewport: dialect === 'openai' ? { width: 1100, height: 680 } : { width: 390, height: 760 }, locale: 'fr' }); page.setDefaultTimeout(60000);
  const said = []; page.on('console', m => said.push(m.text())); page.on('pageerror', e => errors.push(`${dialect} : ${e}`)); await page.addInitScript(() => { window.__test = true; });
  await page.goto(`http://localhost:${port}/episodes/01-undersong/`); await page.waitForFunction(() => window.G); await page.waitForSelector('#play:enabled');
  const shot = async n => { await page.evaluate(() => { for (let i = 0; i < 30; i++) window.G.step(1 / 30); window.G.comp.render(); }); await page.screenshot({ path: `${root}shots/mind-${dialect}-${n}.jpg`, type: 'jpeg', quality: 88 }); };
  const msg = part => page.waitForFunction(p => document.getElementById('mind-msg').textContent.includes(p), part), ok = (what, v) => expect(`${dialect} : ${what}`, v);
  await page.click('#mind-open'); await shot('0-reglage'); await page.selectOption('#mind-who', 'other'); await page.fill('#mind-url', 'http://exemple.test/v1'); await page.fill('#mind-secret', KEY); await page.click('#mind-test'); await msg('pas valide'); ok('une adresse sans https est refusée', !seen.some(s => s.url.includes('exemple')));
  await page.fill('#mind-url', `http://localhost:8134/${dialect[0]}/v1`); await page.selectOption('#mind-dialect', dialect); await page.fill('#mind-secret', 'mauvaise'); await page.click('#mind-test'); await msg('refusé la clé'); ok('une clé refusée est signalée', true);
  await page.fill('#mind-secret', KEY); await page.click('#mind-test'); await msg('Connecté'); ok('la bonne clé est acceptée', await page.isVisible('#mind-on')); ok('le champ est vidé', await page.inputValue('#mind-secret') === ''); ok('seuls les modèles de conversation sont proposés', await page.locator('#mind-model option').count() === 1); await shot('1-connecte');
  await page.click('#mind-close'); await page.click('#play'); await page.keyboard.press('t'); ok('la touche T ouvre la conversation', await page.isVisible('#talk') && await page.inputValue('#talk-text') === '');
  const say = async (q, reply) => { await page.fill('#talk-text', q); await page.keyboard.press('Enter'); await page.waitForFunction(r => document.querySelector('#talk-log p:last-child')?.textContent.includes(r), reply).catch(() => {}); return page.textContent('#talk-log p:last-child'); };
  ok('NÉRÉE répond', (await say('bonjour', 'réveillée')).includes('Je suis réveillée')); ok('en sous-titre aussi', (await page.textContent('#say')).includes('réveillée')); await shot('2-reponse');
  ok('une solution est remplacée', (await say('solution', 'Je préfère')).includes('Je préfère')); ok('la partie n\'a pas bougé', await page.evaluate(() => window.G.S.stage) === 0);
  await say('html', 'voilà'); ok('une réponse reste du texte', await page.evaluate(() => !window.pwned && !document.querySelector('#talk-log img')));
  ok('une panne laisse une réplique écrite', (await say('panne', 'rien à ajouter')).includes('rien à ajouter')); await say('quota', 'rien à ajouter'); await page.waitForFunction(() => document.getElementById('talk-status').textContent.includes('crédit')); ok('et le problème est expliqué', true);
  const last = seen.findLast(s => s.body?.messages?.at(-1).content === 'html'), system = last.body.system || last.body.messages[0].content; ok('les consignes suivent la langue et l\'étape', /Answer in Français/.test(system) && /power is out/.test(system) && /Tu es la seule personne/.test(system) && !/let no one leave/.test(system) && !/undefined|\[object/.test(system)); ok('la réponse interdite n\'est pas gardée', !JSON.stringify(last.body.messages).includes('40 A'));
  // la clé : nulle part dans la page
  const left = await page.evaluate(async () => { const found = []; for (const s of [localStorage, sessionStorage]) found.push(JSON.stringify(s)); found.push(document.documentElement.outerHTML, document.cookie, JSON.stringify(await indexedDB.databases()), ...[...document.querySelectorAll('input')].map(i => i.value)); return found.join('\n'); });
  ok('la clé n\'est ni dans la page, ni dans le stockage, ni dans la console', !left.includes('SECRET') && !said.join().includes('SECRET')); ok('la page, elle, ne peut pas appeler le fournisseur', await page.evaluate(() => fetch('http://localhost:8134/o/v1/models').then(() => false, () => true)));
  ok('aucun référent ni cookie envoyé', seen.every(s => !s.headers.referer && !s.headers.cookie));
  await page.click('#talk-set'); await page.click('#mind-forget'); await msg('effacée'); await page.click('#mind-close'); const n = seen.length; await page.click('#ask'); ok('clé oubliée : « Parler » rouvre le réglage', await page.isVisible('#mind') && await page.isHidden('#talk') && seen.length === n); await page.close();
}
try { await refuse(); await keep('phrase'); await keep('passkey'); await keep('passkey sans PRF', false); await play('openai'); await play('anthropic'); } catch (e) { errors.push(String(e)); }
await browser.close(); server.close(); provider.close();
if (errors.length) { console.error('\n' + errors.join('\n')); process.exit(1); }
console.log('\nConversation terminée sans erreur.');
