// Joue Undersong du début à la fin dans un vrai navigateur, au clavier et à la souris, et garde des captures dans shots/.
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { serve } from '../tools/serve.js';

const root = fileURLToPath(new URL('..', import.meta.url)), port = 8123, server = await serve(port), errors = [];
await mkdir(root + 'shots', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const expect = (what, ok) => { console.log(ok ? 'ok   ' : 'ÉCHEC', what); if (!ok) errors.push(what); };

async function play(name, lang, other, viewport) {
  const [T, O] = await Promise.all([lang, other].map(async l => Object.assign({}, ...await Promise.all(['engine/', 'episodes/01-undersong/'].map(async d => JSON.parse(await readFile(`${root}${d}lang/${l}.json`, 'utf8')))))));
  const page = await browser.newPage({ viewport, locale: lang }); page.setDefaultTimeout(120000);
  let blocked = false; page.on('pageerror', e => errors.push(`${name} : ${e}`)); page.on('console', m => m.type() === 'error' && !blocked && errors.push(`${name} : ${m.text()}`));
  // rien ne doit partir ailleurs que sur le site du jeu
  await page.route(u => u.protocol.startsWith('http') && u.port !== String(port), r => { errors.push(`${name} : appel extérieur vers ${r.request().url()}`); return r.abort(); });
  await page.addInitScript(() => { window.__test = true; });
  await page.goto(`http://localhost:${port}/episodes/01-undersong/`); await page.waitForFunction(() => window.G);
  const run = s => page.evaluate(n => { for (let i = 0; i < n; i++) window.G.step(1 / 30); }, s * 30);
  const shot = async n => { await page.evaluate(() => window.G.comp.render()); await page.screenshot({ path: `${root}shots/${name}-${n}.jpg`, type: 'jpeg', quality: 88 }); };
  const keys = async k => { for (const c of k) { await page.keyboard.press(c); await run(.2); } };
  const spot = async t => { await page.locator('#spots button:visible', { hasText: t }).first().click(); await run(2.5); };
  const stage = async (n, what) => expect(`${name} : ${what}`, await page.evaluate(() => window.G.S.stage) === n);

  const reads = async (what, sel, text) => expect(`${name} : ${what}`, (await page.textContent(sel)).startsWith(text));

  await reads('la langue du navigateur est suivie', '#play', T.title.play); await run(1); await shot('0-titre'); await page.click('#play'); await run(2); await shot('1-noir');
  await spot(T.spots.fuse); await spot(T.read.fuse); await shot('2-fusibles'); await page.click('#shut');
  await keys('l'); await run(2); await stage(0, 'un mauvais montage est refusé');
  await keys('142434l'); await run(9); await stage(1, 'le courant revient'); await shot('3-courant');
  await spot(T.spots.valve); await keys('11111222333'); await run(2); await stage(2, 'les ballasts sont équilibrés'); await run(12); await shot('4-sec');
  await spot(T.spots.sonar); await keys('31424'); await run(2); await stage(2, 'le chant répété tel quel est refusé');
  await keys('42413'); await run(9); await stage(3, 'elle a compris'); await keys(['Escape']);
  await page.reload(); await page.waitForFunction(() => window.G); expect(`${name} : la partie reprend après un rechargement`, await page.textContent('#play') === T.ui.resume); await page.click('#play'); await run(6); await stage(3, 'à la bonne étape');
  // changer de langue en pleine partie, et revenir
  await page.click('#all'); await page.selectOption('#docs-all select', other); await page.waitForFunction(l => document.documentElement.lang === l, other);
  await reads('les documents changent de langue', '#docs article:last-child h3', O.docs[0].match(/<h3>(.*?)</)[1]); await page.click('#down'); await reads('l\'objectif aussi', '#goal', O.goals[3][0]); await stage(3, 'sans perdre la partie'); await run(1); await shot('5-autre-langue');
  await page.click('#all'); await page.selectOption('#docs-all select', lang); await page.waitForFunction(l => document.documentElement.lang === l, lang); await page.click('#down');
  await spot(T.spots.hatch); await keys('7302'); await run(2); await stage(3, 'le faux code est refusé'); await shot('5-sas');
  await keys('6481'); await run(9); await stage(4, 'le sas s\'ouvre'); expect(`${name} : écran de fin`, await page.isVisible('#end')); await reads('dans la bonne langue', '#end h2', T.end.title); expect(`${name} : score complet`, !/undefined|[{}]/.test(await page.textContent('#score'))); await shot('6-fin');
  await page.click('#again'); await run(1); await stage(0, 'on peut rejouer');
  blocked = true; const out = await page.evaluate(async () => { const no = []; addEventListener('securitypolicyviolation', e => no.push(e.effectiveDirective)); await fetch('https://example.com/').catch(() => {}); try { document.createElement('div').innerHTML = '<b>'; } catch { /* attendu */ } await new Promise(r => setTimeout(r, 50)); return no; });
  expect(`${name} : la page ne peut ni appeler l'extérieur ni injecter du HTML`, out.includes('connect-src') && out.includes('require-trusted-types-for')); await page.close();
}
try { await play('pc-en', 'en', 'fr', { width: 1100, height: 680 }); await play('mobile-fr', 'fr', 'en', { width: 390, height: 760 }); } catch (e) { errors.push(String(e)); }
await browser.close(); server.close();
if (errors.length) { console.error('\n' + errors.join('\n')); process.exit(1); }
console.log('\nPartie terminée sans erreur.');
