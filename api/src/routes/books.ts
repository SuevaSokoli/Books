// HTTP only: validate input, call the service, send the status. SPEC-API §3.2.
import { Router } from 'express';
import type { Db } from '../db.js';
import { route } from '../errors.js';
import { BookCreate, BookUpdate, IdParam } from '../schemas.js';
import * as books from '../services/books.js';

export function bookRoutes(db: Db): Router {
  const r = Router();

  r.get(
    '/',
    route(async (_req, res) => {
      res.status(200).json(await books.list(db));
    }),
  );

  r.get(
    '/:id',
    route(async (req, res) => {
      const { id } = IdParam.parse(req.params);
      res.status(200).json(await books.get(db, id));
    }),
  );

  r.post(
    '/',
    route(async (req, res) => {
      const input = BookCreate.parse(req.body);
      res.status(201).json(await books.create(db, input));
    }),
  );

  r.patch(
    '/:id',
    route(async (req, res) => {
      const { id } = IdParam.parse(req.params);
      const patch = BookUpdate.parse(req.body);
      res.status(200).json(await books.update(db, id, patch));
    }),
  );

  r.delete(
    '/:id',
    route(async (req, res) => {
      const { id } = IdParam.parse(req.params);
      res.status(200).json(await books.remove(db, id));
    }),
  );

  return r;
}
