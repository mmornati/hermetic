// Ce que partagent les parties jouées automatiquement : serveur, navigateur, joueurs. Voir afterglow-play.js pour un exemple.
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { serve } from '../tools/serve.js';

const root = fileURLToPath(new URL('..', import.meta.url)), plain = v => v && typeof v === 'object' && !Array.isArray(v);
const merge = (a, b) => { for (const k in b) a[k] = plain(a[k]) && plain(b[k]) ? merge(a[k], b[k]) : b[k]; return a; };
export const errors = [];
export const expect = (what, ok) => { console.log(ok ? 'ok   ' : 'ÉCHEC', what); if (!ok) errors.push(what); };
export const PC = { width: 1100, height: 680 }, PHONE = { width: 390, height: 760 };

export async function open(port, relay) {
  const server = await serve(port), hub = relay?.(server); await mkdir(root + 'shots', { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const json = async p => { try { return JSON.parse(await readFile(root + p, 'utf8')); } catch { return {}; } };

  // Un joueur dans son propre navigateur. T : ses textes, avec ceux de son rôle.
  async function player(name, episode, lang, { viewport = PC, duo = false, role } = {}) {
    const context = await browser.newContext({ viewport, locale: lang }), page = await context.newPage(); page.setDefaultTimeout(+process.env.WAIT || 90000);
    page.on('pageerror', e => errors.push(`${name} : ${e}`)); page.on('console', m => m.type() === 'error' && errors.push(`${name} : ${m.text()}`));
    await page.route(u => u.protocol.startsWith('http') && u.port !== String(port), r => { errors.push(`${name} : appel extérieur vers ${r.request().url()}`); return r.abort(); });
    await page.addInitScript(() => { window.__test = true; });
    const T = [await json(`engine/lang/${lang}.json`), await json(`episodes/${episode}/lang/${lang}.json`), ...duo ? [await json(`episodes/${episode}/duo/lang/${lang}.json`)] : []].reduce(merge, {}); if (role) merge(T, T[role] || {});
    const run = s => page.evaluate(n => { for (let i = 0; i < n; i++) window.G.step(1 / 30); }, Math.round(s * 30));
    const state = () => page.evaluate(() => window.G.game.state);
    return {
      name, page, context, T, run, state, url: `http://localhost:${port}/episodes/${episode}/${duo ? 'duo.html' : ''}`,
      ready: () => page.waitForFunction(() => window.G),
      shot: async n => { await page.evaluate(() => window.G?.comp.render()); await page.screenshot({ path: `${root}shots/${name}-${n}.jpg`, type: 'jpeg', quality: 88 }); },
      keys: async k => { for (const c of k) { await page.keyboard.press(c); await run(.2); } },
      spot: async t => { await page.locator('#spots button:visible', { hasText: t }).first().click(); await run(2.5); },
      back: async () => { await page.click('#back'); await run(1.6); },
      at: async n => { try { await page.waitForFunction(n => window.G.game.state.stage === n, n, { timeout: 8000 }); return true; } catch { return false; } },
      until: async (f, a) => { try { await page.waitForFunction(f, a, { timeout: 8000 }); return true; } catch { return false; } },
      says: async s => { try { await page.waitForFunction(s => document.getElementById('say').textContent.includes(s), s.replace(/^\*/, ''), { timeout: 8000 }); return true; } catch { return false; } },
      text: sel => page.textContent(sel)
    };
  }
  async function close() {
    await browser.close(); hub?.close(); server.close();
    if (errors.length) { console.error('\n' + errors.join('\n')); process.exit(1); } console.log('\nPartie terminée sans erreur.');
  }
  return { player, close, browser };
}

// Pour les jeux à fouiller : toucher les objets d'un poste, se servir du sac, et vérifier que tout se voit et se trouve.
export function search({ page, run }, ok) {
  // le nième objet touchable d'un poste, dans l'ordre où l'épisode les construit
  const where = (st, n) => page.evaluate(async ([st, n]) => { const { hits } = await import('/engine/build.js'), { cam } = await import('/engine/render.js'), o = hits.filter(h => h.userData.st === st && h.userData.f)[n]; window.G.scene.updateMatrixWorld(true); const v = o.getWorldPosition(o.position.clone()).project(cam); return [(v.x + 1) / 2 * window.innerWidth, (1 - v.y) / 2 * window.innerHeight]; }, [st, n]);
  const item = i => page.locator(`#bag button[data-item=${i}]`);
  return {
    where, item,
    tap: async (st, n = 0) => { const [x, y] = await where(st, n); await page.mouse.click(x, y); await run(.4); },
    at: async st => { await page.evaluate(s => window.G.focus(s), st); await run(2.2); },
    use: async i => { await item(i).click(); await run(.5); await page.click('#look-use'); await run(.2); },
    // une chose à trouver se voit : ni enfermée dans une autre, ni hors de l'image, ni sous les boutons
    visible: async name => ok(`on voit « ${name} »`, await page.evaluate(async name => {
    const { cam } = await import('/engine/render.js'), { T, scene, toFind } = window.G, o = toFind[name], ray = new T.Raycaster(); scene.updateMatrixWorld(true);
    const shown = m => { for (let p = m; p; p = p.parent) if (!p.visible) return false; return m.material.visible !== false && m.material.depthWrite !== false && !(m.material.transparent && m.material.opacity < .5); }, of = m => { for (let p = m; p; p = p.parent) if (p === o) return true; return false; };
    let all = 0; for (let x = 0; x < window.innerWidth; x += 6) for (let y = 0; y < window.innerHeight; y += 6) { if (document.elementFromPoint(x, y)?.closest('button')) continue; ray.setFromCamera(new T.Vector2(x / window.innerWidth * 2 - 1, 1 - y / window.innerHeight * 2), cam); if (!ray.intersectObject(o, true).some(h => shown(h.object))) continue; const h = ray.intersectObjects(scene.children, true).find(h => shown(h.object)); if (h && of(h.object)) all++; }
    return all;
  }, name) >= 8),
    // chaque poste se trouve en touchant la pièce, depuis le centre
    reachable: async list => {
      const seen = await page.evaluate(async () => { const { pick, ptr, C } = await import('/engine/player.js'), s = new Set(), y0 = C.y, x0 = C.x; for (let y = 0; y < 6.28; y += .35) for (const x of [-.55, 0]) { C.y = C.ty = y; C.x = C.tx = x; window.G.step(.001); for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { ptr.set(i / 10, j / 10); s.add(pick()?.st); } } C.ty = C.y = y0; C.tx = C.x = x0; return [...s]; });
      for (const st of list) ok(`on peut aller à « ${st} » en touchant la pièce`, seen.includes(st));
    }
  };
}
