/**
 * express-session store backed by the application's SQLite/libSQL database.
 *
 * Used when the app runs without PostgreSQL so sessions are not kept in the
 * process-local MemoryStore (which loses sessions on restart and leaks memory).
 */

const { Store } = require('express-session');
const db = require('./db');

const DEFAULT_TTL_MS = 30 * 24 * 60 * 60 * 1000;

class LibsqlSessionStore extends Store {
  constructor(options = {}) {
    super();
    this.ttlMs = options.ttlMs || DEFAULT_TTL_MS;
    this.cleanupTimer = setInterval(() => this.prune(), 60 * 60 * 1000);
    if (this.cleanupTimer.unref) this.cleanupTimer.unref();
  }

  async prune() {
    try {
      await db.execute({ sql: 'DELETE FROM session WHERE expire <= ?', args: [Date.now()] });
    } catch (err) {
      console.warn('[session] prune failed:', err.message);
    }
  }

  get(sid, callback) {
    db.execute({ sql: 'SELECT sess FROM session WHERE sid = ? AND expire > ?', args: [sid, Date.now()] })
      .then((result) => {
        if (!result.rows.length) return callback(null, null);
        const raw = result.rows[0].sess;
        try {
          callback(null, typeof raw === 'string' ? JSON.parse(raw) : raw);
        } catch (err) {
          callback(err);
        }
      })
      .catch((err) => callback(err));
  }

  set(sid, session, callback) {
    const expire = Date.now() + this.ttlMs;
    let serialized;
    try {
      serialized = JSON.stringify(session);
    } catch (err) {
      return callback(err);
    }
    db.execute({
      sql: `INSERT INTO session (sid, sess, expire) VALUES (?, ?, ?)
            ON CONFLICT (sid) DO UPDATE SET sess = excluded.sess, expire = excluded.expire`,
      args: [sid, serialized, expire],
    })
      .then(() => callback(null))
      .catch((err) => callback(err));
  }

  touch(sid, session, callback) {
    db.execute({ sql: 'UPDATE session SET expire = ? WHERE sid = ?', args: [Date.now() + this.ttlMs, sid] })
      .then(() => callback(null))
      .catch((err) => callback(err));
  }

  destroy(sid, callback) {
    db.execute({ sql: 'DELETE FROM session WHERE sid = ?', args: [sid] })
      .then(() => callback(null))
      .catch((err) => callback(err));
  }

  clear(callback) {
    db.execute('DELETE FROM session')
      .then(() => callback(null))
      .catch((err) => callback(err));
  }

  length(callback) {
    db.execute('SELECT COUNT(*) AS count FROM session WHERE expire > ?', [Date.now()])
      .then((result) => callback(null, Number(result.rows[0] && result.rows[0].count) || 0))
      .catch((err) => callback(err));
  }
}

module.exports = LibsqlSessionStore;
