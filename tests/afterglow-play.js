// Joue Afterglow du début à la fin dans un vrai navigateur, en ne se servant que de ce que la salle montre, et garde des captures dans shots/.
import { open, expect, errors, PC, PHONE } from './driver.js';

const { player, close } = await open(8124);
async function play(name, lang, viewport) {
  const p = await player(name, '02-afterglow', lang, { viewport }), { page, T, run, shot, spot, keys } = p;
  await page.goto(p.url); await p.ready(); expect(`${name} : la langue du navigateur est suivie`, (await p.text('#play')) === T.title.play); await run(1); await shot('0-titre'); await page.click('#play'); await run(2); await shot('1-serre');
  const HELM = '#bar button[data-t="tools.helm"]', stage = async (n, what) => expect(`${name} : ${what}`, (await p.state()).stage === n), helm = async n => { for (let i = 0; i < n; i++) { await page.click(HELM); await run(5); } };
  // 1. les tuyaux, tournés un par un jusqu'à l'ouverture dite par les indices
  await spot(T.spots.water); await spot(T.read.water); await shot('2-fiche'); await page.click('#shut'); await shot('2-tuyaux');
  const want = [12, 6, 14, 3, 9, 5, 6, 10, 11]; for (let i = 0; i < 9; i++) for (let k = 0; k < 4 && (await p.state()).pipes[i] !== want[i]; k++) await keys([String(i + 1)]);
  await run(1); await shot('2-eau'); await stage(1, 'l\'eau passe partout'); await run(6);
  // 2. compter les fleurs, de nuit
  await spot(T.spots.dose); await shot('3-doseur'); await keys('l'); await stage(1, 'des doses fausses sont refusées'); await page.click('#back'); await run(1.5);
  await page.evaluate(() => { while (Math.abs(window.G.W.p - .74) > .03) { window.G.steer(); for (let i = 0; i < 200; i++) window.G.step(1 / 30); } }); await run(3); await shot('3-nuit');
  for (const [i, yaw] of [.8, -.8, -2.35, 2.35].entries()) { await page.evaluate(y => { window.G.C.ty = window.G.C.y = y; window.G.C.tx = window.G.C.x = -.05; }, yaw); await run(.4); await shot('3-bac' + 'ABCD'[i]); }
  await page.evaluate(() => { window.G.C.ty = window.G.C.y = 0; }); await run(.5);
  // le volant répond partout : à chaque poste, en regardant ailleurs, et deux fois de suite
  const to = () => page.evaluate(() => window.G.W.to), idle = () => page.waitForFunction(() => { for (let i = 0; i < 60; i++) window.G.step(1 / 30); return window.G.W.to === null; });
  for (const st of ['water', 'dose', 'air', 'shut']) { await page.evaluate(st => window.G.focus(st), st); await run(2); await page.click(HELM); expect(`${name} : la serre tourne depuis le poste « ${st} »`, await to() !== null); await shot('3-tourner-' + st); await idle(); } await page.click('#back'); await run(1.5);
  await page.evaluate(() => { window.G.C.ty = window.G.C.y = 3; }); await run(.5); await page.click(HELM); const one = await to(); await page.click(HELM); expect(`${name} : et le dos tourné, deux fois de suite`, one !== null && await to() > one); await idle(); await page.evaluate(() => { window.G.C.ty = window.G.C.y = 0; });
  await page.evaluate(() => { while (Math.abs(window.G.W.p - .74) > .03) { window.G.steer(); for (let i = 0; i < 200; i++) window.G.step(1 / 30); } }); await run(1);
  await spot(T.spots.dose); await keys('111122333334 44l'.replace(' ', '')); await run(1.2); await shot('3-floraison'); await stage(2, 'les plantes sont nourries'); await run(6);
  // 3. suivre le soleil de l'aube au soir
  for (let i = 0; i < 6; i++) { await helm(1); const at = await page.evaluate(() => window.G.STOPS.findIndex(s => Math.abs(s - window.G.W.p) < .02)); expect(`${name} : le volant amène le soleil au verre ${i + 1}`, at === i); if (viewport === PC) { await page.evaluate(i => { window.G.C.ty = window.G.C.y = [1.35, .95, .4, -.4, -.95, -1.35][i]; window.G.C.tx = window.G.C.x = .55; }, i); await run(.3); await shot('4-verre' + (i + 1)); } }
  await page.evaluate(() => { window.G.C.ty = window.G.C.y = 0; window.G.C.tx = 0; }); await run(1);
  await spot(T.spots.air); await shot('4-pupitre'); await keys('21314'); await run(1); await stage(2, 'l\'ordre inverse est refusé'); expect(`${name} : et expliqué`, await p.says(T.lines.airBack[0]));
  await keys('41312'); await run(1); await stage(3, 'l\'air revient'); await run(6);
  // reprise après un rechargement
  await page.reload(); await p.ready(); expect(`${name} : la partie se reprend`, (await p.text('#play')) === T.ui.resume); await page.click('#play'); await run(1); await stage(3, 'à la bonne étape');
  await page.keyboard.press('4'); await run(2.5); await shot('5-volets'); await keys('23'); await run(2); await shot('5-volets2'); await keys('56'); await run(.5); await stage(4, 'les neuf volets sont fermés'); await run(5); await shot('6-noir'); await run(6); await shot('6-sas'); await run(4);
  expect(`${name} : écran de fin`, await page.isVisible('#end') && !/undefined|[{}]/.test(await p.text('#score'))); await shot('7-fin'); await page.click('#again'); await run(1); await stage(0, 'on peut rejouer'); await p.context.close();
}
const only = process.argv[2];
try { await Promise.all([only !== 'fr' && play('afterglow-pc', 'en', PC), only !== 'en' && play('afterglow-mobile', 'fr', PHONE)]); } catch (e) { errors.push(String(e)); }
await close();
