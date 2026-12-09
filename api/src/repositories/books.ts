// SQL for books. No rules here: see services/books.ts.
import type { Queryable } from '../db.js';

export interface Book {
  id: string;
  title: string;
  author: string;
  createdAt: string;
  readerCount: number;
}

const SELECT_BOOK = `
  SELECT b.id, b.title, b.author, b.created_at AS "createdAt",
         (SELECT count(*)::int FROM reads r WHERE r.book_id = b.id) AS "readerCount"
  FROM books b`;

export async function list(q: Queryable): Promise<Book[]> {
  const r = await q.query<Book>(`${SELECT_BOOK} ORDER BY b.title COLLATE "sq-x-icu", b.id`);
  return r.rows;
}

export async function findById(q: Queryable, id: string): Promise<Book | null> {
  const r = await q.query<Book>(`${SELECT_BOOK} WHERE b.id = $1`, [id]);
  return r.rows[0] ?? null;
}

// Id of the book whose title has this key, if any.
export async function findIdByTitleKey(q: Queryable, key: string): Promise<string | null> {
  const r = await q.query<{ id: string }>('SELECT id FROM books WHERE title_key = $1', [key]);
  return r.rows[0]?.id ?? null;
}

export async function exists(q: Queryable, id: string): Promise<boolean> {
  const r = await q.query('SELECT 1 FROM books WHERE id = $1', [id]);
  return r.rowCount === 1;
}

export async function insert(
  q: Queryable,
  b: { id: string; title: string; titleKey: string; author: string; createdAt: string },
): Promise<void> {
  await q.query('INSERT INTO books (id, title, title_key, author, created_at) VALUES ($1, $2, $3, $4, $5)', [
    b.id,
    b.title,
    b.titleKey,
    b.author,
    b.createdAt,
  ]);
}

// Only the given fields change (COALESCE keeps the current value for a null parameter).
export async function update(
  q: Queryable,
  id: string,
  p: { title?: string; titleKey?: string; author?: string },
): Promise<void> {
  await q.query(
    `UPDATE books SET title = COALESCE($2, title), title_key = COALESCE($3, title_key), author = COALESCE($4, author)
     WHERE id = $1`,
    [id, p.title ?? null, p.titleKey ?? null, p.author ?? null],
  );
}

// Deletes the book; reads and loans go with it (ON DELETE CASCADE). Returns how many reads it had.
export async function remove(q: Queryable, id: string): Promise<number> {
  const r = await q.query<{ n: number }>(
    `WITH gone AS (SELECT count(*)::int AS n FROM reads WHERE book_id = $1),
          del AS (DELETE FROM books WHERE id = $1)
     SELECT n FROM gone`,
    [id],
  );
  return r.rows[0].n;
}
