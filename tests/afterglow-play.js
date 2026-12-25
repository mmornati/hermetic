// Joue Afterglow du début à la fin dans un vrai navigateur, en touchant la 3D comme le ferait un joueur, et garde des captures dans shots/.
import { open, expect, errors, search, PC, PHONE } from './driver.js';

const { player, close } = await open(process.argv[2] === 'fr' ? 8125 : 8124);
async function play(name, lang, viewport) {
  const p = await player(name, '02-afterglow', lang, { viewport }), { page, T, run, shot, state, says } = p, ok = (what, v) => expect(`${name} : ${what}`, v), { tap, at, item, use, visible, reachable } = search(p, ok), HELM = '#bar button[data-t="tools.helm"]', back = async () => { await page.click('#back'); await run(1.5); };
  const look = (y, x) => page.evaluate(([y, x]) => { const { C } = window.G; C.ty = C.y = y; C.tx = C.x = x; }, [y, x]), sun = p => page.evaluate(p => { const { W, steer, step } = window.G; while (Math.abs(W.p - p) > .03) { steer(); for (let i = 0; i < 90; i++) step(1 / 30); } }, p);
  await page.goto(p.url); await p.ready(); ok('la langue du navigateur est suivie', (await p.text('#play')) === T.title.play); await run(1); await shot('0-titre'); await page.click('#play'); await run(3); await shot('1-serre'); ok('aucun objectif affiché', !await page.locator('#goal').isVisible().catch(() => false));
  await reachable(['water', 'dose', 'air', 'coat', 'table', 'vent', 'stake', 'pod', 'fruit', 'door', 'shut']);
  // ce qui résiste au début
  await at('door'); await tap('door', 0); ok('la porte ne répond pas', await says(T.lines.look.lock[0])); await at('pod'); await tap('pod', 0); ok('la plante n\'a pas faim de nous', await says(T.lines.look.pod[0])); await at('shut'); await tap('shut', 3); ok('les volets sont éteints', await says(T.lines.look.socket[0])); await at('stake'); await visible('tube'); await shot('1-tuteur'); await tap('stake', 0); ok('le nœud tient', await says(T.lines.look.stake[0]));
  // la poche du manteau, puis le soleil de l'aube au soir
  await at('coat'); await visible('card'); await shot('2-manteau'); await tap('coat', 0); ok('la carte se lit', (await state()).docs.includes('card')); await page.click('#shut'); await back();
  for (let i = 0; i < 7; i++) { await page.click(HELM); await run(3.5); const n = await page.evaluate(() => window.G.STOPS.findIndex(s => Math.abs(s - window.G.W.p) < .02)); ok(`le volant amène le soleil là où il faut (${n + 1})`, n === (i + 2) % 7); if (viewport === PC && n < 6) { await look([1.35, .95, .4, -.4, -.95, -1.35][n], .55); await run(.3); await shot('2-verre' + (n + 1)); await look(0, 0); } }
  await at('air'); await shot('2-pupitre'); for (const k of [1, 0, 2, 0, 3]) await tap('air', k); ok('l\'ordre inverse est refusé, et expliqué', !(await state()).air && await says(T.lines.airBack[0])); for (const k of [3, 0, 2, 0, 1]) await tap('air', k); ok('l\'air revient', (await state()).air === 1); await run(2.5);
  await at('vent'); await visible('shears'); await shot('2-grille'); await tap('vent', 0); ok('le sécateur', (await state()).bag.includes('shears'));
  // le tuyau qui manque
  await at('stake'); await use('shears'); await tap('stake', 0); ok('la ficelle est coupée', (await state()).cut === 1); await tap('stake', 0); ok('le tuyau de verre', (await state()).bag.includes('tube'));
  await at('water'); await tap('water', 5); ok('il manque un tuyau', await says(T.lines.look.gap[0])); await shot('3-tuyaux'); await tap('water', 9); ok('la fiche se lit', (await state()).docs.includes('sheet')); await page.click('#shut'); await use('tube'); await tap('water', 5); ok('il prend sa place', (await state()).fitted === 1);
  const want = [12, 6, 14, 3, 9, 5, 6, 10, 11]; for (let i = 0; i < 9; i++) for (let k = 0; k < 4 && !(await state()).water && (await state()).pipes[i] !== want[i]; k++) await tap('water', i); ok('l\'eau passe partout', (await state()).water === 1); await run(1); await shot('3-eau'); await run(4); await back(); await shot('3-gouttes');
  await reachable(['drop']); await at('drop'); await visible('crank'); await shot('3-bulle'); await tap('drop', 0); ok('la manivelle', (await state()).bag.includes('crank'));
  // une partie reprise après un rechargement
  await page.reload(); await p.ready(); ok('la partie se reprend', (await p.text('#play')) === T.ui.resume); await page.click('#play'); await run(2); ok('avec le même sac', (await state()).bag.join() === 'crank' && await item('crank').isVisible());
  // compter les fleurs, de nuit
  await at('table'); await visible('book'); await shot('4-table'); await tap('table', 0); ok('le carnet se lit', (await state()).docs.includes('notebook')); await page.click('#shut'); await run(.5); await tap('table', 1); ok('le tiroir est fermé', await says(T.lines.look.drawer[0])); await back();
  await sun(.74); await shot('4-nuit'); const stays = await page.evaluate(() => { const { W, step } = window.G, p = W.p; for (let i = 0; i < 1800; i++) step(1 / 30); return Math.abs(W.p - p) < .001; }); ok('la nuit ne file pas toute seule', stays);
  for (const [i, yaw] of [.8, -.8, -2.35, 2.35].entries()) { await look(yaw, -.05); await run(.4); await shot('4-bac' + 'ABCD'[i]); }
  await at('dose'); await tap('dose', 4); ok('des doses fausses sont refusées', !(await state()).fed); for (const [i, n] of [4, 2, 5, 3].entries()) for (let k = 0; k < n; k++) await tap('dose', i); await tap('dose', 4); ok('les plantes sont nourries', (await state()).fed === 1); await run(3); await shot('4-nourries');
  await at('fruit'); await visible('fruit'); await shot('5-fruit'); await tap('fruit', 0); ok('le fruit', (await state()).bag.includes('fruit')); await at('pod'); await use('fruit'); await tap('pod', 0); ok('la plante mange', (await state()).pod === 1); await run(2.5); await visible('key'); await shot('5-gueule'); await tap('pod', 0); ok('la clé', (await state()).bag.includes('key'));
  await at('table'); await use('key'); await tap('table', 1); ok('le tiroir s\'ouvre', (await state()).drawer === 1); await run(1.5); await visible('letter'); await shot('5-tiroir'); await tap('table', 1); ok('la lettre se lit', (await state()).docs.includes('letter')); await page.click('#shut');
  // les volets
  await at('shut'); await use('crank'); await tap('shut', 1); ok('le panneau s\'allume', (await state()).handle === 1); await run(1); await shot('6-volets'); await page.click('#hint'); ok('l\'indice suit la partie', await says(T.hints.shut[0]));
  ok('le volant répond depuis le panneau', await (async () => { await page.click(HELM); return page.evaluate(() => window.G.W.to !== null); })()); await run(6); for (const i of [1, 2, 4, 5]) await tap('shut', 2 + i); ok('les neuf volets sont fermés', (await state()).dark === 1); await run(5); await back(); await shot('6-noir'); await look(Math.PI, 0); await run(1); await shot('6-sas');
  await at('door'); await visible('marks'); await shot('6-porte'); for (const k of [0, 1, 2, 3]) await tap('door', k); ok('le mauvais ordre est refusé', !(await state()).stage && await says(T.lines.leafBad[0])); await page.click('#all'); ok('quatre documents dans le carnet', await page.locator('#docs .doc').count() === 4); await page.click('#down');
  for (const k of [2, 0, 3, 1]) await tap('door', k); ok('le sas est libre', (await state()).stage === 1); await run(3); await shot('7-serre'); await run(5); await shot('7-sas'); await run(8);
  ok('écran de fin', await page.isVisible('#end') && !/undefined|[{}]/.test(await p.text('#score'))); await shot('7-fin'); await page.click('#again'); await run(1); ok('on peut rejouer', (await state()).stage === 0 && (await state()).bag.length === 0); await p.context.close();
}
const only = process.argv[2];
try { await Promise.all([only !== 'fr' && play('afterglow-pc', 'en', PC), only !== 'en' && play('afterglow-mobile', 'fr', PHONE)]); } catch (e) { errors.push(String(e)); }
await close();
