// `npm run db:setup`, run by Docker Compose before the API starts:
// apply new migrations, and load the sample class only into a brand-new database.
// (Not "whenever it is empty": the teacher may clear everything on purpose, and a
// restart must not bring the demo back.)
import { config } from '../config.js';
import { createPool } from '../db.js';
import { loadDemo } from '../services/state.js';
import { migrate } from './migrate.js';

const FIRST_MIGRATION = '001_init.sql';

const db = createPool(config.DATABASE_URL);
try {
  const applied = await migrate(db);
  console.log(applied.length ? `Applied migrations: ${applied.join(', ')}` : 'Database is up to date.');
  if (applied.includes(FIRST_MIGRATION)) {
    const s = await loadDemo(db);
    console.log(`New database: loaded the sample class (${s.pupils.length} pupils, ${s.books.length} books).`);
  }
} catch (e) {
  console.error(`Database setup failed: ${(e as Error).message}`);
  process.exitCode = 1;
} finally {
  await db.end();
}
