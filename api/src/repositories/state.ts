// SQL for the whole state at once (load, replace, clear). No rules here: see services/state.ts.
import type { Queryable } from '../db.js';

export interface PupilRow { id: string; name: string; gender: 'f' | 'm' | null; colorIndex: number; createdAt: string }
export interface BookRow { id: string; title: string; titleKey: string; author: string; createdAt: string }
export interface PairRow { pupilId: string; bookId: string; date: string }
export interface SettingsRow { className: string; goal: number; isDemo: boolean; lastBookId: string | null }

export const SETTINGS_COLS = `class_name AS "className", goal, is_demo AS "isDemo", last_book_id AS "lastBookId"`;

export async function selectAll(q: Queryable) {
  // One after another: a transaction client can't run queries in parallel.
  const pupils = await q.query<PupilRow>(
    `SELECT id, name, gender, color_index AS "colorIndex", created_at AS "createdAt" FROM pupils ORDER BY created_at, id`,
  );
  const books = await q.query<Omit<BookRow, 'titleKey'>>(
    `SELECT id, title, author, created_at AS "createdAt" FROM books ORDER BY created_at, id`,
  );
  const reads = await q.query<PairRow>(
    `SELECT pupil_id AS "pupilId", book_id AS "bookId", date FROM reads ORDER BY date, pupil_id, book_id`,
  );
  const loans = await q.query<PairRow>(
    `SELECT book_id AS "bookId", pupil_id AS "pupilId", date FROM loans ORDER BY date, book_id, pupil_id`,
  );
  const settings = await q.query<SettingsRow>(`SELECT ${SETTINGS_COLS} FROM settings WHERE id = 1`);
  return { pupils: pupils.rows, books: books.rows, reads: reads.rows, loans: loans.rows, settings: settings.rows[0] };
}

// Children first (foreign keys), then parents. Settings keep their row.
export async function deleteAll(q: Queryable): Promise<void> {
  await q.query('DELETE FROM loans');
  await q.query('DELETE FROM reads');
  await q.query('UPDATE settings SET last_book_id = NULL');
  await q.query('DELETE FROM books');
  await q.query('DELETE FROM pupils');
}

// Bulk inserts with unnest(): one statement per table, all values passed as parameters.
export async function insertPupils(q: Queryable, rows: PupilRow[]): Promise<void> {
  if (!rows.length) return;
  await q.query(
    `INSERT INTO pupils (id, name, gender, color_index, created_at)
     SELECT * FROM unnest($1::text[], $2::text[], $3::char(1)[], $4::int[], $5::date[])`,
    [rows.map((r) => r.id), rows.map((r) => r.name), rows.map((r) => r.gender), rows.map((r) => r.colorIndex), rows.map((r) => r.createdAt)],
  );
}

export async function insertBooks(q: Queryable, rows: BookRow[]): Promise<void> {
  if (!rows.length) return;
  await q.query(
    `INSERT INTO books (id, title, title_key, author, created_at)
     SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::date[])`,
    [rows.map((r) => r.id), rows.map((r) => r.title), rows.map((r) => r.titleKey), rows.map((r) => r.author), rows.map((r) => r.createdAt)],
  );
}

export async function insertReads(q: Queryable, rows: PairRow[]): Promise<void> {
  if (!rows.length) return;
  await q.query(
    `INSERT INTO reads (pupil_id, book_id, date) SELECT * FROM unnest($1::text[], $2::text[], $3::date[])`,
    [rows.map((r) => r.pupilId), rows.map((r) => r.bookId), rows.map((r) => r.date)],
  );
}

export async function insertLoans(q: Queryable, rows: PairRow[]): Promise<void> {
  if (!rows.length) return;
  await q.query(
    `INSERT INTO loans (pupil_id, book_id, date) SELECT * FROM unnest($1::text[], $2::text[], $3::date[])`,
    [rows.map((r) => r.pupilId), rows.map((r) => r.bookId), rows.map((r) => r.date)],
  );
}

export async function writeSettings(q: Queryable, s: SettingsRow): Promise<void> {
  await q.query(
    `INSERT INTO settings (id, class_name, goal, is_demo, last_book_id) VALUES (1, $1, $2, $3, $4)
     ON CONFLICT (id) DO UPDATE SET class_name = $1, goal = $2, is_demo = $3, last_book_id = $4`,
    [s.className, s.goal, s.isDemo, s.lastBookId],
  );
}
