import { migrate } from '../src/db/migrate.js';
import { testDb } from './helpers.js';

// Runs once before all test files: the test database gets the same migrations as the real one.
export async function setup() {
  const db = testDb();
  try {
    await db.query('SELECT 1');
  } catch (e) {
    await db.end();
    throw new Error(`Cannot reach the test database (TEST_DATABASE_URL): ${(e as Error).message}`);
  }
  try {
    await migrate(db);
  } finally {
    await db.end();
  }
}
