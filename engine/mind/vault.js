// Côté page : envoie des demandes au coffre et attend ses réponses. Rien ici ne garde la clé.
import { vaultWorker } from '../html.js';

let worker, last = 0; const waiting = new Map();
export function vault(op, args) {
  if (!worker) {
    worker = vaultWorker(); worker.onmessage = ({ data: { id, ...r } }) => { waiting.get(id)?.(r); waiting.delete(id); };
    worker.onerror = () => { for (const f of waiting.values()) f({ ok: false, code: 'failed' }); waiting.clear(); };
  }
  return new Promise(done => { const id = ++last; waiting.set(id, done); worker.postMessage({ id, op, args }); });
}
