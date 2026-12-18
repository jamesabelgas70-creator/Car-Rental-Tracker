// MySQL database (open it in MySQL Workbench: schema `car_rental`). Settings come from backend/.env.
// initDb() creates the database and tables when they are missing, so a new PC only needs `npm run seed`.
// Column names are camelCase, so rows can be sent to the browser as they are.
import mysql from 'mysql2/promise';
import { carStatus } from '../js/shared/rules.js';

const { DB_HOST = 'localhost', DB_PORT = '3306', DB_USER = 'root', DB_PASSWORD = '', DB_NAME = 'car_rental', DB_SSL } = process.env;
// The name is put straight into CREATE DATABASE, so only safe characters are allowed
if (!/^\w+$/.test(DB_NAME)) throw new Error('DB_NAME may only use letters, numbers and _.');

// MySQL 8 sends its public key so the password can be encrypted. Fetching it is only safe when MySQL runs on
// this same PC (no network in between), so it is allowed for local hosts only. Remote MySQL (e.g. cloud DB for Vercel) uses TLS.
const isLocal = ['localhost', '127.0.0.1', '::1'].includes(DB_HOST);
const useSsl = DB_SSL ? DB_SSL === 'true' : !isLocal;
const settings = {
  host: DB_HOST,
  port: Number(DB_PORT),
  user: DB_USER,
  password: DB_PASSWORD,
  allowPublicKeyRetrieval: isLocal,
  ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
};
export const pool = mysql.createPool({ ...settings, database: DB_NAME, connectionLimit: 10 });

// Dates are CHAR(10) 'YYYY-MM-DD' strings, the same form the rules in js/shared/rules.js use.
// Money is whole pesos (INT), so there is no rounding.
const TABLES = [
  `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(30) NOT NULL UNIQUE,
    passwordHash VARCHAR(100) NOT NULL,
    role ENUM('owner', 'staff') NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS cars (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(60) NOT NULL,
    type VARCHAR(20) NOT NULL,
    plate VARCHAR(10) NOT NULL UNIQUE,
    dailyRate INT NOT NULL CHECK (dailyRate > 0),
    image MEDIUMTEXT NOT NULL,
    status ENUM('available', 'booked', 'rented', 'maintenance') NOT NULL DEFAULT 'available' -- kept up to date by syncCarStatuses
  )`,

  // One row per booking. dailyRate and fee are copied at booking time, so a later rate change never alters them.
  `CREATE TABLE IF NOT EXISTS renters (
    id INT AUTO_INCREMENT PRIMARY KEY,
    carId INT NOT NULL,
    name VARCHAR(80) NOT NULL,
    contact CHAR(11) NOT NULL,
    licensePhoto MEDIUMTEXT NULL, -- driver's license photo (data URL); only read by GET /api/renters/:id/license
    startDate CHAR(10) NOT NULL,
    endDate CHAR(10) NOT NULL,
    days INT NOT NULL,
    dailyRate INT NOT NULL,
    fee INT NOT NULL,
    deposit INT NOT NULL DEFAULT 0,
    lateFee INT NOT NULL DEFAULT 0,
    status ENUM('pending', 'approved', 'active', 'returned', 'cancelled', 'rejected') NOT NULL,
    returnedOn CHAR(10) NULL,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (carId) REFERENCES cars(id)
  )`,

  // Who did what to each booking: links every booking to the users who handled it.
  // userId is NULL when the client sent the request from the public page.
  `CREATE TABLE IF NOT EXISTS booking_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    renterId INT NOT NULL,
    userId INT NULL,
    action VARCHAR(20) NOT NULL,
    at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (renterId) REFERENCES renters(id) ON DELETE CASCADE,
    FOREIGN KEY (userId) REFERENCES users(id)
  )`,

  // Logged-in sessions (express-session), so a server restart does not log everyone out
  `CREATE TABLE IF NOT EXISTS sessions (
    sid VARCHAR(128) PRIMARY KEY,
    data TEXT NOT NULL,
    expiresAt BIGINT NOT NULL
  )`,

  // Wrong passwords per IP address, for the login limit
  `CREATE TABLE IF NOT EXISTS login_attempts (
    ip VARCHAR(45) PRIMARY KEY,
    count INT NOT NULL,
    since BIGINT NOT NULL
  )`,
];

