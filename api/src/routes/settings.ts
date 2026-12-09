// HTTP only. SPEC-API §3.6.
import { Router } from 'express';
import type { Db } from '../db.js';
import { route } from '../errors.js';
import { SettingsUpdate } from '../schemas.js';
import * as settings from '../services/settings.js';

export function settingsRoutes(db: Db): Router {
  const r = Router();

  r.get(
    '/',
    route(async (_req, res) => {
      res.status(200).json(await settings.get(db));
    }),
  );

  r.patch(
    '/',
    route(async (req, res) => {
      res.status(200).json(await settings.update(db, SettingsUpdate.parse(req.body)));
    }),
  );

  return r;
}
