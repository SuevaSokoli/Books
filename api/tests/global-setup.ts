import { testDb } from './helpers.js';

// Runs once before all test files: fail early, with a clear message, if the test database is unreachable.
export async function setup() {
  const db = testDb();
  try {
    await db.query('SELECT 1');
  } catch (e) {
    throw new Error(`Cannot reach the test database (TEST_DATABASE_URL): ${(e as Error).message}`);
  } finally {
    await db.end();
  }
}
