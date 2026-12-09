// HTTP only. SPEC-API §3.7.
import { Router } from 'express';
import type { Db } from '../db.js';
import { route } from '../errors.js';
import { StateSnapshot } from '../schemas.js';
import * as state from '../services/state.js';

export function stateRoutes(db: Db): Router {
  const r = Router();

  r.get(
    '/',
    route(async (_req, res) => {
      res.status(200).json(await state.getState(db));
    }),
  );

  // Import a backup, or undo: everything is replaced in one transaction.
  r.put(
    '/',
    route(async (req, res) => {
      res.status(200).json(await state.replaceState(db, StateSnapshot.parse(req.body)));
    }),
  );

  r.post(
    '/demo',
    route(async (_req, res) => {
      res.status(200).json(await state.loadDemo(db));
    }),
  );

  r.delete(
    '/',
    route(async (_req, res) => {
      res.status(200).json(await state.clearState(db));
    }),
  );

  return r;
}
