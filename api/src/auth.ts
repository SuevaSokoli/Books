// Session cookie helpers and the "login required" middleware (SPEC-API §3, §3.0).
import type { Request, RequestHandler, Response } from 'express';
import type { Authenticator } from './services/auth.js';
import { unauthorized } from './services/auth.js';

export const SESSION_COOKIE = 'lexojme_session';

export interface CookieOptions {
  secure: boolean;
}

// Reads one cookie from the Cookie header by hand (no cookie-parser package).
export function readSessionCookie(req: Request): string | undefined {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq).trim() === SESSION_COOKIE) {
      const value = part.slice(eq + 1).trim();
      return value || undefined;
    }
  }
  return undefined;
}

// No Max-Age/Expires: the browser forgets the cookie when it closes.
export function setSessionCookie(res: Response, token: string, opts: CookieOptions): void {
  res.append('Set-Cookie', `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/${opts.secure ? '; Secure' : ''}`);
}

export function clearSessionCookie(res: Response, opts: CookieOptions): void {
  res.append(
    'Set-Cookie',
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${opts.secure ? '; Secure' : ''}`,
  );
}

// Lets the request through only with a valid session; otherwise 401 before any other work.
export function requireSession(auth: Authenticator): RequestHandler {
  return (req, _res, next) => {
    auth
      .isValid(readSessionCookie(req))
      .then((ok) => next(ok ? undefined : unauthorized()))
      .catch(next);
  };
}
