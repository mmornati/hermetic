// Petit serveur pour jouer en local, seul ou à deux : npm start, puis http://localhost:8080
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
export const serve = port => new Promise(done => {
  const s = createServer(async (req, res) => {
    try {
      let p = normalize(join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname))); if (!p.startsWith(ROOT)) throw new Error('hors du dossier');
      if (p.endsWith(sep)) p += 'index.html'; else if (!extname(p)) { res.writeHead(302, { location: new URL(req.url, 'http://x').pathname + '/' }); return res.end(); }
      const body = await readFile(p); res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(body);
    } catch { res.writeHead(404); res.end('404'); }
  }).listen(port, '127.0.0.1', () => done(s));
});
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const port = +process.env.PORT || 8080; const s = await serve(port);
  try { (await import('../server/node.js')).relay(s); console.log(`http://localhost:${port}`); } catch { console.log(`http://localhost:${port} (pour jouer à deux, lancer npm ci d'abord)`); } }
