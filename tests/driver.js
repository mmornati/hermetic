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
    const context = await browser.newContext({ viewport, locale: lang }), page = await context.newPage(); page.setDefaultTimeout(90000);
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
