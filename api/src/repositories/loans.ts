// SQL for class-library loans. No rules here: see services/loans.ts.
import type { Queryable } from '../db.js';

export interface LoanRow {
  bookId: string;
  pupilId: string;
  date: string;
}

export async function find(q: Queryable, bookId: string, pupilId: string): Promise<LoanRow | null> {
  const r = await q.query<LoanRow>(
    'SELECT book_id AS "bookId", pupil_id AS "pupilId", date FROM loans WHERE book_id = $1 AND pupil_id = $2',
    [bookId, pupilId],
  );
  return r.rows[0] ?? null;
}

export async function insert(q: Queryable, loan: LoanRow): Promise<void> {
  await q.query('INSERT INTO loans (book_id, pupil_id, date) VALUES ($1, $2, $3)', [loan.bookId, loan.pupilId, loan.date]);
}

export async function remove(q: Queryable, bookId: string, pupilId: string): Promise<boolean> {
  return (await q.query('DELETE FROM loans WHERE book_id = $1 AND pupil_id = $2', [bookId, pupilId])).rowCount === 1;
}
