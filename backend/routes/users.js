import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { sql, first } from '../db.js';
import { requireOwner } from '../auth.js';
import { validateUser, normalizeUsername, hasErrors } from '../../js/shared/rules.js';

const router = Router();
router.use(requireOwner); // only the owner manages accounts

// The password hash never leaves the server
const listUsers = () => sql('SELECT id, username, role FROM users ORDER BY role, username'); // owner first

// GET /api/users
router.get('/', async (req, res) => res.json(await listUsers()));

// POST /api/users { username, password }: adds a STAFF account (there is only one owner, made by the seed)
router.post('/', async (req, res) => {
  const errors = validateUser(req.body ?? {});
  if (hasErrors(errors)) return res.status(400).json({ errors });
  const username = normalizeUsername(req.body.username);
  if (await first('SELECT 1 FROM users WHERE username = ?', [username])) {
    return res.status(409).json({ errors: { username: 'This username is already taken.' } });
  }
  const { insertId } = await sql("INSERT INTO users (username, passwordHash, role) VALUES (?, ?, 'staff')", [
    username,
    await bcrypt.hash(req.body.password, 10), // async: hashing does not block other requests
  ]);
  res.status(201).json({ id: insertId, username, role: 'staff' });
});

export default router;
