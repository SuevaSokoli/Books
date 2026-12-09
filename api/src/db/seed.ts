// `npm run seed`: replaces everything in DATABASE_URL with the sample class.
import { config } from '../config.js';
import { createPool } from '../db.js';
import { loadDemo } from '../services/state.js';

const db = createPool(config.DATABASE_URL);
try {
  const s = await loadDemo(db);
  console.log(`Seeded: ${s.pupils.length} pupils, ${s.books.length} books, ${s.reads.length} reading records, ${s.loans.length} loans.`);
} catch (e) {
  console.error(`Seed failed: ${(e as Error).message}`);
  process.exitCode = 1;
} finally {
  await db.end();
}
