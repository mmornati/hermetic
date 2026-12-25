// Joue Tain du salon à la fin, dans deux navigateurs séparés reliés par le vrai relais. Captures dans shots/.
import { open, expect, errors, PC, PHONE } from './driver.js';
import { relay } from '../server/node.js';

const { player, close } = await open(process.argv[2] === 'en' ? 8152 : 8151, relay);
async function play(name, langA, langB, viewA, viewB) {
  const opt = (role, viewport) => ({ duo: true, role, viewport }), a = await player(`${name}-1923`, '03-tain', langA, opt('station', viewA)), b = await player(`${name}-1983`, '03-tain', langB, opt('surface', viewB)), both = s => Promise.all([a.run(s), b.run(s)]);
  const ok = (what, v) => expect(`${name} : ${what}`, v), at = async (n, what) => ok(what, await a.at(n) && await b.at(n)), look = (p, y, x = 0) => p.page.evaluate(([y, x]) => { const { C } = window.G; C.ty = C.y = y; C.tx = C.x = x; }, [y, x]);
  await a.page.goto(a.url); await a.page.click('[data-role=station]'); await a.page.waitForSelector('#lob-wait:visible'); const link = await a.page.inputValue('#lob-url');
  await b.page.goto(link); await b.page.click('#lob-join'); await Promise.all([a, b].map(p => p.ready())); await Promise.all([a, b].map(p => p.page.waitForSelector('#title', { state: 'hidden' }))); await both(1.5); await a.shot('0-voile'); await b.shot('0-voile');
  // 1. les flammes : chacun touche une bougie
  await a.spot(a.T.spots.candle); await a.spot(a.T.read.candle); await a.shot('1-carte'); await a.page.click('#shut'); await b.spot(b.T.spots.candle); await b.shot('1-bougies');
  await b.keys('1'); ok('la flamme passe d\'une salle à l\'autre', await a.until(() => window.G.game.state.flames === 15)); await a.keys('4'); await at(1, 'le voile brûle'); await both(5); await a.shot('1-autre'); await b.shot('1-autre');
  // la lampe de l'un bouge dans le miroir de l'autre
  await look(b, -1.2); await b.run(1); ok('le regard de l\'un se voit chez l\'autre', await a.until(() => window.G.ghost.want.y < -.8)); await a.run(1); await a.shot('1-lampe'); await look(b, 0);
  // 2. l'horloge
  await a.spot(a.T.spots.clock); await b.spot(b.T.spots.clock); await a.keys('11'); await b.keys('1111'); await a.until(() => window.G.game.state.clock[1] === 4); await a.keys('l'); ok('l\'heure lue à l\'envers est expliquée', await a.says(a.T.lines.strikeMirror[0])); await both(1.5); await a.shot('2-horloge'); await b.shot('2-horloge');
  await a.keys('1111111'); await b.keys('1111'); await b.until(() => window.G.game.state.clock.join() === '9,8'); await b.keys('l'); await at(2, 'les horloges sonnent'); await both(4);
  // 3. les cachettes
  await a.spot(a.T.spots.hide); await a.shot('3-gueridon'); await a.keys('1'); await a.run(1.5); await a.page.click('#back', { timeout: 1500 }).catch(() => {}); await a.run(2); await look(a, -1.75, -.15); await a.run(.5); await a.shot('3-cachettes');
  await a.page.locator('#spots button:visible', { hasText: a.T.tools.piano }).click(); ok('la lettre ne survit pas aux souris', await b.says(b.T.lost[1])); await look(b, -1.75, -.15); await b.run(1); await b.shot('3-perdue'); await b.page.locator('#spots button:visible', { hasText: b.T.tools.piano }).click(); ok('on peut fouiller en 1983', await b.says(b.T.look[1]));
  for (const [i, p] of [[0, 2], [1, 1], [2, 3]]) { await a.spot(a.T.spots.hide); await a.keys(String(i + 1)); await a.run(1); await a.page.evaluate(p => window.G.place(p), p); await a.run(.5); } await at(3, 'les trois objets tiennent soixante ans'); await both(2); await b.shot('4-objets');
  // un rechargement de chaque côté
  await b.page.reload(); await b.page.click('#lob-join'); await b.ready(); ok('1983 retrouve la partie', await b.until(() => window.G.game.state.stage === 3 && window.G.S.on)); await a.page.waitForSelector('#away', { state: 'hidden' }); await both(1);
  // 4. la date, puis les deux mains
  await a.spot(a.T.spots.date); await a.shot('4-calendrier'); await a.keys('111' + '2'.repeat(8) + '33'); if (!await b.page.isVisible('#back')) await b.spot(b.T.spots.date); await b.keys('44'); await b.keys('5'.repeat(5)); await b.spot(b.T.read.date); await b.shot('4-papiers'); await b.page.click('#shut');
  ok('la date est la même des deux côtés', await a.until(() => window.G.game.state.date.join('') === '29148') && await b.until(() => window.G.game.state.date.join('') === '29148')); await both(1); await a.shot('4-date');
  for (const p of [a, b]) { await p.back(); await look(p, 0); await p.run(1); } await a.page.locator('#spots button:visible', { hasText: a.T.tools.hand }).click(); ok('une main attend l\'autre', await b.says(b.T.lines.handTheirs[0])); await both(1); await b.shot('5-main'); ok('une seule main ne suffit pas', (await a.state()).stage === 3);
  await b.page.locator('#spots button:visible', { hasText: b.T.tools.hand }).click(); await at(4, 'le verre cède'); await both(4); await a.shot('5-aube'); await both(5); await b.shot('5-verre'); await both(4);
  ok('écran de fin pour les deux', await a.page.isVisible('#end') && await b.page.isVisible('#end') && !/undefined|[{}]/.test(await b.text('#score'))); await b.shot('6-fin'); await b.page.click('#again'); await at(0, 'on peut rejouer'); await Promise.all([a, b].map(p => p.context.close()));
}
const only = process.argv[2];
try { if (only !== 'en') await play('tain', 'fr', 'fr', PC, PC); if (only !== 'fr') await play('tain-mobile', 'en', 'fr', PHONE, PHONE); } catch (e) { errors.push(String(e)); }
await close();
