// Le coffre. Il garde la clé en mémoire et appelle le fournisseur. La page lui parle, mais aucun message ne rend la clé :
// les réponses ne contiennent qu'un texte, une liste de modèles, un nombre de jetons ou un code d'erreur.
import { endpoint, isLocal, listRequest, askRequest, readModels, readReply, failure } from './dialects.js';

const TIMEOUT = 20000; let safe = null;

async function call({ url, ...init }) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), TIMEOUT);
  try {
    const r = await fetch(url, { ...init, signal: stop.signal, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', cache: 'no-store', ...(isLocal(url) && { targetAddressSpace: 'loopback' }) });
    return { status: r.status, json: r.ok ? await r.json() : null }; // le corps d'une erreur peut citer la clé : il n'est jamais lu
  } catch { throw stop.signal.aborted ? 'slow' : 'network'; } finally { clearTimeout(timer); }
}
const good = r => { if (!r.json) throw failure(r.status); return r.json; };

const ops = {
  // La clé et son serveur arrivent ensemble : on ne peut pas garder l'une en changeant l'autre.
  async open({ url, dialect, limit, check, key }) {
    safe = null; const at = endpoint(url); if (!at || !['anthropic', 'openai'].includes(dialect)) throw 'url';
    const next = { url: at, dialect, limit, key: String(key || '').trim(), variant: 0 };
    if (check) good(await call(listRequest(next, check)));
    const models = readModels(good(await call(listRequest(next)))); safe = next; return { models };
  },
  use({ model }) { if (safe) safe.model = String(model); return {}; },
  async ask({ system, messages }) {
    const s = safe; if (!s) throw 'key';
    let r = await call(askRequest(s, { system, messages }, s.variant)); if (r.status === 400) { r = await call(askRequest(s, { system, messages }, 1 - s.variant)); if (r.json) s.variant = 1 - s.variant; }
    const { text, tokens } = readReply(s.dialect, good(r)); return { text: s.key ? text.replaceAll(s.key, '…') : text, tokens };
  },
  forget() { safe = null; return {}; }
};
self.onmessage = async ({ data: { id, op, args } }) => {
  try { if (!Object.hasOwn(ops, op)) throw 'failed'; self.postMessage({ id, ok: true, ...await ops[op](args || {}) }); } catch (e) { self.postMessage({ id, ok: false, code: typeof e === 'string' ? e : 'failed' }); }
};
