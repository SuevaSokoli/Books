// SQL for reading records. No rules here: see services/reads.ts.
import type { Queryable } from '../db.js';

// Inserts one record per pupil; pairs that already exist are skipped. Returns how many were new.
export async function insertMany(q: Queryable, bookId: string, pupilIds: string[], date: string): Promise<number> {
  const r = await q.query(
    `INSERT INTO reads (pupil_id, book_id, date)
     SELECT p, $2::text, $3::date FROM unnest($1::text[]) AS p
     ON CONFLICT (pupil_id, book_id) DO NOTHING`,
    [pupilIds, bookId, date],
  );
  return r.rowCount ?? 0;
}

export async function remove(q: Queryable, pupilId: string, bookId: string): Promise<boolean> {
  return (await q.query('DELETE FROM reads WHERE pupil_id = $1 AND book_id = $2', [pupilId, bookId])).rowCount === 1;
}
