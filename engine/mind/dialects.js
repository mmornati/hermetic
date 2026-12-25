// Les deux formats d'API : ce qu'on envoie, ce qu'on lit. Aucun appel ici, donc tout se teste sans réseau.
const MAX = 2000; // large : certains modèles réfléchissent avant de répondre, et cela compte

// L'adresse d'un serveur : https, sauf sur l'ordinateur du joueur. Rend l'adresse nettoyée, ou null.
export function endpoint(s) {
  let u; try { u = new URL(String(s).trim()); } catch { return null; }
  if (u.username || u.password || u.search || u.hash) return null;
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && isLocal(u))) return null;
  return u.origin + u.pathname.replace(/\/+$/, '');
}
export const isLocal = u => ['localhost', '127.0.0.1', '[::1]'].includes(new URL(u).hostname);

const headers = {
  anthropic: key => ({ 'content-type': 'application/json', 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true', ...(key && { 'x-api-key': key }) }),
  openai: key => ({ 'content-type': 'application/json', ...(key && { authorization: 'Bearer ' + key }) })
};
export const listRequest = ({ dialect, url, key }, path) => ({ url: url + (path || (dialect === 'anthropic' ? '/models?limit=100' : '/models')), method: 'GET', headers: headers[dialect](key) });

// Deux variantes par format : si un serveur refuse la première (400), le coffre essaie la seconde et s'en souvient.
export function askRequest({ dialect, url, key, model, limit = 'max_tokens' }, { system, messages }, variant = 0) {
  const other = limit === 'max_tokens' ? 'max_completion_tokens' : 'max_tokens';
  const body = dialect === 'anthropic'
    ? { model, max_tokens: MAX, system, messages, ...(!variant && { output_config: { effort: 'low' } }) }
    : { model, [variant ? other : limit]: MAX, messages: [{ role: 'system', content: system }, ...messages] };
  return { url: url + (dialect === 'anthropic' ? '/messages' : '/chat/completions'), method: 'POST', headers: headers[dialect](key), body: JSON.stringify(body) };
}

const NOT_CHAT = /embed|whisper|tts|image|audio|moderation|dall-e|sora|realtime|transcribe|rerank|veo|imagen/i;
export const readModels = json => (Array.isArray(json?.data) ? json.data : []).map(m => String(m.id).replace(/^models\//, '')).filter(id => !NOT_CHAT.test(id));
export function readReply(dialect, json) {
  const a = dialect === 'anthropic', c = json?.choices?.[0], raw = a ? (json?.content || []).filter(b => b.type === 'text').map(b => b.text).join('') : c?.message?.content;
  const refused = a ? json?.stop_reason === 'refusal' : c?.finish_reason === 'content_filter' || !!c?.message?.refusal, u = json?.usage || {};
  return { text: refused || typeof raw !== 'string' ? '' : raw.replace(/<think>[\s\S]*?<\/think>/g, '').trim(), tokens: a ? (u.input_tokens || 0) + (u.output_tokens || 0) : u.total_tokens || 0 };
}
export const failure = status => status === 401 || status === 403 ? 'key' : status === 402 || status === 429 ? 'quota' : status === 404 ? 'model' : 'failed';
