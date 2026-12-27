// Au déploiement seulement : donne au site publié ses adresses, qui viennent des réglages du dépôt et jamais des sources.
// RELAY_HOST=… RUM_HOST=… RUM_TOKEN=… node tools/site.js dist
// Le relais est obligatoire, car un jeu à deux ne marche pas sans lui. La mesure des visites est facultative.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// La politique de sécurité d'une page n'autorise que son propre site. Toutes doivent pouvoir envoyer la mesure, et les pages à deux joindre le relais.
export function allow(html, { relay, measure }) {
  const more = [measure && `https://${measure}`, html.includes('data-mode="duo"') && `wss://${relay}`].filter(Boolean);
  if (!html.includes("connect-src 'self';")) throw new Error('connect-src introuvable'); return html.replace("connect-src 'self'", ["connect-src 'self'", ...more].join(' '));
}
// Rend vrai si la mesure est branchée.
export function connect(dir, { relay = '', host = '', token = '', version = '' }) {
  const measure = host && token ? host : '', key = measure && token, name = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;
  if (!relay) throw new Error('RELAY_HOST manque : les jeux à deux ne marcheraient pas');
  for (const [k, v] of [['RELAY_HOST', relay], ['RUM_HOST', measure]]) if (v && !name.test(v)) throw new Error(`${k} : un nom de serveur seul, sans https:// ni wss:// ni chemin`);
  if (!/^[\w-]*$/.test(key) || !/^\w*$/.test(version)) throw new Error('RUM_TOKEN ou version : caractères inattendus');
  for (const f of ['index.html', ...readdirSync(join(dir, 'episodes'), { recursive: true }).filter(f => f.endsWith('.html')).map(f => join('episodes', f))]) writeFileSync(join(dir, f), allow(readFileSync(join(dir, f), 'utf8'), { relay, measure }));
  writeFileSync(join(dir, 'engine/site.config.js'), `export const RELAY = '${relay}', TOKEN = '${key}', SITE = '${measure}', VERSION = '${version}';\n`); return !!measure;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { RELAY_HOST: relay, RUM_HOST: host, RUM_TOKEN: token, GITHUB_SHA: version } = process.env;
  try { console.log(connect(process.argv[2], { relay, host, token, version }) ? 'Relay and visit measure are on.' : '::warning::RUM_HOST or RUM_TOKEN is not set: the site goes out without the visit measure.'); } catch (e) { console.log(`::error::${e.message}`); process.exit(1); }
}
