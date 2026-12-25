// Joue Undersong du début à la fin dans un vrai navigateur, au clavier et à la souris, et garde des captures dans shots/.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { serve } from '../tools/serve.js';

const root = fileURLToPath(new URL('..', import.meta.url)), port = 8123, server = await serve(port), errors = [];
await mkdir(root + 'shots', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const expect = (what, ok) => { console.log(ok ? 'ok   ' : 'ÉCHEC', what); if (!ok) errors.push(what); };

async function play(name, viewport) {
  const page = await browser.newPage({ viewport }); page.setDefaultTimeout(120000);
  page.on('pageerror', e => errors.push(`${name} : ${e}`)); page.on('console', m => m.type() === 'error' && !/ERR_FAILED/.test(m.text()) && errors.push(`${name} : ${m.text()}`));
  // three vient de node_modules : le test ne dépend pas du réseau
  await page.route(/^https:/, r => { const m = r.request().url().match(/three@[\d.]+\/(.*)/); return m ? r.fulfill({ path: `${root}node_modules/three/${m[1]}`, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }) : r.abort(); });
  await page.addInitScript(() => { window.__test = true; });
  await page.goto(`http://localhost:${port}/episodes/01-undersong/`); await page.waitForFunction(() => window.G);
  const run = s => page.evaluate(n => { for (let i = 0; i < n; i++) window.G.step(1 / 30); }, s * 30);
  const shot = async n => { await page.evaluate(() => window.G.comp.render()); await page.screenshot({ path: `${root}shots/${name}-${n}.jpg`, type: 'jpeg', quality: 88 }); };
  const keys = async k => { for (const c of k) { await page.keyboard.press(c); await run(.2); } };
  const spot = async t => { await page.locator('#spots button:visible', { hasText: t }).first().click(); await run(2.5); };
  const stage = async (n, what) => expect(`${name} : ${what}`, await page.evaluate(() => window.G.S.stage) === n);

  await run(1); await shot('0-titre'); await page.click('#play'); await run(2); await shot('1-noir');
  await spot('Fusibles'); await spot('Lire la fiche'); await shot('2-fusibles'); await page.click('#shut');
  await keys('l'); await run(2); await stage(0, 'un mauvais montage est refusé');
  await keys('142434l'); await run(9); await stage(1, 'le courant revient'); await shot('3-courant');
  await spot('Vannes'); await keys('11111222333'); await run(2); await stage(2, 'les ballasts sont équilibrés'); await run(12); await shot('4-sec');
  await spot('Sonar'); await keys('31424'); await run(2); await stage(2, 'le chant répété tel quel est refusé');
  await keys('42413'); await run(9); await stage(3, 'elle a compris'); await keys(['Escape']);
  await page.reload(); await page.waitForFunction(() => window.G); expect(`${name} : la partie reprend après un rechargement`, await page.textContent('#play') === 'Reprendre'); await page.click('#play'); await run(6); await stage(3, 'à la bonne étape');
  await spot('Sas'); await keys('7302'); await run(2); await stage(3, 'le faux code est refusé'); await shot('5-sas');
  await keys('6481'); await run(9); await stage(4, 'le sas s\'ouvre'); expect(`${name} : écran de fin`, await page.isVisible('#end')); await shot('6-fin');
  await page.click('#again'); await run(1); await stage(0, 'on peut rejouer'); await page.close();
}
try { await play('pc', { width: 1100, height: 680 }); await play('mobile', { width: 390, height: 760 }); } catch (e) { errors.push(String(e)); }
await browser.close(); server.close();
if (errors.length) { console.error('\n' + errors.join('\n')); process.exit(1); }
console.log('\nPartie terminée sans erreur.');
