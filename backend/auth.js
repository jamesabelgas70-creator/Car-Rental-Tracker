// Login checks for the owner/staff routes, a limit on wrong passwords, and where sessions are saved.
// Both the sessions and the wrong-password counts are kept in the database, so a restart keeps them.
import session from 'express-session';
import { sql, first } from './db.js';

// 401: nobody is logged in
export const requireLogin = function (req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'Please log in.' });
  next();
};

// 403: logged in, but only the owner may do this (changing cars, adding staff accounts)
export const requireOwner = function (req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'Please log in.' });
  if (req.session.user.role !== 'owner') return res.status(403).json({ error: 'Only the owner can do this.' });
  next();
};

const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;

export const clearFails = ip => sql('DELETE FROM login_attempts WHERE ip = ?', [ip]);

export const recordFail = ip =>
  sql('INSERT INTO login_attempts (ip, count, since) VALUES (?, 1, ?) ON DUPLICATE KEY UPDATE count = count + 1', [
    ip,
    Date.now(),
  ]);

// 429 after 5 wrong passwords from the same IP address; the count starts over after 15 minutes
export const loginLimiter = async function (req, res, next) {
  const row = await first('SELECT count, since FROM login_attempts WHERE ip = ?', [req.ip]);
  if (row && Date.now() - row.since > WINDOW_MS) await clearFails(req.ip);
  else if (row && row.count >= MAX_FAILS) {
    return res.status(429).json({ error: 'Too many wrong passwords. Try again in 15 minutes.' });
  }
  next();
};

// express-session saves each session through these three methods (sessions table).
// It expects callbacks, so each one passes the database result or error to done.
export class MySqlSessionStore extends session.Store {
  get(sid, done) {
    first('SELECT data FROM sessions WHERE sid = ? AND expiresAt > ?', [sid, Date.now()])
      .then(row => done(null, row ? JSON.parse(row.data) : null))
      .catch(done);
  }

  set(sid, sess, done = () => {}) {
    const expiresAt = new Date(sess.cookie.expires).getTime(); // the cookie's maxAge, set in server.js
    sql('DELETE FROM sessions WHERE expiresAt <= ?', [Date.now()]) // tidy up old logins
      .then(() => sql('REPLACE INTO sessions (sid, data, expiresAt) VALUES (?, ?, ?)', [sid, JSON.stringify(sess), expiresAt]))
      .then(() => done(null))
      .catch(done);
  }

  destroy(sid, done = () => {}) {
    sql('DELETE FROM sessions WHERE sid = ?', [sid])
      .then(() => done(null))
      .catch(done);
  }
}
