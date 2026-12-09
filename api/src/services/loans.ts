// Business rules for class-library loans (SPEC-API §3.5, §4 rules 4 and 5).
import { tx, type Db } from '../db.js';
import { notFound } from '../errors.js';
import { today } from '../normalize.js';
import * as books from '../repositories/books.js';
import * as pupils from '../repositories/pupils.js';
import * as reads from '../repositories/reads.js';
import * as repo from '../repositories/loans.js';

// Lending a book the pupil already has is not an error: the existing loan comes back (created: false).
export async function lend(db: Db, input: { bookId: string; pupilId: string }) {
  return tx(db, async (c) => {
    if (!(await books.exists(c, input.bookId))) throw notFound('Libri');
    if ((await pupils.countExisting(c, [input.pupilId])) !== 1) throw notFound('Nxënësi');
    const existing = await repo.find(c, input.bookId, input.pupilId);
    if (existing) return { loan: existing, created: false };
    const loan = { ...input, date: today() };
    await repo.insert(c, loan);
    return { loan, created: true };
  });
}

// Rule 5: the loan goes; with read=true the book is also marked as read (if it wasn't already),
// in the same transaction.
export async function giveBack(db: Db, bookId: string, pupilId: string, read: boolean) {
  return tx(db, async (c) => {
    if (!(await repo.remove(c, bookId, pupilId))) throw notFound('Huazimi');
    const marked = read ? (await reads.insertMany(c, bookId, [pupilId], today())) === 1 : false;
    return { marked };
  });
}
