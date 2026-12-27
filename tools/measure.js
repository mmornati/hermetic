// Au déploiement seulement : branche la mesure des visites dans le site publié. RUM_HOST=… RUM_TOKEN=… node tools/measure.js dist
// L'adresse et le jeton viennent des réglages du dépôt, jamais des sources. S'il en manque un, le site sort sans mesure.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// La politique de sécurité d'une page n'autorise que son propre site : elle doit aussi permettre d'envoyer la mesure.
export function allow(html, host) {
  const out = html.replace("connect-src 'self'", `connect-src 'self' https://${host}`);
  if (out === html) throw new Error('connect-src introuvable'); return out;
}
export function connect(dir, { host = '', token = '', version = '' }) {
  if (!host || !token) return false;
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) throw new Error('RUM_HOST : un nom de serveur seul, sans https:// ni chemin');
  if (!/^[\w-]+$/.test(token) || !/^\w*$/.test(version)) throw new Error('RUM_TOKEN ou version : caractères inattendus');
  for (const f of ['index.html', ...readdirSync(join(dir, 'episodes'), { recursive: true }).filter(f => f.endsWith('.html')).map(f => join('episodes', f))]) writeFileSync(join(dir, f), allow(readFileSync(join(dir, f), 'utf8'), host));
  writeFileSync(join(dir, 'engine/measure.config.js'), `export const TOKEN = '${token}', SITE = '${host}', VERSION = '${version}';\n`); return true;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { RUM_HOST: host, RUM_TOKEN: token, GITHUB_SHA: version } = process.env;
  console.log(connect(process.argv[2], { host, token, version }) ? 'Visit measure is on.' : '::warning::RUM_HOST or RUM_TOKEN is not set: the site goes out without the visit measure.');
}
