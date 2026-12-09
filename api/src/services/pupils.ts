// Business rules for pupils (SPEC-API §3.3, §4 rule 3).
import { randomUUID } from 'node:crypto';
import { tx, type Db } from '../db.js';
import { idExists, notFound } from '../errors.js';
import { today } from '../normalize.js';
import * as repo from '../repositories/pupils.js';
import * as settings from '../repositories/settings.js';

const AVATAR_COLORS = 8;

// A pupil without a gender has no "gender" field, as in the frontend's state.
export const toApi = ({ gender, ...p }: repo.PupilRow) => (gender ? { ...p, gender } : p);

export async function list(db: Db) {
  return (await repo.list(db)).map(toApi);
}

// Adds pupils in the given order; colours continue round the 8 avatar colours, as in the frontend.
// Optionally sets the class name in the same transaction (the first-use screen does both at once).
export async function create(db: Db, input: { pupils: { id?: string; name: string }[]; className?: string }) {
  const ids = input.pupils.map((p) => p.id ?? randomUUID());
  if (new Set(ids).size !== ids.length) throw idExists('Nxënësi');

  return tx(db, async (c) => {
    if (await repo.anyExists(c, ids)) throw idExists('Nxënësi');
    const start = await repo.count(c);
    const createdAt = today();
    const rows = input.pupils.map((p, i) => ({ id: ids[i], name: p.name, colorIndex: (start + i) % AVATAR_COLORS, createdAt }));
    await repo.insertMany(c, rows);
    if (input.className) await settings.update(c, { className: input.className });
    return { pupils: rows.map((r) => toApi({ ...r, gender: null })) };
  });
}

export async function rename(db: Db, id: string, name: string) {
  if (!(await repo.rename(db, id, name))) throw notFound('Nxënësi');
  return toApi((await repo.findById(db, id))!);
}

// Unknown ids are ignored, as the frontend did.
export async function setGenders(db: Db, genders: Record<string, 'f' | 'm'>) {
  return { updated: await repo.setGenders(db, genders) };
}

// Rule 3: the pupil's reading records and loans go too.
export async function remove(db: Db, id: string): Promise<void> {
  if (!(await repo.remove(db, id))) throw notFound('Nxënësi');
}
