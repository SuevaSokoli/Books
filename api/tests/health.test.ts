import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db.js';
import { testDb } from './helpers.js';

describe('GET /api/health', () => {
  const db = testDb();
  afterAll(() => db.end());

  it('AC1 returns 200 with db "up" when the database answers', async () => {
    const res = await request(createApp(db)).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', db: 'up' });
  });

  it('AC2 returns 503 with db "down" when the database query fails', async () => {
    // Nothing listens on port 1, so every query fails: a database that doesn't answer.
    const down = createPool('postgres://nobody:nothing@127.0.0.1:1/none');
    try {
      const res = await request(createApp(down)).get('/api/health');

      expect(res.status).toBe(503);
      expect(res.body).toMatchObject({ error: 'db_down', status: 'error', db: 'down' });
      expect(typeof res.body.message).toBe('string');
      expect(JSON.stringify(res.body)).not.toMatch(/ECONNREFUSED|at .*\.ts/); // no internals, no stack trace
    } finally {
      await down.end();
    }
  });

  it('AC13 keeps running and answers 200 again after the database drops its connections', async () => {
    const pool = testDb();
    const admin = testDb();
    try {
      const app = createApp(pool);
      await request(app).get('/api/health').expect(200); // leaves an idle connection in the pool

      // What a database restart does to the API: its open connections are closed from the server side.
      await admin.query(
        `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
         WHERE datname = current_database() AND pid <> pg_backend_pid()`,
      );
      await new Promise((r) => setTimeout(r, 200)); // let the pool notice the closed connection

      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok', db: 'up' });
    } finally {
      await pool.end();
      await admin.end();
    }
  });
});
