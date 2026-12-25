// Chiffre la clé pour la garder sur l'appareil. Le secret vient toujours du joueur : une phrase, ou sa passkey. Sans lui, rien ne s'ouvre.
const ROUNDS = 600000, enc = new TextEncoder(), dec = new TextDecoder(), { subtle } = globalThis.crypto || {};
const random = n => crypto.getRandomValues(new Uint8Array(n));

async function derive(how, secret, salt) {
  const raw = how === 'phrase' ? enc.encode(secret.normalize('NFKC')) : secret, name = how === 'phrase' ? 'PBKDF2' : 'HKDF', base = await subtle.importKey('raw', raw, name, false, ['deriveKey']);
  return subtle.deriveKey(how === 'phrase' ? { name, hash: 'SHA-256', salt, iterations: ROUNDS } : { name, hash: 'SHA-256', salt, info: enc.encode('hermetic key') }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function seal(how, secret, value) {
  const salt = random(16), iv = random(12), data = await subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(how) }, await derive(how, secret, salt), enc.encode(JSON.stringify(value)));
  return { how, salt, iv, data };
}
export async function unseal({ how, salt, iv, data }, secret) {
  return JSON.parse(dec.decode(await subtle.decrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(how) }, await derive(how, secret, salt), data)));
}
