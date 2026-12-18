// npm run seed: creates the MySQL database and tables, adds the catalog cars (only when there are no cars yet)
// and the first owner account. Safe to run again: nothing is added twice.
import bcrypt from 'bcryptjs';
import { pool, sql, first, initDb, transaction } from './db.js';
import { catalog } from '../js/data/catalog.js';

const { OWNER_USERNAME, OWNER_PASSWORD, DB_NAME = 'car_rental' } = process.env;
if (!OWNER_USERNAME || !OWNER_PASSWORD || OWNER_PASSWORD.length < 8) {
  console.error('Set OWNER_USERNAME and OWNER_PASSWORD (at least 8 characters) in backend/.env first.');
  process.exit(1);
}

try {
  await initDb();
  console.log(`Database "${DB_NAME}" and its tables are ready.`);

  const { count } = await first('SELECT COUNT(*) AS count FROM cars');
  if (count === 0) {
    // One transaction: all cars or none
    await transaction(conn =>
      Promise.all(catalog.map(car => sql("INSERT INTO cars SET ?, status = 'available'", [car], conn)))
    );
    console.log(`Added ${catalog.length} cars.`);
  } else {
    console.log(`Cars already there (${count}), none added.`);
  }

  if (await first('SELECT 1 FROM users WHERE username = ?', [OWNER_USERNAME])) {
    console.log(`Owner "${OWNER_USERNAME}" already exists.`);
  } else {
    // bcrypt: a slow, salted hash. The password itself is never saved.
    await sql("INSERT INTO users (username, passwordHash, role) VALUES (?, ?, 'owner')", [
      OWNER_USERNAME,
      await bcrypt.hash(OWNER_PASSWORD, 10),
    ]);
    console.log(`Owner "${OWNER_USERNAME}" created.`);
  }
} catch (err) {
  // The most common problem on a new PC: wrong MySQL password, or MySQL is not running
  console.error(`Seeding failed: ${err.message}`);
  console.error('Check DB_HOST, DB_USER and DB_PASSWORD in backend/.env, and that MySQL is running.');
  process.exitCode = 1;
} finally {
  await pool.end();
}
