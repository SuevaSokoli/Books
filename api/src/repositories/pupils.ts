// SQL for pupils. No rules here: see services/pupils.ts.
import type { Queryable } from '../db.js';

export interface PupilRow {
  id: string;
  name: string;
  gender: 'f' | 'm' | null;
  colorIndex: number;
  createdAt: string;
}

const SELECT_PUPIL = `SELECT id, name, gender, color_index AS "colorIndex", created_at AS "createdAt" FROM pupils`;

export async function list(q: Queryable): Promise<PupilRow[]> {
  return (await q.query<PupilRow>(`${SELECT_PUPIL} ORDER BY name COLLATE "sq-x-icu", id`)).rows;
}

export async function findById(q: Queryable, id: string): Promise<PupilRow | null> {
  return (await q.query<PupilRow>(`${SELECT_PUPIL} WHERE id = $1`, [id])).rows[0] ?? null;
}

export async function count(q: Queryable): Promise<number> {
  return (await q.query<{ n: number }>('SELECT count(*)::int AS n FROM pupils')).rows[0].n;
}

// How many of these ids exist (ids must already be unique).
export async function countExisting(q: Queryable, ids: string[]): Promise<number> {
  return (await q.query<{ n: number }>('SELECT count(*)::int AS n FROM pupils WHERE id = ANY($1::text[])', [ids])).rows[0].n;
}

export async function anyExists(q: Queryable, ids: string[]): Promise<boolean> {
  return (await q.query('SELECT 1 FROM pupils WHERE id = ANY($1::text[]) LIMIT 1', [ids])).rowCount === 1;
}

export async function insertMany(q: Queryable, rows: Omit<PupilRow, 'gender'>[]): Promise<void> {
  await q.query(
    `INSERT INTO pupils (id, name, color_index, created_at)
     SELECT * FROM unnest($1::text[], $2::text[], $3::int[], $4::date[])`,
    [rows.map((r) => r.id), rows.map((r) => r.name), rows.map((r) => r.colorIndex), rows.map((r) => r.createdAt)],
  );
}

export async function rename(q: Queryable, id: string, name: string): Promise<boolean> {
  return (await q.query('UPDATE pupils SET name = $2 WHERE id = $1', [id, name])).rowCount === 1;
}

// Returns how many pupils were updated (unknown ids are skipped).
export async function setGenders(q: Queryable, genders: Record<string, 'f' | 'm'>): Promise<number> {
  const ids = Object.keys(genders);
  if (!ids.length) return 0;
  const r = await q.query(
    `UPDATE pupils p SET gender = g.gender
     FROM unnest($1::text[], $2::char(1)[]) AS g(id, gender)
     WHERE p.id = g.id`,
    [ids, ids.map((id) => genders[id])],
  );
  return r.rowCount ?? 0;
}

// Reads and loans go with the pupil (ON DELETE CASCADE).
export async function remove(q: Queryable, id: string): Promise<boolean> {
  return (await q.query('DELETE FROM pupils WHERE id = $1', [id])).rowCount === 1;
}
