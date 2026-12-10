// HTTP only. SPEC-API §3.0.
import { Router } from 'express';
import { clearSessionCookie, readSessionCookie, setSessionCookie, type CookieOptions } from '../auth.js';
import { route } from '../errors.js';
import { LoginBody } from '../schemas.js';
import type { Authenticator } from '../services/auth.js';

// Public: the only /api route besides health that works without a session.
export function loginRoutes(auth: Authenticator, cookie: CookieOptions): Router {
  const r = Router();

  r.post(
    '/login',
    route(async (req, res) => {
      const { password } = LoginBody.parse(req.body);
      const token = await auth.login(password, req.ip ?? 'unknown');
      setSessionCookie(res, token, cookie);
      res.status(204).end();
    }),
  );

  return r;
}

// Mounted after requireSession, so these always have a valid session.
export function sessionRoutes(auth: Authenticator, cookie: CookieOptions): Router {
  const r = Router();

  r.post(
    '/logout',
    route(async (req, res) => {
      const token = readSessionCookie(req);
      if (token) await auth.logout(token);
      clearSessionCookie(res, cookie);
      res.status(204).end();
    }),
  );

  r.get('/me', (_req, res) => {
    res.status(200).json({ loggedIn: true });
  });

  return r;
}
