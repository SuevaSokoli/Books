// Business rules for books (SPEC-API §4 rules 1 and 3).
import { randomUUID } from 'node:crypto';
import { tx, type Db } from '../db.js';
import { idExists, notFound, titleExists } from '../errors.js';
import { titleKey, today } from '../normalize.js';
import * as repo from '../repositories/books.js';

export const list = (db: Db) => repo.list(db);

export async function get(db: Db, id: string): Promise<repo.Book> {
  const book = await repo.findById(db, id);
  if (!book) throw notFound('Libri');
  return book;
}

// Rule 1: one title, one book. Title and author arrive already tidied by the Zod schema.
export async function create(db: Db, input: { id?: string; title: string; author: string }): Promise<repo.Book> {
  const key = titleKey(input.title);
  if (await repo.findIdByTitleKey(db, key)) throw titleExists();
  if (input.id && (await repo.exists(db, input.id))) throw idExists('Libri');

  const id = input.id ?? randomUUID();
  // If two requests race past the checks, the unique index refuses the second (errors.ts → 409).
  await repo.insert(db, { id, title: input.title, titleKey: key, author: input.author, createdAt: today() });
  return get(db, id);
}

export async function update(db: Db, id: string, patch: { title?: string; author?: string }): Promise<repo.Book> {
  if (!(await repo.exists(db, id))) throw notFound('Libri');

  let key: string | undefined;
  if (patch.title !== undefined) {
    key = titleKey(patch.title);
    const owner = await repo.findIdByTitleKey(db, key);
    if (owner && owner !== id) throw titleExists(); // its own title in other case is fine
  }
  await repo.update(db, id, { title: patch.title, titleKey: key, author: patch.author });
  return get(db, id);
}

// Rule 3: deleting a book deletes its reading records and loans; says how many records went.
export async function remove(db: Db, id: string): Promise<{ deletedReads: number }> {
  return tx(db, async (c) => {
    if (!(await repo.exists(c, id))) throw notFound('Libri');
    return { deletedReads: await repo.remove(c, id) };
  });
}
