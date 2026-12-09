import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { addPupil, addRead, countReads, resetDb, testDb } from './helpers.js';

const db = testDb();
const app = createApp(db);

beforeEach(() => resetDb(db));
afterAll(() => db.end());

async function makeBook(title = 'Princi i Vogël'): Promise<string> {
  const res = await request(app).post('/api/books').send({ title }).expect(201);
  return res.body.id;
}

describe('Reading records', () => {
  it('AC9 posting the same pupil and book twice leaves one record, and the second answer is added: 0', async () => {
    const bookId = await makeBook();
    await addPupil(db, 'p1');

    const first = await request(app).post('/api/reads').send({ bookId, pupilIds: ['p1'] });
    const second = await request(app).post('/api/reads').send({ bookId, pupilIds: ['p1'] });

    expect(first.status).toBe(201);
    expect(first.body).toEqual({ bookId, added: 1 });
    expect(second.status).toBe(201);
    expect(second.body).toEqual({ bookId, added: 0 });
    expect(await countReads(db, bookId)).toBe(1);
  });

  it('AC10 POST /api/reads with an unknown book or pupil returns 404 and saves no record', async () => {
    const bookId = await makeBook();
    await addPupil(db, 'p1');

    const unknownBook = await request(app).post('/api/reads').send({ bookId: 'nuk-ekziston', pupilIds: ['p1'] });
    const unknownPupil = await request(app).post('/api/reads').send({ bookId, pupilIds: ['p1', 'fantazme'] });

    expect(unknownBook.status).toBe(404);
    expect(unknownBook.body.error).toBe('not_found');
    expect(unknownPupil.status).toBe(404);
    expect(unknownPupil.body.error).toBe('not_found');
    expect(await countReads(db)).toBe(0); // not even p1, who exists

    // The 404s come from the check, not from a missing route: a valid request is accepted.
    await request(app).post('/api/reads').send({ bookId, pupilIds: ['p1'] }).expect(201);
  });

  it("AC11 DELETE /api/pupils/:id removes the pupil's reading records too", async () => {
    const a = await makeBook('Pinoku');
    const b = await makeBook('Heidi');
    await addPupil(db, 'p1');
    await addPupil(db, 'p2');
    await addRead(db, 'p1', a);
    await addRead(db, 'p1', b);
    await addRead(db, 'p2', a);

    const res = await request(app).delete('/api/pupils/p1');

    expect(res.status).toBe(204);
    expect(await countReads(db)).toBe(1); // only p2's record is left
    const book = await request(app).get(`/api/books/${a}`);
    expect(book.body.readerCount).toBe(1);
  });
});