// Creates the database and its tables if they are missing. Call once at start-up.
export const initDb = async function () {
  const conn = await mysql.createConnection(settings); // no database yet, so not the pool
  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\``);
  } finally {
    await conn.end();
  }
  for (const table of TABLES) await pool.query(table);
  // Older databases had a typed licenseNo: keep those numbers, and add the photo column next to them
  if (!(await sql("SHOW COLUMNS FROM renters LIKE 'licensePhoto'")).length) {
    await sql('ALTER TABLE renters MODIFY licenseNo VARCHAR(16) NULL, ADD COLUMN licensePhoto MEDIUMTEXT NULL');
  }
  // Older databases only allowed available/maintenance
  if (!(await first("SHOW COLUMNS FROM cars LIKE 'status'")).Type.includes('rented')) {
    await sql("ALTER TABLE cars MODIFY status ENUM('available', 'booked', 'rented', 'maintenance') NOT NULL DEFAULT 'available'");
  }
  await syncCarStatuses();
};

// Saves each car's status for today (available, booked or rented: carStatus in js/shared/rules.js) in cars.status.
// Called after every booking or car change, at start-up and every hour (a new day can start or end a booking).
// Maintenance is the owner's choice, so it is never overwritten (also checked in the UPDATE, in case the owner
// changed it a moment ago).
export const syncCarStatuses = async function () {
  const renters = await sql('SELECT id, carId, status, startDate, endDate FROM renters');
  for (const car of await sql('SELECT id, status FROM cars')) {
    const status = carStatus(car, renters);
    if (status !== car.status) {
      await sql("UPDATE cars SET status = ? WHERE id = ? AND status <> 'maintenance'", [status, car.id]);
    }
  }
};

// sql('SELECT ... WHERE id = ?', [id]) -> rows (SELECT) or { insertId, affectedRows } (INSERT, UPDATE, DELETE).
// The ? placeholders are filled in safely by mysql2, so typed text can never change the SQL.
// q: the pool, or the connection of a running transaction.
export const sql = async (text, params = [], q = pool) => (await q.query(text, params))[0];
export const first = async (text, params = [], q = pool) => (await sql(text, params, q))[0] ?? null;

// Runs fn(conn) as one transaction: everything is saved, or (on any error) nothing is.
export const transaction = async function (fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

export const allCars = (q = pool) => sql('SELECT * FROM cars ORDER BY dailyRate, name', [], q);
export const getCar = (id, q = pool) => first('SELECT * FROM cars WHERE id = ?', [id], q);
export const getRenter = (id, q = pool) => first('SELECT * FROM renters WHERE id = ?', [id], q);

// Every booking with its latest history entry: lastAction ('approved', 'picked up'...) and lastBy (a username,
// or null when the client did it). The license photo itself is left out (too big for a list): only hasLicensePhoto.
export const allRenters = (q = pool) =>
  sql(
    `SELECT r.id, r.carId, r.name, r.contact, r.startDate, r.endDate, r.days, r.dailyRate, r.fee, r.deposit,
       r.lateFee, r.status, r.returnedOn, r.createdAt, r.licensePhoto IS NOT NULL AS hasLicensePhoto,
       h.action AS lastAction, u.username AS lastBy
     FROM renters r
     LEFT JOIN (SELECT renterId, MAX(id) AS maxId FROM booking_history GROUP BY renterId) latest ON latest.renterId = r.id
     LEFT JOIN booking_history h ON h.id = latest.maxId
     LEFT JOIN users u ON u.id = h.userId
     ORDER BY r.startDate DESC, r.id DESC`,
    [],
    q
  );

// One line in a booking's history. userId: the logged-in user, or null for the client.
export const logAction = (renterId, userId, action, q = pool) =>
  sql('INSERT INTO booking_history (renterId, userId, action) VALUES (?, ?, ?)', [renterId, userId, action], q);
