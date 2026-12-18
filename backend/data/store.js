// Tiny JSON-file storage. Replace this file with a real database later (SQLite, MongoDB, Postgres);
// the routes only use getDb() and save().
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedCars } from './seed.js';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'db.json');

let db;

const load = function () {
  if (fs.existsSync(FILE)) return JSON.parse(fs.readFileSync(FILE, 'utf8'));
  const now = Date.now();
  return { cars: seedCars.map((car, i) => ({ id: now + i, ...car })), renters: [] };
};

export const getDb = function () {
  if (!db) {
    db = load();
    save();
  }
  return db;
};

export function save() {
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
}
