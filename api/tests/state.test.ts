import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { addPupil, resetDb, testDb } from './helpers.js';

const db = testDb();
const app = createApp(db);

beforeEach(() => resetDb(db));
afterAll(() => db.end());

// What the frontend sends for an import or an undo.
const snapshot = {
  version: 1,
  pupils: [
    { id: 'p1', name: 'Ana Krasniqi', gender: 'f', colorIndex: 0, createdAt: '2026-10-01' },
    { id: 'p2', name: 'Drin Morina', colorIndex: 1, createdAt: '2026-10-02' }, // no gender yet
  ],
  books: [
    { id: 'b1', title: 'Pinoku', author: 'Carlo Collodi', createdAt: '2026-10-01' },
    { id: 'b2', title: 'Heidi', author: '', createdAt: '2026-10-03' },
  ],
  reads: [
    { pupilId: 'p1', bookId: 'b1', date: '2026-11-01' },
    { pupilId: 'p2', bookId: 'b1', date: '2026-11-02' },
  ],
  loans: [{ bookId: 'b2', pupilId: 'p1', date: '2026-12-01' }],
  settings: { className: '3C', goal: 120, isDemo: false, lastBookId: 'b2' },
};

describe('Whole state', () => {
  it('AC12 after PUT /api/state with a snapshot, GET /api/state returns the same data', async () => {
    await addPupil(db, 'old', 'Nxënës që duhet të zhduket'); // replaced, not merged

    const put = await request(app).put('/api/state').send(snapshot);
    expect(put.status).toBe(200);
    expect(put.body).toEqual(snapshot);

    const get = await request(app).get('/api/state');
    expect(get.status).toBe(200);
    expect(get.body).toEqual(snapshot);
  });
});
