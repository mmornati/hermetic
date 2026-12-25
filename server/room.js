// Un salon : deux places, le dernier état de la partie, et des messages transmis à l'autre joueur.
// Aucune énigme ici, et rien de propre à un hébergeur : cloudflare.js et node.js s'en servent tous les deux.
export const ROLES = ['station', 'surface'], VERSION = 1;
export const LIMITS = { size: 8192, burst: 60, perSecond: 20, idle: 2 * 3600e3 };

// Chaque connexion offre : role (null avant l'entrée), send(texte), close(code, raison). Un salon neuf a data = null.
// io : conns() → connexions ouvertes ; save(data) → garde les données ; token() → jeton secret ; now() → millisecondes.
export class Room {
  constructor(io, data = null) { this.io = io; this.data = data; }

  other(conn) { return this.io.conns().find(c => c.role && c !== conn && c.role !== conn.role); }
  tell(conn, m) { try { conn?.send(JSON.stringify(m)); } catch { /* connexion déjà fermée */ } }
  refuse(conn, why) { this.tell(conn, { t: 'no', why }); conn.close(4000, why); }

  // Au plus `perSecond` messages par seconde en moyenne : au-delà, la connexion est coupée.
  tooFast(conn) {
    const now = this.io.now(), b = conn.budget ??= { left: LIMITS.burst, at: now };
    b.left = Math.min(LIMITS.burst, b.left + (now - b.at) / 1000 * LIMITS.perSecond); b.at = now; return --b.left < 0;
  }

  message(conn, text) {
    if (typeof text !== 'string' || text.length > LIMITS.size) return this.refuse(conn, 'size');
    if (this.tooFast(conn)) return this.refuse(conn, 'rate');
    let m; try { m = JSON.parse(text); } catch { return this.refuse(conn, 'bad'); }
    if (!m || typeof m !== 'object') return this.refuse(conn, 'bad');
    if (!conn.role) return m.t === 'join' ? this.join(conn, m) : this.refuse(conn, 'bad');
    if (m.t === 'state' && conn.role === ROLES[0]) { this.data.state = m.d; this.io.save(this.data); return this.tell(this.other(conn), { t: 'state', d: m.d }); }
    if (m.t === 'msg') return this.tell(this.other(conn), { t: 'msg', d: m.d });
    this.refuse(conn, 'bad');
  }

  // Une place se reprend avec son jeton, ou avec le lien seul si personne ne l'occupe.
  join(conn, m) {
    if (m.v !== VERSION) return this.refuse(conn, 'version');
    if (m.create) { if (this.data) return this.refuse(conn, 'taken'); if (!ROLES.includes(m.role)) return this.refuse(conn, 'bad'); this.data = { episode: String(m.episode).slice(0, 40), seats: {}, state: null }; }
    if (!this.data) return this.refuse(conn, 'gone');
    if (String(m.episode) !== this.data.episode) return this.refuse(conn, 'episode');
    const { seats } = this.data, sat = r => this.io.conns().find(c => c.role === r);
    let role = ROLES.find(r => m.token && seats[r] === m.token);
    if (role) { const old = sat(role); if (old) { old.role = null; this.refuse(old, 'moved'); } }
    else role = m.create ? m.role : ROLES.find(r => !seats[r]) || ROLES.find(r => !sat(r));
    if (!role) return this.refuse(conn, 'full');
    if (!m.token || seats[role] !== m.token) seats[role] = this.io.token();
    conn.role = role; this.io.save(this.data);
    const other = this.other(conn); this.tell(conn, { t: 'joined', role, token: seats[role], peer: !!other, state: this.data.state }); this.tell(other, { t: 'peer', on: true });
  }

  left(conn) { if (!conn.role) return; const other = this.other(conn); conn.role = null; this.tell(other, { t: 'peer', on: false }); }
}
