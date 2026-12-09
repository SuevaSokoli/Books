// HTTP only. SPEC-API §3.4.
import { Router } from 'express';
import type { Db } from '../db.js';
import { route } from '../errors.js';
import { PairParams, ReadsCreate } from '../schemas.js';
import * as reads from '../services/reads.js';

export function readRoutes(db: Db): Router {
  const r = Router();

  r.post(
    '/',
    route(async (req, res) => {
      res.status(201).json(await reads.mark(db, ReadsCreate.parse(req.body)));
    }),
  );

  r.delete(
    '/:pupilId/:bookId',
    route(async (req, res) => {
      const { pupilId, bookId } = PairParams.parse(req.params);
      await reads.unmark(db, pupilId, bookId);
      res.status(204).end();
    }),
  );

  return r;
}
