// Rules for loading and replacing the whole state (import, undo, demo, clear). SPEC-API §4 rule 6.
import { tx, type Db, type Queryable } from '../db.js';
import { HttpError } from '../errors.js';
import { tidy, titleKey, today } from '../normalize.js';
import * as repo from '../repositories/state.js';
import type { StateSnapshot } from '../schemas.js';
import { buildDemo } from '../db/demo-data.js';

export const DEFAULT_SETTINGS: repo.SettingsRow = { className: '3B', goal: 150, isDemo: false, lastBookId: null };
const AVATAR_COLORS = 8;

export async function getState(q: Queryable) {
  const s = await repo.selectAll(q);
  return {
    version: 1,
    // A pupil without a gender has no "gender" field, as in the old localStorage state.
    pupils: s.pupils.map(({ gender, ...p }) => (gender ? { ...p, gender } : p)),
    books: s.books,
    reads: s.reads,
    loans: s.loans,
    settings: s.settings ?? DEFAULT_SETTINGS,
  };
}

const firstById = <T>(xs: T[], key: (x: T) => string): T[] => {
  const seen = new Set<string>();
  return xs.filter((x) => {
    const k = key(x);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

// Validated snapshot → everything replaced, in one transaction.
// Repeated ids keep their first copy; records pointing to a missing pupil or book are dropped;
// two books with the same title key are refused (409), because the title rule holds here too.
export async function replaceState(db: Db, s: StateSnapshot) {
  const now = today();
  const pupils = firstById(s.pupils, (p) => p.id).map((p, i) => ({
    id: p.id,
    name: tidy(p.name),
    gender: p.gender ?? null,
    colorIndex: p.colorIndex ?? i % AVATAR_COLORS,
    createdAt: p.createdAt ?? now,
  }));
  const books = firstById(s.books, (b) => b.id).map((b) => ({
    id: b.id,
    title: tidy(b.title),
    titleKey: titleKey(b.title),
    author: tidy(b.author),
    createdAt: b.createdAt ?? now,
  }));
  const keys = new Set<string>();
  for (const b of books) {
    if (keys.has(b.titleKey)) {
      throw new HttpError(409, 'title_exists', `Dy libra kanë të njëjtin titull: «${b.title}»`);
    }
    keys.add(b.titleKey);
  }
  const pids = new Set(pupils.map((p) => p.id));
  const bids = new Set(books.map((b) => b.id));
  const valid = (r: { pupilId: string; bookId: string }) => pids.has(r.pupilId) && bids.has(r.bookId);
  const reads = firstById(s.reads.filter(valid), (r) => `${r.pupilId}|${r.bookId}`);
  const loans = firstById(s.loans.filter(valid), (l) => `${l.pupilId}|${l.bookId}`);
  const st = { ...DEFAULT_SETTINGS, ...s.settings };
  const settings = {
    className: st.className,
    goal: st.goal,
    isDemo: st.isDemo,
    lastBookId: st.lastBookId && bids.has(st.lastBookId) ? st.lastBookId : null,
  };

  return tx(db, async (c) => {
    await repo.deleteAll(c);
    await repo.insertPupils(c, pupils);
    await repo.insertBooks(c, books);
    await repo.insertReads(c, reads);
    await repo.insertLoans(c, loans);
    await repo.writeSettings(c, settings);
    return getState(c);
  });
}

export const loadDemo = (db: Db) => replaceState(db, buildDemo());

export const clearState = (db: Db) =>
  replaceState(db, { pupils: [], books: [], reads: [], loans: [], settings: DEFAULT_SETTINGS });
