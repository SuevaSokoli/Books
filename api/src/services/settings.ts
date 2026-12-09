// Business rules for the class settings (SPEC-API §3.6, §4 rule 4).
import type { Db } from '../db.js';
import { notFound } from '../errors.js';
import * as books from '../repositories/books.js';
import * as repo from '../repositories/settings.js';
import type { SettingsRow } from '../repositories/state.js';

export const get = (db: Db) => repo.get(db);

export async function update(db: Db, patch: Partial<SettingsRow>): Promise<SettingsRow> {
  if (patch.lastBookId && !(await books.exists(db, patch.lastBookId))) throw notFound('Libri');
  await repo.update(db, patch);
  return repo.get(db);
}
