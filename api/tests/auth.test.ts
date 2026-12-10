import request from 'supertest';
import type { Express } from 'express';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { resetDb, testDb } from './helpers.js';

const PASSWORD = 'mesuesja-3B';

const db = testDb();
let app: Express;

// A new app per test, so the in-memory count of wrong passwords starts at zero.
beforeEach(async () => {
  await resetDb(db);
  app = createApp(db, { auth: { password: PASSWORD } });
});
afterAll(() => db.end());

const login = (password: unknown) => request(app).post('/api/auth/login').send({ password });

// The "name=value" part of the session cookie from a login response.
function sessionCookie(res: request.Response): string {
  const header = [res.headers['set-cookie'] ?? []].flat().find((c: string) => c.startsWith('lexojme_session='));
  if (!header) throw new Error('no lexojme_session cookie in the response');
  return header.split(';')[0];
}

describe('Login', () => {
  it('AC14 without a session cookie GET /api/state returns 401, and health still returns 200', async () => {
    const state = await request(app).get('/api/state');
    expect(state.status).toBe(401);
    expect(state.body).toMatchObject({ error: 'unauthorized' });
    expect(typeof state.body.message).toBe('string');

    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body).toMatchObject({ db: 'up' });
  });

  it('AC15 the right password returns 204 and an HttpOnly, SameSite=Strict session cookie that opens /api/state', async () => {
    const res = await login(PASSWORD);

    expect(res.status).toBe(204);
    const header = [res.headers['set-cookie']].flat().find((c: string) => c.startsWith('lexojme_session='));
    expect(header).toBeDefined();
    expect(header).toMatch(/;\s*HttpOnly/i);
    expect(header).toMatch(/;\s*SameSite=Strict/i);
    expect(header).toMatch(/;\s*Path=\//i);
    expect(header).not.toMatch(/Max-Age|Expires/i);

    const state = await request(app).get('/api/state').set('Cookie', sessionCookie(res));
    expect(state.status).toBe(200);
    expect(state.body).toMatchObject({ version: 1, pupils: [], books: [] });
  });

  it('AC16 a wrong password returns 401 wrong_password and sets no cookie', async () => {
    const res = await login('gabim1234');

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: 'wrong_password' });
    expect(res.headers['set-cookie']).toBeUndefined();
    const sessions = await db.query('SELECT count(*)::int AS n FROM sessions');
    expect(sessions.rows[0].n).toBe(0);
  });

  it('AC17 logout with a session returns 204 and the old cookie then gets 401; logout without a session returns 401', async () => {
    const cookie = sessionCookie(await login(PASSWORD));
    expect((await request(app).get('/api/state').set('Cookie', cookie)).status).toBe(200);

    const out = await request(app).post('/api/auth/logout').set('Cookie', cookie);
    expect(out.status).toBe(204);
    expect([out.headers['set-cookie']].flat().join()).toMatch(/lexojme_session=;.*Max-Age=0/i);

    const after = await request(app).get('/api/state').set('Cookie', cookie);
    expect(after.status).toBe(401);
    expect(after.body).toMatchObject({ error: 'unauthorized' });

    const again = await request(app).post('/api/auth/logout').set('Cookie', cookie);
    expect(again.status).toBe(401);
    expect(again.body).toMatchObject({ error: 'unauthorized' });
    expect((await request(app).post('/api/auth/logout')).status).toBe(401);
  });

  it('AC18 a session whose expires_at has passed gets 401', async () => {
    const cookie = sessionCookie(await login(PASSWORD));
    expect((await request(app).get('/api/state').set('Cookie', cookie)).status).toBe(200);

    await db.query(`UPDATE sessions SET created_at = now() - interval '13 hours', expires_at = now() - interval '1 hour'`);

    const res = await request(app).get('/api/state').set('Cookie', cookie);
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: 'unauthorized' });
  });

  it('AC19 after 5 wrong passwords a 6th login returns 429 even with the right password', async () => {
    for (let i = 1; i <= 5; i++) {
      const res = await login(`gabim-${i}-xx`);
      expect(res.status, `wrong try ${i}`).toBe(401);
    }

    const res = await login(PASSWORD);
    expect(res.status).toBe(429);
    expect(res.body).toMatchObject({ error: 'too_many_attempts' });
    expect(res.headers['set-cookie']).toBeUndefined();
  });
});
