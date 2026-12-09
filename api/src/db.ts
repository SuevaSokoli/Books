import pg from 'pg';

// Return DATE columns as plain "yyyy-mm-dd" strings, as the frontend uses them.
pg.types.setTypeParser(pg.types.builtins.DATE, (v) => v);

export type Db = pg.Pool;
export type Client = pg.PoolClient;
// Repositories accept either: the pool for single queries, a client inside a transaction.
export type Queryable = Db | Client;

export function createPool(connectionString: string): Db {
  const pool = new pg.Pool({ connectionString, max: 10, connectionTimeoutMillis: 3000 });
  // When the database closes an idle connection (restart, crash), pg emits 'error' on the pool.
  // Without a listener Node treats it as unhandled and the whole API stops. The pool drops
  // that connection and opens a new one on the next query, so logging it is enough.
  pool.on('error', (err) => {
    console.warn(`Database connection lost: ${err.message}`);
  });
  return pool;
}

// Runs fn inside BEGIN/COMMIT, rolling back if it throws.
export async function tx<T>(db: Db, fn: (c: Client) => Promise<T>): Promise<T> {
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    const result = await fn(c);
    await c.query('COMMIT');
    return result;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
