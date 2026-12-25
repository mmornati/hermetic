// Passkey (Touch ID, Face ID, Windows Hello…) : son extension PRF rend un secret propre à cette passkey et à ce site. La page le passe au coffre, puis l'oublie.
const random = n => crypto.getRandomValues(new Uint8Array(n));
export const hasPasskeys = () => !!window.PublicKeyCredential && window.isSecureContext;
const first = c => { const r = c.getClientExtensionResults().prf?.results?.first; return r && new Uint8Array(r); };

export async function openPasskey({ id, input }) {
  const c = await navigator.credentials.get({ publicKey: { challenge: random(32), allowCredentials: [{ type: 'public-key', id }], userVerification: 'required', extensions: { prf: { eval: { first: input } } } } });
  const secret = first(c); if (!secret) throw new Error('sans PRF'); return secret;
}
// Rend { id, input, secret }, ou null si cette passkey ne sait pas chiffrer.
export async function createPasskey() {
  const input = random(32), c = await navigator.credentials.create({ publicKey: {
    challenge: random(32), rp: { name: 'Hermetic' }, user: { id: random(16), name: 'Hermetic', displayName: 'Hermetic' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' }, extensions: { prf: { eval: { first: input } } }
  } });
  const id = new Uint8Array(c.rawId); if (!c.getClientExtensionResults().prf?.enabled) return null;
  return { id, input, secret: first(c) || await openPasskey({ id, input }) }; // certains appareils ne rendent le secret qu'à l'ouverture
}
