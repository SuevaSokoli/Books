import { Router } from 'express';
import type { Db } from '../db.js';
import { route } from '../errors.js';
import { isDbUp } from '../services/health.js';

export function healthRoutes(db: Db): Router {
  const r = Router();

  r.get(
    '/',
    route(async (_req, res) => {
      if (await isDbUp(db)) {
        res.status(200).json({ status: 'ok', db: 'up' });
      } else {
        res.status(503).json({ error: 'db_down', message: 'Baza e të dhënave nuk përgjigjet', status: 'error', db: 'down' });
      }
    }),
  );

  return r;
}
