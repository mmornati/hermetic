// La connexion d'un joueur à son salon. Elle se rétablit seule, et reprend la même place grâce à un jeton gardé dans l'onglet.
import { newCode } from './codes.js';
import { RELAY } from '../site.config.js';

export const VERSION = 1;
// Sans adresse de relais, c'est le serveur de la page qui s'en charge, comme tools/serve.js en local.
const relay = () => RELAY ? `wss://${RELAY}` : location.origin.replace(/^http/, 'ws');
const FINAL = ['full', 'gone', 'taken', 'version', 'episode', 'moved', 'bad', 'size', 'rate'];

// episode : nom du dossier. Pour créer : { role }. Pour rejoindre : { code }.
// on : joined({role, state, peer}), state(d), msg(d), peer(présent), status('open' | 'lost'), refused(raison).
export function openRoom({ episode, role, code, on = {}, url = relay(), store = sessionStorage, Socket = WebSocket, wait = [500, 1000, 2000, 4000, 8000] }) {
  const create = !code, room = { code: code || newCode(), role: null, peer: false, open: false }, KEY = `hermetic.room.${room.code}`;
  let ws, tries = 0, done = false, made = false, retry, beat, alive;
  const call = (k, ...a) => on[k]?.(...a);
  const token = v => { try { if (v) store.setItem(KEY, v); return store.getItem(KEY); } catch { return v || null; } }; let kept = token();
  const raw = m => { if (ws?.readyState !== 1 || !room.open) return false; ws.send(JSON.stringify(m)); return true; };

  function connect() {
    const me = ws = new Socket(`${url}/r/${room.code}`);
    me.onopen = () => me.send(JSON.stringify({ t: 'join', v: VERSION, episode, role, create: create && !made, token: kept }));
    me.onmessage = e => {
      if (me !== ws) return; alive = Date.now(); if (e.data === 'pong') return;
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m?.t === 'joined') { made = true; tries = 0; kept = token(m.token) || m.token; Object.assign(room, { role: m.role, peer: !!m.peer, open: true }); call('status', 'open'); call('joined', { role: m.role, state: m.state, peer: room.peer }); }
      else if (m?.t === 'state') call('state', m.d); else if (m?.t === 'msg') call('msg', m.d);
      else if (m?.t === 'peer') { room.peer = !!m.on; call('peer', room.peer); }
      else if (m?.t === 'no') stop(FINAL.includes(m.why) ? m.why : 'bad');
    };
    me.onclose = () => { if (me === ws) lost(); }; me.onerror = () => {};
    alive = Date.now();
  }
  function lost() {
    if (done) return; if (room.open || !tries) call('status', 'lost'); room.open = room.peer = false; ws = null; clearTimeout(retry);
    retry = setTimeout(connect, wait[Math.min(tries++, wait.length - 1)]);
  }
  function stop(why) { if (done) return; done = true; room.open = room.peer = false; clearInterval(beat); clearTimeout(retry); try { ws?.close(1000); } catch { /* déjà fermée */ } if (why) call('refused', why); }
  // Un réseau coupé ne prévient pas toujours : sans nouvelles pendant 25 s, on recommence.
  beat = setInterval(() => { if (!ws) return; if (Date.now() - alive > 25e3) { const old = ws; lost(); try { old.close(); } catch { /* déjà fermée */ } } else if (ws.readyState === 1) ws.send('ping'); }, 10e3); beat.unref?.();
  connect();
  return Object.assign(room, { send: d => raw({ t: 'msg', d }), share: d => raw({ t: 'state', d }), leave: () => stop() });
}
