// Joue Undersong à deux, du salon à la fin, dans deux navigateurs séparés reliés par le vrai relais. Captures dans shots/.
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { serve } from '../tools/serve.js';
import { relay } from '../server/node.js';

const root = fileURLToPath(new URL('..', import.meta.url)), port = 8143, errors = [], server = await serve(port), hub = relay(server);
await mkdir(root + 'shots', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const expect = (what, ok) => { console.log(ok ? 'ok   ' : 'ÉCHEC', what); if (!ok) errors.push(what); };
const json = async p => JSON.parse(await readFile(root + p, 'utf8')), PAGE = `http://localhost:${port}/episodes/01-undersong/duo.html`;

async function player(name, lang, viewport) {
  const context = await browser.newContext({ viewport, locale: lang }), page = await context.newPage(); page.setDefaultTimeout(60000);
  page.on('pageerror', e => errors.push(`${name} : ${e}`)); page.on('console', m => m.type() === 'error' && errors.push(`${name} : ${m.text()}`));
  await page.route(u => u.protocol.startsWith('http') && u.port !== String(port), r => { errors.push(`${name} : appel extérieur vers ${r.request().url()}`); return r.abort(); });
  await page.addInitScript(() => { window.__test = true; });
  const run = s => page.evaluate(n => { for (let i = 0; i < n; i++) window.G.step(1 / 30); }, Math.round(s * 30));
  return {
    name, page, run, T: { ...await json(`engine/lang/${lang}.json`), ...await json(`episodes/01-undersong/lang/${lang}.json`), duo: await json(`episodes/01-undersong/duo/lang/${lang}.json`) },
    shot: async n => { await page.evaluate(() => window.G?.comp.render()); await page.screenshot({ path: `${root}shots/duo-${name}-${n}.jpg`, type: 'jpeg', quality: 88 }); },
    keys: async k => { for (const c of k) { await page.keyboard.press(c); await run(.2); } },
    spot: async t => { await page.locator('#spots button:visible', { hasText: t }).first().click(); await run(2.5); },
    stage: () => page.evaluate(() => window.G.S.stage), at: async n => { try { await page.waitForFunction(n => window.G.S.stage === n, n, { timeout: 8000 }); return true; } catch { return false; } },
    says: async s => { try { await page.waitForFunction(s => document.getElementById('say').textContent.includes(s), s.replace(/^\*/, ''), { timeout: 8000 }); return true; } catch { return false; } }
  };
}
const together = async (list, s) => Promise.all(list.map(p => p.run(s)));

async function game(langA, langB) {
  const a = await player(`station-${langA}`, langA, { width: 1100, height: 680 }), b = await player(`surface-${langB}`, langB, langB === 'fr' ? { width: 1100, height: 680 } : { width: 390, height: 760 }), both = [a, b];
  // le salon
  await a.page.goto(PAGE); await a.page.waitForSelector('[data-role=station]'); await a.shot('0-salon'); await a.page.click('[data-role=station]'); await a.page.waitForSelector('#lob-wait:visible'); const link = await a.page.inputValue('#lob-url');
  expect('le lien contient le code après le #', /duo\.html#[A-Z2-9]{8}$/.test(link)); await a.page.waitForFunction(() => window.G); await a.run(.5); await a.shot('1-attente');
  await b.page.goto(link); await b.page.click('#lob-join'); await b.page.waitForFunction(() => window.G); await Promise.all(both.map(p => p.page.waitForSelector('#title', { state: 'hidden' })));
  expect('la partie commence pour les deux', await a.page.isVisible('#hud') && await b.page.isVisible('#hud')); await together(both, 2); await b.shot('1-cabine');
  // courant : les deux gestes ensemble
  await a.spot(a.T.spots.fuse); await a.shot('2-fusibles'); await a.keys('123414l'); await a.run(1.5); expect('sans la surface, la poignée ne prend pas', await a.stage() === 0 && await a.says(a.T.duo.station.lines.noFeed[0]));
  await b.spot(b.T.duo.surface.spots.power); await b.shot('2-tableau'); await b.spot(b.T.duo.surface.read.power); await b.shot('2-fiche'); await b.page.click('#shut'); await b.keys('l'); await a.page.waitForFunction(() => window.G.duo.fed > 0); await a.keys('l'); await a.run(2);
  expect('le courant revient des deux côtés', await a.at(1) && await b.at(1)); await together(both, 9);
  // ballasts : la surface lit ce que la station tourne
  await b.spot(b.T.duo.surface.spots.gauges); await a.spot(a.T.spots.valve); await a.shot('3-vannes'); await a.keys('1'); await b.page.waitForFunction(() => window.G.S.valves[0] === 1); await b.run(2); await b.shot('3-cadrans');
  await a.keys('11222233'); await a.run(2); expect('les ballasts sont équilibrés', await a.at(2) && await b.at(2)); await together(both, 7);
  // radio
  await b.page.keyboard.press('r'); await b.page.fill('#radio-text', '3 points <b>puis</b> 1 point'); await b.page.keyboard.press('Enter'); expect('la radio passe, en texte simple', await a.says('3 points <b>puis</b> 1 point')); await b.page.keyboard.press('Escape');
  await b.spot(b.T.duo.surface.spots.hydro); await b.shot('4-hydrophone'); await a.spot(a.T.spots.sonar); await a.shot('4-chant'); await a.keys('13142'); await a.run(2); expect('elle a compris', await a.at(3) && await b.at(3)); await together(both, 9);
  // la surface recharge la page, puis la station
  await b.page.reload(); await a.page.waitForSelector('#away:visible'); expect('pause quand l\'autre part', (await a.page.textContent('#away-title')) === a.T.net.waiting.title); await b.page.click('#lob-join'); await a.page.waitForSelector('#away', { state: 'hidden' }); await b.page.waitForFunction(() => window.G?.S.stage === 3); expect('la surface retrouve la partie', await b.page.isHidden('#title'));
  await a.page.reload(); await a.page.click('#lob-join'); await a.page.waitForFunction(() => window.G?.S.stage === 3 && window.G.S.on); await b.page.waitForSelector('#away', { state: 'hidden' }); expect('la station aussi', await a.page.isHidden('#title')); await together(both, 6); await b.shot('5-lueur'); await a.shot('5-marques');
  // sas et treuil
  await b.spot(b.T.duo.surface.spots.winch); await b.keys('l'); expect('le treuil est bloqué avant le code', await b.says(b.T.duo.surface.lines.locked[0])); await b.shot('6-treuil');
  await a.spot(a.T.spots.hatch); await a.keys('5160'); await a.run(2); expect('le faux code est refusé', await a.stage() === 3); await a.keys('3279'); await a.run(1); expect('la station sait qu\'elle doit attendre', (await a.page.textContent('#goal')).includes(a.T.duo.station.opened[1])); expect('le bon code ne suffit pas', await a.stage() === 3 && await a.says(a.T.duo.station.lines.unlocked[0])); await a.shot('6-sas');
  await b.page.waitForFunction(() => window.G.duo.open); for (let i = 0; i < 8; i++) { await b.keys('l'); await b.run(1.6); } expect('la nacelle remonte', await a.at(4) && await b.at(4)); await b.run(5.5); await b.shot('7-nacelle'); await a.run(9); await b.run(6);
  expect('écran de fin pour les deux', await a.page.isVisible('#end') && await b.page.isVisible('#end')); const score = await b.page.textContent('#score'); expect('même temps et score complet', score && !/undefined|[{}]/.test(score)); expect('la fin de la surface est la sienne', (await b.page.textContent('#end h2')) === b.T.duo.surface.end.title); await b.shot('8-fin');
  await b.page.click('#again'); expect('la surface peut relancer', await a.at(0) && await b.at(0)); await Promise.all(both.map(p => p.page.context().close()));
}
async function refusals() {
  const c = await player('refus', 'fr', { width: 390, height: 760 }); await c.page.goto(PAGE + '#ABCDEFGH'); await c.page.click('#lob-join'); await c.page.waitForFunction(() => document.getElementById('lob-msg').textContent); expect('un salon inconnu est expliqué', (await c.page.textContent('#lob-msg')) === c.T.net.errors.gone); await c.shot('mobile-salon');
  await c.page.fill('#lob-in', 'abc'); await c.page.keyboard.press('Enter'); expect('un mauvais code aussi', (await c.page.textContent('#lob-msg')) === c.T.net.errors.code); await c.page.context().close();
}
const only = process.argv[2]; // node tests/duo-play.js fr : une seule partie
try { await refusals(); if (only !== 'en') await game('fr', 'fr'); if (only !== 'fr') await game('en', 'en'); } catch (e) { errors.push(String(e)); }
await browser.close(); hub.close(); server.close();
if (errors.length) { console.error('\n' + errors.join('\n')); process.exit(1); }
console.log('\nPartie à deux terminée sans erreur.');
