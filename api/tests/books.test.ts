import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { addPupil, addRead, countReads, resetDb, testDb } from './helpers.js';

const db = testDb();
const app = createApp(db);
const createBook = (body: object) => request(app).post('/api/books').send(body);

beforeEach(() => resetDb(db));
afterAll(() => db.end());

describe('Books', () => {
  it('AC3 POST creates a book with the tidied title, empty author and readerCount 0, and lists it', async () => {
    const res = await createBook({ title: '  Pipi   Çorapegjata ' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ title: 'Pipi Çorapegjata', author: '', readerCount: 0 });
    expect(typeof res.body.id).toBe('string');
    expect(res.body.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    const list = await request(app).get('/api/books');
    expect(list.status).toBe(200);
    expect(list.body).toEqual([res.body]);
  });

  it('AC4 POST with a missing, blank or 201-character title returns 400 and creates nothing', async () => {
    for (const body of [{ author: 'Roald Dahl' }, { title: '   ' }, { title: 'a'.repeat(201) }]) {
      const res = await createBook(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(res.body.error).toBe('validation');
      expect(res.body.details.fieldErrors).toHaveProperty('title');
    }

    const list = await request(app).get('/api/books');
    expect(list.body).toEqual([]);
  });

  it('AC5 POST with a title that differs only in case or accents returns 409 title_exists', async () => {
    await createBook({ title: 'Çarli dhe fabrika e çokollatës', author: 'Roald Dahl' }).expect(201);

    const res = await createBook({ title: 'CARLI dhe fabrika e cokollates' });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('title_exists');
    const list = await request(app).get('/api/books');
    expect(list.body).toHaveLength(1);
  });

  it('AC6 GET /api/books/:id returns the book with its readerCount, and 404 for an unknown id', async () => {
    const book = (await createBook({ title: 'Pinoku', author: 'Carlo Collodi' })).body;
    await addPupil(db, 'p1');
    await addPupil(db, 'p2');
    await addRead(db, 'p1', book.id);
    await addRead(db, 'p2', book.id);

    const res = await request(app).get(`/api/books/${book.id}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ...book, readerCount: 2 });

    const missing = await request(app).get('/api/books/nuk-ekziston');
    expect(missing.status).toBe(404);
    expect(missing.body.error).toBe('not_found');
  });

  it('AC7 PATCH changes the title, and returns 409 when the new title belongs to another book', async () => {
    const heidi = (await createBook({ title: 'Heidi' })).body;
    await createBook({ title: 'Matilda' }).expect(201);

    const renamed = await request(app).patch(`/api/books/${heidi.id}`).send({ title: 'Heidi e vogël' });
    expect(renamed.status).toBe(200);
    expect(renamed.body).toMatchObject({ id: heidi.id, title: 'Heidi e vogël' });

    const clash = await request(app).patch(`/api/books/${heidi.id}`).send({ title: 'MATILDA' });
    expect(clash.status).toBe(409);
    expect(clash.body.error).toBe('title_exists');
    const after = await request(app).get(`/api/books/${heidi.id}`);
    expect(after.body.title).toBe('Heidi e vogël');
  });

  it('AC8 DELETE removes the book and its reading records and returns deletedReads', async () => {
    const book = (await createBook({ title: 'Peter Pan' })).body;
    const other = (await createBook({ title: 'Uini Pu' })).body;
    await addPupil(db, 'p1');
    await addPupil(db, 'p2');
    await addRead(db, 'p1', book.id);
    await addRead(db, 'p2', book.id);
    await addRead(db, 'p1', other.id);

    const res = await request(app).delete(`/api/books/${book.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ deletedReads: 2 });
    await request(app).get(`/api/books/${book.id}`).expect(404);
    expect(await countReads(db, book.id)).toBe(0);
    expect(await countReads(db, other.id)).toBe(1); // other books keep their records
  });
});
