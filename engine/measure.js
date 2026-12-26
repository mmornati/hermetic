// Mesure des visites et de la progression, avec OpenObserve RUM hébergé par l'auteur (rum.mornati.net). Même principe que BREACH.
// Rien ne part sans jeton, pour un robot, avec Do Not Track ou Global Privacy Control, ou si le joueur l'a coupée sur l'accueil.
// Pas de cookie, pas d'enregistrement d'écran ni de clic. Les actions ne portent que des noms et des nombres choisis par le jeu :
// ni ce qui est écrit à l'IA ou à la radio, ni une clé, ni un code de salon. Une panne de la mesure ne gêne jamais la partie.
import { TOKEN, VERSION } from './measure.config.js';

export const RUM = 'rum.mornati.net', KEY = 'hermetic.measure', MAX = 40;
const BOT = /bot|crawl|spider|slurp|meta-(webindexer|externalagent)|facebookexternalhit|headlesschrome|lighthouse|pagespeed|preview/i;
export const forbidden = n => n.webdriver === true || BOT.test(n.userAgent) || n.doNotTrack === '1' || n.globalPrivacyControl === true;

// Dernier regard avant l'envoi. Le code du salon à deux est dans le fragment de l'adresse, donc aucune adresse ne garde le sien.
const bare = u => typeof u === 'string' ? u.replace(/[?#].*$/s, '') : u;
const frames = s => typeof s === 'string' ? s.split('\n').filter(l => /^\s*at\s/.test(l) || /@.*:\d+:\d+$/.test(l)).map(l => l.replace(/[?#][^\s:)]*/g, '')).join('\n') : s;
export function scrub(e) {
  const { view, error, resource } = e;
  if (view) { for (const k of ['url', 'referrer']) if (view[k]) view[k] = bare(view[k]); const lcp = view.performance?.lcp; if (lcp?.resource_url) lcp.resource_url = bare(lcp.resource_url); }
  if (resource?.url) resource.url = bare(resource.url);
  if (e.type === 'error' && error) {
    if (error.causes?.length) return false; // leurs messages ne peuvent pas être remplacés
    error.message = '[redacted]'; for (const k of ['stack', 'handling_stack']) if (error[k]) error[k] = frames(error[k]); if (error.resource?.url) error.resource.url = bare(error.resource.url);
  }
  return e.type !== 'action' || e.action?.type === 'custom';
}
export const config = (token, version) => ({
  clientToken: token, applicationId: 'hermetic', site: RUM, organizationIdentifier: 'default', service: 'hermetic', env: 'production', ...(version ? { version } : {}),
  sessionSampleRate: 100, sessionReplaySampleRate: 0, telemetrySampleRate: 0, sessionPersistence: 'local-storage', trackAnonymousUser: false, defaultPrivacyLevel: 'mask',
  // Une salle charge une centaine de fichiers et fait travailler la page en continu : ces deux mesures noieraient le reste. game_ready et quality_drop les remplacent.
  trackUserInteractions: false, trackResources: false, trackLongTasks: false, compressIntakeRequests: false, beforeSend: scrub
});

// load() rend le SDK. off : le joueur a coupé la mesure. Les actions envoyées avant l'arrivée du SDK attendent.
export function measure({ token, version, signals, off = false, load }) {
  let rum = null, loading = null, queue = [], on = false; const common = {}, can = !!token && !forbidden(signals);
  const boot = () => loading ??= load().then(api => {
    api.init({ ...config(token, version), trackingConsent: on ? 'granted' : 'not-granted' }); api.setGlobalContext({ ...common }); rum = api;
    for (const [name, data] of queue) api.addAction(name, data); queue = [];
  }).catch(() => { queue = []; });
  const set = want => { on = can && want; if (!on) queue = []; if (rum) rum.setTrackingConsent(on ? 'granted' : 'not-granted'); else if (on) return boot(); };
  const started = set(!off);
  return {
    started, set,
    track(name, data = {}) { if (!on) return; if (rum) rum.addAction(name, data); else if (queue.length < MAX) queue.push([name, data]); },
    // ce qui accompagne tous les événements suivants : épisode, mode, rôle, langue
    about(data) { Object.assign(common, data); rum?.setGlobalContext({ ...common }); }
  };
}

const page = globalThis.document, sdk = async () => { await import('./vendor/openobserve/openobserve-rum-slim.js'); return globalThis.O2_RUM; };
const stored = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
const m = page && measure({ token: TOKEN, version: VERSION, signals: navigator, off: !stored(), load: sdk });
export const track = (name, data) => m?.track(name, data), about = data => m?.about(data);
// Pour la case de l'accueil
export const choice = { get blocked() { return forbidden(navigator); }, get on() { return stored() && !forbidden(navigator); }, set(on) { try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, 'off'); } catch { /* stockage indisponible : le choix vaut pour cette page */ } m.set(on); } };

let last = null;
export function language(l) { about({ locale: l }); if (last && last !== l) track('language_change', { from: last, to: l }); last = l; }

// Une salle qui ne s'ouvre pas : le joueur ne voit qu'un écran d'attente, donc c'est la première chose à savoir.
const episode = page && location.pathname.match(/\/episodes\/([\w-]+)\//)?.[1]; let open = !episode;
export function ready(data) { open = true; track('game_ready', data); }
if (episode) {
  about({ episode, mode: page.documentElement.dataset.mode || 'solo' });
  const fail = () => { if (open) return; open = true; let webgl = false; try { webgl = !!page.createElement('canvas').getContext('webgl2'); } catch { /* pas de 3D */ } track('game_failed', { webgl }); };
  addEventListener('error', fail); addEventListener('unhandledrejection', fail);
}
