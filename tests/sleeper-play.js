// Joue Sleeper du début à la fin, seul puis à deux avec le vrai relais, et garde des captures dans shots/.
// L'attente entre deux gares est sautée en déplaçant le train ; tout le reste passe par l'écran ou le clavier.
import { open, expect, errors, PC, PHONE } from './driver.js';
import { relay } from '../server/node.js';
import { SETS, lamp, boardAt, SIGNALS, STOPS, BRIDGES, rules } from '../episodes/05-sleeper/rules.js';

const only = process.argv[2], { player, close } = await open({ solo: 8171, mobile: 8172, duo: 8173, 'duo-mobile': 8174 }[only] || 8170, relay);
const go = (p, at) => p.page.evaluate(at => { window.G.W.pos = at; window.G.W.want = null; }, at), look = (p, y, x = 0) => p.page.evaluate(([y, x]) => { const { C } = window.G; C.ty = C.y = y; C.tx = C.x = x; }, [y, x]), diff = (a, b) => [...Array(8).keys()].filter(i => lamp(a, i) !== lamp(b, i)).map(i => i + 1).join('');

async function solo(name, lang, viewport) {
  const p = await player(name, '05-sleeper', lang, { viewport }), { page, T, run, shot, spot, keys } = p, set = SETS.solo, { line, stop } = rules('solo'), ok = (what, v) => expect(`${name} : ${what}`, v), stage = async (n, what) => ok(what, (await p.state()).stage === n);
  await page.goto(p.url); await p.ready(); await run(1); await shot('0-titre'); await page.click('#play'); await run(.5); await shot('1-tunnel'); const from = await page.evaluate(() => window.G.W.pos); await run(8); await shot('1-dehors'); ok('le train avance et sort du tunnel', await page.evaluate(() => window.G.W.pos) > from + 50 && await page.evaluate(() => window.G.U.dark.value) < .1);
  // 1. les signaux
  await spot(T.spots.signals); await spot(T.read.signals); await shot('2-fiche'); await page.click('#shut'); await p.back(); for (const [i, s] of SIGNALS.entries()) { await go(p, s - 8); await look(p, -1.2, .05); await run(.3); await shot('2-signal' + (i + 1)); }
  await spot(T.spots.signals); for (const [i, c] of set.signals.entries()) await keys(String(i + 1).repeat(c + 1)); await stage(1, 'la voiture se rallume'); await shot('2-boitier'); await run(4);
  // 2. les ponts et la ligne
  await look(p, -1.4); await go(p, BRIDGES[0] - 2); await run(.3); await shot('3-pont'); await spot(T.spots.line); await keys('l'); ok('une mauvaise ligne est refusée', await p.says(T.lines.wrongLine[0])); await keys('1'.repeat(line)); await run(.5); await shot('3-ligne'); await keys('l'); await stage(2, 'le train change de voie'); await run(4);
  await page.reload(); await p.ready(); ok('la partie se reprend', (await p.text('#play')) === T.ui.resume); await page.click('#play'); await run(1); await stage(2, 'à la bonne étape');
  // 3. le reflet
  await go(p, 40); await spot(T.spots.lamps); await shot('4-reflet'); ok('dans le tunnel, la vitre devient un miroir', await page.evaluate(() => window.G.U.dark.value) > .9); await keys(diff(set.start, set.lamps)); await stage(3, 'les lampes suivent le reflet'); await run(5); await shot('4-dormeur');
  for (const st of ['signals', 'line', 'lamps', 'brake']) { await p.page.evaluate(st => window.G.focus(st), st); await run(3); ok(`la fiche du poste « ${st} » est à portée`, await page.locator('#spots button:visible', { hasText: T.read[st] }).count() === 1); } await p.back();
  // 4. le frein
  await page.locator('#spots button:visible', { hasText: T.tools.watch }).click().catch(() => {}); ok('la montre se lit', await p.says(T.room.watch)); await run(6); await go(p, STOPS[stop] - 10.5); await look(p, -1.5, .05); await run(.2); await shot('5-horloge'); await spot(T.spots.brake); await go(p, 500); await keys('l'); ok('hors d\'une gare, le train repart', await p.says(T.lines.early[0]));
  await go(p, boardAt(0) + 10); await keys('l'); ok('à la mauvaise gare aussi', await p.says(T.lines.wrongStop[0])); await go(p, boardAt(stop) - 6); await run(.3); await shot('5-panneau'); await go(p, boardAt(stop) + 20); await keys('l'); await stage(4, 'le train s\'arrête'); await run(6); await shot('6-arret'); await run(9); await shot('6-aube');
  ok('au milieu du quai, à l\'arrêt', await page.evaluate(s => Math.abs(window.G.W.pos - s) < 1 && window.G.W.v < .2, STOPS[stop])); await run(8); ok('écran de fin', await page.isVisible('#end') && !/undefined|[{}]/.test(await p.text('#score'))); await shot('6-fin'); await page.click('#again'); await run(1); await stage(0, 'on peut rejouer'); await p.context.close();
}
async function duo(name, langA, langB, view) {
  const a = await player(`${name}-voiture`, '05-sleeper', langA, { duo: true, role: 'station', viewport: view }), b = await player(`${name}-locomotive`, '05-sleeper', langB, { duo: true, role: 'surface', viewport: view }), set = SETS.duo, { line, stop } = rules('duo');
  const ok = (what, v) => expect(`${name} : ${what}`, v), at = async (n, what) => ok(what, await a.at(n) && await b.at(n)), both = s => Promise.all([a.run(s), b.run(s)]), move = async p => { await go(a, p); await go(b, p); await both(.2); };
  await a.page.goto(a.url); await a.page.click('[data-role=station]'); await a.page.waitForSelector('#lob-wait:visible'); const link = await a.page.inputValue('#lob-url'); await b.page.goto(link); await b.page.click('#lob-join'); await Promise.all([a, b].map(p => p.ready())); await Promise.all([a, b].map(p => p.page.waitForSelector('#title', { state: 'hidden' })));
  await both(7); await a.shot('0-depart'); await b.shot('0-depart'); await go(a, 600); await a.run(1.5); ok('les deux trains sont au même endroit', await b.until(() => { window.G.step(1 / 30); return Math.abs(window.G.W.pos - 600) < 60; }));
  // 1. la locomotive voit les couleurs, la voiture les règle
  await b.spot(b.T.spots.signals); for (const [i, s] of SIGNALS.entries()) { await move(s - 26); await b.shot('1-signal' + (i + 1)); } await a.spot(a.T.spots.signals); for (const [i, c] of set.signals.entries()) await a.keys(String(i + 1).repeat(c + 1)); await at(1, 'la voiture se rallume'); await both(4);
  // 2. le numéro d'un côté, les leviers de l'autre
  if (await b.page.isVisible('#back')) await b.back(); await a.spot(a.T.spots.line); await a.shot('2-tableau'); await b.spot(b.T.spots.line); await b.spot(b.T.read.line); await b.shot('2-reglage'); await b.page.click('#shut'); await b.keys('l'); ok('un mauvais réglage est refusé, et l\'autre l\'entend', await a.says(a.T.lines.wrongLineOther[0]));
  for (const [i, n] of set.levers[line].entries()) await b.keys(String(i + 1).repeat(n)); await b.shot('2-leviers'); await b.keys('l'); await at(2, 'le train change de voie'); await both(4);
  // 3. le reflet d'un côté, les interrupteurs de l'autre
  if (await a.page.isVisible('#back')) await a.back(); await move(40); await a.spot(a.T.spots.lamps); await a.shot('3-reflet'); await b.spot(b.T.spots.lamps); await b.keys(diff(set.start, set.lamps).slice(0, 2)); ok('les lampes changent dans la voiture', await a.until(s => window.G.game.state.lamps !== s, set.start)); await b.shot('3-interrupteurs'); await b.keys(diff(set.start, set.lamps).slice(2)); await at(3, 'les lampes suivent le reflet'); await both(3); await a.shot('3-dormeur');
  // un rechargement
  await b.page.reload(); await b.page.click('#lob-join'); await b.ready(); ok('la locomotive retrouve la partie', await b.until(() => window.G.game.state.stage === 3 && window.G.S.on)); await a.page.waitForSelector('#away', { state: 'hidden' }); await both(6);
  for (const p of [a, b]) { for (const st of ['signals', 'line', 'lamps', 'brake']) { await p.page.evaluate(st => window.G.focus(st), st); await p.run(3); ok(`${p.name.split('-').at(-1)}, la fiche du poste « ${st} » est à portée`, await p.page.locator('#spots button:visible', { hasText: p.T.read[st] }).count() === 1); } await p.back(); }
  // 4. deux freins
  await move(STOPS[stop] - 10.5); await look(a, -1.5, .05); await a.shot('4-horloge'); await b.shot('4-quai'); await a.spot(a.T.spots.brake); await b.spot(b.T.spots.brake); await move(boardAt(stop) - 30); await b.shot('4-panneau'); await move(boardAt(stop) + 10);
  await a.keys('l'); ok('une main ne suffit pas', await b.says(b.T.lines.brakeTheirs[0]) && (await a.state()).stage === 3); await b.keys('l'); await at(4, 'deux mains arrêtent le train'); await both(6); await a.shot('5-arret'); await b.shot('5-arret'); await both(8); await a.shot('5-aube'); await b.shot('5-aube'); await both(8);
  ok('écran de fin pour les deux', await a.page.isVisible('#end') && await b.page.isVisible('#end') && !/undefined|[{}]/.test(await b.text('#score'))); await b.page.click('#again'); await at(0, 'on peut rejouer'); await Promise.all([a, b].map(p => p.context.close()));
}
const games = { solo: () => solo('sleeper-pc', 'en', PC), mobile: () => solo('sleeper-mobile', 'fr', PHONE), duo: () => duo('sleeper-duo', 'fr', 'fr', PC), 'duo-mobile': () => duo('sleeper-duo-mobile', 'en', 'fr', PHONE) };
try { for (const k in games) if (!only || only === k) await games[k](); } catch (e) { errors.push(String(e)); }
await close();
