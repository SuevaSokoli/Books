// SQL for login sessions. No rules here: see services/auth.ts.
import type { Queryable } from '../db.js';

export async function insert(q: Queryable, tokenHash: string, ttlMs: number): Promise<void> {
  await q.query(
    `INSERT INTO sessions (token_hash, expires_at) VALUES ($1, now() + ($2::integer * interval '1 millisecond'))`,
    [tokenHash, ttlMs],
  );
}

// True only for a session that exists and hasn't expired yet.
export async function isActive(q: Queryable, tokenHash: string): Promise<boolean> {
  const r = await q.query('SELECT 1 FROM sessions WHERE token_hash = $1 AND expires_at > now()', [tokenHash]);
  return r.rowCount === 1;
}

export async function remove(q: Queryable, tokenHash: string): Promise<void> {
  await q.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash]);
}

export async function removeExpired(q: Queryable): Promise<void> {
  await q.query('DELETE FROM sessions WHERE expires_at <= now()');
}
