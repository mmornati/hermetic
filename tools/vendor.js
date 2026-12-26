// Recopie dans engine/vendor/ les fichiers de three.js et du SDK de mesure dont le jeu se sert, depuis node_modules : npm run vendor
import { cpSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), FROM = join(ROOT, 'node_modules/three'), TO = join(ROOT, 'engine/vendor/three'), JSM = 'examples/jsm/';
const code = ['engine', 'episodes'].flatMap(d => readdirSync(join(ROOT, d), { recursive: true }).filter(f => f.endsWith('.js') && !/^vendor[\\/]/.test(f)).map(f => readFileSync(join(ROOT, d, f), 'utf8')));

// Les modules importés par le jeu, puis ceux qu'ils importent eux-mêmes.
export function needed() {
  const found = new Set(code.flatMap(s => [...s.matchAll(/from 'three\/addons\/([^']+)'/g)].map(m => JSM + m[1])));
  for (const f of found) for (const [, p] of readFileSync(join(FROM, f), 'utf8').matchAll(/from\s+['"](\.[^'"]+)['"]/g)) found.add(posix.join(dirname(f), p));
  return ['LICENSE', 'build/three.module.min.js', ...found].sort();
}
// Le SDK d'OpenObserve : un seul fichier, déjà assemblé.
export const SDK = [['LICENSE', 'LICENSE'], ['bundle/openobserve-rum-slim.js', 'openobserve-rum-slim.js']].map(([a, b]) => [join(ROOT, 'node_modules/@openobserve/browser-rum-slim', a), join(ROOT, 'engine/vendor/openobserve', b)]);
export { FROM, TO };
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { rmSync(TO, { recursive: true, force: true }); for (const f of needed()) cpSync(join(FROM, f), join(TO, f)); for (const [a, b] of SDK) cpSync(a, b); console.log(needed().join('\n')); }
