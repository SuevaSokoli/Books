// HTTP only. SPEC-API §3.3.
import { Router } from 'express';
import type { Db } from '../db.js';
import { route } from '../errors.js';
import { GendersUpdate, IdParam, PupilsCreate, PupilUpdate } from '../schemas.js';
import * as pupils from '../services/pupils.js';

export function pupilRoutes(db: Db): Router {
  const r = Router();

  r.get(
    '/',
    route(async (_req, res) => {
      res.status(200).json(await pupils.list(db));
    }),
  );

  r.post(
    '/',
    route(async (req, res) => {
      res.status(201).json(await pupils.create(db, PupilsCreate.parse(req.body)));
    }),
  );

  // Before '/:id', or "genders" would be read as a pupil id.
  r.patch(
    '/genders',
    route(async (req, res) => {
      const { genders } = GendersUpdate.parse(req.body);
      res.status(200).json(await pupils.setGenders(db, genders));
    }),
  );

  r.patch(
    '/:id',
    route(async (req, res) => {
      const { id } = IdParam.parse(req.params);
      const { name } = PupilUpdate.parse(req.body);
      res.status(200).json(await pupils.rename(db, id, name));
    }),
  );

  r.delete(
    '/:id',
    route(async (req, res) => {
      const { id } = IdParam.parse(req.params);
      await pupils.remove(db, id);
      res.status(204).end();
    }),
  );

  return r;
}
