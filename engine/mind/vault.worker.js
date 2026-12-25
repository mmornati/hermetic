// Le coffre. Il garde la clé en mémoire, la chiffre si le joueur veut la garder, et appelle le fournisseur. La page lui parle, mais aucun message ne rend la clé :
// les réponses ne contiennent qu'un texte, une liste de modèles, un nombre de jetons ou un code d'erreur.
import { endpoint, isLocal, listRequest, askRequest, readModels, readReply, failure } from './dialects.js';
import { seal, unseal } from './seal.js';
import { load, save, erase } from './store.js';

const TIMEOUT = 20000; let safe = null;
// Ce que la page peut savoir d'une clé gardée : jamais le contenu chiffré.
const card = k => k ? { kept: { how: k.how, name: k.name, tail: k.tail, model: k.model, passkey: k.passkey } } : {};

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
  async use({ model }) { if (safe) { safe.model = String(model); if (safe.kept) await save({ ...await load(), model: safe.model }); } return {}; },
  async peek() { return card(await load().catch(() => null)); },
  async keep({ how, secret, name, tail, passkey }) {
    if (!safe) throw 'key'; const { url, dialect, limit, key, variant, model } = safe;
    try { const k = { ...await seal(how, secret, { url, dialect, limit, key, variant }), name, tail, model, passkey }; await save(k); safe.kept = true; return card(k); } catch { throw 'store'; }
  },
  async unlock({ secret }) {
    const k = await load().catch(() => null); if (!k) throw 'store'; let v; try { v = await unseal(k, secret); } catch { throw 'locked'; }
    const next = { ...v, model: k.model, kept: true }, models = readModels(good(await call(listRequest(next)))); safe = next; return { models, ...card(k) };
  },
  async ask({ system, messages }) {
    const s = safe; if (!s) throw 'key';
    let r = await call(askRequest(s, { system, messages }, s.variant)); if (r.status === 400) { r = await call(askRequest(s, { system, messages }, 1 - s.variant)); if (r.json) s.variant = 1 - s.variant; }
    const { text, tokens } = readReply(s.dialect, good(r)); return { text: s.key ? text.replaceAll(s.key, '…') : text, tokens };
  },
  async forget() { safe = null; try { await erase(); } catch { throw 'store'; } return {}; }
};
self.onmessage = async ({ data: { id, op, args } }) => {
  try { if (!Object.hasOwn(ops, op)) throw 'failed'; self.postMessage({ id, ok: true, ...await ops[op](args || {}) }); } catch (e) { self.postMessage({ id, ok: false, code: typeof e === 'string' ? e : 'failed' }); }
};
