// Le même relais pour Node : les tests, le jeu en local, ou un serveur à soi. Les salons vivent en mémoire.
import { randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { Room, LIMITS } from './room.js';
import { isCode } from '../engine/net/codes.js';

// Ajoute le relais à un serveur HTTP. origins : sites autorisés, ou rien pour n'accepter que le site servi par ce serveur.
export function relay(http, { origins, idle = LIMITS.idle, now = Date.now } = {}) {
  const rooms = new Map(), wss = new WebSocketServer({ noServer: true, maxPayload: LIMITS.size * 4 });
  const enter = code => {
    if (!rooms.has(code)) { const conns = new Set(); rooms.set(code, { conns, room: new Room({ conns: () => [...conns], save() {}, token: randomUUID, now }), at: now() }); }
    return rooms.get(code);
  };
  http.on('upgrade', (req, socket, head) => {
    const code = req.url.match(/^\/r\/([^/]+)$/)?.[1], from = req.headers.origin, ok = origins ? origins.includes(from) : from === `http://${req.headers.host}`;
    if (!isCode(code) || !ok) return socket.end(`HTTP/1.1 ${ok ? '404 Not Found' : '403 Forbidden'}\r\nconnection: close\r\n\r\n`);
    wss.handleUpgrade(req, socket, head, ws => {
      const r = enter(code), conn = { role: null, send: s => ws.send(s), close: (c, why) => ws.close(c, why) }; r.conns.add(conn);
      ws.on('message', (data, binary) => { const text = String(data); r.at = now(); if (!binary && text === 'ping') return ws.send('pong'); r.room.message(conn, binary ? null : text); });
      ws.on('close', () => { r.conns.delete(conn); r.room.left(conn); if (!r.room.data && !r.conns.size) rooms.delete(code); }); ws.on('error', () => {});
    });
  });
  const sweep = () => { for (const [code, r] of rooms) if (now() - r.at > idle) { rooms.delete(code); r.room.data = null; for (const c of r.conns) c.close(4000, 'gone'); } };
  const timer = setInterval(sweep, 60e3); timer.unref();
  return { rooms, sweep, close() { clearInterval(timer); for (const c of wss.clients) c.terminate(); wss.close(); } };
}
