// Business rules for reading records (SPEC-API §4 rules 2 and 4).
import { tx, type Db } from '../db.js';
import { notFound } from '../errors.js';
import { today } from '../normalize.js';
import * as books from '../repositories/books.js';
import * as pupils from '../repositories/pupils.js';
import * as repo from '../repositories/reads.js';
import * as settings from '../repositories/settings.js';

// Rule 2: a pupil reads a book only once.
// 1. The book and every pupil must exist, otherwise nothing is saved (404).
// 2. One record per pupil who hasn't read it yet, dated today; the others are skipped.
// 3. With setLast, the book becomes the "continue with…" book.
export async function mark(db: Db, input: { bookId: string; pupilIds: string[]; setLast: boolean }) {
  const ids = [...new Set(input.pupilIds)]; // the same pupil twice counts once
  return tx(db, async (c) => {
    if (!(await books.exists(c, input.bookId))) throw notFound('Libri');
    if ((await pupils.countExisting(c, ids)) !== ids.length) throw notFound('Nxënësi');
    const added = await repo.insertMany(c, input.bookId, ids, today());
    if (input.setLast) await settings.update(c, { lastBookId: input.bookId });
    return { bookId: input.bookId, added };
  });
}

export async function unmark(db: Db, pupilId: string, bookId: string): Promise<void> {
  if (!(await repo.remove(db, pupilId, bookId))) throw notFound('Leximi');
}
