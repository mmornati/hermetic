// Joue Curio du début à la fin dans un vrai navigateur, en touchant la 3D comme le ferait un joueur, et garde des captures dans shots/.
import { open, expect, errors, search, PC, PHONE } from './driver.js';

const { player, close } = await open(process.argv[2] === 'fr' ? 8182 : 8181);
async function play(name, lang, viewport) {
  const p = await player(name, '07-curio', lang, { viewport }), { page, T, run, shot, state, says } = p, ok = (what, v) => expect(`${name} : ${what}`, v), { tap, at, item, use, visible, reachable } = search(p, ok);
  await page.goto(p.url); await p.ready(); await run(1); await shot('0-titre'); await page.click('#play'); await run(3); await shot('1-cabinet');
  await reachable(['desk', 'chest', 'table', 'stand', 'bench', 'blades', 'chair', 'screen', 'door', 'window']);
  // le paravent, les silhouettes, le semainier
  await at('screen'); await tap('screen', 1); ok('le paravent se replie', (await state()).screen === 1); await run(2); await page.click('#back'); await run(1); await reachable(['frames']); await at('frames'); await visible('frames'); await shot('2-cadres'); await tap('frames', 2); ok('les silhouettes se lisent', (await state()).docs.includes('frames')); await page.click('#shut');
  await at('chest'); await tap('chest', 3); await run(1); await visible('magnet'); await shot('2-aimant'); await tap('chest', 12); ok('l\'aimant', (await state()).bag.includes('magnet')); await tap('chest', 3); await run(1); await tap('chest', 6); await run(1); await visible('toy'); await tap('chest', 13); ok('la petite chaise', (await state()).bag.includes('toy')); await tap('chest', 6); await run(1);
  for (const i of [5, 4, 1]) { await tap('chest', i); await run(.8); } ok('la corniche se lève', (await state()).chest === 1); await run(2); await shot('2-semainier'); await visible('sun'); await tap('chest', 15); ok('le soleil', (await state()).bag.includes('sun'));
  // l'établi, la table à jeux
  await at('bench'); await visible('ledger'); await shot('3-etabli'); await tap('bench', 0); ok('le cahier se lit', (await state()).docs.includes('ledger')); await page.click('#shut');
  await at('table'); await shot('3-table'); await use('magnet'); await tap('table', 8); ok('une mauvaise case ne répond pas', await says(T.lines.magnetNo[0])); await tap('table', 15); ok('la table s\'ouvre', (await state()).table === 1); await run(3); await shot('3-petales'); await visible('moon'); await tap('table', 37); ok('la lune', (await state()).bag.includes('moon'));
  // la chaise, l'oiseau, les lames
  await at('chair'); await tap('chair', 0); await run(1.5); await shot('4-dessous'); await visible('under'); await tap('chair', 1); ok('l\'étiquette se lit', (await state()).docs.includes('under')); await page.click('#shut'); await run(.5); await visible('crank'); await tap('chair', 2); ok('la manivelle', (await state()).bag.includes('crank'));
  await at('stand'); await tap('stand', 0); ok('l\'oiseau est muet', await says(T.lines.mute[0])); await use('crank'); await tap('stand', 0); ok('l\'oiseau chante', (await state()).crank === 1); await run(1.6); await shot('4-oiseau');
  const heard = await page.evaluate(() => { const { F, step } = window.G, l = []; F.sing(); for (let i = 0; i < 200; i++) { step(1 / 30); const g = F.tubes.reduce((a, b) => a.ring > b.ring ? a : b); if (g.ring > .7 && l.at(-1) !== g.rank) l.push(g.rank); } return l; }); ok('on voit les cinq notes', heard.join() === '3,5,1,4,0');
  await at('blades'); for (const i of [0, 3, 1, 4, 5, 2]) await tap('blades', i); ok('le panneau s\'ouvre', (await state()).blades === 1); await run(3); await shot('4-lames'); await visible('star'); await tap('blades', 6); ok('l\'étoile', (await state()).bag.includes('star'));
  // une partie reprise après un rechargement
  await page.reload(); await p.ready(); ok('la partie se reprend', (await p.text('#play')) === T.ui.resume); await page.click('#play'); await run(2); ok('avec le même sac', (await state()).bag.join() === 'toy,sun,moon,star' && await item('star').isVisible());
  // le bureau
  await at('desk'); await use('sun'); await tap('desk', 1); ok('le soleil ne va pas à la chouette', await says(T.lines.slotNo[0])); await tap('desk', 0); ok('le rideau remonte', (await state()).sun === 1); await run(3); await shot('5-bureau-1'); await tap('desk', 4); ok('la lettre se lit', (await state()).docs.includes('letter')); await page.click('#shut'); await run(.5);
  await use('moon'); await tap('desk', 1); await run(3.5); await shot('5-bureau-2'); await use('star'); await tap('desk', 2); ok('les trois médaillons', (await state()).star === 1); await run(1.5); await shot('5-bureau-3'); await run(7); await shot('5-miniature');
  await page.click('#back'); await run(1); await reachable(['mini']); await page.evaluate(() => { window.G.C.ty = 2.2; window.G.C.tx = -.55; }); await run(2); await shot('5-traces'); await page.click('#hint'); ok('l\'indice suit la partie', await says(T.hints.toy[0]));
  await at('mini'); await tap('mini', 4); await use('toy'); await tap('mini', 4); ok('la petite chaise prend sa place', (await state()).toy === 1); await run(1.5);
  for (const [i, n] of [[0, 2], [1, 1], [2, 1]]) for (let k = 0; k < n; k++) { await tap('mini', i); await run(2.2); } await shot('6-presque'); await page.click('#back'); await page.evaluate(() => { window.G.C.ty = .7; window.G.C.tx = -.35; }); await run(2); await shot('6-table'); await at('mini'); await page.click('#all'); ok('quatre documents dans le carnet', await page.locator('#docs .doc').count() === 4); await page.click('#down');
  await tap('mini', 3); await run(2.2); await tap('mini', 3); ok('la porte s\'ouvre', (await state()).stage === 1); await run(6.4); await shot('7-porte'); await run(3); await shot('7-dehors'); await run(6); ok('écran de fin', await page.isVisible('#end') && !/undefined|[{}]/.test(await p.text('#score'))); await shot('7-fin'); await page.click('#again'); await run(1); ok('on peut rejouer', (await state()).stage === 0 && (await state()).bag.length === 0); await p.context.close();
}
const only = process.argv[2];
try { await Promise.all([only !== 'fr' && play('curio-pc', 'en', PC), only !== 'en' && play('curio-mobile', 'fr', PHONE)]); } catch (e) { errors.push(String(e)); }
await close();
