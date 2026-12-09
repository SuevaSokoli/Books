import type { Db } from '../db.js';
import * as repo from '../repositories/health.js';

export const DB_TIMEOUT_MS = 3000;

// True only when the database answers within DB_TIMEOUT_MS.
export async function isDbUp(db: Db): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), DB_TIMEOUT_MS);
  });
  try {
    await Promise.race([repo.ping(db), timeout]);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
