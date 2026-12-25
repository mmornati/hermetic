// Joue Vacancy du début à la fin dans un vrai navigateur, en touchant la 3D comme le ferait un joueur, et garde des captures dans shots/.
import { open, expect, errors, PC, PHONE } from './driver.js';

const { player, close } = await open(process.argv[2] === 'fr' ? 8172 : 8171);
async function play(name, lang, viewport) {
  const p = await player(name, '06-vacancy', lang, { viewport }), { page, T, run, shot } = p, ok = (what, v) => expect(`${name} : ${what}`, v), state = p.state;
  // les objets touchables d'un poste, dans l'ordre de things.js
  const where = (st, n) => page.evaluate(async ([st, n]) => { const { hits } = await import('/engine/build.js'), { cam } = await import('/engine/render.js'), o = hits.filter(h => h.userData.st === st && h.userData.f)[n]; window.G.scene.updateMatrixWorld(true); const v = o.getWorldPosition(o.position.clone()).project(cam); return [(v.x + 1) / 2 * window.innerWidth, (1 - v.y) / 2 * window.innerHeight]; }, [st, n]);
  const tap = async (st, n = 0) => { const [x, y] = await where(st, n); await page.mouse.click(x, y); await run(.4); }, at = async st => { await page.evaluate(s => window.G.focus(s), st); await run(2.2); };
  // Une chose à trouver se voit : ni enfermée dans une autre, ni hors de l'image, ni sous les boutons
  const visible = async name => ok(`on voit « ${name} »`, await page.evaluate(async name => {
    const { cam } = await import('/engine/render.js'), { T, scene, toFind } = window.G, o = toFind[name], ray = new T.Raycaster(); scene.updateMatrixWorld(true);
    const shown = m => { for (let p = m; p; p = p.parent) if (!p.visible) return false; return m.material.visible !== false && !(m.material.transparent && m.material.opacity < .5); }, of = m => { for (let p = m; p; p = p.parent) if (p === o) return true; return false; };
    let all = 0; for (let x = 0; x < window.innerWidth; x += 6) for (let y = 0; y < window.innerHeight; y += 6) { if (document.elementFromPoint(x, y)?.closest('button')) continue; ray.setFromCamera(new T.Vector2(x / window.innerWidth * 2 - 1, 1 - y / window.innerHeight * 2), cam); if (!ray.intersectObject(o, true).some(h => shown(h.object))) continue; const h = ray.intersectObjects(scene.children, true).find(h => shown(h.object)); if (h && of(h.object)) all++; }
    return all;
  }, name) >= 8);
  const item = i => page.locator(`#bag button[data-item=${i}]`), use = async i => { await item(i).click(); await run(.5); await page.click('#look-use'); await run(.2); }, says = s => p.says(s);
  await page.goto(p.url); await p.ready(); await run(1); await shot('0-titre'); await page.click('#play'); await run(4); await shot('1-chambre');
  ok('aucun objectif ni repère', !await page.isVisible('#goal') && !await page.locator('#spots button:visible').count());
  // chaque poste se trouve en touchant la pièce, depuis le centre
  const seen = await page.evaluate(async () => { const { pick, ptr, C } = await import('/engine/player.js'), s = new Set(); for (let y = 0; y < 6.28; y += .35) for (const x of [-.55, 0]) { C.y = C.ty = y; C.x = C.tx = x; window.G.step(.001); for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { ptr.set(i / 10, j / 10); s.add(pick()?.st); } } C.ty = C.y = C.tx = C.x = 0; return [...s]; });
  for (const st of ['bed', 'box', 'wall', 'phone', 'drawer', 'closet', 'tv', 'case', 'sink', 'bin', 'door', 'exit', 'window']) ok(`on peut aller à « ${st} » en touchant la pièce`, seen.includes(st));
  // la penderie, le manteau, la photo
  await at('closet'); await tap('closet', 0); await run(1); ok('la penderie s\'ouvre', (await state()).closet === 1); await tap('closet', 2); ok('la pièce et la photo', (await state()).bag.join() === 'coin,photo'); await shot('2-manteau');
  await item('photo').click(); await run(1); await page.mouse.move(viewport.width / 2 - 100, 330); await page.mouse.down(); await page.mouse.move(viewport.width / 2 + 180, 330, { steps: 6 }); await page.mouse.up(); await run(1.2); await shot('2-photo'); await page.click('#look-stow');
  // la corbeille, le lavabo, le miroir
  await at('bin'); await visible('paper'); await tap('bin', 0); ok('le journal se lit', await page.isVisible('#read') && (await state()).docs.includes('paper')); await shot('3-journal'); await page.click('#shut'); await run(.3); await visible('handle'); await tap('bin', 1); ok('le croisillon', (await state()).bag.includes('handle'));
  await at('sink'); await shot('3-miroir'); await tap('sink', 1); ok('pas d\'eau chaude sans croisillon', await says(T.lines.noHandle[0])); await use('handle'); await shot('3-en-main'); await tap('sink', 1); ok('l\'eau coule', (await state()).water === 1); await run(4); await shot('3-buee');
  // la valise
  await at('case'); await visible('tag'); await tap('case', 4); ok('l\'étiquette se lit', (await state()).docs.includes('tag')); await page.click('#shut'); await run(.3); for (const [i, v] of [6, 5, 9].entries()) for (let k = 0; k < v; k++) await tap('case', 1 + i); ok('la valise s\'ouvre', (await state()).caseOpen === 1); await run(2); await shot('4-valise'); await visible('notebook'); await tap('case', 0); ok('le carnet se lit', (await state()).docs.includes('notebook')); await shot('4-carnet'); await page.click('#shut');
  // la télévision et le ventilateur
  await at('tv'); await visible('channels'); await tap('tv', 5); await page.click('#shut'); await run(.3); await tap('tv', 3); await shot('5-mire'); for (let i = 0; i < 6; i++) await tap('tv', 1); ok('le canal de la réception', (await state()).ch === 11); await run(1); await shot('5-tele');
  await page.click('#back'); await page.evaluate(() => { window.G.C.ty = 2.13; window.G.C.tx = -.1; }); await run(2.5); await tap('decor', 1); ok('le ventilateur s\'arrête', (await state()).fan === 0); await run(6); await at('tv'); await run(1); await shot('5-pales');
  // le coffre
  await at('safe'); for (const d of [1, 1, 1, 1]) await tap('safe', d - 1); ok('un mauvais code est refusé', await says(T.lines.safeNo[0])); for (const d of [4, 1, 7, 3]) await tap('safe', d - 1); ok('le coffre s\'ouvre', (await state()).safeOpen === 1); await run(2); await shot('6-coffre'); await visible('cord'); await tap('safe', 11); ok('le fil', (await state()).bag.includes('cord'));
  // le lit, le tableau, le tiroir
  await at('box'); await shot('7-monnayeur'); await use('coin'); await tap('box', 0); ok('le lit vibre', (await state()).shook === 1); await at('wall'); await run(4); await at('frame'); await shot('7-tableau'); await visible('key'); await tap('frame', 0); ok('la petite clé', (await state()).bag.includes('key'));
  await at('drawer'); await tap('drawer', 0); ok('fermé à clé', await says(T.lines.look.drawer[0])); await use('key'); await tap('drawer', 0); ok('le tiroir s\'ouvre', (await state()).drawer === 1); await run(1.5); await visible('folder'); await tap('drawer', 1); ok('le guide se lit', (await state()).docs.includes('folder')); await shot('7-guide'); await page.click('#shut');
  // une partie reprise après un rechargement
  await page.reload(); await p.ready(); ok('la partie se reprend', (await p.text('#play')) === T.ui.resume); await page.click('#play'); await run(2); ok('avec le même sac', (await state()).bag.join() === 'coin,photo,cord' && await item('cord').isVisible());
  // l'encre rouge au néon
  await at('box'); await tap('decor', 0); ok('la lampe s\'éteint', (await state()).lamp === 0); await at('window'); await shot('8-rideau'); await tap('window', 0); ok('les rideaux s\'ouvrent', (await state()).curtain === 1); await run(2); await shot('8-neon'); await page.click('#back'); await page.evaluate(() => { window.G.C.ty = .5; window.G.C.tx = -.15; }); await run(2.4); await shot('8-rose'); await run(4); await shot('8-bleu'); await at('wall'); let n = 0; while (!(await state()).seen && n++ < 30) await run(.5); await run(.8); ok('les traits apparaissent au bleu', (await state()).seen === 1); await shot('8-traits');
  // la porte, le téléphone, la sortie
  await at('door'); await visible('plan'); await tap('door', 1); ok('le plan se lit', (await state()).docs.includes('plan')); await shot('9-plan'); await page.click('#shut'); await at('exit'); await shot('9-crochet'); await visible('fob'); await tap('exit', 1); ok('la clé de la chambre', (await state()).bag.includes('fob')); await use('fob'); await tap('exit', 0); ok('la boîte est encore fermée', await says(T.lines.slotShut[0])); await page.keyboard.press('Escape');
  await at('phone'); await tap('phone', 6); ok('pas de tonalité sans fil', await says(T.lines.dead[0])); await use('cord'); await tap('phone', 10); ok('le téléphone marche', (await state()).cord === 1); await tap('phone', 9); ok('la réception répond', await says(T.lines.reception[0].slice(0, 20))); for (const d of [7, 9, 1, 4]) await tap('phone', d - 1); ok('un mauvais départ est refusé', await says(T.lines.dialNo[0])); await shot('9-telephone'); for (const d of [7, 6, 1, 4]) await tap('phone', d - 1); ok('le départ est enregistré', (await state()).out === 1);
  await page.click('#all'); ok('six documents dans le carnet', await page.locator('#docs .doc').count() === 6); await shot('9-documents'); await page.click('#down'); await page.click('#hint'); ok('l\'indice suit la partie', await says(T.hints.door[0]));
  await at('exit'); await use('fob'); await tap('exit', 0); ok('la porte s\'ouvre', (await state()).stage === 1); await run(6); await shot('10-porte'); await run(10); ok('écran de fin', await page.isVisible('#end') && !/undefined|[{}]/.test(await p.text('#score'))); await shot('10-fin'); await page.click('#again'); await run(1); ok('on peut rejouer', (await state()).stage === 0 && (await state()).bag.length === 0); await p.context.close();
}
const only = process.argv[2];
try { await Promise.all([only !== 'fr' && play('vacancy-pc', 'en', PC), only !== 'en' && play('vacancy-mobile', 'fr', PHONE)]); } catch (e) { errors.push(String(e)); }
await close();
