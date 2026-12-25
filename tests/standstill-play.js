// Joue Standstill du début à la fin dans un vrai navigateur, avec le curseur du temps, et garde des captures dans shots/.
import { open, expect, errors, PC, PHONE } from './driver.js';

const { player, close } = await open(process.argv[2] === 'fr' ? 8162 : 8161);
async function play(name, lang, viewport) {
  const p = await player(name, '04-standstill', lang, { viewport }), { page, T, run, shot, spot, keys } = p, ok = (what, v) => expect(`${name} : ${what}`, v);
  const to = async n => { await page.locator('#t-at').fill(String(n)); await run(4); }, stage = async (n, what) => ok(what, (await p.state()).stage === n);
  // au téléphone, tout se touche du doigt sur la 3D ; sur ordinateur, tout passe par le clavier
  const tap = async (st, n, key) => { if (viewport !== PHONE) return keys(key); await run(1.5); const [x, y] = await page.evaluate(async ([st, n]) => { const { hits } = await import('/engine/build.js'), { cam } = await import('/engine/render.js'), o = hits.filter(h => h.userData.st === st && h.userData.f)[n], v = o.getWorldPosition(o.position.clone()).project(cam); return [(v.x + 1) / 2 * window.innerWidth, (1 - v.y) / 2 * window.innerHeight]; }, [st, n]); await page.mouse.click(x, y); await run(.2); };
  const facing = async (what, st) => ok(what, await page.evaluate(async st => { const { ST } = await import('/episodes/04-standstill/stations.js'), { cam } = await import('/engine/render.js'), v = ST[st].at.clone().project(cam); return !window.G.S.focus && v.z < 1 && Math.abs(v.x) < .9; }, st));
  await page.goto(p.url); await p.ready(); await run(1); await shot('0-titre'); await page.click('#play'); await run(2); await shot('1-tour');
  // le temps, à la souris, au clavier et au curseur
  await page.click('#t-back'); ok('le bouton recule d\'un battement', (await p.state()).t === 23); await keys('nn'); ok('le clavier avance', (await p.state()).t === 25);
  const at = () => page.evaluate(() => { let k; window.G.scene.traverse(o => { if (o.isLineSegments) k = o.material.uniforms.T.value; }); return k; }); await to(12); ok('la pluie suit le temps', Math.abs(await at() - 12) < .01); await to(24);
  // 1. la clé
  await spot(T.spots.key); await spot(T.read.key); await shot('2-note'); await page.click('#shut'); await keys('l'); ok('trop tard, elle est passée', await p.says(T.lines.gone[0])); await to(5); await shot('2-poutre'); await to(9); await shot('2-cle'); await tap('key', 0, 'l'); await stage(1, 'la clé est attrapée au vol'); await run(3); await facing('on se retrouve face au coffre', 'sky');
  // 2. les trois éclairs
  for (const t of [6, 15, 24]) { await to(t); await shot('3-eclair' + t); } await spot(T.spots.sky); await shot('3-coffre'); for (const [i, v] of [3, 0, 2].entries()) for (let k = 0; k < 4 && (await p.state()).stage < 2 && (await p.state()).lock[i] !== v; k++) await tap('sky', i, String(i + 1)); await stage(2, 'le coffre s\'ouvre'); await run(4); await facing('on se retrouve face aux roues', 'gears'); await shot('3-suite');
  // 3. les roues
  await spot(T.spots.gears); if (viewport === PHONE) for (const i of [0, 1, 2]) { await tap('gears', i); ok('la roue ' + (i + 1) + ' se cale au doigt', await p.says(T.lines.hold[0]) && (await p.state()).held[0] === i); } await tap('gears', 3, 'l'); ok('un mauvais battement grince', await p.says(T.lines.slip[0])); await to(15); if ((await p.state()).held) await tap('gears', 2, '3'); await tap('gears', 1, '2'); ok('la grande roue est calée', String((await p.state()).held) === '1,15'); await to(16); await shot('4-roues'); await page.click('#all'); await shot('4-documents'); await page.click('#down'); await run(.2); await tap('gears', 3, 'l'); await run(.5); await stage(3, 'les roues s\'embrayent'); await run(4); await facing('on se retrouve face aux raccords', 'wires');
  await page.reload(); await p.ready(); ok('la partie se reprend', (await p.text('#play')) === T.ui.resume); await page.click('#play'); await run(1); await stage(3, 'à la bonne étape'); ok('et au même battement', (await p.state()).t === 16);
  // 4. les raccords, puis minuit
  await spot(T.spots.wires); await spot(T.read.wires); await shot('5-lettre'); await page.click('#shut'); await keys('1'); ok('un volet fermé refuse', await p.says(T.lines.shutter[0])); await to(20); await shot('5-raccords'); await keys('2'); ok('il faut partir de la terre', await p.says(T.lines.spark[0])); await to(30); ok('minuit est retenu tant que le câble est coupé', await p.says(T.lines.refuse[0]) && (await p.state()).t === 29);
  for (const [k, t] of [[1, 17], [2, 23], [3, 26]]) { await to(t); await shot('5-raccord' + k); await tap('wires', k - 1, String(k)); } ok('le câble est entier', (await p.state()).wires.every(w => w !== null)); await run(1); await shot('5-entier');
  await page.locator('#t-at').fill('30'); await run(1.4); await shot('6-foudre'); await stage(4, 'minuit passe'); await run(4); await shot('6-cloche'); await run(6.5); await shot('6-porte'); await run(6);
  ok('écran de fin', await page.isVisible('#end') && !/undefined|[{}]/.test(await p.text('#score'))); await page.click('#again'); await run(1); await stage(0, 'on peut rejouer'); await p.context.close();
}
const only = process.argv[2];
try { await Promise.all([only !== 'fr' && play('standstill-pc', 'en', PC), only !== 'en' && play('standstill-mobile', 'fr', PHONE)]); } catch (e) { errors.push(String(e)); }
await close();
