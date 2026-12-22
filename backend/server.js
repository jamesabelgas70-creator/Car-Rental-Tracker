import express from 'express';
import cors from 'cors';
import session from 'express-session';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import authRouter from './routes/auth.js';
import carsRouter from './routes/cars.js';
import rentersRouter from './routes/renters.js';
import requestsRouter from './routes/requests.js';
import reportsRouter from './routes/reports.js';
import usersRouter from './routes/users.js';
import { MySqlSessionStore } from './auth.js';
import { initDb, syncCarStatuses } from './db.js';

// Secrets come from backend/.env (copy .env.example). Without a secret anyone could forge a login cookie.
if (!process.env.SESSION_SECRET) {
  console.error('SESSION_SECRET is missing. Copy backend/.env.example to backend/.env and fill it in.');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;
const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

let dbReady;
const ensureDb = () =>
  (dbReady ??= initDb().catch(err => {
    dbReady = null;
    throw err;
  }));

app.set('trust proxy', 1); // needed on Vercel/proxies for req.ip and secure cookies
app.use(cors());
app.use(express.json({ limit: '1mb' })); // car photos are sent as data URLs (max 300 KB)

// Only these folders are public. Never the whole project: it holds backend/.env and the database.
for (const folder of ['css', 'js', 'images', 'cars-image']) {
  app.use(`/${folder}`, express.static(path.join(rootDir, folder)));
}

app.use((req, res, next) => ensureDb().then(() => next(), next));

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    store: new MySqlSessionStore(), // logins are saved in the database (sessions table)
    resave: false,
    saveUninitialized: false,
    // httpOnly: page scripts cannot read the cookie. sameSite: other sites cannot send it (blocks CSRF).
    cookie: { httpOnly: true, sameSite: 'strict', secure: Boolean(process.env.VERCEL), maxAge: 8 * 60 * 60 * 1000 },
  })
);

// ===== API =====
app.use('/api', authRouter);
app.use('/api/cars', carsRouter);
app.use('/api/renters', rentersRouter);
app.use('/api/requests', requestsRouter);
app.use('/api', reportsRouter);
app.use('/api/users', usersRouter);
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

// ===== Pages =====
// The staff dashboard is only sent to someone logged in; everyone else goes to the login page.
// Literal new URL(...) paths, so Vercel's bundler sees these files and packs them into the function
const INDEX_PAGE = fileURLToPath(new URL('../index.html', import.meta.url));
const LOGIN_PAGE = fileURLToPath(new URL('../login.html', import.meta.url));
const BOOK_PAGE = fileURLToPath(new URL('../book.html', import.meta.url));
const dashboard = (req, res) => (req.session.user ? res.sendFile(INDEX_PAGE) : res.redirect('/login.html'));
app.get('/', dashboard);
app.get('/index.html', dashboard);
app.get('/login.html', (req, res) => (req.session.user ? res.redirect('/') : res.sendFile(LOGIN_PAGE)));
app.get('/book.html', (req, res) => res.sendFile(BOOK_PAGE));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'The request body is not valid JSON.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'The request is too large.' });
  console.error(err);
  res.status(500).json({ error: 'Server error. Please try again.' });
});

// Connect to MySQL first when running locally (Vercel runs ensureDb() lazily per cold start)
if (!process.env.VERCEL) {
  try {
    await ensureDb();
  } catch (err) {
    console.error(`Cannot connect to MySQL: ${err.message}`);
    console.error('Check DB_HOST, DB_USER and DB_PASSWORD in backend/.env, and that MySQL is running.');
    process.exit(1);
  }

  // A booking starts or ends when the day changes, with no click to trigger it
  // shortcut: up to an hour late after midnight; run it at midnight exactly if that ever matters
  setInterval(() => syncCarStatuses().catch(console.error), 60 * 60 * 1000);

  app.listen(PORT, () => console.log(`Car Rental Tracker running at http://localhost:${PORT}`));
}

export default app;
