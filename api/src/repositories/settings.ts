// SQL for the single settings row. No rules here: see services/settings.ts.
import type { Queryable } from '../db.js';
import { SETTINGS_COLS, type SettingsRow } from './state.js';

export async function get(q: Queryable): Promise<SettingsRow> {
  return (await q.query<SettingsRow>(`SELECT ${SETTINGS_COLS} FROM settings WHERE id = 1`)).rows[0];
}

// Only the given fields change. lastBookId: undefined = keep, null = clear.
export async function update(q: Queryable, p: Partial<SettingsRow>): Promise<void> {
  await q.query(
    `UPDATE settings SET
       class_name   = COALESCE($1, class_name),
       goal         = COALESCE($2, goal),
       is_demo      = COALESCE($3, is_demo),
       last_book_id = CASE WHEN $4 THEN $5 ELSE last_book_id END
     WHERE id = 1`,
    [p.className ?? null, p.goal ?? null, p.isDemo ?? null, p.lastBookId !== undefined, p.lastBookId ?? null],
  );
}
