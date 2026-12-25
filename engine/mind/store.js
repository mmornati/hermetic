// Une seule fiche dans IndexedDB : la clé chiffrée, et ce qu'il faut pour proposer de l'ouvrir.
const wait = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function table(mode, f) {
  const open = indexedDB.open('hermetic.mind', 1); open.onupgradeneeded = () => open.result.createObjectStore('kept'); const db = await wait(open);
  try { return await wait(f(db.transaction('kept', mode).objectStore('kept'))); } finally { db.close(); }
}
export const load = () => table('readonly', s => s.get('key'));
export const save = v => table('readwrite', s => s.put(v, 'key'));
export const erase = () => table('readwrite', s => s.delete('key'));
