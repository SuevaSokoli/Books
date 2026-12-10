import { createPool, type Db } from '../src/db.js';

// Tests only ever use the separate test database (never DATABASE_URL).
export function testDbUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('TEST_DATABASE_URL is not set: copy .env.example to .env and run the tests in Docker');
  return url;
}

export const testDb = (): Db => createPool(testDbUrl());

// Empty every table and put the default settings back. Run before each test.
export async function resetDb(db: Db): Promise<void> {
  await db.query('TRUNCATE loans, reads, books, pupils, settings, sessions');
  await db.query('INSERT INTO settings (id) VALUES (1)');
}

// Direct inserts, so a test can set up data without depending on other endpoints.
export async function addPupil(db: Db, id: string, name = `Nxënës ${id}`): Promise<void> {
  await db.query('INSERT INTO pupils (id, name) VALUES ($1, $2)', [id, name]);
}

export async function addRead(db: Db, pupilId: string, bookId: string): Promise<void> {
  await db.query('INSERT INTO reads (pupil_id, book_id) VALUES ($1, $2)', [pupilId, bookId]);
}

export async function countReads(db: Db, bookId?: string): Promise<number> {
  const r = bookId
    ? await db.query('SELECT count(*)::int AS n FROM reads WHERE book_id = $1', [bookId])
    : await db.query('SELECT count(*)::int AS n FROM reads');
  return r.rows[0].n;
}
