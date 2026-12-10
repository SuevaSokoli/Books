import { z } from 'zod';
import { tidy } from './normalize.js';

// Strings are tidied (single spaces, trimmed) before their length is checked.
const text = (max: number) => z.string().transform(tidy).pipe(z.string().max(max));
const requiredText = (max: number) => z.string().transform(tidy).pipe(z.string().min(1).max(max));

export const Id = z.string().trim().min(1).max(64);
export const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data duhet të jetë yyyy-mm-dd');

export const IdParam = z.object({ id: Id });

// ---------- login ----------
// Not tidied: spaces in a password count.
export const LoginBody = z.object({ password: z.string().min(1).max(200) });

// ---------- books ----------
export const BookCreate = z.object({
  id: Id.optional(), // the frontend creates ids itself so the UI can update instantly
  title: requiredText(200),
  author: text(120).default(''),
});
export const BookUpdate = z
  .object({ title: requiredText(200), author: text(120) })
  .partial()
  .refine((b) => b.title !== undefined || b.author !== undefined, 'Jep të paktën titullin ose autorin');

// ---------- pupils ----------
export const Gender = z.enum(['f', 'm']);
export const PupilsCreate = z.object({
  pupils: z
    .array(z.object({ id: Id.optional(), name: requiredText(100) }))
    .min(1)
    .max(100),
  className: requiredText(20).optional(),
});
export const PupilUpdate = z.object({ name: requiredText(100) });
export const GendersUpdate = z.object({ genders: z.record(Id, Gender) });

// ---------- reads & loans ----------
export const ReadsCreate = z.object({
  bookId: Id,
  pupilIds: z.array(Id).min(1).max(200),
  setLast: z.boolean().default(true),
});
export const PairParams = z.object({ pupilId: Id, bookId: Id });
export const LoanCreate = z.object({ bookId: Id, pupilId: Id });
export const LoanReturnQuery = z.object({ read: z.enum(['true', 'false']).default('false') });

// ---------- settings ----------
export const SettingsUpdate = z
  .object({
    className: requiredText(20),
    goal: z.number().int().min(1).max(100000),
    isDemo: z.boolean(),
    lastBookId: Id.nullable(),
  })
  .partial();

// ---------- whole state (import / undo) ----------
export const StateSnapshot = z.object({
  pupils: z
    .array(
      z.object({
        id: Id,
        name: requiredText(100),
        gender: Gender.nullish(),
        colorIndex: z.number().int().min(0).max(7).optional(), // missing: given by position
        createdAt: IsoDate.optional(),
      }),
    )
    .max(500),
  books: z
    .array(
      z.object({
        id: Id,
        title: requiredText(200),
        author: text(120).nullish().transform((a) => a ?? ''),
        createdAt: IsoDate.optional(),
      }),
    )
    .max(5000),
  reads: z.array(z.object({ pupilId: Id, bookId: Id, date: IsoDate })).max(100000),
  loans: z.array(z.object({ bookId: Id, pupilId: Id, date: IsoDate })).max(10000).default([]),
  // Missing fields get the defaults (old backups); wrong values are a 400, never silently replaced.
  settings: SettingsUpdate.default({}),
});
export type StateSnapshot = z.infer<typeof StateSnapshot>;
