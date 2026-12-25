// Le relais chez Cloudflare : un Durable Object par salon, mis en veille entre deux messages. Voir server/README.md.
import { DurableObject } from 'cloudflare:workers';
import { Room, LIMITS } from './room.js';
import { isCode } from '../engine/net/codes.js';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url), code = pathname.match(/^\/r\/([^/]+)$/)?.[1];
    if (!isCode(code)) return new Response('Hermetic relay\n', { status: pathname === '/' ? 200 : 404 });
    if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return new Response('WebSocket only\n', { status: 426 });
    if (!env.ORIGINS.split(' ').includes(request.headers.get('origin'))) return new Response('Origin not allowed\n', { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
  }
};

// Le rôle suit la connexion dans son « attachment », car la mémoire de l'objet disparaît pendant la veille.
const TOUCH = 10 * 60e3, wraps = new WeakMap();
function wrap(ws) {
  if (!wraps.has(ws)) wraps.set(ws, {
    get role() { return ws.deserializeAttachment()?.role ?? null; }, set role(r) { ws.serializeAttachment({ role: r }); },
    send: s => ws.send(s), close: (code, why) => { try { ws.close(code, why); } catch { /* déjà fermée */ } }
  });
  return wraps.get(ws);
}

export class RoomObject extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.touched = 0;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => {
      this.room = new Room({
        conns: () => ctx.getWebSockets().filter(w => w.readyState === 1).map(wrap), now: () => Date.now(), token: () => crypto.randomUUID(),
        save: data => { ctx.storage.kv.put('room', data); }
      }, ctx.storage.kv.get('room') ?? null);
    });
  }
  async fetch() {
    if (this.ctx.getWebSockets().length > 5) return new Response('Busy\n', { status: 429 });
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server); await this.touch();
    return new Response(null, { status: 101, webSocket: client });
  }
  // L'échéance d'effacement recule au plus une fois toutes les dix minutes, car chaque écriture compte dans le quota.
  async touch() { const now = Date.now(); if (now - this.touched < TOUCH) return; this.touched = now; await this.ctx.storage.setAlarm(now + LIMITS.idle); }
  async webSocketMessage(ws, text) { this.room.message(wrap(ws), text); await this.touch(); }
  async webSocketClose(ws) { const c = wrap(ws); this.room.left(c); c.close(1000, ''); }
  async webSocketError(ws) { this.room.left(wrap(ws)); }
  async alarm() { for (const ws of this.ctx.getWebSockets()) wrap(ws).close(4000, 'gone'); await this.ctx.storage.deleteAll(); this.room.data = null; }
}
