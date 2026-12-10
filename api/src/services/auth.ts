// Business rules for logging in (SPEC-API §3.0, §4 rule 8).
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Db } from '../db.js';
import { HttpError } from '../errors.js';
import * as repo from '../repositories/sessions.js';

export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // a login ends 12 hours after it starts, at the latest
export const MAX_FAILED_LOGINS = 5;
export const FAILED_LOGIN_WINDOW_MS = 15 * 60 * 1000;
const TOKEN_BYTES = 32;

const sha256 = (s: string) => createHash('sha256').update(s, 'utf8').digest();
export const hashToken = (token: string) => sha256(token).toString('hex');

export const unauthorized = () => new HttpError(401, 'unauthorized', 'Hyni për të vazhduar');
const wrongPassword = () => new HttpError(401, 'wrong_password', 'Fjalëkalim i gabuar');
const tooManyAttempts = () => new HttpError(429, 'too_many_attempts', 'Shumë përpjekje, provoni pas pak');

// Wrong passwords per client address, kept in memory (an API restart resets them).
// One counter per app, so every test's createApp() starts clean.
export class FailedLogins {
  private byAddress = new Map<string, number[]>();

  constructor(private now: () => number = Date.now) {}

  private recent(address: string): number[] {
    const since = this.now() - FAILED_LOGIN_WINDOW_MS;
    const times = (this.byAddress.get(address) ?? []).filter((t) => t > since);
    if (times.length) this.byAddress.set(address, times);
    else this.byAddress.delete(address);
    return times;
  }

  isBlocked(address: string): boolean {
    return this.recent(address).length >= MAX_FAILED_LOGINS;
  }

  record(address: string): void {
    this.byAddress.set(address, [...this.recent(address), this.now()]);
  }

  reset(address: string): void {
    this.byAddress.delete(address);
  }
}

export interface Authenticator {
  login(password: string, address: string): Promise<string>; // returns the new session token
  isValid(token: string | undefined): Promise<boolean>;
  logout(token: string): Promise<void>;
}

export function authenticator(db: Db, teacherPassword: string, failed = new FailedLogins()): Authenticator {
  const expected = sha256(teacherPassword);

  return {
    async login(password, address) {
      if (failed.isBlocked(address)) throw tooManyAttempts();
      // Both sides are 32-byte hashes, so timingSafeEqual works whatever the lengths typed.
      if (!timingSafeEqual(sha256(password), expected)) {
        failed.record(address);
        throw wrongPassword();
      }
      failed.reset(address);
      await repo.removeExpired(db);
      const token = randomBytes(TOKEN_BYTES).toString('base64url');
      await repo.insert(db, hashToken(token), SESSION_TTL_MS);
      return token;
    },

    async isValid(token) {
      return token ? repo.isActive(db, hashToken(token)) : false;
    },

    async logout(token) {
      await repo.remove(db, hashToken(token));
    },
  };
}
