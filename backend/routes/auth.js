import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { first } from '../db.js';
import { loginLimiter, recordFail, clearFails } from '../auth.js';

const router = Router();

// POST /api/login { username, password }
router.post('/login', loginLimiter, async (req, res, next) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
    return res.status(400).json({ error: 'Enter your username and password.' });
  }

  // MySQL compares text without caring about capitals, so "Maria" finds "maria"
  const user = await first('SELECT * FROM users WHERE username = ?', [username.trim()]);
  // Same message for a wrong username and a wrong password, so nobody can guess which usernames exist
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    await recordFail(req.ip);
    return res.status(401).json({ error: 'Wrong username or password.' });
  }

  await clearFails(req.ip);
  // A new session id after login, so an id someone planted before login is useless
  req.session.regenerate(err => {
    if (err) return next(err);
    req.session.user = { id: user.id, username: user.username, role: user.role };
    res.json(req.session.user);
  });
});

// POST /api/logout
router.post('/logout', (req, res, next) => {
  req.session.destroy(err => {
    if (err) return next(err);
    res.clearCookie('connect.sid');
    res.status(204).end();
  });
});

// GET /api/me: who is logged in (401 when nobody)
router.get('/me', (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'Please log in.' });
  res.json(req.session.user);
});

export default router;
